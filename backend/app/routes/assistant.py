from flask import Blueprint, jsonify, request
from app.ai.llm_client import DailyLimitExceededError, LLMError, is_live_ai_configured
from app.ai.service import chat_with_assistant, improve_resume_content
from app.extensions import db, limiter
from app.middleware.auth import demo_blocked_response, is_demo_user, require_user
from app.models import CareerChatMessage, Resume, ResumeAnalysis, User
from app.utils.security import sanitize_text

assistant_bp = Blueprint("assistant", __name__, url_prefix="/api/assistant")


@assistant_bp.get("/messages")
@require_user
def get_messages(user: User):
    messages = (
        CareerChatMessage.query.filter_by(user_id=user.id)
        .order_by(CareerChatMessage.created_at.asc())
        .limit(100)
        .all()
    )
    return jsonify(
        {
            "ai_mode": "live" if is_live_ai_configured() else "demo",
            "messages": [m.to_dict() for m in messages],
        }
    )


@assistant_bp.delete("/messages")
@require_user
def clear_messages(user: User):
    if is_demo_user(user):
        return demo_blocked_response("clear the sample chat history")
    CareerChatMessage.query.filter_by(user_id=user.id).delete()
    db.session.commit()
    return jsonify({"message": "Conversation history cleared."})


@assistant_bp.post("/chat")
@require_user
@limiter.limit("60 per hour")
def chat(user: User):
    if is_demo_user(user):
        return demo_blocked_response("save new chat messages")
    data = request.get_json(silent=True) or {}
    content = sanitize_text(data.get("message", ""), 2500)
    use_resume_context = bool(data.get("use_resume_context", True))
    resume_id = data.get("resume_id")

    if not content:
        return jsonify({"error": "Please enter a question or message."}), 400

    # Respect user privacy preference
    allow_ctx = user.settings.allow_ai_context if user.settings else True
    resume_context = ""
    context_resume_id = None

    if use_resume_context and allow_ctx:
        target_resume = None
        if resume_id:
            target_resume = Resume.query.filter_by(id=resume_id, user_id=user.id).first()
        else:
            target_resume = (
                Resume.query.filter_by(user_id=user.id)
                .order_by(Resume.updated_at.desc())
                .first()
            )
        if target_resume:
            context_resume_id = target_resume.id
            latest_analysis = (
                ResumeAnalysis.query.filter_by(user_id=user.id, resume_id=target_resume.id)
                .order_by(ResumeAnalysis.created_at.desc())
                .first()
            )
            skills = (target_resume.parsed_data or {}).get("technical_skills") or []
            if latest_analysis:
                resume_context = (
                    f"Resume Title: {target_resume.title}\n"
                    f"Latest Score: {latest_analysis.overall_score}/100\n"
                    f"Detected Technical Skills: {', '.join(skills[:15])}\n"
                    f"Top Improvement Areas: {'; '.join((latest_analysis.weaknesses or [])[:3])}\n"
                    f"Summary Assessment: {latest_analysis.summary_assessment}"
                )
            elif skills:
                resume_context = (
                    f"Resume Title: {target_resume.title}\n"
                    f"Detected Technical Skills: {', '.join(skills[:15])}"
                )

    recent = (
        CareerChatMessage.query.filter_by(user_id=user.id)
        .order_by(CareerChatMessage.created_at.desc())
        .limit(10)
        .all()
    )
    history = [{"role": m.role, "content": m.content} for m in reversed(recent)]

    try:
        reply_text, ai_mode = chat_with_assistant(user, content, history, resume_context)
    except DailyLimitExceededError as exc:
        return jsonify({"error": str(exc)}), 429
    except LLMError as exc:
        return jsonify({"error": str(exc)}), 502

    user_msg = CareerChatMessage(
        user_id=user.id,
        resume_id=context_resume_id,
        role="user",
        content=content,
        ai_mode=ai_mode,
    )
    ai_msg = CareerChatMessage(
        user_id=user.id,
        resume_id=context_resume_id,
        role="assistant",
        content=reply_text,
        ai_mode=ai_mode,
    )
    db.session.add_all([user_msg, ai_msg])
    db.session.commit()

    return jsonify(
        {
            "user_message": user_msg.to_dict(),
            "assistant_message": ai_msg.to_dict(),
            "ai_mode": ai_mode,
        }
    )


@assistant_bp.post("/improve")
@require_user
@limiter.limit("40 per hour")
def improve_content(user: User):
    data = request.get_json(silent=True) or {}
    text = sanitize_text(data.get("text", ""), 2000)
    section = sanitize_text(data.get("section", "general"), 50)
    if not text:
        return jsonify({"error": "Please provide text to improve."}), 400
    try:
        result, ai_mode = improve_resume_content(user, text, section)
    except DailyLimitExceededError as exc:
        return jsonify({"error": str(exc)}), 429
    except LLMError as exc:
        return jsonify({"error": str(exc)}), 502
    return jsonify({**result, "ai_mode": ai_mode})

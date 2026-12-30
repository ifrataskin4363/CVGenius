from flask import Blueprint, jsonify, request
from app.ai.llm_client import DailyLimitExceededError, LLMError
from app.ai.service import match_job_description
from app.extensions import db, limiter
from app.middleware.auth import demo_blocked_response, is_demo_user, require_user
from app.models import JobDescription, JobMatchResult, Resume, User
from app.utils.security import log_activity, sanitize_text

matcher_bp = Blueprint("matcher", __name__, url_prefix="/api/matcher")


@matcher_bp.post("/compare")
@require_user
@limiter.limit("30 per hour")
def compare_job(user: User):
    if is_demo_user(user):
        return demo_blocked_response("save new job comparisons")
    data = request.get_json(silent=True) or {}
    resume_id = data.get("resume_id")
    job_title = sanitize_text(data.get("job_title", ""), 200)
    company = sanitize_text(data.get("company", ""), 160)
    jd_text = sanitize_text(data.get("job_description", ""), 12000)

    if not resume_id:
        return jsonify({"error": "Please select one of your uploaded resumes."}), 400
    if not job_title:
        return jsonify({"error": "Please enter the target job title."}), 400
    if len(jd_text) < 40:
        return jsonify({"error": "Please paste a fuller job description (at least 40 characters)."}), 400

    resume = Resume.query.filter_by(id=resume_id, user_id=user.id).first()
    if not resume:
        return jsonify({"error": "Selected resume not found."}), 404

    try:
        result, ai_mode = match_job_description(
            user, resume.extracted_text or "", resume.parsed_data or {}, job_title, jd_text
        )
    except DailyLimitExceededError as exc:
        return jsonify({"error": str(exc)}), 429
    except LLMError as exc:
        return jsonify({"error": str(exc)}), 502

    jd = JobDescription(
        user_id=user.id,
        title=job_title,
        company=company,
        raw_text=jd_text,
        extracted_keywords=result.get("important_keywords") or [],
    )
    db.session.add(jd)
    db.session.flush()

    match = JobMatchResult(
        user_id=user.id,
        resume_id=resume.id,
        job_description_id=jd.id,
        job_title=job_title,
        match_percentage=result["match_percentage"],
        overall_verdict=result["overall_verdict"],
        matching_skills=result["matching_skills"],
        missing_skills=result["missing_skills"],
        present_skills=result["present_skills"],
        required_skills=result["required_skills"],
        relevant_projects=result["relevant_projects"],
        relevant_experience=result["relevant_experience"],
        important_keywords=result["important_keywords"],
        suggestions=result["suggestions"],
        ai_mode=ai_mode,
    )
    db.session.add(match)
    log_activity(
        db,
        user.id,
        "match",
        "Matched job description",
        f"{resume.title} vs {job_title} ({result['match_percentage']}%)",
    )
    db.session.commit()

    return jsonify({"message": "Job comparison saved.", "match": match.to_dict()}), 201


@matcher_bp.get("/history")
@require_user
def match_history(user: User):
    items = (
        JobMatchResult.query.filter_by(user_id=user.id)
        .order_by(JobMatchResult.created_at.desc())
        .all()
    )
    return jsonify({"matches": [m.to_dict() for m in items]})


@matcher_bp.get("/<int:match_id>")
@require_user
def get_match(user: User, match_id: int):
    match = JobMatchResult.query.filter_by(id=match_id, user_id=user.id).first()
    if not match:
        return jsonify({"error": "Comparison report not found."}), 404
    return jsonify({"match": match.to_dict()})


@matcher_bp.delete("/<int:match_id>")
@require_user
def delete_match(user: User, match_id: int):
    if is_demo_user(user):
        return demo_blocked_response("delete sample comparisons")
    match = JobMatchResult.query.filter_by(id=match_id, user_id=user.id).first()
    if not match:
        return jsonify({"error": "Comparison report not found."}), 404
    db.session.delete(match)
    db.session.commit()
    return jsonify({"message": "Comparison report deleted."})

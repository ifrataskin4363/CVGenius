import os
from flask import Blueprint, current_app, jsonify, request, send_file
from app.ai.llm_client import DailyLimitExceededError, LLMError
from app.ai.service import analyze_resume
from app.extensions import db, limiter
from app.middleware.auth import demo_blocked_response, is_demo_user, require_user
from app.models import CareerRecommendation, Resume, ResumeAnalysis, User
from app.services.document_parser import (
    DocumentExtractionError,
    extract_text_from_file,
    parse_resume_entities,
)
from app.services.report_pdf import generate_analysis_report_pdf
from app.utils.security import (
    log_activity,
    safe_delete_upload,
    sanitize_original_filename,
    sanitize_text,
    save_private_upload,
    validate_uploaded_file,
)

resumes_bp = Blueprint("resumes", __name__, url_prefix="/api/resumes")


@resumes_bp.get("")
@require_user
def list_resumes(user: User):
    items = (
        Resume.query.filter_by(user_id=user.id)
        .order_by(Resume.updated_at.desc())
        .all()
    )
    return jsonify({"resumes": [r.to_dict() for r in items]})


@resumes_bp.post("/upload")
@require_user
@limiter.limit("30 per hour")
def upload_resume(user: User):
    if is_demo_user(user):
        return demo_blocked_response("upload files")
    if "file" not in request.files:
        return jsonify({"error": "No file part found in request. Please select a PDF or DOCX resume."}), 400

    file_storage = request.files["file"]
    max_bytes = int(current_app.config.get("MAX_CONTENT_LENGTH", 5 * 1024 * 1024))
    is_valid, err_msg, ext = validate_uploaded_file(file_storage, max_bytes)
    if not is_valid:
        return jsonify({"error": err_msg}), 400

    original_name = sanitize_original_filename(file_storage.filename)
    custom_title = sanitize_text(request.form.get("title", ""), 180)
    default_title = os.path.splitext(original_name)[0].replace("_", " ").replace("-", " ").strip() or "Untitled Resume"
    title = custom_title or default_title

    upload_folder = current_app.config["UPLOAD_FOLDER"]
    stored_name, full_path = save_private_upload(file_storage, upload_folder, ext)
    file_size = os.path.getsize(full_path)

    # Extract readable text immediately; reject scanned/empty/corrupted docs cleanly
    try:
        extracted_text = extract_text_from_file(full_path, ext)
    except DocumentExtractionError as exc:
        safe_delete_upload(upload_folder, stored_name)
        return jsonify({"error": str(exc)}), 422

    parsed_data = parse_resume_entities(extracted_text)

    resume = Resume(
        user_id=user.id,
        title=title,
        original_filename=original_name,
        stored_filename=stored_name,
        file_type=ext,
        file_size=file_size,
        extracted_text=extracted_text,
        parsed_data=parsed_data,
        extraction_status="completed",
    )
    db.session.add(resume)
    log_activity(db, user.id, "upload", "Uploaded resume", f"{title} ({ext.upper()})")
    db.session.commit()

    return jsonify({"message": "Resume uploaded and text extracted successfully.", "resume": resume.to_dict(include_text=True)}), 201


@resumes_bp.get("/<int:resume_id>")
@require_user
def get_resume(user: User, resume_id: int):
    resume = Resume.query.filter_by(id=resume_id, user_id=user.id).first()
    if not resume:
        return jsonify({"error": "Resume not found."}), 404
    return jsonify({"resume": resume.to_dict(include_text=True)})


@resumes_bp.patch("/<int:resume_id>")
@require_user
def rename_resume(user: User, resume_id: int):
    if is_demo_user(user):
        return demo_blocked_response("rename sample resumes")
    resume = Resume.query.filter_by(id=resume_id, user_id=user.id).first()
    if not resume:
        return jsonify({"error": "Resume not found."}), 404

    data = request.get_json(silent=True) or {}
    new_title = sanitize_text(data.get("title", ""), 180)
    if not new_title:
        return jsonify({"error": "Please provide a non-empty resume title."}), 400

    resume.title = new_title
    log_activity(db, user.id, "edit", "Renamed resume", f"Updated title to {new_title}")
    db.session.commit()
    return jsonify({"message": "Resume renamed.", "resume": resume.to_dict()})


@resumes_bp.delete("/<int:resume_id>")
@require_user
def delete_resume(user: User, resume_id: int):
    if is_demo_user(user):
        return demo_blocked_response("delete sample resumes")
    resume = Resume.query.filter_by(id=resume_id, user_id=user.id).first()
    if not resume:
        return jsonify({"error": "Resume not found."}), 404

    upload_folder = current_app.config["UPLOAD_FOLDER"]
    stored_filename = resume.stored_filename
    title = resume.title

    db.session.delete(resume)
    log_activity(db, user.id, "delete", "Deleted resume", f"Removed {title} and its reports")
    db.session.commit()

    safe_delete_upload(upload_folder, stored_filename)
    return jsonify({"message": "Resume and associated analyses permanently deleted."})


@resumes_bp.post("/<int:resume_id>/analyze")
@require_user
@limiter.limit("30 per hour")
def run_analysis(user: User, resume_id: int):
    if is_demo_user(user):
        return demo_blocked_response("overwrite sample analyses")
    resume = Resume.query.filter_by(id=resume_id, user_id=user.id).first()
    if not resume:
        return jsonify({"error": "Resume not found."}), 404

    if not resume.extracted_text or len(resume.extracted_text.strip()) < 20:
        return jsonify({"error": "Resume has no extractable text to analyze."}), 422

    try:
        result, ai_mode, model_name = analyze_resume(
            user, resume.extracted_text, resume.parsed_data or {}
        )
    except DailyLimitExceededError as exc:
        return jsonify({"error": str(exc)}), 429
    except LLMError as exc:
        return jsonify({"error": str(exc)}), 502

    analysis = ResumeAnalysis(
        user_id=user.id,
        resume_id=resume.id,
        overall_score=result["overall_score"],
        section_scores=result["section_scores"],
        score_breakdown=result["score_breakdown"],
        summary_assessment=result["summary_assessment"],
        strengths=result["strengths"],
        weaknesses=result["weaknesses"],
        missing_info=result["missing_info"],
        suggestions=result["suggestions"],
        keywords=result["keywords"],
        next_steps=result["next_steps"],
        ai_mode=ai_mode,
        ai_model=model_name,
        status="completed",
    )
    db.session.add(analysis)
    resume.latest_score = result["overall_score"]

    # Refresh career recommendations tied to this resume
    CareerRecommendation.query.filter_by(user_id=user.id, resume_id=resume.id).delete()
    for rec in result.get("career_recommendations") or []:
        if rec.get("title") and rec.get("description"):
            db.session.add(
                CareerRecommendation(
                    user_id=user.id,
                    resume_id=resume.id,
                    category=str(rec.get("category", "skill"))[:40],
                    title=str(rec["title"])[:180],
                    description=str(rec["description"]),
                    priority=str(rec.get("priority", "medium"))[:20],
                )
            )

    log_activity(
        db,
        user.id,
        "analysis",
        "Completed resume analysis",
        f"{resume.title} scored {result['overall_score']}/100",
    )
    db.session.commit()

    return jsonify({"message": "Analysis completed.", "analysis": analysis.to_dict()}), 201


@resumes_bp.get("/analyses")
@require_user
def list_all_analyses(user: User):
    items = (
        ResumeAnalysis.query.filter_by(user_id=user.id)
        .order_by(ResumeAnalysis.created_at.desc())
        .all()
    )
    return jsonify({"analyses": [a.to_dict() for a in items]})


@resumes_bp.get("/analyses/<int:analysis_id>")
@require_user
def get_analysis(user: User, analysis_id: int):
    analysis = ResumeAnalysis.query.filter_by(id=analysis_id, user_id=user.id).first()
    if not analysis:
        return jsonify({"error": "Analysis report not found."}), 404
    return jsonify({"analysis": analysis.to_dict()})


@resumes_bp.get("/analyses/<int:analysis_id>/export-pdf")
@require_user
def export_analysis_pdf(user: User, analysis_id: int):
    analysis = ResumeAnalysis.query.filter_by(id=analysis_id, user_id=user.id).first()
    if not analysis:
        return jsonify({"error": "Analysis report not found."}), 404
    data = analysis.to_dict()
    pdf_buf = generate_analysis_report_pdf(data)
    safe_title = "".join(c if c.isalnum() or c in ("-", "_") else "_" for c in (data.get("resume_title") or "Resume")).strip("_") or "Resume"
    if not is_demo_user(user):
        log_activity(db, user.id, "export", "Downloaded analysis report", f"{data.get('resume_title', 'Resume')} PDF report")
        db.session.commit()
    return send_file(
        pdf_buf,
        mimetype="application/pdf",
        as_attachment=True,
        download_name=f"CVGenius_Report_{safe_title}.pdf",
    )


@resumes_bp.delete("/analyses/<int:analysis_id>")
@require_user
def delete_analysis(user: User, analysis_id: int):
    if is_demo_user(user):
        return demo_blocked_response("delete sample analysis reports")
    analysis = ResumeAnalysis.query.filter_by(id=analysis_id, user_id=user.id).first()
    if not analysis:
        return jsonify({"error": "Analysis report not found."}), 404

    resume = analysis.resume
    db.session.delete(analysis)
    db.session.flush()
    if resume:
        latest = (
            ResumeAnalysis.query.filter_by(resume_id=resume.id, user_id=user.id)
            .order_by(ResumeAnalysis.created_at.desc())
            .first()
        )
        resume.latest_score = latest.overall_score if latest else None
    db.session.commit()
    return jsonify({"message": "Analysis report deleted."})

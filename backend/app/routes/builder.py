from flask import Blueprint, jsonify, request, send_file
from app.extensions import db
from app.middleware.auth import demo_blocked_response, is_demo_user, require_user
from app.models import SavedResume, User
from app.services.pdf_generator import DEFAULT_ORDER, generate_resume_pdf
from app.utils.security import log_activity, sanitize_text

builder_bp = Blueprint("builder", __name__, url_prefix="/api/builder")

ALLOWED_TEMPLATES = {"modern", "executive", "minimal"}


@builder_bp.get("/resumes")
@require_user
def list_saved_resumes(user: User):
    items = (
        SavedResume.query.filter_by(user_id=user.id)
        .order_by(SavedResume.updated_at.desc())
        .all()
    )
    return jsonify({"saved_resumes": [r.to_dict() for r in items]})


@builder_bp.post("/resumes")
@require_user
def create_saved_resume(user: User):
    if is_demo_user(user):
        return demo_blocked_response("save new drafts")
    data = request.get_json(silent=True) or {}
    title = sanitize_text(data.get("title", ""), 180) or "Untitled Resume"
    template = data.get("template", "modern")
    if template not in ALLOWED_TEMPLATES:
        template = "modern"
    section_order = data.get("section_order") or DEFAULT_ORDER
    content = data.get("content") or {}

    item = SavedResume(
        user_id=user.id,
        title=title,
        template=template,
        section_order=section_order,
        content=content,
    )
    db.session.add(item)
    log_activity(db, user.id, "builder", "Created resume draft", title)
    db.session.commit()
    return jsonify({"message": "Resume draft saved.", "saved_resume": item.to_dict()}), 201


@builder_bp.get("/resumes/<int:draft_id>")
@require_user
def get_saved_resume(user: User, draft_id: int):
    item = SavedResume.query.filter_by(id=draft_id, user_id=user.id).first()
    if not item:
        return jsonify({"error": "Saved resume not found."}), 404
    return jsonify({"saved_resume": item.to_dict()})


@builder_bp.put("/resumes/<int:draft_id>")
@require_user
def update_saved_resume(user: User, draft_id: int):
    if is_demo_user(user):
        return demo_blocked_response("modify sample drafts")
    item = SavedResume.query.filter_by(id=draft_id, user_id=user.id).first()
    if not item:
        return jsonify({"error": "Saved resume not found."}), 404

    data = request.get_json(silent=True) or {}
    if "title" in data:
        item.title = sanitize_text(data["title"], 180) or item.title
    if "template" in data and data["template"] in ALLOWED_TEMPLATES:
        item.template = data["template"]
    if "section_order" in data and isinstance(data["section_order"], list):
        item.section_order = data["section_order"]
    if "content" in data and isinstance(data["content"], dict):
        item.content = data["content"]

    db.session.commit()
    return jsonify({"message": "Resume saved.", "saved_resume": item.to_dict()})


@builder_bp.delete("/resumes/<int:draft_id>")
@require_user
def delete_saved_resume(user: User, draft_id: int):
    if is_demo_user(user):
        return demo_blocked_response("delete sample drafts")
    item = SavedResume.query.filter_by(id=draft_id, user_id=user.id).first()
    if not item:
        return jsonify({"error": "Saved resume not found."}), 404
    db.session.delete(item)
    db.session.commit()
    return jsonify({"message": "Saved resume deleted."})


@builder_bp.post("/export-pdf")
@require_user
def export_pdf(user: User):
    data = request.get_json(silent=True) or {}
    template = data.get("template", "modern")
    if template not in ALLOWED_TEMPLATES:
        template = "modern"
    section_order = data.get("section_order") or DEFAULT_ORDER
    content = data.get("content") or {}
    title = sanitize_text(data.get("title", ""), 80) or "CVGenius_Resume"
    safe_name = "".join(c if c.isalnum() or c in ("-", "_") else "_" for c in title).strip("_") or "CVGenius_Resume"

    pdf_buffer = generate_resume_pdf(content, template=template, section_order=section_order)
    if not is_demo_user(user):
        log_activity(db, user.id, "export", "Exported PDF resume", f"{title} ({template})")
        db.session.commit()

    return send_file(
        pdf_buffer,
        mimetype="application/pdf",
        as_attachment=True,
        download_name=f"{safe_name}.pdf",
    )

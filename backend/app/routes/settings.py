from flask import Blueprint, current_app, jsonify, request
from app.extensions import db
from app.middleware.auth import demo_blocked_response, is_demo_user, require_user
from app.models import Resume, User, UserSettings
from app.utils.security import log_activity, safe_delete_upload, sanitize_text

settings_bp = Blueprint("settings", __name__, url_prefix="/api/settings")


@settings_bp.get("")
@require_user
def get_settings(user: User):
    settings = user.settings
    if not settings:
        settings = UserSettings(user_id=user.id)
        db.session.add(settings)
        db.session.commit()
    return jsonify({"user": user.to_dict(), "settings": settings.to_dict()})


@settings_bp.put("")
@require_user
def update_settings(user: User):
    if is_demo_user(user):
        return demo_blocked_response("update demo account settings")
    data = request.get_json(silent=True) or {}
    settings = user.settings
    if not settings:
        settings = UserSettings(user_id=user.id)
        db.session.add(settings)

    if "full_name" in data:
        name = sanitize_text(data.get("full_name", ""), 120)
        if len(name) < 2:
            return jsonify({"error": "Full name must be at least 2 characters."}), 400
        user.full_name = name

    if "headline" in data:
        user.headline = sanitize_text(data.get("headline", ""), 160)

    for bool_field in (
        "email_notifications",
        "analysis_alerts",
        "career_tips",
        "allow_ai_context",
    ):
        if bool_field in data:
            setattr(settings, bool_field, bool(data[bool_field]))

    if "default_template" in data and data["default_template"] in ("modern", "executive", "minimal"):
        settings.default_template = data["default_template"]

    log_activity(db, user.id, "settings", "Updated settings", "Account preferences saved.")
    db.session.commit()
    return jsonify(
        {
            "message": "Settings updated successfully.",
            "user": user.to_dict(),
            "settings": settings.to_dict(),
        }
    )


@settings_bp.delete("/account")
@require_user
def delete_account(user: User):
    if is_demo_user(user):
        return demo_blocked_response("delete the shared Demo Account")
    data = request.get_json(silent=True) or {}
    confirmation = (data.get("confirmation") or "").strip().upper()
    if confirmation != "DELETE":
        return jsonify({"error": 'Please type "DELETE" to confirm permanent account deletion.'}), 400

    upload_folder = current_app.config["UPLOAD_FOLDER"]
    stored_files = [r.stored_filename for r in Resume.query.filter_by(user_id=user.id).all()]

    db.session.delete(user)
    db.session.commit()

    for fname in stored_files:
        safe_delete_upload(upload_folder, fname)

    return jsonify({"message": "Your account, resumes, and all associated data have been permanently deleted."})

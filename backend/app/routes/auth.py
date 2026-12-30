import logging
import secrets
from datetime import datetime, timedelta, timezone
from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from werkzeug.security import check_password_hash, generate_password_hash
from app.extensions import db, limiter
from app.middleware.auth import demo_blocked_response, is_demo_user, require_user
from app.models import PasswordResetToken, User, UserSettings
from app.services.demo_seed import DEMO_EMAIL, get_or_create_demo_user
from app.utils.security import (
    hash_token,
    is_valid_email,
    log_activity,
    normalize_email,
    sanitize_text,
    validate_password,
)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")
logger = logging.getLogger(__name__)


def _get_json_dict() -> dict:
    payload = request.get_json(silent=True)
    return payload if isinstance(payload, dict) else {}


def _safe_verify_password(stored_hash, plain_password: str) -> bool:
    if not stored_hash or not isinstance(stored_hash, str) or not isinstance(plain_password, str):
        return False
    try:
        return check_password_hash(stored_hash, plain_password)
    except (ValueError, TypeError):
        return False


@auth_bp.post("/register")
@limiter.limit("20 per hour")
def register():
    data = _get_json_dict()
    full_name = sanitize_text(data.get("full_name", ""), 120)
    raw_email = normalize_email(data.get("email", ""))
    password = data.get("password", "")
    confirm_password = data.get("confirm_password", "")

    if not full_name or len(full_name) < 2:
        return jsonify({"error": "Please enter your full name (at least 2 characters)."}), 400

    valid_email, email_or_err = is_valid_email(raw_email)
    if not valid_email:
        return jsonify({"error": "Please enter a valid email address."}), 400

    valid_pw, pw_err = validate_password(password)
    if not valid_pw:
        return jsonify({"error": pw_err}), 400

    if not isinstance(confirm_password, str):
        confirm_password = ""
    if confirm_password and password != confirm_password:
        return jsonify({"error": "Passwords do not match."}), 400

    try:
        if User.query.filter_by(email=email_or_err).first():
            return jsonify({"error": "An account with this email already exists. Please log in instead."}), 409

        user = User(
            full_name=full_name,
            email=email_or_err,
            password_hash=generate_password_hash(password),
        )
        db.session.add(user)
        db.session.flush()

        settings = UserSettings(user_id=user.id)
        db.session.add(settings)
        log_activity(db, user.id, "account", "Welcome to CVGenius", "Your account was created.")
        db.session.commit()

        token = create_access_token(identity=str(user.id))
        return (
            jsonify(
                {
                    "message": "Account created successfully.",
                    "access_token": token,
                    "user": user.to_dict(),
                    "settings": settings.to_dict(),
                }
            ),
            201,
        )
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "An account with this email already exists. Please log in instead."}), 409
    except SQLAlchemyError as exc:
        db.session.rollback()
        logger.exception("Database error during registration: %s", type(exc).__name__)
        return jsonify({"error": "Database error while creating your account. Please try again."}), 500
    except Exception as exc:
        db.session.rollback()
        logger.exception("Unexpected error during registration: %s", type(exc).__name__)
        return jsonify({"error": "Unable to complete registration right now. Please try again."}), 500


@auth_bp.post("/demo")
@limiter.limit("30 per hour")
def demo_login():
    """Issue a restricted, short-lived session for the dedicated Demo Account."""
    try:
        user = get_or_create_demo_user()
        settings = user.settings or UserSettings(user_id=user.id)
        if not user.settings:
            db.session.add(settings)
            db.session.commit()

        token = create_access_token(
            identity=str(user.id),
            expires_delta=timedelta(hours=2),
            additional_claims={"is_demo": True, "role": "demo"},
        )
        return jsonify(
            {
                "message": "Signed in to CVGenius Demo Account.",
                "access_token": token,
                "user": user.to_dict(),
                "settings": settings.to_dict(),
                "is_demo": True,
                "expires_in_hours": 2,
            }
        )
    except SQLAlchemyError as exc:
        db.session.rollback()
        logger.exception("Database error during demo login: %s", type(exc).__name__)
        return jsonify({"error": "Unable to start demo session right now. Please try again."}), 500
    except Exception as exc:
        db.session.rollback()
        logger.exception("Unexpected error during demo login: %s", type(exc).__name__)
        return jsonify({"error": "Unable to start demo session right now. Please try again."}), 500


@auth_bp.post("/login")
@limiter.limit("30 per hour")
def login():
    data = _get_json_dict()
    email = normalize_email(data.get("email", ""))
    password = data.get("password", "")

    if not email or not isinstance(password, str) or not password:
        return jsonify({"error": "Email and password are required."}), 400

    if email == DEMO_EMAIL:
        return jsonify({"error": 'Please use the "Try Demo Account" button to explore the demo profile.'}), 403

    try:
        user = User.query.filter_by(email=email).first()
        if not user or not _safe_verify_password(user.password_hash, password):
            return jsonify({"error": "Invalid email or password."}), 401

        settings = user.settings
        if not settings:
            settings = UserSettings(user_id=user.id)
            db.session.add(settings)
            db.session.commit()

        token = create_access_token(identity=str(user.id))
        return jsonify(
            {
                "message": "Logged in successfully.",
                "access_token": token,
                "user": user.to_dict(),
                "settings": settings.to_dict(),
            }
        )
    except SQLAlchemyError as exc:
        db.session.rollback()
        logger.exception("Database error during login: %s", type(exc).__name__)
        return jsonify({"error": "Database error while signing in. Please try again."}), 500
    except Exception as exc:
        db.session.rollback()
        logger.exception("Unexpected error during login: %s", type(exc).__name__)
        return jsonify({"error": "Unable to sign in right now. Please try again."}), 500


@auth_bp.get("/me")
@require_user
def me(user: User):
    settings = user.settings
    return jsonify(
        {
            "user": user.to_dict(),
            "settings": settings.to_dict() if settings else {},
        }
    )


@auth_bp.post("/logout")
@require_user
def logout(user: User):
    # Client discards JWT token; server confirms clean sign-out
    return jsonify({"message": "Logged out successfully."})


@auth_bp.post("/forgot-password")
@limiter.limit("10 per hour")
def forgot_password():
    data = _get_json_dict()
    email = normalize_email(data.get("email", ""))
    if not email:
        return jsonify({"error": "Please enter your email address."}), 400
    if email == DEMO_EMAIL:
        return jsonify({"error": "Password reset is disabled for the Demo Account."}), 403

    user = User.query.filter_by(email=email).first()
    dev_reset_token = None
    if user:
        raw_token = secrets.token_urlsafe(24)
        token_record = PasswordResetToken(
            user_id=user.id,
            token_hash=hash_token(raw_token),
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=30),
        )
        db.session.add(token_record)
        db.session.commit()
        # In local development without SMTP configured, return the reset token so the user can test end-to-end.
        # In production with email configured, send this link via SMTP/SendGrid instead of returning it.
        dev_reset_token = raw_token

    response = {
        "message": "If an account exists for that email, a password reset link has been generated (valid for 30 minutes)."
    }
    if dev_reset_token:
        response["dev_note"] = "Local development mode: SMTP email is not configured, so the reset token is returned directly for testing."
        response["reset_token"] = dev_reset_token
    return jsonify(response)


@auth_bp.post("/reset-password")
@limiter.limit("15 per hour")
def reset_password():
    data = _get_json_dict()
    raw_token = data.get("token", "")
    raw_token = raw_token.strip() if isinstance(raw_token, str) else ""
    new_password = data.get("password") or ""
    confirm_password = data.get("confirm_password") or ""

    if not raw_token:
        return jsonify({"error": "Reset token is required."}), 400

    valid_pw, pw_err = validate_password(new_password)
    if not valid_pw:
        return jsonify({"error": pw_err}), 400

    if confirm_password and new_password != confirm_password:
        return jsonify({"error": "Passwords do not match."}), 400

    record = PasswordResetToken.query.filter_by(token_hash=hash_token(raw_token)).first()
    if not record or record.used_at is not None:
        return jsonify({"error": "Invalid or already used password reset token."}), 400

    expires_at = record.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        return jsonify({"error": "This reset token has expired. Please request a new one."}), 400

    user = db.session.get(User, record.user_id)
    if not user:
        return jsonify({"error": "Account not found."}), 404

    user.password_hash = generate_password_hash(new_password)
    record.used_at = datetime.now(timezone.utc)
    log_activity(db, user.id, "security", "Password reset", "Your password was updated via reset link.")
    db.session.commit()

    return jsonify({"message": "Password reset successfully. You can now log in with your new password."})


@auth_bp.post("/change-password")
@require_user
def change_password(user: User):
    if is_demo_user(user):
        return demo_blocked_response("change the account password")
    data = _get_json_dict()
    current_password = data.get("current_password") or ""
    new_password = data.get("new_password") or ""
    confirm_password = data.get("confirm_password") or ""

    if not current_password or not _safe_verify_password(user.password_hash, current_password):
        return jsonify({"error": "Your current password is incorrect."}), 400

    valid_pw, pw_err = validate_password(new_password)
    if not valid_pw:
        return jsonify({"error": pw_err}), 400

    if confirm_password and new_password != confirm_password:
        return jsonify({"error": "New passwords do not match."}), 400

    user.password_hash = generate_password_hash(new_password)
    log_activity(db, user.id, "security", "Password updated", "Account password was changed.")
    db.session.commit()

    return jsonify({"message": "Password changed successfully."})

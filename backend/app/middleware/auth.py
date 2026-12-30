from functools import wraps
from flask import jsonify
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
from app.extensions import db
from app.models import User


def get_current_user() -> User | None:
    identity = get_jwt_identity()
    if not identity:
        return None
    try:
        user_id = int(identity)
    except (TypeError, ValueError):
        return None
    return db.session.get(User, user_id)


def is_demo_user(user: User | None) -> bool:
    return bool(user and getattr(user, "role", "") == "demo")


def demo_blocked_response(action: str = "modify data"):
    return (
        jsonify(
            {
                "error": (
                    f"Demo Account cannot {action}. "
                    "Sign up for a free account to upload, save, and manage your own resumes."
                )
            }
        ),
        403,
    )


def require_user(fn):
    """Ensure request has a valid JWT belonging to an existing user."""

    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        user = get_current_user()
        if not user:
            return jsonify({"error": "Authentication required. Please log in again."}), 401
        return fn(user, *args, **kwargs)

    return wrapper

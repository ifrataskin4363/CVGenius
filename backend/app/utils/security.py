import os
import re
import uuid
import hashlib
from pathlib import Path
from email_validator import validate_email, EmailNotValidError
from werkzeug.utils import secure_filename

ALLOWED_EXTENSIONS = {"pdf", "docx"}

# File signatures (magic bytes) to prevent spoofed file extensions
PDF_MAGIC = b"%PDF-"
ZIP_MAGIC = b"PK\x03\x04"

PASSWORD_MIN_LENGTH = 8


def normalize_email(email) -> str:
    if not isinstance(email, str):
        return ""
    return email.strip().lower()


def is_valid_email(email) -> tuple[bool, str]:
    if not isinstance(email, str) or not email.strip():
        return False, "Email address must be a valid string."
    try:
        info = validate_email(email, check_deliverability=False)
        return True, info.normalized.lower()
    except EmailNotValidError as exc:
        return False, str(exc)


def validate_password(password) -> tuple[bool, str]:
    if not isinstance(password, str) or len(password) < PASSWORD_MIN_LENGTH:
        return False, f"Password must be at least {PASSWORD_MIN_LENGTH} characters long."
    if not re.search(r"[A-Za-z]", password):
        return False, "Password must contain at least one letter."
    if not re.search(r"\d", password):
        return False, "Password must contain at least one number."
    return True, ""


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def get_file_extension(filename: str) -> str:
    if "." not in (filename or ""):
        return ""
    return filename.rsplit(".", 1)[1].lower().strip()


def sanitize_original_filename(filename: str) -> str:
    cleaned = secure_filename(filename or "resume.pdf")
    if not cleaned:
        cleaned = "resume.pdf"
    return cleaned[:200]


def validate_uploaded_file(file_storage, max_bytes: int) -> tuple[bool, str, str]:
    """Validate uploaded resume file extension, size, and magic bytes.
    Returns (is_valid, error_message, file_ext).
    """
    if not file_storage or not file_storage.filename:
        return False, "Please select a PDF or DOCX file to upload.", ""

    ext = get_file_extension(file_storage.filename)
    if ext not in ALLOWED_EXTENSIONS:
        return False, "Unsupported file format. Only PDF and DOCX resumes are allowed.", ""

    # Read header + check total length safely
    stream = file_storage.stream
    stream.seek(0, os.SEEK_END)
    size = stream.tell()
    stream.seek(0)

    if size == 0:
        return False, "The uploaded file is empty.", ""
    if size > max_bytes:
        mb = max_bytes // (1024 * 1024)
        return False, f"File exceeds the maximum allowed size of {mb} MB.", ""

    header = stream.read(8)
    stream.seek(0)

    if ext == "pdf" and not header.startswith(PDF_MAGIC):
        return False, "The file does not appear to be a valid PDF document.", ""
    if ext == "docx" and not header.startswith(ZIP_MAGIC):
        return False, "The file does not appear to be a valid DOCX document.", ""

    return True, "", ext


def save_private_upload(file_storage, upload_folder: str, ext: str) -> tuple[str, str]:
    """Save file under a random UUID filename inside private upload_folder."""
    os.makedirs(upload_folder, exist_ok=True)
    stored_name = f"{uuid.uuid4().hex}.{ext}"
    full_path = os.path.join(upload_folder, stored_name)
    file_storage.save(full_path)
    return stored_name, full_path


def safe_delete_upload(upload_folder: str, stored_filename: str) -> None:
    """Safely remove an uploaded file ensuring no path traversal."""
    if not stored_filename:
        return
    base = Path(upload_folder).resolve()
    target = (base / os.path.basename(stored_filename)).resolve()
    if base in target.parents and target.is_file():
        try:
            target.unlink()
        except OSError:
            pass


def sanitize_text(value: str, max_len: int = 5000) -> str:
    if not isinstance(value, str):
        return ""
    return value.strip()[:max_len]


def log_activity(db, user_id: int, action_type: str, title: str, description: str = ""):
    """Record non-sensitive user activity (never stores resume text or secrets)."""
    from app.models import ActivityLog

    entry = ActivityLog(
        user_id=user_id,
        action_type=action_type[:40],
        title=title[:160],
        description=description[:255],
    )
    db.session.add(entry)

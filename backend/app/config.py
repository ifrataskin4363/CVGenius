import os
from datetime import timedelta
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-change-in-production-cvgenius")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "dev-jwt-secret-change-in-production-cvgenius")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(
        hours=int(os.getenv("JWT_ACCESS_TOKEN_EXPIRES_HOURS", "24"))
    )
    JWT_TOKEN_LOCATION = ["headers"]
    JWT_HEADER_NAME = "Authorization"
    JWT_HEADER_TYPE = "Bearer"

    IS_VERCEL = bool(os.getenv("VERCEL"))

    raw_db_url = os.getenv("DATABASE_URL", "").strip()
    if raw_db_url.startswith("postgres://"):
        raw_db_url = raw_db_url.replace("postgres://", "postgresql://", 1)
    if raw_db_url and not (IS_VERCEL and raw_db_url.startswith("sqlite:///") and not raw_db_url.startswith("sqlite:////tmp/")):
        SQLALCHEMY_DATABASE_URI = raw_db_url
    elif IS_VERCEL:
        # Vercel serverless bundle is read-only; /tmp is writable but ephemeral.
        # Configure a persistent PostgreSQL DATABASE_URL in Vercel Environment Variables for production.
        SQLALCHEMY_DATABASE_URI = "sqlite:////tmp/cvgenius.db"
    else:
        SQLALCHEMY_DATABASE_URI = f"sqlite:///{(BASE_DIR / 'cvgenius.db').as_posix()}"
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True}

    raw_upload_folder = os.getenv("UPLOAD_FOLDER", "uploads").strip()
    if IS_VERCEL and not os.path.isabs(raw_upload_folder):
        UPLOAD_FOLDER = str((Path("/tmp") / raw_upload_folder).resolve())
    else:
        UPLOAD_FOLDER = str((BASE_DIR / raw_upload_folder).resolve())
    MAX_CONTENT_LENGTH_MB = int(os.getenv("MAX_CONTENT_LENGTH_MB", "5"))
    MAX_CONTENT_LENGTH = MAX_CONTENT_LENGTH_MB * 1024 * 1024
    ALLOWED_EXTENSIONS = {"pdf", "docx"}

    CORS_ORIGINS = [
        origin.strip().rstrip("/")
        for origin in os.getenv(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ]
    vercel_url = os.getenv("VERCEL_URL", "").strip()
    if vercel_url:
        origin = vercel_url if vercel_url.startswith("http") else f"https://{vercel_url}"
        if origin not in CORS_ORIGINS:
            CORS_ORIGINS.append(origin)
    # Optional regex for Vercel preview URLs (e.g., ^https://cvgenius-.*\.vercel\.app$)
    CORS_ORIGIN_REGEX = os.getenv("CORS_ORIGIN_REGEX", "").strip()

    # AI Provider settings (backend only — never exposed to frontend)
    AI_PROVIDER = os.getenv("AI_PROVIDER", "openai").strip().lower()
    AI_API_KEY = os.getenv("AI_API_KEY", "").strip()
    AI_MODEL = os.getenv("AI_MODEL", "gpt-4o-mini").strip()
    AI_BASE_URL = os.getenv("AI_BASE_URL", "").strip()
    AI_TIMEOUT_SECONDS = int(os.getenv("AI_TIMEOUT_SECONDS", "45"))
    AI_DAILY_LIMIT = int(os.getenv("AI_DAILY_LIMIT", "50"))

    # Rate Limiting
    RATELIMIT_STORAGE_URI = os.getenv("RATELIMIT_STORAGE_URI", "memory://")
    RATELIMIT_HEADERS_ENABLED = True


class TestingConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    RATELIMIT_ENABLED = False
    AI_API_KEY = ""
    AI_DAILY_LIMIT = 1000

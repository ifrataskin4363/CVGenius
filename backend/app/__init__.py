import os
from flask import Flask, jsonify
from app.config import Config
from app.extensions import cors, db, jwt, limiter, migrate


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    # Initialize extensions
    db.init_app(app)
    jwt.init_app(app)
    raw_origins = list(app.config["CORS_ORIGINS"])
    origin_regex = app.config.get("CORS_ORIGIN_REGEX", "")
    if origin_regex:
        import re
        raw_origins.append(re.compile(origin_regex))

    cors.init_app(
        app,
        resources={
            r"/api/*": {
                "origins": raw_origins,
                "methods": ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
                "allow_headers": ["Content-Type", "Authorization"],
                "expose_headers": ["Content-Disposition"],
            }
        },
        supports_credentials=True,
    )
    migrate.init_app(app, db)
    limiter.init_app(app)

    # Security response headers
    @app.after_request
    def add_security_headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response

    # Clean JWT error responses
    @jwt.unauthorized_loader
    def missing_token(_reason):
        return jsonify({"error": "Authentication required. Please log in."}), 401

    @jwt.invalid_token_loader
    def invalid_token(_reason):
        return jsonify({"error": "Invalid session token. Please log in again."}), 401

    @jwt.expired_token_loader
    def expired_token(_jwt_header, _jwt_payload):
        return jsonify({"error": "Your session has expired. Please log in again."}), 401

    # Global HTTP error handlers
    @app.errorhandler(413)
    def file_too_large(_e):
        mb = app.config.get("MAX_CONTENT_LENGTH_MB", 5)
        return jsonify({"error": f"Uploaded file exceeds the {mb} MB limit."}), 413

    @app.errorhandler(429)
    def rate_limited(_e):
        return jsonify({"error": "Too many requests. Please slow down and try again shortly."}), 429

    @app.errorhandler(404)
    def not_found(_e):
        return jsonify({"error": "Requested resource was not found."}), 404

    @app.errorhandler(405)
    def method_not_allowed(_e):
        return jsonify({"error": "HTTP method not allowed for this API endpoint."}), 405

    @app.errorhandler(500)
    def internal_error(_e):
        db.session.rollback()
        return jsonify({"error": "An unexpected server error occurred. Please try again."}), 500

    # Register blueprints
    from app.routes.auth import auth_bp
    from app.routes.dashboard import dashboard_bp
    from app.routes.resumes import resumes_bp
    from app.routes.matcher import matcher_bp
    from app.routes.assistant import assistant_bp
    from app.routes.builder import builder_bp
    from app.routes.settings import settings_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(resumes_bp)
    app.register_blueprint(matcher_bp)
    app.register_blueprint(assistant_bp)
    app.register_blueprint(builder_bp)
    app.register_blueprint(settings_bp)

    @app.get("/api/health")
    def health():
        from app.ai.llm_client import is_live_ai_configured
        return jsonify(
            {
                "status": "ok",
                "app": "CVGenius API",
                "ai_mode": "live" if is_live_ai_configured() else "demo",
                "database": "postgresql" if "postgres" in app.config["SQLALCHEMY_DATABASE_URI"] else "sqlite",
            }
        )

    # Ensure tables exist for local dev / fresh production DB
    with app.app_context():
        from app import models  # noqa: F401
        from sqlalchemy.exc import OperationalError, ProgrammingError
        try:
            db.create_all()
        except (OperationalError, ProgrammingError) as exc:
            # Handle race condition when multiple Gunicorn workers initialize DB simultaneously
            db.session.rollback()
            app.logger.warning("Database init warning (continuing): %s", type(exc).__name__)

    return app

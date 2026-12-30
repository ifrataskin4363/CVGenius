from datetime import datetime, timezone
from app.extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(30), nullable=False, default="user")
    headline = db.Column(db.String(160), nullable=True, default="")
    ai_calls_date = db.Column(db.String(10), nullable=True)  # YYYY-MM-DD
    ai_calls_count = db.Column(db.Integer, nullable=False, default=0)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    settings = db.relationship(
        "UserSettings", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    resumes = db.relationship(
        "Resume", back_populates="user", cascade="all, delete-orphan"
    )
    analyses = db.relationship(
        "ResumeAnalysis", back_populates="user", cascade="all, delete-orphan"
    )
    job_descriptions = db.relationship(
        "JobDescription", back_populates="user", cascade="all, delete-orphan"
    )
    job_matches = db.relationship(
        "JobMatchResult", back_populates="user", cascade="all, delete-orphan"
    )
    recommendations = db.relationship(
        "CareerRecommendation", back_populates="user", cascade="all, delete-orphan"
    )
    chat_messages = db.relationship(
        "CareerChatMessage", back_populates="user", cascade="all, delete-orphan"
    )
    saved_resumes = db.relationship(
        "SavedResume", back_populates="user", cascade="all, delete-orphan"
    )
    activities = db.relationship(
        "ActivityLog", back_populates="user", cascade="all, delete-orphan"
    )
    reset_tokens = db.relationship(
        "PasswordResetToken", back_populates="user", cascade="all, delete-orphan"
    )

    @property
    def initials(self) -> str:
        parts = [p for p in (self.full_name or "").strip().split() if p]
        if not parts:
            return "U"
        if len(parts) == 1:
            return parts[0][:2].upper()
        return (parts[0][0] + parts[-1][0]).upper()

    def to_dict(self):
        return {
            "id": self.id,
            "full_name": self.full_name,
            "email": self.email,
            "role": self.role,
            "headline": self.headline or "",
            "initials": self.initials,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class UserSettings(db.Model):
    __tablename__ = "user_settings"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    email_notifications = db.Column(db.Boolean, nullable=False, default=True)
    analysis_alerts = db.Column(db.Boolean, nullable=False, default=True)
    career_tips = db.Column(db.Boolean, nullable=False, default=True)
    allow_ai_context = db.Column(db.Boolean, nullable=False, default=True)
    default_template = db.Column(db.String(40), nullable=False, default="modern")
    updated_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    user = db.relationship("User", back_populates="settings")

    def to_dict(self):
        return {
            "email_notifications": self.email_notifications,
            "analysis_alerts": self.analysis_alerts,
            "career_tips": self.career_tips,
            "allow_ai_context": self.allow_ai_context,
            "default_template": self.default_template,
        }


class PasswordResetToken(db.Model):
    __tablename__ = "password_reset_tokens"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    token_hash = db.Column(db.String(64), unique=True, nullable=False, index=True)
    expires_at = db.Column(db.DateTime(timezone=True), nullable=False)
    used_at = db.Column(db.DateTime(timezone=True), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    user = db.relationship("User", back_populates="reset_tokens")


class Resume(db.Model):
    __tablename__ = "resumes"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title = db.Column(db.String(200), nullable=False)
    original_filename = db.Column(db.String(255), nullable=False)
    stored_filename = db.Column(db.String(255), nullable=False, unique=True)
    file_type = db.Column(db.String(10), nullable=False)
    file_size = db.Column(db.Integer, nullable=False, default=0)
    extracted_text = db.Column(db.Text, nullable=True, default="")
    parsed_data = db.Column(db.JSON, nullable=True)
    extraction_status = db.Column(db.String(30), nullable=False, default="completed")
    latest_score = db.Column(db.Integer, nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, index=True)
    updated_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    user = db.relationship("User", back_populates="resumes")
    analyses = db.relationship(
        "ResumeAnalysis",
        back_populates="resume",
        cascade="all, delete-orphan",
        order_by="desc(ResumeAnalysis.created_at)",
    )
    job_matches = db.relationship(
        "JobMatchResult", back_populates="resume", cascade="all, delete-orphan"
    )

    def to_dict(self, include_text=False):
        latest_analysis = self.analyses[0] if self.analyses else None
        data = {
            "id": self.id,
            "title": self.title,
            "original_filename": self.original_filename,
            "file_type": self.file_type,
            "file_size": self.file_size,
            "extraction_status": self.extraction_status,
            "latest_score": self.latest_score,
            "latest_analysis_id": latest_analysis.id if latest_analysis else None,
            "analysis_status": latest_analysis.status if latest_analysis else "not_analyzed",
            "parsed_data": self.parsed_data or {},
            "word_count": len((self.extracted_text or "").split()),
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_text:
            data["extracted_text"] = self.extracted_text or ""
        return data


class ResumeAnalysis(db.Model):
    __tablename__ = "resume_analyses"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    resume_id = db.Column(
        db.Integer, db.ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    overall_score = db.Column(db.Integer, nullable=False, default=0)
    section_scores = db.Column(db.JSON, nullable=False, default=dict)
    score_breakdown = db.Column(db.JSON, nullable=False, default=list)
    summary_assessment = db.Column(db.Text, nullable=False, default="")
    strengths = db.Column(db.JSON, nullable=False, default=list)
    weaknesses = db.Column(db.JSON, nullable=False, default=list)
    missing_info = db.Column(db.JSON, nullable=False, default=list)
    suggestions = db.Column(db.JSON, nullable=False, default=list)
    keywords = db.Column(db.JSON, nullable=False, default=list)
    next_steps = db.Column(db.JSON, nullable=False, default=list)
    ai_mode = db.Column(db.String(20), nullable=False, default="demo")  # live | demo
    ai_model = db.Column(db.String(80), nullable=False, default="heuristic-v1")
    status = db.Column(db.String(20), nullable=False, default="completed")
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, index=True)

    user = db.relationship("User", back_populates="analyses")
    resume = db.relationship("Resume", back_populates="analyses")

    def to_dict(self):
        return {
            "id": self.id,
            "resume_id": self.resume_id,
            "resume_title": self.resume.title if self.resume else "",
            "resume_filename": self.resume.original_filename if self.resume else "",
            "overall_score": self.overall_score,
            "section_scores": self.section_scores or {},
            "score_breakdown": self.score_breakdown or [],
            "summary_assessment": self.summary_assessment or "",
            "strengths": self.strengths or [],
            "weaknesses": self.weaknesses or [],
            "missing_info": self.missing_info or [],
            "suggestions": self.suggestions or [],
            "keywords": self.keywords or [],
            "next_steps": self.next_steps or [],
            "ai_mode": self.ai_mode,
            "ai_model": self.ai_model,
            "status": self.status,
            "parsed_data": self.resume.parsed_data if self.resume else {},
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class JobDescription(db.Model):
    __tablename__ = "job_descriptions"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title = db.Column(db.String(200), nullable=False)
    company = db.Column(db.String(160), nullable=True, default="")
    raw_text = db.Column(db.Text, nullable=False)
    extracted_keywords = db.Column(db.JSON, nullable=False, default=list)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    user = db.relationship("User", back_populates="job_descriptions")
    matches = db.relationship(
        "JobMatchResult", back_populates="job_description", cascade="all, delete-orphan"
    )


class JobMatchResult(db.Model):
    __tablename__ = "job_match_results"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    resume_id = db.Column(
        db.Integer, db.ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    job_description_id = db.Column(
        db.Integer,
        db.ForeignKey("job_descriptions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    job_title = db.Column(db.String(200), nullable=False)
    match_percentage = db.Column(db.Integer, nullable=False, default=0)
    overall_verdict = db.Column(db.Text, nullable=False, default="")
    matching_skills = db.Column(db.JSON, nullable=False, default=list)
    missing_skills = db.Column(db.JSON, nullable=False, default=list)
    present_skills = db.Column(db.JSON, nullable=False, default=list)
    required_skills = db.Column(db.JSON, nullable=False, default=list)
    relevant_projects = db.Column(db.JSON, nullable=False, default=list)
    relevant_experience = db.Column(db.JSON, nullable=False, default=list)
    important_keywords = db.Column(db.JSON, nullable=False, default=list)
    suggestions = db.Column(db.JSON, nullable=False, default=list)
    ai_mode = db.Column(db.String(20), nullable=False, default="demo")
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, index=True)

    user = db.relationship("User", back_populates="job_matches")
    resume = db.relationship("Resume", back_populates="job_matches")
    job_description = db.relationship("JobDescription", back_populates="matches")

    def to_dict(self):
        return {
            "id": self.id,
            "resume_id": self.resume_id,
            "resume_title": self.resume.title if self.resume else "",
            "job_description_id": self.job_description_id,
            "job_title": self.job_title,
            "company": self.job_description.company if self.job_description else "",
            "match_percentage": self.match_percentage,
            "overall_verdict": self.overall_verdict,
            "matching_skills": self.matching_skills or [],
            "missing_skills": self.missing_skills or [],
            "present_skills": self.present_skills or [],
            "required_skills": self.required_skills or [],
            "relevant_projects": self.relevant_projects or [],
            "relevant_experience": self.relevant_experience or [],
            "important_keywords": self.important_keywords or [],
            "suggestions": self.suggestions or [],
            "ai_mode": self.ai_mode,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class CareerRecommendation(db.Model):
    __tablename__ = "career_recommendations"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    resume_id = db.Column(
        db.Integer, db.ForeignKey("resumes.id", ondelete="SET NULL"), nullable=True
    )
    category = db.Column(db.String(50), nullable=False, default="skill")
    title = db.Column(db.String(180), nullable=False)
    description = db.Column(db.Text, nullable=False)
    priority = db.Column(db.String(20), nullable=False, default="medium")
    is_dismissed = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    user = db.relationship("User", back_populates="recommendations")

    def to_dict(self):
        return {
            "id": self.id,
            "resume_id": self.resume_id,
            "category": self.category,
            "title": self.title,
            "description": self.description,
            "priority": self.priority,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class CareerChatMessage(db.Model):
    __tablename__ = "career_chat_messages"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    resume_id = db.Column(
        db.Integer, db.ForeignKey("resumes.id", ondelete="SET NULL"), nullable=True
    )
    role = db.Column(db.String(20), nullable=False)  # user | assistant
    content = db.Column(db.Text, nullable=False)
    ai_mode = db.Column(db.String(20), nullable=False, default="demo")
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, index=True)

    user = db.relationship("User", back_populates="chat_messages")

    def to_dict(self):
        return {
            "id": self.id,
            "resume_id": self.resume_id,
            "role": self.role,
            "content": self.content,
            "ai_mode": self.ai_mode,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class SavedResume(db.Model):
    __tablename__ = "saved_resumes"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title = db.Column(db.String(200), nullable=False, default="Untitled Resume")
    template = db.Column(db.String(40), nullable=False, default="modern")
    section_order = db.Column(db.JSON, nullable=False, default=list)
    content = db.Column(db.JSON, nullable=False, default=dict)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    user = db.relationship("User", back_populates="saved_resumes")

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "template": self.template,
            "section_order": self.section_order or [],
            "content": self.content or {},
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class ActivityLog(db.Model):
    __tablename__ = "activity_logs"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    action_type = db.Column(db.String(40), nullable=False)
    title = db.Column(db.String(160), nullable=False)
    description = db.Column(db.String(255), nullable=False, default="")
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, index=True)

    user = db.relationship("User", back_populates="activities")

    def to_dict(self):
        return {
            "id": self.id,
            "action_type": self.action_type,
            "title": self.title,
            "description": self.description,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }

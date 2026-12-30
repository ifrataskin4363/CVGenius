from flask import Blueprint, jsonify
from app.ai.llm_client import is_live_ai_configured
from app.middleware.auth import require_user
from app.models import (
    ActivityLog,
    CareerRecommendation,
    JobMatchResult,
    Resume,
    ResumeAnalysis,
    User,
)

dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api/dashboard")

# Transparent career path templates matched strictly against user's REAL extracted skills.
# Clearly labelled as AI/heuristic career guidance — NOT live job vacancies.
ROLE_TEMPLATES = [
    {
        "title": "Full-Stack Web Developer",
        "description": "Build end-to-end web interfaces, REST APIs, and database-backed applications.",
        "core_skills": ["React", "JavaScript", "Python", "Flask", "SQL", "PostgreSQL", "Git", "REST API", "HTML", "CSS", "Node.js", "TypeScript"],
        "next_steps": [
            "Ship one deployed app with auth, relational DB, and clean README.",
            "Compare your resume against a real target job posting in Job Matching.",
        ],
    },
    {
        "title": "Frontend Developer",
        "description": "Craft responsive, accessible, interactive user interfaces using modern frameworks.",
        "core_skills": ["React", "JavaScript", "TypeScript", "HTML", "HTML5", "CSS", "CSS3", "Tailwind CSS", "Next.js", "Git", "Figma", "Redux"],
        "next_steps": [
            "Showcase responsive desktop & mobile screenshots on GitHub.",
            "Add accessibility and performance notes to project bullets.",
        ],
    },
    {
        "title": "Backend / API Engineer",
        "description": "Design scalable server APIs, authentication layers, and data persistence pipelines.",
        "core_skills": ["Python", "Flask", "Django", "FastAPI", "SQL", "PostgreSQL", "MySQL", "MongoDB", "Docker", "REST API", "Git", "Linux"],
        "next_steps": [
            "Write automated pytest suites and API documentation.",
            "Containerize one backend service with Docker for deployment readiness.",
        ],
    },
    {
        "title": "Data Analyst / AI Engineer",
        "description": "Analyze datasets, engineer features, and integrate LLM/ML capabilities responsibly.",
        "core_skills": ["Python", "SQL", "Pandas", "NumPy", "Scikit-learn", "Machine Learning", "Data Analysis", "Power BI", "Tableau", "Excel", "LLM"],
        "next_steps": [
            "Document a notebook or dashboard with clear business takeaways.",
            "Highlight real data size, metrics, and evaluation methods used.",
        ],
    },
]


def _build_role_recommendations(parsed_data: dict) -> list[dict]:
    """Compute honest role alignment strictly from extracted resume skills."""
    raw_skills = (parsed_data or {}).get("technical_skills") or []
    if not raw_skills:
        return []
    user_skills_lower = {s.lower() for s in raw_skills}
    results = []
    for tpl in ROLE_TEMPLATES:
        matching = [s for s in tpl["core_skills"] if s.lower() in user_skills_lower]
        missing = [s for s in tpl["core_skills"] if s.lower() not in user_skills_lower]
        # Avoid duplicate HTML/HTML5 or CSS/CSS3 counting skew
        pct = min(100, int(round((len(matching) / max(1, min(len(tpl["core_skills"]), 8))) * 100)))
        if matching:
            results.append(
                {
                    "title": tpl["title"],
                    "description": tpl["description"],
                    "matching_skills": matching[:6],
                    "missing_skills": missing[:5],
                    "match_percentage": pct,
                    "next_steps": tpl["next_steps"],
                    "source": "ai_guidance",
                }
            )
    results.sort(key=lambda x: -x["match_percentage"])
    return results[:3]


@dashboard_bp.get("/overview")
@require_user
def overview(user: User):
    total_resumes = Resume.query.filter_by(user_id=user.id).count()
    total_analyses = ResumeAnalysis.query.filter_by(user_id=user.id).count()

    recent_two = (
        ResumeAnalysis.query.filter_by(user_id=user.id)
        .order_by(ResumeAnalysis.created_at.desc())
        .limit(2)
        .all()
    )
    latest_analysis = recent_two[0] if len(recent_two) >= 1 else None
    previous_analysis = recent_two[1] if len(recent_two) >= 2 else None
    score_delta = (
        (latest_analysis.overall_score - previous_analysis.overall_score)
        if latest_analysis and previous_analysis
        else None
    )

    matches = (
        JobMatchResult.query.filter_by(user_id=user.id)
        .order_by(JobMatchResult.created_at.desc())
        .all()
    )
    avg_match = (
        round(sum(m.match_percentage for m in matches) / len(matches))
        if matches
        else None
    )
    latest_match_missing = (matches[0].missing_skills or []) if matches else []

    trend_records = (
        ResumeAnalysis.query.filter_by(user_id=user.id)
        .order_by(ResumeAnalysis.created_at.asc())
        .limit(12)
        .all()
    )
    score_trend = [
        {
            "id": a.id,
            "date": a.created_at.strftime("%b %d") if a.created_at else "",
            "label": (a.resume.title[:16] if a.resume else f"Report #{a.id}"),
            "score": a.overall_score,
        }
        for a in trend_records
    ]

    recent_activity = (
        ActivityLog.query.filter_by(user_id=user.id)
        .order_by(ActivityLog.created_at.desc())
        .limit(8)
        .all()
    )

    recommendations = (
        CareerRecommendation.query.filter_by(user_id=user.id, is_dismissed=False)
        .order_by(CareerRecommendation.created_at.desc())
        .limit(6)
        .all()
    )

    skill_suggestions = [r.to_dict() for r in recommendations if r.category in ("skill", "resume")][:4]
    career_insights = [r.to_dict() for r in recommendations if r.category in ("career", "project")][:4]
    if not skill_suggestions and recommendations:
        skill_suggestions = [r.to_dict() for r in recommendations[:3]]

    latest_dict = latest_analysis.to_dict() if latest_analysis else None
    role_recommendations = (
        _build_role_recommendations(latest_dict.get("parsed_data") or {})
        if latest_dict
        else []
    )

    recent_analyses = (
        ResumeAnalysis.query.filter_by(user_id=user.id)
        .order_by(ResumeAnalysis.created_at.desc())
        .limit(6)
        .all()
    )

    return jsonify(
        {
            "ai_mode": "live" if is_live_ai_configured() else "demo",
            "stats": {
                "total_resumes": total_resumes,
                "completed_analyses": total_analyses,
                "latest_score": latest_analysis.overall_score if latest_analysis else None,
                "previous_score": previous_analysis.overall_score if previous_analysis else None,
                "score_delta": score_delta,
                "average_match_score": avg_match,
                "total_job_matches": len(matches),
            },
            "is_new_user": total_resumes == 0,
            "score_trend": score_trend,
            "latest_analysis": latest_dict,
            "latest_match_missing_skills": latest_match_missing,
            "recent_activity": [a.to_dict() for a in recent_activity],
            "skill_suggestions": skill_suggestions,
            "career_insights": career_insights,
            "role_recommendations": role_recommendations,
            "recent_matches": [m.to_dict() for m in matches[:3]],
            "recent_analyses": [a.to_dict() for a in recent_analyses],
        }
    )

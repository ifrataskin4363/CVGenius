"""Idempotent sample data seeder for the isolated CVGenius Demo Account.
All sample records belong strictly to demo@cvgenius.com (role='demo')
and are clearly labelled as sample/demonstration data.
Never reads, exposes, or modifies any real user's data.

Seeded figures (v2):
- Total Resumes: 5
- Total Analyses: 8 (score progression: 58 -> 62 -> 66 -> 70 -> 73 -> 76 -> 79 -> 84)
- Latest Resume Score: 84/100 (Previous: 79/100, +5 pts)
- Average Job Match: 78% (3 matches: 74%, 78%, 82%)
"""

import secrets
from datetime import datetime, timedelta, timezone
from sqlalchemy.exc import IntegrityError
from werkzeug.security import generate_password_hash
from app.extensions import db
from app.models import (
    ActivityLog,
    CareerChatMessage,
    CareerRecommendation,
    JobDescription,
    JobMatchResult,
    Resume,
    ResumeAnalysis,
    SavedResume,
    User,
    UserSettings,
)

DEMO_EMAIL = "demo@cvgenius.com"
DEMO_NAME = "Alex Johnson"
DEMO_HEADLINE = "Computer Science Graduate • Demo Sample Profile"
EXPECTED_RESUME_COUNT = 5
EXPECTED_ANALYSIS_COUNT = 8


def get_or_create_demo_user() -> User:
    """Return the dedicated demo user, seeding/upgrading ONLY demo sample data."""
    user = User.query.filter_by(email=DEMO_EMAIL).first()
    if not user:
        user = User(
            full_name=DEMO_NAME,
            email=DEMO_EMAIL,
            password_hash=generate_password_hash(secrets.token_urlsafe(32)),
            role="demo",
            headline=DEMO_HEADLINE,
        )
        db.session.add(user)
        try:
            db.session.flush()
            db.session.add(
                UserSettings(
                    user_id=user.id,
                    email_notifications=False,
                    analysis_alerts=True,
                    career_tips=True,
                    allow_ai_context=True,
                    default_template="modern",
                )
            )
            db.session.commit()
        except IntegrityError:
            db.session.rollback()
            user = User.query.filter_by(email=DEMO_EMAIL).first()
            if not user:
                raise

    if user.role != "demo":
        user.role = "demo"
        db.session.commit()

    r_count = Resume.query.filter_by(user_id=user.id).count()
    a_count = ResumeAnalysis.query.filter_by(user_id=user.id).count()
    if r_count != EXPECTED_RESUME_COUNT or a_count != EXPECTED_ANALYSIS_COUNT:
        _reset_demo_records_only(user.id)
        _seed_demo_workspace(user)

    return user


def _reset_demo_records_only(demo_user_id: int) -> None:
    """Clear only the demo user's own sample rows before reseeding v2."""
    CareerChatMessage.query.filter_by(user_id=demo_user_id).delete()
    CareerRecommendation.query.filter_by(user_id=demo_user_id).delete()
    JobMatchResult.query.filter_by(user_id=demo_user_id).delete()
    JobDescription.query.filter_by(user_id=demo_user_id).delete()
    ResumeAnalysis.query.filter_by(user_id=demo_user_id).delete()
    SavedResume.query.filter_by(user_id=demo_user_id).delete()
    ActivityLog.query.filter_by(user_id=demo_user_id).delete()
    Resume.query.filter_by(user_id=demo_user_id).delete()
    db.session.commit()


def _seed_demo_workspace(user: User) -> None:
    now = datetime.now(timezone.utc)

    parsed_fullstack = {
        "name": "Alex Johnson",
        "email": "demo@cvgenius.com",
        "phone": "+1 555-0148",
        "links": ["github.com/alex-demo", "linkedin.com/in/alex-demo"],
        "summary": "Computer Science graduate focused on full-stack web development using Python, Flask, React, and PostgreSQL.",
        "education": ["B.S. in Computer Science — Demo State University (2022–2026), GPA 3.7/4.0"],
        "technical_skills": ["Python", "JavaScript", "React", "Flask", "SQL", "PostgreSQL", "HTML", "CSS", "Tailwind CSS", "Git", "REST API"],
        "soft_skills": ["Communication", "Teamwork", "Problem Solving", "Time Management"],
        "projects": [
            "TaskFlow SaaS Tracker — Built a responsive task manager with React, Flask, JWT auth, and PostgreSQL supporting 150+ sample items.",
            "BudgetLens Analytics — Created a personal expense dashboard with interactive charts and CSV imports.",
        ],
        "experience": [
            "Software Engineering Intern — Northstar Labs (Summer 2025): Developed 8 REST API endpoints and improved query speed by 25%.",
        ],
        "internships": ["Web Development Intern — Campus Tech Hub (2024): Built responsive event pages used by 400+ students."],
        "certifications": ["Meta Front-End Developer Certificate (Sample)"],
        "achievements": ["Finalist — Regional University Hackathon 2025 (Sample)"],
        "detected_sections": ["summary", "education", "skills", "projects", "experience", "internships", "certifications", "achievements"],
    }

    resume_specs = [
        ("[Sample] Initial Student Draft", "alex_initial_draft_sample.docx", "docx", 54200, 58, 35, {"name": "Alex Johnson", "email": "demo@cvgenius.com", "technical_skills": ["Python", "HTML"], "soft_skills": [], "detected_sections": ["education", "skills"]}),
        ("[Sample] Internship Resume v1", "alex_internship_v1_sample.pdf", "pdf", 98400, 66, 26, {"name": "Alex Johnson", "email": "demo@cvgenius.com", "technical_skills": ["Python", "HTML", "CSS", "SQL", "Git"], "soft_skills": ["Teamwork"], "detected_sections": ["education", "skills", "projects"]}),
        ("[Sample] Backend Developer Focus", "alex_backend_focus_sample.pdf", "pdf", 118500, 73, 18, {"name": "Alex Johnson", "email": "demo@cvgenius.com", "technical_skills": ["Python", "Flask", "SQL", "PostgreSQL", "REST API", "Git"], "soft_skills": ["Problem Solving"], "detected_sections": ["summary", "education", "skills", "projects", "experience"]}),
        ("[Sample] Frontend Intern Tailored", "alex_frontend_tailored_sample.docx", "docx", 129600, 79, 9, {"name": "Alex Johnson", "email": "demo@cvgenius.com", "technical_skills": ["JavaScript", "React", "HTML", "CSS", "Tailwind CSS", "Git"], "soft_skills": ["Communication", "Teamwork"], "detected_sections": ["summary", "education", "skills", "projects", "internships"]}),
        ("[Sample] Full-Stack Master Resume", "alex_fullstack_master_sample.pdf", "pdf", 148200, 84, 2, parsed_fullstack),
    ]

    resumes = []
    for idx, (title, fname, ftype, fsize, score, days_ago, pdata) in enumerate(resume_specs, start=1):
        r = Resume(
            user_id=user.id,
            title=title,
            original_filename=fname,
            stored_filename=f"demo_v2_{user.id}_{idx}.{ftype}",
            file_type=ftype,
            file_size=fsize,
            extracted_text=(
                f"Alex Johnson — {title}\n"
                f"demo@cvgenius.com | +1 555-0148 | github.com/alex-demo\n"
                f"Technical Skills: {', '.join(pdata.get('technical_skills', []))}\n"
                "(Sample demonstration resume data for CVGenius Demo Account)"
            ),
            parsed_data=pdata,
            extraction_status="completed",
            latest_score=score,
            created_at=now - timedelta(days=days_ago + 1),
            updated_at=now - timedelta(days=days_ago),
        )
        resumes.append(r)
    db.session.add_all(resumes)
    db.session.flush()

    # 8 chronological analyses showing realistic improvement: 58 -> 62 -> 66 -> 70 -> 73 -> 76 -> 79 -> 84
    analysis_timeline = [
        (resumes[0], 58, 34, "Initial student draft (Sample): basic layout present, missing summary, projects, and links."),
        (resumes[0], 62, 30, "Added project bullet points (Sample): readability improved, still needs measurable results."),
        (resumes[1], 66, 25, "Internship v1 (Sample): added SQL and Git skills with clearer section headers."),
        (resumes[1], 70, 21, "Internship v1 revision (Sample): stronger action verbs improved clarity score."),
        (resumes[2], 73, 17, "Backend-focused resume (Sample): solid Flask & PostgreSQL stack, add metrics to bullets."),
        (resumes[2], 76, 12, "Backend revision (Sample): added REST API count and database query speed improvement."),
        (resumes[3], 79, 8, "Frontend-tailored version (Sample): strong React & Tailwind CSS presentation."),
        (resumes[4], 84, 2, "Sample Master Full-Stack Resume (84/100, +5 pts vs. previous). Complete contact links, strong Python/Flask/React projects, and quantified internship impact."),
    ]

    for idx, (res_obj, sc, days_ago, summary_txt) in enumerate(analysis_timeline):
        is_latest = idx == len(analysis_timeline) - 1
        sec_scores = (
            {
                "contact_and_structure": 92,
                "professional_summary": 85,
                "technical_skills": 88,
                "soft_skills": 80,
                "education": 88,
                "projects": 86,
                "experience": 82,
                "achievements": 74,
                "clarity_and_impact": 78,
                "formatting_readability": 89,
            }
            if is_latest
            else {
                "contact_and_structure": max(40, sc - 2),
                "professional_summary": max(35, sc - 6),
                "technical_skills": min(92, sc + 4),
                "soft_skills": max(40, sc - 4),
                "education": min(92, sc + 10),
                "projects": sc,
                "experience": max(35, sc - 5),
                "achievements": max(35, sc - 10),
                "clarity_and_impact": max(38, sc - 2),
                "formatting_readability": min(92, sc + 6),
            }
        )
        breakdown = [
            {"criterion": "Technical Skills", "weight": 16, "score": sec_scores["technical_skills"], "reason": "Modern full-stack coverage detected in sample resume."},
            {"criterion": "Experience & Internships", "weight": 14, "score": sec_scores["experience"], "reason": "Quantified API & performance improvements present."},
            {"criterion": "Projects", "weight": 12, "score": sec_scores["projects"], "reason": "Practical portfolio projects clearly structured."},
            {"criterion": "Contact & Structure", "weight": 10, "score": sec_scores["contact_and_structure"], "reason": "Email, phone, GitHub, and LinkedIn clearly extractable."},
            {"criterion": "Education", "weight": 10, "score": sec_scores["education"], "reason": "Degree, institution, dates, and GPA formatted cleanly."},
            {"criterion": "Clarity & Measurable Impact", "weight": 10, "score": sec_scores["clarity_and_impact"], "reason": "Uses strong verbs; add one more metric for 90+."},
            {"criterion": "Professional Summary", "weight": 8, "score": sec_scores["professional_summary"], "reason": "Focused 2-line opening targeting full-stack roles."},
            {"criterion": "Length & Readability", "weight": 8, "score": sec_scores["formatting_readability"], "reason": "Clean balanced one-page layout."},
            {"criterion": "Soft Skills", "weight": 6, "score": sec_scores["soft_skills"], "reason": "Teamwork & communication keywords included."},
            {"criterion": "Achievements & Certifications", "weight": 6, "score": sec_scores["achievements"], "reason": "Hackathon finalist and certificate included."},
        ]
        db.session.add(
            ResumeAnalysis(
                user_id=user.id,
                resume_id=res_obj.id,
                overall_score=sc,
                section_scores=sec_scores,
                score_breakdown=breakdown,
                summary_assessment=summary_txt + " (Clearly labelled Demo Sample Data.)",
                strengths=[
                    "Complete contact header with GitHub and LinkedIn links.",
                    "Strong mix of Python, Flask, React, SQL, and PostgreSQL.",
                    "Quantified internship impact (8 REST API endpoints, 25% faster queries).",
                ],
                weaknesses=[
                    "Missing containerization/testing keywords (Docker, pytest).",
                    "Second project could include one measurable outcome metric.",
                ],
                missing_info=["Live deployment URL for TaskFlow SaaS Tracker."] if is_latest else ["Add LinkedIn URL and quantified bullet outcomes."],
                suggestions=[
                    {"section": "Technical Skills", "priority": "medium", "issue": "No DevOps or automated testing tools listed.", "recommendation": "Add Docker or pytest after practicing on a project."},
                    {"section": "Projects", "priority": "high", "issue": "BudgetLens Analytics lacks numeric impact.", "recommendation": "Include chart count, dataset size, or load-speed gains."},
                ],
                keywords=["Docker", "TypeScript", "CI/CD", "Unit Testing", "Pytest"],
                next_steps=[
                    "Compare your resume in Job Matching against a target description.",
                    "Customize the Modern template inside Resume Builder and export PDF.",
                    "Sign up for a free account to upload and analyze your own resume.",
                ],
                ai_mode="demo",
                ai_model="cvgenius-sample-demo",
                status="completed",
                created_at=now - timedelta(days=days_ago),
            )
        )

    # 3 Job Matches averaging EXACTLY (74 + 78 + 82) / 3 = 78%
    jd_specs = [
        ("[Sample] Software Engineer I", "Apex Systems", 74, ["Python", "SQL", "PostgreSQL", "Git", "REST API"], ["Docker", "AWS", "Kubernetes"]),
        ("[Sample] Full-Stack Developer", "Northstar Labs", 78, ["Python", "Flask", "React", "JavaScript", "SQL", "PostgreSQL", "REST API", "Teamwork"], ["Docker", "TypeScript"]),
        ("[Sample] Frontend Developer Intern", "CloudPixel Studio", 82, ["React", "JavaScript", "HTML", "CSS", "Tailwind CSS", "Git", "Communication"], ["Figma", "TypeScript"]),
    ]
    for i, (jtitle, comp, pct, matching, missing) in enumerate(jd_specs):
        jd = JobDescription(
            user_id=user.id,
            title=jtitle,
            company=comp,
            raw_text=f"Sample job description for {jtitle} at {comp}. Required skills: {', '.join(matching + missing)}.",
            extracted_keywords=[m.lower() for m in missing],
            created_at=now - timedelta(days=3 - i),
        )
        db.session.add(jd)
        db.session.flush()
        db.session.add(
            JobMatchResult(
                user_id=user.id,
                resume_id=resumes[4].id,
                job_description_id=jd.id,
                job_title=jtitle,
                match_percentage=pct,
                overall_verdict=f"Sample comparison showing {pct}% skill alignment with {jtitle} at {comp}.",
                matching_skills=matching,
                missing_skills=missing,
                present_skills=parsed_fullstack["technical_skills"],
                required_skills=matching + missing,
                relevant_projects=["TaskFlow SaaS Tracker — React, Flask, JWT auth, and PostgreSQL."],
                relevant_experience=["Software Engineering Intern — Northstar Labs (25% faster SQL queries)."],
                important_keywords=[m.lower() for m in missing],
                suggestions=[f"Review missing skill(s): {', '.join(missing)}. Only add ones you genuinely know."],
                ai_mode="demo",
                created_at=now - timedelta(days=3 - i),
            )
        )

    db.session.add_all([
        CareerRecommendation(user_id=user.id, resume_id=resumes[4].id, category="skill", title="Learn Docker fundamentals", description="Sample tip: Containerize your Flask + React app to strengthen full-stack deployment readiness.", priority="high"),
        CareerRecommendation(user_id=user.id, resume_id=resumes[4].id, category="resume", title="Quantify project outcomes", description="Sample tip: Add verifiable numbers such as response time, record count, or user adoption.", priority="high"),
        CareerRecommendation(user_id=user.id, resume_id=resumes[4].id, category="project", title="Ship a tested API demo", description="Sample tip: Pair a REST API with pytest automated tests and clear GitHub README.", priority="medium"),
        CareerRecommendation(user_id=user.id, resume_id=resumes[4].id, category="career", title="Tailor each application", description="Sample tip: Reorder summary skills to mirror each target job description honestly.", priority="medium"),
    ])

    db.session.add(
        SavedResume(
            user_id=user.id,
            title="[Sample] Alex Johnson — Modern Template",
            template="modern",
            section_order=["summary", "education", "skills", "experience", "internships", "projects", "certifications", "achievements"],
            content={
                "personal": {
                    "full_name": "Alex Johnson",
                    "headline": "Full-Stack Software Engineer (Sample)",
                    "email": "demo@cvgenius.com",
                    "phone": "+1 555-0148",
                    "location": "Austin, TX (Sample)",
                    "linkedin": "linkedin.com/in/alex-demo",
                    "github": "github.com/alex-demo",
                    "website": "",
                },
                "summary": "Computer Science graduate focused on building clean, responsive full-stack web applications using Python, Flask, React, and PostgreSQL.",
                "education": [{"degree": "B.S. in Computer Science", "institution": "Demo State University", "start_date": "2022", "end_date": "2026", "gpa": "3.7/4.0", "location": "Austin, TX"}],
                "skills": {"technical": "Python, JavaScript, React, Flask, SQL, PostgreSQL, HTML, CSS, Tailwind CSS", "tools": "Git, GitHub, Postman, VS Code", "soft": "Communication, Teamwork, Problem Solving"},
                "experience": [{"role": "Software Engineering Intern", "company": "Northstar Labs (Sample)", "start_date": "May 2025", "end_date": "Aug 2025", "description": "Built 8 REST API endpoints in Flask with SQLAlchemy ORM.\nOptimized SQL queries reducing report load time by 25%."}],
                "internships": [{"role": "Web Development Intern", "company": "Campus Tech Hub (Sample)", "start_date": "Jan 2024", "end_date": "May 2024", "description": "Maintained responsive event pages supporting 400+ students."}],
                "projects": [{"name": "TaskFlow SaaS Tracker", "technologies": "React, Flask, PostgreSQL", "link": "github.com/alex-demo/taskflow", "description": "Implemented JWT authentication and responsive Kanban board.\nAdded real-time filtering across 150+ sample tasks."}],
                "certifications": [{"name": "Meta Front-End Developer (Sample)", "issuer": "Coursera", "date": "2025"}],
                "achievements": ["Finalist — Regional University Hackathon 2025 (Sample)"],
            },
        )
    )

    db.session.add_all([
        CareerChatMessage(user_id=user.id, resume_id=resumes[4].id, role="user", content="How can I improve my sample resume score from 84 to 90+?", ai_mode="demo"),
        CareerChatMessage(
            user_id=user.id,
            resume_id=resumes[4].id,
            role="assistant",
            content="### Path from 84 to 90+ (Demo Sample)\n\n- **Quantify BudgetLens Analytics:** add real record counts or speed gains.\n- **Build hands-on DevOps practice:** Dockerize your Flask backend so you can authentically list Docker.\n- **Add automated tests:** a concise pytest suite signals production readiness.\n\n*(Sample demo conversation — create a free account to analyze your own resume!)*",
            ai_mode="demo",
        ),
    ])

    db.session.add_all([
        ActivityLog(user_id=user.id, action_type="upload", title="Uploaded master resume", description="alex_fullstack_master_sample.pdf (Sample)", created_at=now - timedelta(days=3)),
        ActivityLog(user_id=user.id, action_type="analysis", title="Completed resume analysis", description="Master resume scored 84/100 (+5 pts • Sample)", created_at=now - timedelta(days=2)),
        ActivityLog(user_id=user.id, action_type="match", title="Matched Software Engineer I", description="Apex Systems • 74% match (Sample)", created_at=now - timedelta(days=3)),
        ActivityLog(user_id=user.id, action_type="match", title="Matched Full-Stack Developer", description="Northstar Labs • 78% match (Sample)", created_at=now - timedelta(days=2)),
        ActivityLog(user_id=user.id, action_type="match", title="Matched Frontend Intern", description="CloudPixel Studio • 82% match (Sample)", created_at=now - timedelta(days=1)),
        ActivityLog(user_id=user.id, action_type="builder", title="Saved Modern resume draft", description="Alex Johnson — Modern Template (Sample)", created_at=now - timedelta(hours=10)),
    ])

    db.session.commit()

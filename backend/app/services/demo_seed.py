"""Idempotent sample data seeder for the isolated CVGenius Demo Account.
All sample records belong strictly to demo@cvgenius.com (role='demo')
and are clearly labelled as sample/demonstration data.
Never reads, exposes, or modifies any real user's data.
"""

import secrets
from datetime import datetime, timedelta, timezone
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


def get_or_create_demo_user() -> User:
    """Return the dedicated demo user, seeding realistic sample data once."""
    user = User.query.filter_by(email=DEMO_EMAIL).first()
    if not user:
        # Random unguessable password hash — demo login only works via POST /api/auth/demo
        user = User(
            full_name=DEMO_NAME,
            email=DEMO_EMAIL,
            password_hash=generate_password_hash(secrets.token_urlsafe(32)),
            role="demo",
            headline=DEMO_HEADLINE,
        )
        db.session.add(user)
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

    # Ensure role stays restricted to 'demo' and sample data exists
    if user.role != "demo":
        user.role = "demo"
        db.session.commit()

    if Resume.query.filter_by(user_id=user.id).count() == 0:
        _seed_demo_workspace(user)

    return user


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

    resume_1 = Resume(
        user_id=user.id,
        title="[Sample] Alex Johnson — Full-Stack Resume",
        original_filename="alex_johnson_fullstack_sample.pdf",
        stored_filename=f"demo_sample_{user.id}_1.pdf",
        file_type="pdf",
        file_size=148200,
        extracted_text=(
            "Alex Johnson\ndemo@cvgenius.com | +1 555-0148 | github.com/alex-demo\n\n"
            "Professional Summary\n"
            "Computer Science graduate focused on full-stack web development using Python, Flask, React, and PostgreSQL.\n\n"
            "Technical Skills\nPython, JavaScript, React, Flask, SQL, PostgreSQL, HTML, CSS, Tailwind CSS, Git, REST API\n\n"
            "Projects\n"
            "TaskFlow SaaS Tracker — Built a responsive task manager with React, Flask, JWT auth, and PostgreSQL.\n"
            "BudgetLens Analytics — Created a personal expense dashboard with interactive charts and CSV imports.\n\n"
            "Experience\n"
            "Software Engineering Intern — Northstar Labs (Summer 2025): Developed 8 REST API endpoints and improved query speed by 25%.\n\n"
            "Education\nB.S. in Computer Science — Demo State University (2022–2026), GPA 3.7/4.0\n"
            "(Sample demonstration resume data)"
        ),
        parsed_data=parsed_fullstack,
        extraction_status="completed",
        latest_score=84,
        created_at=now - timedelta(days=9),
        updated_at=now - timedelta(days=2),
    )

    resume_2 = Resume(
        user_id=user.id,
        title="[Sample] Alex Johnson — First Draft",
        original_filename="alex_johnson_draft_sample.docx",
        stored_filename=f"demo_sample_{user.id}_2.docx",
        file_type="docx",
        file_size=64800,
        extracted_text=(
            "Alex Johnson\ndemo@cvgenius.com\n"
            "Education\nB.S. Computer Science (2022–2026)\n"
            "Skills\nPython, HTML, CSS, SQL\n"
            "Projects\nStudent Notes App built with Python and SQLite.\n"
            "(Sample demonstration draft)"
        ),
        parsed_data={
            "name": "Alex Johnson",
            "email": "demo@cvgenius.com",
            "phone": "",
            "links": [],
            "technical_skills": ["Python", "HTML", "CSS", "SQL"],
            "soft_skills": [],
            "detected_sections": ["education", "skills", "projects"],
        },
        extraction_status="completed",
        latest_score=71,
        created_at=now - timedelta(days=14),
        updated_at=now - timedelta(days=10),
    )
    db.session.add_all([resume_1, resume_2])
    db.session.flush()

    prev_analysis = ResumeAnalysis(
        user_id=user.id,
        resume_id=resume_2.id,
        overall_score=71,
        section_scores={
            "contact_and_structure": 64,
            "professional_summary": 45,
            "technical_skills": 72,
            "soft_skills": 55,
            "education": 84,
            "projects": 74,
            "experience": 62,
            "achievements": 50,
            "clarity_and_impact": 68,
            "formatting_readability": 82,
        },
        score_breakdown=[
            {"criterion": "Technical Skills", "weight": 16, "score": 72, "reason": "Core languages listed, missing framework depth."},
            {"criterion": "Experience & Internships", "weight": 14, "score": 62, "reason": "Limited measurable outcomes in draft bullets."},
            {"criterion": "Projects", "weight": 12, "score": 74, "reason": "Good academic project presence."},
            {"criterion": "Contact & Structure", "weight": 10, "score": 64, "reason": "Add GitHub/LinkedIn URLs and phone number."},
            {"criterion": "Education", "weight": 10, "score": 84, "reason": "Degree and dates clearly formatted."},
            {"criterion": "Clarity & Measurable Impact", "weight": 10, "score": 68, "reason": "Could strengthen action verbs and metrics."},
            {"criterion": "Professional Summary", "weight": 8, "score": 45, "reason": "Missing concise opening summary."},
            {"criterion": "Length & Readability", "weight": 8, "score": 82, "reason": "Readable concise draft."},
            {"criterion": "Soft Skills", "weight": 6, "score": 55, "reason": "Implicitly suggested; list core collaboration strengths."},
            {"criterion": "Achievements & Certifications", "weight": 6, "score": 50, "reason": "Add hackathon or course highlights."},
        ],
        summary_assessment="Sample earlier draft analysis (71/100). Adding a crisp summary, GitHub link, and quantified outcomes raised the next revision significantly.",
        strengths=["Clean, easy-to-scan education section.", "Readable document structure."],
        weaknesses=["Missing opening summary.", "Limited quantifiable project results."],
        missing_info=["Phone number", "GitHub / LinkedIn links"],
        suggestions=[{"section": "Professional Summary", "priority": "high", "issue": "No summary opening.", "recommendation": "Add a 2–3 line summary targeting your preferred software role."}],
        keywords=["React", "REST API", "Git", "PostgreSQL"],
        next_steps=["Add a professional summary.", "Expand project impact with numbers."],
        ai_mode="demo",
        ai_model="cvgenius-sample-demo",
        status="completed",
        created_at=now - timedelta(days=10),
    )

    latest_analysis = ResumeAnalysis(
        user_id=user.id,
        resume_id=resume_1.id,
        overall_score=84,
        section_scores={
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
        },
        score_breakdown=[
            {"criterion": "Technical Skills", "weight": 16, "score": 88, "reason": "Strong modern full-stack skill coverage (11 detected)."},
            {"criterion": "Experience & Internships", "weight": 14, "score": 82, "reason": "Includes measurable query optimization (+25%) and endpoint count."},
            {"criterion": "Projects", "weight": 12, "score": 86, "reason": "Deployed-ready SaaS and analytics projects clearly explained."},
            {"criterion": "Contact & Structure", "weight": 10, "score": 92, "reason": "Email, phone, GitHub, and LinkedIn clearly extractable."},
            {"criterion": "Education", "weight": 10, "score": 88, "reason": "Degree, university, dates, and GPA present."},
            {"criterion": "Clarity & Measurable Impact", "weight": 10, "score": 78, "reason": "Strong verbs present; a second quantified bullet helps further."},
            {"criterion": "Professional Summary", "weight": 8, "score": 85, "reason": "Focused opening targeting full-stack roles."},
            {"criterion": "Length & Readability", "weight": 8, "score": 89, "reason": "Balanced one-page length and clean section rhythm."},
            {"criterion": "Soft Skills", "weight": 6, "score": 80, "reason": "Balanced collaboration and communication keywords."},
            {"criterion": "Achievements & Certifications", "weight": 6, "score": 74, "reason": "Includes hackathon finalist and certificate."},
        ],
        summary_assessment=(
            "Sample Demonstration Report: Alex Johnson's revised resume scored 84/100 (+13 points vs. first draft). "
            "Clear contact links, full-stack projects, and quantified internship impact form a strong foundation. "
            "Note: This is demonstration sample data — sign up free to analyze your own resume."
        ),
        strengths=[
            "Complete contact header with GitHub and LinkedIn links.",
            "Strong mix of Python, Flask, React, SQL, and PostgreSQL skills.",
            "Quantified internship impact (8 REST API endpoints, 25% faster queries).",
            "Two relevant full-stack & analytics portfolio projects.",
        ],
        weaknesses=[
            "Missing containerization/testing keywords (Docker, pytest) common in production roles.",
            "Could add one measurable outcome metric to BudgetLens Analytics.",
        ],
        missing_info=["Automated testing metrics or deployment link for TaskFlow."],
        suggestions=[
            {"section": "Technical Skills", "priority": "medium", "issue": "No DevOps or testing tools listed.", "recommendation": "Add Docker, GitHub Actions, or pytest once you have hands-on project practice."},
            {"section": "Projects", "priority": "high", "issue": "Second project lacks a concrete result.", "recommendation": "Specify how many transactions/records or chart types BudgetLens processed."},
        ],
        keywords=["Docker", "TypeScript", "CI/CD", "Unit Testing", "Pytest"],
        next_steps=[
            "Compare this sample resume against a target posting in Job Matching.",
            "Explore the pre-filled template inside Resume Builder and export a PDF.",
            "Sign up for a free account to analyze your own PDF or DOCX resume.",
        ],
        ai_mode="demo",
        ai_model="cvgenius-sample-demo",
        status="completed",
        created_at=now - timedelta(days=2),
    )
    db.session.add_all([prev_analysis, latest_analysis])

    jd_1 = JobDescription(
        user_id=user.id,
        title="[Sample] Full-Stack Software Engineer",
        company="Demo Tech Co.",
        raw_text="Looking for a Full-Stack Developer skilled in Python, Flask, React, JavaScript, SQL, PostgreSQL, REST API, Docker, and TypeScript with strong teamwork.",
        extracted_keywords=["docker", "typescript", "deployment"],
        created_at=now - timedelta(days=1),
    )
    jd_2 = JobDescription(
        user_id=user.id,
        title="[Sample] Frontend Developer Intern",
        company="CloudPixel Studio",
        raw_text="Seeking a Frontend Intern proficient in React, JavaScript, HTML, CSS, Tailwind CSS, Git, and Figma with good communication skills.",
        extracted_keywords=["figma", "accessibility"],
        created_at=now - timedelta(hours=18),
    )
    db.session.add_all([jd_1, jd_2])
    db.session.flush()

    db.session.add_all([
        JobMatchResult(
            user_id=user.id,
            resume_id=resume_1.id,
            job_description_id=jd_1.id,
            job_title="[Sample] Full-Stack Software Engineer",
            match_percentage=78,
            overall_verdict="Sample comparison showing strong backend/frontend alignment (8/10 core skills matched), with Docker and TypeScript identified as growth areas.",
            matching_skills=["Python", "Flask", "React", "JavaScript", "SQL", "PostgreSQL", "REST API", "Teamwork"],
            missing_skills=["Docker", "TypeScript"],
            present_skills=parsed_fullstack["technical_skills"],
            required_skills=["Python", "Flask", "React", "JavaScript", "SQL", "PostgreSQL", "REST API", "Docker", "TypeScript", "Teamwork"],
            relevant_projects=["TaskFlow SaaS Tracker — React, Flask, JWT auth, and PostgreSQL."],
            relevant_experience=["Software Engineering Intern — Northstar Labs (8 REST API endpoints, 25% faster queries)."],
            important_keywords=["docker", "typescript", "ci/cd"],
            suggestions=["Consider building a small Dockerized API demo to strengthen cloud readiness.", "Move React, Python, and PostgreSQL near the top of your Skills section."],
            ai_mode="demo",
            created_at=now - timedelta(days=1),
        ),
        JobMatchResult(
            user_id=user.id,
            resume_id=resume_1.id,
            job_description_id=jd_2.id,
            job_title="[Sample] Frontend Developer Intern",
            match_percentage=86,
            overall_verdict="Sample comparison showing very strong alignment for a Frontend Intern role; Figma is the only notable missing tool.",
            matching_skills=["React", "JavaScript", "HTML", "CSS", "Tailwind CSS", "Git", "Communication"],
            missing_skills=["Figma"],
            present_skills=parsed_fullstack["technical_skills"],
            required_skills=["React", "JavaScript", "HTML", "CSS", "Tailwind CSS", "Git", "Figma", "Communication"],
            relevant_projects=["BudgetLens Analytics — interactive charts and responsive UI."],
            relevant_experience=["Web Development Intern — Campus Tech Hub."],
            important_keywords=["figma", "accessibility"],
            suggestions=["Highlight responsive mobile screenshots and component reuse in project bullets."],
            ai_mode="demo",
            created_at=now - timedelta(hours=18),
        ),
    ])

    db.session.add_all([
        CareerRecommendation(
            user_id=user.id,
            resume_id=resume_1.id,
            category="skill",
            title="Learn Docker basics",
            description="Sample tip: Containerizing your Flask + React app is one of the fastest ways to boost full-stack job readiness.",
            priority="high",
        ),
        CareerRecommendation(
            user_id=user.id,
            resume_id=resume_1.id,
            category="resume",
            title="Quantify project outcomes",
            description="Sample tip: Add verifiable numbers such as response time, record volume, or user adoption to project bullets.",
            priority="high",
        ),
        CareerRecommendation(
            user_id=user.id,
            resume_id=resume_1.id,
            category="project",
            title="Deploy a portfolio project",
            description="Sample tip: Ship one end-to-end app on Vercel + Render with a clear README and screenshots.",
            priority="medium",
        ),
        CareerRecommendation(
            user_id=user.id,
            resume_id=resume_1.id,
            category="career",
            title="Tailor resumes per role",
            description="Sample tip: Keep one master resume and align summary keywords honestly for each target job description.",
            priority="medium",
        ),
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
        CareerChatMessage(user_id=user.id, resume_id=resume_1.id, role="user", content="How can I improve my sample resume score from 84 to 90+?", ai_mode="demo"),
        CareerChatMessage(
            user_id=user.id,
            resume_id=resume_1.id,
            role="assistant",
            content="### Path from 84 to 90+ (Demo Sample)\n\n- **Quantify BudgetLens Analytics:** add real record counts or chart speed improvements.\n- **Build hands-on DevOps practice:** Dockerize your Flask backend so you can authentically list Docker.\n- **Add automated tests:** a concise pytest suite proves production engineering habits.\n\n*(Sample demo conversation — sign up free to chat about your own resume!)*",
            ai_mode="demo",
        ),
    ])

    db.session.add_all([
        ActivityLog(user_id=user.id, action_type="upload", title="Uploaded sample draft", description="alex_johnson_draft_sample.docx (Sample)", created_at=now - timedelta(days=14)),
        ActivityLog(user_id=user.id, action_type="analysis", title="Analyzed first draft", description="Scored 71/100 (Sample)", created_at=now - timedelta(days=10)),
        ActivityLog(user_id=user.id, action_type="upload", title="Uploaded revised resume", description="alex_johnson_fullstack_sample.pdf (Sample)", created_at=now - timedelta(days=9)),
        ActivityLog(user_id=user.id, action_type="analysis", title="Completed resume analysis", description="Scored 84/100 (+13 pts • Sample)", created_at=now - timedelta(days=2)),
        ActivityLog(user_id=user.id, action_type="match", title="Matched job description", description="Full-Stack Engineer • 78% (Sample)", created_at=now - timedelta(days=1)),
        ActivityLog(user_id=user.id, action_type="match", title="Matched job description", description="Frontend Intern • 86% (Sample)", created_at=now - timedelta(hours=18)),
    ])

    db.session.commit()

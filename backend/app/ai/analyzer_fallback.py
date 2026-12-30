"""Transparent, honest, text-grounded fallback analyzer used ONLY when no live AI_API_KEY
is configured (clearly labelled as Demo Mode in API responses and UI).
Never invents skills, experience, or fake qualifications.
"""

import re
from app.services.document_parser import TECH_SKILLS_CATALOG, SOFT_SKILLS_CATALOG

ACTION_VERBS = [
    "built", "developed", "created", "designed", "implemented", "launched", "led",
    "managed", "optimized", "improved", "reduced", "increased", "automated",
    "engineered", "architected", "delivered", "deployed", "integrated", "analyzed",
    "collaborated", "mentored", "streamlined", "tested", "resolved", "published",
]

STOPWORDS = {
    "the", "and", "for", "with", "that", "this", "from", "your", "will", "have",
    "are", "you", "our", "who", "what", "about", "into", "more", "than", "also",
    "work", "role", "team", "experience", "strong", "ability", "skills", "years",
    "using", "such", "their", "other", "within", "across", "must", "good", "well",
    "plus", "preferred", "required", "knowledge", "understanding", "including",
    "responsibilities", "requirements", "qualifications", "candidate", "company",
    "opportunity", "position", "seeking", "looking", "help", "build", "make",
}


def _clamp(val: float) -> int:
    return max(0, min(100, int(round(val))))


def fallback_analyze_resume(resume_text: str, parsed_data: dict) -> dict:
    text_lower = (resume_text or "").lower()
    words = (resume_text or "").split()
    word_count = len(words)

    detected = set(parsed_data.get("detected_sections") or [])
    tech_skills = parsed_data.get("technical_skills") or []
    soft_skills = parsed_data.get("soft_skills") or []
    has_email = bool(parsed_data.get("email"))
    has_phone = bool(parsed_data.get("phone"))
    has_links = bool(parsed_data.get("links"))
    summary_text = parsed_data.get("summary") or ""

    # Action verbs & measurable metrics actually present in text
    verbs_found = [v for v in ACTION_VERBS if re.search(rf"\b{v}\b", text_lower)]
    metrics_found = re.findall(r"\b\d+(?:\.\d+)?%|\b\d+\+\s*(?:users|projects|clients|hours|days|teams)?", text_lower)

    # 1. Contact & Structure
    s_contact = 30
    if has_email:
        s_contact += 25
    if has_phone:
        s_contact += 20
    if has_links:
        s_contact += 15
    if len(detected) >= 4:
        s_contact += 10
    s_contact = _clamp(s_contact)

    # 2. Professional Summary
    if "summary" in detected and len(summary_text.split()) >= 18:
        s_summary = 82 if len(summary_text.split()) <= 70 else 72
    elif "summary" in detected:
        s_summary = 55
    else:
        s_summary = 28

    # 3. Technical Skills
    s_tech = _clamp(min(96, 25 + len(tech_skills) * 7)) if tech_skills else 20

    # 4. Soft Skills
    s_soft = _clamp(min(92, 30 + len(soft_skills) * 14)) if soft_skills else 32

    # 5. Education
    edu_lines = len(parsed_data.get("education") or [])
    s_edu = _clamp(min(92, 40 + edu_lines * 14)) if "education" in detected else 25

    # 6. Projects
    proj_lines = len(parsed_data.get("projects") or [])
    s_proj = _clamp(min(94, 38 + proj_lines * 8 + (8 if metrics_found else 0))) if "projects" in detected else 25

    # 7. Experience / Internships
    exp_lines = len(parsed_data.get("experience") or []) + len(parsed_data.get("internships") or [])
    if exp_lines > 0:
        s_exp = _clamp(min(95, 42 + exp_lines * 6 + min(12, len(metrics_found) * 4)))
    else:
        s_exp = 35  # neutral for students who rely on projects

    # 8. Achievements & Certifications
    ach_lines = len(parsed_data.get("achievements") or []) + len(parsed_data.get("certifications") or [])
    s_ach = _clamp(min(90, 45 + ach_lines * 12)) if ach_lines > 0 else 34

    # 9. Clarity & Impact
    s_clarity = _clamp(32 + min(34, len(verbs_found) * 6) + min(28, len(metrics_found) * 9))

    # 10. Formatting & Readability
    if 280 <= word_count <= 900:
        s_format = 85
    elif 150 <= word_count < 280 or 900 < word_count <= 1300:
        s_format = 68
    else:
        s_format = 48
    if len(detected) >= 5:
        s_format = min(94, s_format + 7)

    section_scores = {
        "contact_and_structure": s_contact,
        "professional_summary": s_summary,
        "technical_skills": s_tech,
        "soft_skills": s_soft,
        "education": s_edu,
        "projects": s_proj,
        "experience": s_exp,
        "achievements": s_ach,
        "clarity_and_impact": s_clarity,
        "formatting_readability": s_format,
    }

    weights = [
        ("Contact & Structure", 10, s_contact, "Checks email, phone, profile links, and clear section headers."),
        ("Professional Summary", 8, s_summary, "Evaluates whether a focused 2–4 line summary opens the resume."),
        ("Technical Skills", 16, s_tech, f"Detected {len(tech_skills)} recognizable technical skill(s) in the document."),
        ("Soft Skills", 6, s_soft, f"Detected {len(soft_skills)} soft skill keyword(s) in context."),
        ("Education", 10, s_edu, "Education section is present and readable." if "education" in detected else "No clear Education section heading detected."),
        ("Projects", 12, s_proj, "Projects section detected." if "projects" in detected else "No dedicated Projects section heading detected."),
        ("Experience & Internships", 14, s_exp, f"Found {exp_lines} experience/internship line(s)."),
        ("Achievements & Certifications", 6, s_ach, f"Found {ach_lines} achievement/certification line(s)."),
        ("Clarity & Measurable Impact", 10, s_clarity, f"Found {len(verbs_found)} action verb(s) and {len(metrics_found)} numeric metric(s)."),
        ("Length & Readability", 8, s_format, f"Resume contains {word_count} words (ideal typical range: 280–900 words)."),
    ]

    overall = _clamp(sum(w * sc for _, w, sc, _ in weights) / 100.0)
    score_breakdown = [
        {"criterion": name, "weight": w, "score": sc, "reason": reason}
        for name, w, sc, reason in weights
    ]

    strengths = []
    weaknesses = []
    missing_info = []
    suggestions = []
    next_steps = []
    career_recs = []

    if has_email and has_phone:
        strengths.append("Contact details (email and phone number) are clearly present and extractable.")
    if has_links:
        strengths.append("Includes professional profile link(s) such as GitHub or LinkedIn.")
    if len(tech_skills) >= 5:
        strengths.append(f"Demonstrates a solid mix of technical skills ({', '.join(tech_skills[:6])}).")
    if len(verbs_found) >= 3:
        strengths.append(f"Uses strong action verbs ({', '.join(v.title() for v in verbs_found[:5])}) to describe work.")
    if metrics_found:
        strengths.append("Includes quantifiable numbers/percentages that make accomplishments more credible.")
    if "projects" in detected:
        strengths.append("Highlights hands-on project work under a clearly labeled section.")
    if not strengths:
        strengths.append("Document text is readable and successfully extracted for review.")

    if not has_email:
        missing_info.append("Email address was not detected.")
    if not has_phone:
        missing_info.append("Phone number was not detected.")
    if not has_links:
        missing_info.append("LinkedIn or GitHub profile URL was not detected.")
    if "summary" not in detected:
        missing_info.append("Professional Summary / Objective section.")
        weaknesses.append("Missing a short opening summary that tells recruiters your target role and top strengths.")
        suggestions.append({
            "section": "Professional Summary",
            "priority": "high",
            "issue": "No opening summary section detected.",
            "recommendation": "Add a concise 2–3 line summary mentioning your target role, core skills, and one standout project or outcome.",
        })
    if "projects" not in detected:
        missing_info.append("Dedicated Projects section.")
        weaknesses.append("No clearly labeled Projects section found — projects help students and job seekers prove applied skills.")
        suggestions.append({
            "section": "Projects",
            "priority": "high",
            "issue": "Projects section missing or unlabeled.",
            "recommendation": "Include 2–3 relevant projects with the problem solved, tech stack used, and measurable outcome.",
        })
    if "achievements" not in detected and "certifications" not in detected:
        missing_info.append("Certifications or Achievements section.")
    if len(metrics_found) < 2:
        weaknesses.append("Very few quantifiable results (percentages, counts, latency reductions, or user totals) appear in bullet points.")
        suggestions.append({
            "section": "Experience & Projects",
            "priority": "high",
            "issue": "Impact statements lack measurable numbers.",
            "recommendation": "Rewrite key bullets using: Action Verb + What You Built + Measurable Result (only using real numbers you can defend).",
        })
    if len(tech_skills) < 4:
        weaknesses.append("Limited number of recognizable technical keywords found in the extracted text.")
        suggestions.append({
            "section": "Skills",
            "priority": "medium",
            "issue": "Technical skills list appears sparse.",
            "recommendation": "Group your verified skills clearly by category (Languages, Frameworks, Databases, Tools).",
        })
    if word_count < 220:
        weaknesses.append(f"Resume is quite short ({word_count} words), which may leave out helpful context about your work.")
    elif word_count > 1100:
        weaknesses.append(f"Resume is lengthy ({word_count} words); tightening bullets improves scan readability.")
    if not suggestions:
        suggestions.append({
            "section": "Tailoring",
            "priority": "medium",
            "issue": "General resume polish.",
            "recommendation": "Use the Job Matcher tab to compare this resume against a specific role description and align relevant keywords.",
        })

    # Honest keyword suggestions based on what's missing from common role clusters
    suggested_keywords = []
    if any(k in text_lower for k in ("react", "javascript", "html", "css")) and "typescript" not in text_lower:
        suggested_keywords.append("TypeScript")
    if any(k in text_lower for k in ("python", "flask", "django")) and "rest api" not in text_lower:
        suggested_keywords.append("REST API")
    if "git" not in text_lower:
        suggested_keywords.append("Git")
    if "sql" not in text_lower and not any(k in text_lower for k in ("postgresql", "mysql", "mongodb")):
        suggested_keywords.append("SQL")
    if "docker" not in text_lower:
        suggested_keywords.append("Docker")
    if "testing" not in text_lower and "pytest" not in text_lower and "jest" not in text_lower:
        suggested_keywords.append("Unit Testing")
    if "ci/cd" not in text_lower:
        suggested_keywords.append("CI/CD")
    if "agile" not in text_lower:
        suggested_keywords.append("Agile")

    next_steps = [
        "Fix high-priority gaps listed in the suggestions above using only accurate, verifiable information.",
        "Run your updated resume through the Job Matcher against 1–2 real job descriptions you want to apply for.",
        "Use the Resume Builder to export a clean, consistently formatted PDF once edits are ready.",
    ]

    if len(metrics_found) < 2:
        career_recs.append({
            "category": "resume",
            "title": "Quantify project and role impact",
            "description": "Add honest metrics such as team size, test coverage, page speed, or number of features shipped.",
            "priority": "high",
        })
    if "projects" not in detected or proj_lines < 4:
        career_recs.append({
            "category": "project",
            "title": "Add a portfolio-ready full-stack project",
            "description": "Build and deploy one complete application with authentication, a real database, and a documented GitHub README.",
            "priority": "high",
        })
    if suggested_keywords:
        career_recs.append({
            "category": "skill",
            "title": f"Strengthen skills in {suggested_keywords[0]}",
            "description": f"Consider learning and building a small demo with {', '.join(suggested_keywords[:3])} if relevant to your target roles.",
            "priority": "medium",
        })
    career_recs.append({
        "category": "career",
        "title": "Tailor each application",
        "description": "Keep one master resume and tailor your summary and top project order for each target job title.",
        "priority": "medium",
    })

    summary_assessment = (
        f"Your resume scored {overall}/100 under CVGenius's transparent local evaluation (Demo Mode). "
        f"We detected {len(detected)} major section(s), {len(tech_skills)} technical skill(s), "
        f"and {word_count} total words. "
        + (
            "Strong structure and readable content provide a good foundation — focus on tightening impact metrics and tailoring to specific roles."
            if overall >= 72
            else "You have a solid starting point; adding missing sections, clearer action-oriented bullets, and verifiable results will noticeably strengthen it."
        )
        + " Note: This score is an improvement guide, not a guarantee of ATS pass rates or hiring outcomes."
    )

    return {
        "overall_score": overall,
        "section_scores": section_scores,
        "score_breakdown": score_breakdown,
        "summary_assessment": summary_assessment,
        "strengths": strengths,
        "weaknesses": weaknesses or ["No major structural flaws detected, though role-specific tailoring always helps."],
        "missing_info": missing_info,
        "suggestions": suggestions,
        "keywords": suggested_keywords[:8],
        "next_steps": next_steps,
        "career_recommendations": career_recs,
    }


def fallback_match_job(resume_text: str, parsed_data: dict, job_title: str, job_description: str) -> dict:
    r_lower = (resume_text or "").lower()
    jd_lower = (job_description or "").lower()

    all_catalog = list(dict.fromkeys(TECH_SKILLS_CATALOG + SOFT_SKILLS_CATALOG))
    required_skills = []
    matching_skills = []
    missing_skills = []
    present_skills = list(
        dict.fromkeys((parsed_data.get("technical_skills") or []) + (parsed_data.get("soft_skills") or []))
    )

    for skill in all_catalog:
        pat = rf"(?<![a-z0-9]){re.escape(skill)}(?![a-z0-9])"
        in_jd = bool(re.search(pat, jd_lower))
        if in_jd:
            label = skill.upper() if len(skill) <= 3 and "." not in skill else skill.title()
            if label.lower() in ("sql", "aws", "gcp", "nlp", "llm", "rag", "etl", "jwt"):
                label = label.upper()
            required_skills.append(label)
            if re.search(pat, r_lower):
                matching_skills.append(label)
            else:
                missing_skills.append(label)

    # Deduplicate case-insensitively
    def _dedup(items):
        seen = set()
        out = []
        for x in items:
            k = x.lower()
            if k not in seen:
                seen.add(k)
                out.append(x)
        return out

    required_skills = _dedup(required_skills)
    matching_skills = _dedup(matching_skills)
    missing_skills = _dedup(missing_skills)

    # Also compute general keyword overlap for non-catalog terms
    jd_tokens = [
        t for t in re.findall(r"[a-z][a-z0-9+#.\-]{2,}", jd_lower)
        if t not in STOPWORDS and len(t) >= 3
    ]
    freq: dict[str, int] = {}
    for t in jd_tokens:
        freq[t] = freq.get(t, 0) + 1
    top_jd_keywords = [k for k, _ in sorted(freq.items(), key=lambda kv: -kv[1])[:12]]
    important_keywords = [k for k in top_jd_keywords if k not in r_lower][:8]

    if required_skills:
        skill_ratio = len(matching_skills) / len(required_skills)
        kw_hits = sum(1 for k in top_jd_keywords if k in r_lower)
        kw_ratio = kw_hits / max(1, len(top_jd_keywords))
        match_pct = _clamp((skill_ratio * 0.72 + kw_ratio * 0.28) * 100)
    else:
        kw_hits = sum(1 for k in top_jd_keywords if k in r_lower)
        match_pct = _clamp((kw_hits / max(1, len(top_jd_keywords))) * 100)

    # Find relevant lines in projects / experience sharing keywords with JD
    jd_set = set(top_jd_keywords) | {s.lower() for s in required_skills}

    def _find_relevant(lines: list[str], limit: int = 4) -> list[str]:
        scored = []
        for line in lines:
            ll = line.lower()
            overlap = sum(1 for tok in jd_set if tok in ll)
            if overlap > 0:
                scored.append((overlap, line))
        scored.sort(key=lambda x: -x[0])
        return [ln for _, ln in scored[:limit]]

    relevant_projects = _find_relevant(parsed_data.get("projects") or [])
    relevant_experience = _find_relevant(
        (parsed_data.get("experience") or []) + (parsed_data.get("internships") or [])
    )

    suggestions = []
    if missing_skills:
        suggestions.append(
            f"Review missing skills requested in the posting: {', '.join(missing_skills[:5])}. Only add ones you genuinely know, or plan a small project to build them."
        )
    if matching_skills:
        suggestions.append(
            f"Move your strongest matching skills ({', '.join(matching_skills[:5])}) near the top of your Skills section and opening summary."
        )
    if relevant_projects:
        suggestions.append(
            "Highlight your most relevant project bullets first so reviewers see alignment with this role within seconds."
        )
    else:
        suggestions.append(
            f"Consider adding or expanding a project demonstrating practical skills required for {job_title}."
        )
    suggestions.append(
        "Match phrasing from the job description naturally where it accurately describes your real work — never fabricate qualifications."
    )

    verdict = (
        f"Your resume shows approximately {match_pct}% alignment with '{job_title}' based on transparent keyword and skill comparison (Demo Mode). "
        f"You matched {len(matching_skills)} of {len(required_skills)} identified required skill(s). "
        "This comparison is a preparation guide, not a guarantee of hiring outcomes."
    )

    return {
        "match_percentage": match_pct,
        "overall_verdict": verdict,
        "matching_skills": matching_skills,
        "missing_skills": missing_skills,
        "present_skills": present_skills[:20],
        "required_skills": required_skills,
        "relevant_projects": relevant_projects,
        "relevant_experience": relevant_experience,
        "important_keywords": important_keywords,
        "suggestions": suggestions,
    }


def fallback_career_chat(user_message: str, resume_context: str = "") -> str:
    msg = (user_message or "").lower()
    has_ctx = bool(resume_context.strip())
    ctx_note = (
        "\n\n*(Context: I referenced your latest saved resume analysis where helpful. Note: Running in Demo Mode — configure `AI_API_KEY` in `backend/.env` for full conversational AI responses.)*"
        if has_ctx
        else "\n\n*(Note: Running in Demo Mode — configure `AI_API_KEY` in `backend/.env` for personalized live LLM responses.)*"
    )

    if any(k in msg for k in ("summary", "objective", "headline", "about me")):
        return (
            "### Writing a Strong Professional Summary\n\n"
            "Keep your summary to **2–3 focused lines** using this formula:\n"
            "1. **Who you are** (e.g., *Computer Science final-year student* or *Full-Stack Developer*)\n"
            "2. **Top verified skills** (e.g., *React, Python, Flask, and PostgreSQL*)\n"
            "3. **One proof point** (a shipped project, internship outcome, or area of focus)\n\n"
            "**Example template:**\n"
            "> Aspiring Software Engineer specializing in Python, React, and REST APIs. Built full-stack academic projects featuring JWT authentication and relational databases. Seeking an entry-level role to contribute clean, reliable code."
            + ctx_note
        )
    if any(k in msg for k in ("project", "portfolio", "github")):
        return (
            "### High-Impact Project Ideas for Your Resume\n\n"
            "Recruiters love projects that solve real problems end to end:\n"
            "- **Full-Stack SaaS Tracker**: Auth, CRUD, database relations, filters, deployed demo, and clean README.\n"
            "- **API + Data Dashboard**: Ingest real public data, compute insights, and visualize trends with charts.\n"
            "- **AI-Powered Utility**: Connect an LLM API safely via a backend server with structured output validation.\n\n"
            "**Tip:** Write 2–3 bullet points per project: *What you built*, *Which stack you used*, and *One honest result or feature highlight*."
            + ctx_note
        )
    if any(k in msg for k in ("intern", "fresher", "student", "first job", "entry")):
        return (
            "### Internship & Fresher Preparation Checklist\n\n"
            "1. Keep your resume strictly **1 page** with Education, Skills, Projects, and Internships/Activities.\n"
            "2. Put **GitHub and LinkedIn links** in your header — make sure pinned repos have screenshots and setup steps.\n"
            "3. Tailor your skills order to each job description using our **Job Matcher** tool.\n"
            "4. Practice explaining **every line** on your resume clearly in 60 seconds (problem, approach, trade-offs, outcome)."
            + ctx_note
        )
    if any(k in msg for k in ("roadmap", "learn", "skill", "path")):
        return (
            "### Practical 8-Week Career Skill Roadmap\n\n"
            "- **Weeks 1–2:** Strengthen core language fundamentals + Git workflows + clean SQL queries.\n"
            "- **Weeks 3–4:** Build a REST API backend with authentication, validation, and automated tests.\n"
            "- **Weeks 5–6:** Build a responsive React frontend consuming your API with proper loading and error states.\n"
            "- **Weeks 7–8:** Deploy the project, run your resume through **CVGenius Analyzer**, and tailor for target roles."
            + ctx_note
        )
    if any(k in msg for k in ("bullet", "improve", "rewrite", "score", "resume")):
        extra = ""
        if has_ctx:
            extra = f"\n\n**From your resume context:**\n{resume_context[:350]}"
        return (
            "### How to Upgrade Your Resume Quickly\n\n"
            "- Start every bullet with a **strong action verb** (*Built, Designed, Automated, Optimized, Analyzed*).\n"
            "- Replace vague lines like *\"Worked on backend\"* with specific impact: *\"Built 10+ REST API endpoints in Flask with JWT authentication and SQLAlchemy ORM.\"*\n"
            "- Remove buzzwords without evidence and include only skills you can confidently discuss in an interview.\n"
            "- Check formatting: consistent dates, clear headings, and clean margins."
            + extra
            + ctx_note
        )
    return (
        "I can help you with:\n"
        "- **Resume bullets & summaries** — ask *\"How do I write a strong professional summary?\"*\n"
        "- **Project recommendations** — ask *\"What projects should I build for a full-stack role?\"*\n"
        "- **Internship prep** — ask *\"Give me a fresher internship checklist.\"*\n"
        "- **Learning roadmaps** — ask *\"Create an 8-week skill roadmap.\"*\n\n"
        "Try one of those prompts, or tell me your target job role!"
        + ctx_note
    )


def fallback_improve_content(text: str, section: str = "general") -> dict:
    cleaned = (text or "").strip()
    if not cleaned:
        return {"improved_text": "", "tips": ["Enter some text first so we can polish it."]}
    # Light constructive rewrite without inventing fake facts
    first_word = cleaned.split()[0].lower()
    weak_starts = {
        "worked": "Collaborated on and delivered",
        "did": "Executed",
        "made": "Built",
        "helped": "Supported the team to",
        "responsible": "Owned and managed",
    }
    improved = cleaned
    if first_word in weak_starts:
        rest = cleaned[len(first_word):].lstrip(" onforwith ")
        improved = f"{weak_starts[first_word]} {rest}"
    if not improved.endswith("."):
        improved += "."
    improved = improved[0].upper() + improved[1:]
    return {
        "improved_text": improved,
        "tips": [
            "Open with a strong action verb describing what you personally built or improved.",
            "Add the specific tools/technologies used and a real measurable outcome if available (e.g., [X%], [N users]).",
            f"Keep {section} statements concise (1–2 lines per bullet) for quick scanning.",
        ],
    }

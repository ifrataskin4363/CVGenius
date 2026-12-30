import re
from pathlib import Path
import fitz  # PyMuPDF
from docx import Document

TECH_SKILLS_CATALOG = [
    "python", "javascript", "typescript", "java", "c++", "c#", "c", "go", "golang",
    "rust", "ruby", "php", "swift", "kotlin", "scala", "r", "matlab", "sql",
    "mysql", "postgresql", "postgres", "sqlite", "mongodb", "redis", "oracle",
    "dynamodb", "firebase", "supabase", "react", "react.js", "next.js", "nextjs",
    "vue", "vue.js", "angular", "svelte", "html", "html5", "css", "css3",
    "tailwind", "tailwind css", "bootstrap", "sass", "node.js", "nodejs", "express",
    "flask", "django", "fastapi", "spring boot", "spring", "asp.net", "graphql",
    "rest api", "restful", "grpc", "microservices", "docker", "kubernetes", "aws",
    "azure", "gcp", "google cloud", "terraform", "ansible", "jenkins", "github actions",
    "ci/cd", "git", "github", "gitlab", "linux", "bash", "pandas", "numpy", "scipy",
    "scikit-learn", "tensorflow", "pytorch", "keras", "nlp", "machine learning",
    "deep learning", "computer vision", "data science", "data analysis", "power bi",
    "tableau", "excel", "spark", "hadoop", "airflow", "etl", "figma", "jira",
    "postman", "pytest", "jest", "cypress", "selenium", "junit", "webpack", "vite",
    "redux", "sqlalchemy", "prisma", "oauth", "jwt", "agile", "scrum", "llm",
    "openai", "langchain", "rag", "prompt engineering",
]

SOFT_SKILLS_CATALOG = [
    "communication", "teamwork", "collaboration", "leadership", "problem solving",
    "problem-solving", "critical thinking", "time management", "adaptability",
    "creativity", "presentation", "public speaking", "mentoring", "negotiation",
    "conflict resolution", "project management", "stakeholder management",
    "analytical", "attention to detail", "self-motivated", "initiative",
    "decision making", "decision-making", "empathy", "organization",
]

SECTION_HEADERS = {
    "summary": ["summary", "professional summary", "objective", "career objective", "about me", "profile"],
    "education": ["education", "academic background", "academics", "qualifications"],
    "skills": ["skills", "technical skills", "core competencies", "technologies", "tech stack", "skills & tools"],
    "experience": ["experience", "work experience", "employment", "professional experience", "work history"],
    "internships": ["internships", "internship", "internship experience", "industrial training"],
    "projects": ["projects", "academic projects", "personal projects", "key projects", "selected projects"],
    "certifications": ["certifications", "certificates", "licenses", "courses", "training"],
    "achievements": ["achievements", "awards", "honors", "accomplishments", "publications", "extracurricular"],
}

EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b")
PHONE_RE = re.compile(r"(?:\+?\d{1,3}[\s\-.]?)?(?:\(?\d{2,4}\)?[\s\-.]?)\d{3,4}[\s\-.]?\d{3,4}")
URL_RE = re.compile(r"(?:https?://)?(?:www\.)?(?:linkedin\.com/in/[\w\-]+|github\.com/[\w\-]+)", re.IGNORECASE)


class DocumentExtractionError(Exception):
    """Raised when resume text cannot be extracted reliably."""


def extract_text_from_pdf(file_path: str) -> str:
    try:
        doc = fitz.open(file_path)
    except Exception as exc:
        raise DocumentExtractionError(
            "Unable to open this PDF file. Please ensure it is not corrupted or password-protected."
        ) from exc

    if doc.is_encrypted:
        doc.close()
        raise DocumentExtractionError(
            "This PDF is password-protected. Please upload an unlocked PDF or DOCX file."
        )

    pages_text = []
    for page in doc:
        text = page.get_text("text") or ""
        if text.strip():
            pages_text.append(text)
    page_count = len(doc)
    doc.close()

    combined = "\n".join(pages_text).strip()
    if not combined or len(combined) < 25:
        if page_count > 0:
            raise DocumentExtractionError(
                "No readable text was found in this PDF. It appears to be a scanned or image-only document. "
                "Please upload a text-based PDF or DOCX file so we can analyze it accurately."
            )
        raise DocumentExtractionError("This PDF appears to be empty.")

    return _clean_text(combined)


def extract_text_from_docx(file_path: str) -> str:
    try:
        doc = Document(file_path)
    except Exception as exc:
        raise DocumentExtractionError(
            "Unable to read this DOCX file. Please ensure it is a valid Microsoft Word document."
        ) from exc

    parts = []
    for p in doc.paragraphs:
        if p.text and p.text.strip():
            parts.append(p.text.strip())

    # Also capture content stored inside layout tables
    for table in doc.tables:
        for row in table.rows:
            row_cells = [c.text.strip() for c in row.cells if c.text and c.text.strip()]
            if row_cells:
                # Deduplicate consecutive merged cells
                dedup = []
                for cell in row_cells:
                    if not dedup or dedup[-1] != cell:
                        dedup.append(cell)
                parts.append(" | ".join(dedup))

    combined = "\n".join(parts).strip()
    if not combined or len(combined) < 25:
        raise DocumentExtractionError(
            "No readable text was found in this DOCX file. Please upload a document containing resume text."
        )

    return _clean_text(combined)


def extract_text_from_file(file_path: str, file_type: str) -> str:
    ext = (file_type or Path(file_path).suffix.lstrip(".")).lower()
    if ext == "pdf":
        return extract_text_from_pdf(file_path)
    if ext == "docx":
        return extract_text_from_docx(file_path)
    raise DocumentExtractionError("Unsupported file type. Only PDF and DOCX are supported.")


def _clean_text(text: str) -> str:
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _detect_section(line: str) -> str | None:
    normalized = re.sub(r"[^a-z\s&]", "", line.lower()).strip()
    if not normalized or len(normalized) > 42:
        return None
    for sec_key, aliases in SECTION_HEADERS.items():
        if normalized in aliases:
            return sec_key
    return None


def _split_into_sections(text: str) -> dict[str, list[str]]:
    sections: dict[str, list[str]] = {k: [] for k in SECTION_HEADERS}
    sections["header"] = []
    current = "header"
    for raw_line in text.split("\n"):
        line = raw_line.strip()
        if not line:
            continue
        detected = _detect_section(line)
        if detected:
            current = detected
            continue
        sections[current].append(line)
    return sections


def _extract_skills(text: str, catalog: list[str]) -> list[str]:
    lower = text.lower()
    found = []
    seen = set()
    for skill in catalog:
        # Use word-boundary-safe matching, respecting special chars like C++, C#, .js
        escaped = re.escape(skill)
        pattern = rf"(?<![a-z0-9]){escaped}(?![a-z0-9])"
        if re.search(pattern, lower):
            canonical = skill.title() if len(skill) > 3 and "." not in skill and "/" not in skill else skill.upper() if len(skill) <= 3 else skill
            # Nicer display casing for common tech names
            display_map = {
                "python": "Python", "javascript": "JavaScript", "typescript": "TypeScript",
                "node.js": "Node.js", "nodejs": "Node.js", "react.js": "React", "react": "React",
                "next.js": "Next.js", "nextjs": "Next.js", "vue.js": "Vue.js", "sql": "SQL",
                "mysql": "MySQL", "postgresql": "PostgreSQL", "postgres": "PostgreSQL",
                "mongodb": "MongoDB", "graphql": "GraphQL", "rest api": "REST API",
                "html5": "HTML5", "html": "HTML", "css3": "CSS3", "css": "CSS",
                "aws": "AWS", "gcp": "GCP", "ci/cd": "CI/CD", "github": "GitHub",
                "gitlab": "GitLab", "github actions": "GitHub Actions", "fastapi": "FastAPI",
                "pytorch": "PyTorch", "tensorflow": "TensorFlow", "nlp": "NLP",
                "llm": "LLM", "openai": "OpenAI", "langchain": "LangChain", "rag": "RAG",
                "power bi": "Power BI", "c++": "C++", "c#": "C#", "jwt": "JWT",
                "oauth": "OAuth", "sqlalchemy": "SQLAlchemy", "tailwind css": "Tailwind CSS",
                "tailwind": "Tailwind CSS", "spring boot": "Spring Boot", "asp.net": "ASP.NET",
                "etl": "ETL", "scikit-learn": "Scikit-learn", "machine learning": "Machine Learning",
                "deep learning": "Deep Learning", "computer vision": "Computer Vision",
                "data science": "Data Science", "data analysis": "Data Analysis",
                "problem-solving": "Problem Solving", "decision-making": "Decision Making",
            }
            label = display_map.get(skill, canonical)
            key = label.lower()
            if key not in seen:
                seen.add(key)
                found.append(label)
    return found


def _guess_name(header_lines: list[str], email: str) -> str:
    """Best-effort name guess from top header line — never invents a fake name."""
    for line in header_lines[:4]:
        if EMAIL_RE.search(line) or URL_RE.search(line):
            continue
        if re.search(r"\d{4,}", line):
            continue
        words = line.strip().split()
        if 1 <= len(words) <= 4 and all(re.match(r"^[A-Za-z.\-']+$", w) for w in words):
            if email and words[0].lower() in ("resume", "curriculum", "vitae", "cv"):
                continue
            return line.strip()
    return ""


def parse_resume_entities(text: str) -> dict:
    """Extract structured resume information strictly from extracted text.
    Missing fields are left empty rather than invented.
    """
    sections = _split_into_sections(text)

    emails = EMAIL_RE.findall(text)
    email = emails[0] if emails else ""

    phones = []
    for match in PHONE_RE.findall(text):
        digits = re.sub(r"\D", "", match)
        if 9 <= len(digits) <= 15:
            phones.append(match.strip())
    phone = phones[0] if phones else ""

    links = list(dict.fromkeys(URL_RE.findall(text)))
    name = _guess_name(sections["header"], email)

    technical_skills = _extract_skills(text, TECH_SKILLS_CATALOG)
    soft_skills = _extract_skills(text, SOFT_SKILLS_CATALOG)

    def _compact(items: list[str], limit: int = 20) -> list[str]:
        return [s.strip() for s in items if s.strip()][:limit]

    return {
        "name": name,
        "email": email,
        "phone": phone,
        "links": links[:4],
        "summary": " ".join(sections["summary"])[:1000],
        "education": _compact(sections["education"], 15),
        "technical_skills": technical_skills,
        "soft_skills": soft_skills,
        "projects": _compact(sections["projects"], 25),
        "experience": _compact(sections["experience"], 30),
        "internships": _compact(sections["internships"], 20),
        "certifications": _compact(sections["certifications"], 15),
        "achievements": _compact(sections["achievements"], 15),
        "detected_sections": [
            k for k, v in sections.items() if k != "header" and len(v) > 0
        ],
    }

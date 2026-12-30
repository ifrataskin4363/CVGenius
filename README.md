# CVGenius — AI-Powered Resume Analyzer & Career Development Platform

> **Your Resume. Smarter. Stronger.**

CVGenius is a complete, full-stack dark-theme AI SaaS platform designed for college students, fresh graduates, internship applicants, and job seekers. Upload a real PDF or DOCX resume, extract structured content, receive transparent scored feedback, compare against job descriptions, chat with an AI Career Assistant, and export polished PDF resumes.

---

## Key Features

- **Dark SaaS Landing Page** — Original CVGenius identity with interactive sample preview, features, 4-step workflow, benefits by role, FAQ accordion, and navigation.
- **Secure Authentication** — Sign up, login, logout, forgot/reset password, change password, Werkzeug password hashing, JWT protected routes, and session expiry handling.
- **Real Database Dashboard** — Live statistics (zero fake numbers!), Recharts score trend visualization, latest analysis summary, recent activity, quick actions, skill suggestions, career insights, and a dedicated empty state for new users.
- **AI Resume Analyzer** — Drag-and-drop PDF/DOCX upload with extension, size (5 MB), and magic-byte validation, PyMuPDF & `python-docx` extraction (with scanned PDF detection), transparent 10-criterion scoring methodology, strengths, improvement areas, missing info, keywords, and saved reports.
- **Job Description Matcher** — Compare any uploaded resume against a target job description to view matching skills, missing skills, required skills, relevant projects/experience, and tailoring tips.
- **AI Career Assistant** — Persistent chat interface with suggested prompts, optional authorized resume-context sharing, and practical beginner-friendly career advice.
- **Professional Resume Builder** — Add, edit, delete, and reorder sections; live paper preview across 3 templates (`Modern`, `Executive`, `Minimal`); AI Polish button; draft persistence; and server-side ReportLab PDF export.
- **My Resumes & Analysis History** — Search, preview extracted text, rename, re-analyze, sort/filter reports, and permanently delete files and reports.
- **Settings & Privacy** — Update profile/headline, notification toggles, AI context privacy control, password update, and permanent account deletion (removes DB records + uploaded files on disk).

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, JavaScript, Tailwind CSS, React Router v6, Lucide React, Recharts, Axios |
| **Backend** | Python 3.12+, Flask 3, SQLAlchemy ORM, Flask-JWT-Extended, Flask-CORS, Flask-Limiter, Flask-Migrate |
| **Database** | PostgreSQL (production) / SQLite (automatic local dev fallback) |
| **Document Processing** | PyMuPDF (`fitz`) for PDF, `python-docx` for DOCX |
| **PDF Generation** | ReportLab |
| **AI Layer** | Configurable LLM API (`openai`, `gemini`, `groq`, `openrouter`, or custom OpenAI-compatible URL) with structured JSON validation + clearly labelled **Demo Mode** fallback when `AI_API_KEY` is empty |

---

## Project Structure

```text
CVGenius/
├── backend/
│   ├── app/
│   │   ├── ai/              # LLM client, prompts, heuristic Demo Mode, AI facade
│   │   ├── middleware/      # JWT auth decorator & user loader
│   │   ├── models/          # SQLAlchemy models (11 tables)
│   │   ├── routes/          # REST API blueprints (auth, dashboard, resumes, matcher, assistant, builder, settings)
│   │   ├── services/        # Document parser (PDF/DOCX) & ReportLab PDF generator
│   │   ├── utils/           # Security, magic-byte validation, activity logging
│   │   ├── config.py
│   │   └── extensions.py
│   ├── tests/               # Automated pytest integration suite
│   ├── uploads/             # Private UUID-named resume storage (gitignored)
│   ├── Dockerfile
│   ├── Procfile
│   ├── requirements.txt
│   └── run.py
├── frontend/
│   ├── src/
│   │   ├── components/      # Logo, ScoreCircle, AuthShell, ProtectedRoute, UiBits
│   │   ├── context/         # AuthContext, ToastContext
│   │   ├── layouts/         # DashboardLayout (collapsible sidebar + mobile drawer)
│   │   ├── pages/           # Landing, Auth (4), Dashboard, Analyzer, Matcher, Assistant, Builder, Resumes, History, Settings
│   │   ├── services/        # Axios API client with JWT interceptor
│   │   ├── styles/          # Tailwind & dark design tokens
│   │   ├── utils/           # Formatters
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vercel.json
│   └── vite.config.js
├── docs/
│   └── API.md
├── .env.example
├── .gitignore
├── render.yaml
└── README.md
```

---

## Local Setup Guide (Beginner-Friendly)

### 1. Environment Variables
Copy `.env.example` to `backend/.env` and customize if needed:
```powershell
Copy-Item .env.example backend\.env
```
By default, CVGenius uses SQLite (`backend/cvgenius.db`) and **Demo Mode** (transparent local analysis) so you can run the entire app immediately without paying for an API key.

#### Enabling Live AI (Optional)
Open `backend/.env` and set:
```env
AI_PROVIDER=openai      # openai | gemini | groq | openrouter
AI_API_KEY=your_real_api_key_here
AI_MODEL=gpt-4o-mini    # e.g., gemini-2.0-flash for Gemini
```
Never commit `.env` or share your API key.

### 2. Start the Backend (Flask)
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python run.py
```
Backend runs at `http://localhost:5000` (health check: `http://localhost:5000/api/health`).

### 3. Start the Frontend (React + Vite)
Open a second terminal:
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```
*(Use `npm.cmd` on Windows PowerShell if script execution policy blocks `npm.ps1`.)*

Open `http://localhost:5173` in your browser!

---

## Running Automated Tests

```powershell
cd backend
$env:PYTHONPATH = (Get-Location).Path
.\venv\Scripts\pytest.exe -v
```

Frontend production build check:
```powershell
cd frontend
npm.cmd run build
```

---

## Transparent Scoring Methodology

CVGenius evaluates resumes across 10 weighted criteria:

| Criterion | Weight |
| --- | --- |
| Technical Skills | 16% |
| Experience & Internships | 14% |
| Projects | 12% |
| Contact & Structure | 10% |
| Education | 10% |
| Clarity & Measurable Impact | 10% |
| Professional Summary | 8% |
| Length & Readability | 8% |
| Soft Skills | 6% |
| Achievements & Certifications | 6% |

> **Honesty disclaimer:** Scores and job match percentages are improvement guides — never guarantees of ATS pass rates, interviews, or employment.

---

## Deployment Preparation

- **Backend**: Ready for Render / Railway / Docker (`render.yaml`, `backend/Procfile`, `backend/Dockerfile`) using Gunicorn and PostgreSQL (`DATABASE_URL`). Add `psycopg2-binary` when deploying against PostgreSQL.
- **Frontend**: Ready for Vercel / Netlify (`frontend/vercel.json` handles SPA routing). Set `VITE_API_BASE_URL` to your deployed backend `/api` URL and configure `CORS_ORIGINS` on the backend.

---

## Security Practices

- Password hashing via Werkzeug (`scrypt`/`pbkdf2`)
- JWT Bearer authentication with configurable expiration
- Strict per-user data isolation on every database query
- Upload validation (extension allowlist, 5 MB limit, PDF/DOCX magic-byte verification)
- Randomized UUID filenames stored outside static web directories
- No private resume text written to application logs
- Rate limiting via `Flask-Limiter`
- Permanent account and uploaded file deletion

---

## Future Scope

- OCR support for scanned/image-only PDF resumes
- Real SMTP email delivery for password resets
- Database migrations workflow via Alembic (`flask db upgrade`)
- Additional resume templates and DOCX export
- Multi-resume side-by-side comparison

---

## License

MIT License — built for learning, portfolio demonstration, and real-world career preparation.

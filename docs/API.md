# CVGenius REST API Reference

Base URL (local development): `http://localhost:5000/api`

Protected endpoints require the header:
```http
Authorization: Bearer <access_token>
```

## Health
- `GET /health` — Service status, active AI mode (`live` or `demo`), and database type (`sqlite` or `postgresql`).

## Authentication
- `POST /auth/register` — Create user account (`full_name`, `email`, `password`, `confirm_password`).
- `POST /auth/login` — Authenticate and receive JWT `access_token`.
- `GET /auth/me` — Get current user profile and settings. *(auth)*
- `POST /auth/logout` — Confirm sign-out. *(auth)*
- `POST /auth/forgot-password` — Generate 30-minute single-use password reset token.
- `POST /auth/reset-password` — Reset password using token (`token`, `password`, `confirm_password`).
- `POST /auth/change-password` — Update password (`current_password`, `new_password`, `confirm_password`). *(auth)*

## Dashboard
- `GET /dashboard/overview` — Real DB statistics, score trend, latest analysis, recent activity, skill suggestions, career insights. *(auth)*

## Resumes & Analyses
- `GET /resumes` — List user's uploaded resumes. *(auth)*
- `POST /resumes/upload` — Upload `multipart/form-data` (`file`: PDF/DOCX up to 5 MB). Validates magic bytes & extracts text. *(auth)*
- `GET /resumes/:id` — Get resume metadata and extracted text. *(auth)*
- `PATCH /resumes/:id` — Rename resume (`title`). *(auth)*
- `DELETE /resumes/:id` — Delete resume file from disk and all associated analyses. *(auth)*
- `POST /resumes/:id/analyze` — Run AI or Demo Mode analysis and save report. *(auth)*
- `GET /resumes/analyses` — List all saved analysis reports for current user. *(auth)*
- `GET /resumes/analyses/:analysisId` — Get detailed analysis report. *(auth)*
- `DELETE /resumes/analyses/:analysisId` — Delete a saved analysis report. *(auth)*

## Job Description Matcher
- `POST /matcher/compare` — Compare resume vs job description (`resume_id`, `job_title`, `company`, `job_description`). *(auth)*
- `GET /matcher/history` — List saved job comparisons. *(auth)*
- `GET /matcher/:id` — Fetch single comparison. *(auth)*
- `DELETE /matcher/:id` — Delete comparison. *(auth)*

## AI Career Assistant
- `GET /assistant/messages` — Fetch conversation history and active AI mode. *(auth)*
- `POST /assistant/chat` — Send message (`message`, `use_resume_context`, optional `resume_id`). *(auth)*
- `DELETE /assistant/messages` — Clear chat history. *(auth)*
- `POST /assistant/improve` — Polish a summary or resume bullet (`text`, `section`). *(auth)*

## Resume Builder & PDF Export
- `GET /builder/resumes` — List saved builder drafts. *(auth)*
- `POST /builder/resumes` — Create draft (`title`, `template`, `section_order`, `content`). *(auth)*
- `GET /builder/resumes/:id` — Fetch draft. *(auth)*
- `PUT /builder/resumes/:id` — Update draft. *(auth)*
- `DELETE /builder/resumes/:id` — Delete draft. *(auth)*
- `POST /builder/export-pdf` — Generate and stream downloadable PDF resume. *(auth)*

## Settings & Privacy
- `GET /settings` — Retrieve profile & preferences. *(auth)*
- `PUT /settings` — Update profile, notifications, template, and `allow_ai_context`. *(auth)*
- `DELETE /settings/account` — Permanently delete user account, DB records, and uploaded files (`{ "confirmation": "DELETE" }`). *(auth)*

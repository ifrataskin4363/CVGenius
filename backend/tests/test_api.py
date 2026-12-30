import io
import os
import tempfile
import pytest
from docx import Document
from app import create_app
from app.config import TestingConfig
from app.extensions import db


@pytest.fixture
def client():
    tmp_dir = tempfile.mkdtemp()

    class LocalTestConfig(TestingConfig):
        UPLOAD_FOLDER = tmp_dir

    app = create_app(LocalTestConfig)
    with app.app_context():
        db.create_all()
        yield app.test_client()
        db.session.remove()
        db.drop_all()


def register_and_login(client, name="Alice Tester", email="alice@example.com", password="Password123"):
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": name,
            "email": email,
            "password": password,
            "confirm_password": password,
        },
    )
    assert res.status_code == 201, res.get_json()
    token = res.get_json()["access_token"]
    return {"Authorization": f"Bearer {token}"}, res.get_json()["user"]


def build_sample_docx_bytes() -> bytes:
    doc = Document()
    doc.add_heading("Alice Tester", 0)
    doc.add_paragraph("alice@example.com | +1 555-123-4567 | github.com/alicetester")
    doc.add_heading("Professional Summary", level=1)
    doc.add_paragraph(
        "Computer Science graduate skilled in Python, Flask, React, and PostgreSQL. "
        "Built full-stack applications with clean REST APIs and automated testing."
    )
    doc.add_heading("Technical Skills", level=1)
    doc.add_paragraph("Python, JavaScript, React, Flask, SQL, PostgreSQL, Git, REST API, Communication, Teamwork")
    doc.add_heading("Projects", level=1)
    doc.add_paragraph(
        "CVGenius Platform: Developed a full-stack resume analyzer that processed 100+ documents "
        "and improved review speed by 40% using Python, React, and SQLAlchemy."
    )
    doc.add_heading("Education", level=1)
    doc.add_paragraph("B.Tech in Computer Science — State University (2022 - 2026)")
    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)
    return buf.read()


def test_health(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.get_json()
    assert body["status"] == "ok"
    assert body["ai_mode"] == "demo"


def test_auth_lifecycle_and_validation(client):
    # Protected endpoint requires JWT
    assert client.get("/api/dashboard/overview").status_code == 401

    # Weak password rejected
    bad = client.post(
        "/api/auth/register",
        json={"full_name": "Bob", "email": "bob@example.com", "password": "short", "confirm_password": "short"},
    )
    assert bad.status_code == 400

    # Register OK
    headers, user = register_and_login(client)
    assert user["email"] == "alice@example.com"

    # Duplicate email rejected
    dup = client.post(
        "/api/auth/register",
        json={"full_name": "Alice", "email": "alice@example.com", "password": "Password123", "confirm_password": "Password123"},
    )
    assert dup.status_code == 409

    # Bad login rejected
    bad_login = client.post("/api/auth/login", json={"email": "alice@example.com", "password": "WrongPassword1"})
    assert bad_login.status_code == 401

    # Good login & /me
    ok_login = client.post("/api/auth/login", json={"email": "alice@example.com", "password": "Password123"})
    assert ok_login.status_code == 200
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.get_json()["user"]["full_name"] == "Alice Tester"

    # Malformed payloads must return 400, never 500
    assert client.post("/api/auth/login", json=["bad"]).status_code == 400
    assert client.post("/api/auth/login", json={"email": 12345, "password": "Password123"}).status_code == 400
    assert client.post("/api/auth/login", json={"email": "alice@example.com", "password": 12345}).status_code == 400
    assert client.post("/api/auth/register", json=["bad"]).status_code == 400

    # Forgot & Reset password flow
    forgot = client.post("/api/auth/forgot-password", json={"email": "alice@example.com"})
    assert forgot.status_code == 200
    reset_token = forgot.get_json()["reset_token"]
    reset = client.post(
        "/api/auth/reset-password",
        json={"token": reset_token, "password": "NewPassword456", "confirm_password": "NewPassword456"},
    )
    assert reset.status_code == 200
    assert client.post("/api/auth/login", json={"email": "alice@example.com", "password": "NewPassword456"}).status_code == 200


def test_new_user_dashboard_has_zero_fake_stats(client):
    headers, _ = register_and_login(client)
    ov = client.get("/api/dashboard/overview", headers=headers)
    assert ov.status_code == 200
    data = ov.get_json()
    assert data["is_new_user"] is True
    assert data["stats"]["total_resumes"] == 0
    assert data["stats"]["completed_analyses"] == 0
    assert data["stats"]["latest_score"] is None
    assert data["stats"]["average_match_score"] is None


def test_full_pdf_docx_upload_analysis_match_assistant_builder_and_isolation(client):
    alice_headers, _ = register_and_login(client, "Alice Tester", "alice@example.com")
    bob_headers, _ = register_and_login(client, "Bob Other", "bob@example.com")

    # 1. Spoofed file rejected via magic-byte check
    spoof = client.post(
        "/api/resumes/upload",
        data={"file": (io.BytesIO(b"NOT A REAL PDF"), "fake.pdf")},
        headers=alice_headers,
        content_type="multipart/form-data",
    )
    assert spoof.status_code == 400

    # 2. Export a real PDF via Builder (tests ReportLab) & save draft
    sample_content = {
        "personal": {
            "full_name": "Alice Tester",
            "headline": "Full-Stack Developer",
            "email": "alice@example.com",
            "phone": "+1 555-123-4567",
            "github": "github.com/alicetester",
        },
        "summary": "Computer Science graduate skilled in Python, Flask, React, and PostgreSQL with deployed projects.",
        "skills": {"technical": "Python, Flask, React, SQL, PostgreSQL, JavaScript", "tools": "Git, Postman", "soft": "Teamwork, Communication"},
        "education": [{"degree": "B.Tech Computer Science", "institution": "State Univ", "start_date": "2022", "end_date": "2026", "gpa": "3.8"}],
        "projects": [{"name": "CVGenius", "technologies": "React, Flask", "description": "Built a REST API serving 200+ requests per hour and cut manual review time by 35%."}],
        "achievements": ["Winner at Campus Coding Sprint 2025"],
    }
    draft_res = client.post(
        "/api/builder/resumes",
        json={"title": "Alice Master Resume", "template": "modern", "content": sample_content},
        headers=alice_headers,
    )
    assert draft_res.status_code == 201
    draft_id = draft_res.get_json()["saved_resume"]["id"]

    pdf_res = client.post(
        "/api/builder/export-pdf",
        json={"title": "Alice_Master", "template": "modern", "content": sample_content},
        headers=alice_headers,
    )
    assert pdf_res.status_code == 200
    assert pdf_res.mimetype == "application/pdf"
    pdf_bytes = pdf_res.data
    assert pdf_bytes.startswith(b"%PDF-")

    # 3. Upload that real PDF back & verify PyMuPDF extraction
    up_pdf = client.post(
        "/api/resumes/upload",
        data={"file": (io.BytesIO(pdf_bytes), "alice_resume.pdf")},
        headers=alice_headers,
        content_type="multipart/form-data",
    )
    assert up_pdf.status_code == 201, up_pdf.get_json()
    resume_id = up_pdf.get_json()["resume"]["id"]
    assert "Python" in up_pdf.get_json()["resume"]["parsed_data"]["technical_skills"]

    # 4. Upload real DOCX & verify python-docx extraction
    docx_bytes = build_sample_docx_bytes()
    up_docx = client.post(
        "/api/resumes/upload",
        data={"file": (io.BytesIO(docx_bytes), "alice_resume.docx")},
        headers=alice_headers,
        content_type="multipart/form-data",
    )
    assert up_docx.status_code == 201, up_docx.get_json()
    assert up_docx.get_json()["resume"]["parsed_data"]["email"] == "alice@example.com"

    # 5. Run AI analysis on uploaded PDF & verify downloadable report PDF
    an_res = client.post(f"/api/resumes/{resume_id}/analyze", headers=alice_headers)
    assert an_res.status_code == 201
    analysis = an_res.get_json()["analysis"]
    assert 0 <= analysis["overall_score"] <= 100
    assert analysis["ai_mode"] == "demo"
    assert len(analysis["score_breakdown"]) == 10
    analysis_id = analysis["id"]

    rep_pdf = client.get(f"/api/resumes/analyses/{analysis_id}/export-pdf", headers=alice_headers)
    assert rep_pdf.status_code == 200
    assert rep_pdf.mimetype == "application/pdf"
    assert rep_pdf.data.startswith(b"%PDF-")
    assert client.get(f"/api/resumes/analyses/{analysis_id}/export-pdf", headers=bob_headers).status_code == 404

    # 6. Job Description Matcher
    match_res = client.post(
        "/api/matcher/compare",
        json={
            "resume_id": resume_id,
            "job_title": "Full-Stack Developer",
            "company": "Acme Corp",
            "job_description": "We are hiring a Full-Stack Developer proficient in Python, Flask, React, PostgreSQL, Docker, and Kubernetes with strong teamwork skills.",
        },
        headers=alice_headers,
    )
    assert match_res.status_code == 201
    match = match_res.get_json()["match"]
    assert 0 <= match["match_percentage"] <= 100
    assert any("python" in s.lower() for s in match["matching_skills"])
    assert any("docker" in s.lower() for s in match["missing_skills"])

    # 7. Dashboard reflects real stats now
    ov = client.get("/api/dashboard/overview", headers=alice_headers).get_json()
    assert ov["is_new_user"] is False
    assert ov["stats"]["total_resumes"] == 2
    assert ov["stats"]["completed_analyses"] == 1
    assert ov["stats"]["latest_score"] == analysis["overall_score"]
    assert ov["stats"]["average_match_score"] == match["match_percentage"]

    # 8. AI Career Assistant chat & improve
    chat_res = client.post(
        "/api/assistant/chat",
        json={"message": "How do I write a strong professional summary?", "use_resume_context": True},
        headers=alice_headers,
    )
    assert chat_res.status_code == 200
    assert "Summary" in chat_res.get_json()["assistant_message"]["content"]

    imp_res = client.post(
        "/api/assistant/improve",
        json={"text": "worked on a web app for students", "section": "projects"},
        headers=alice_headers,
    )
    assert imp_res.status_code == 200
    assert imp_res.get_json()["improved_text"]

    # 9. STRICT USER DATA ISOLATION — Bob CANNOT access Alice's data!
    assert client.get(f"/api/resumes/{resume_id}", headers=bob_headers).status_code == 404
    assert client.patch(f"/api/resumes/{resume_id}", json={"title": "Hacked"}, headers=bob_headers).status_code == 404
    assert client.delete(f"/api/resumes/{resume_id}", headers=bob_headers).status_code == 404
    assert client.get(f"/api/resumes/analyses/{analysis_id}", headers=bob_headers).status_code == 404
    assert client.get(f"/api/builder/resumes/{draft_id}", headers=bob_headers).status_code == 404
    assert client.get("/api/resumes", headers=bob_headers).get_json()["resumes"] == []

    # 10. Settings & Permanent Account Deletion
    upd = client.put("/api/settings", json={"headline": "Backend Engineer", "allow_ai_context": False}, headers=alice_headers)
    assert upd.status_code == 200
    assert upd.get_json()["user"]["headline"] == "Backend Engineer"

    # Bad confirmation fails
    assert client.delete("/api/settings/account", json={"confirmation": "NO"}, headers=alice_headers).status_code == 400

    # Valid confirmation deletes account
    del_acc = client.delete("/api/settings/account", json={"confirmation": "DELETE"}, headers=alice_headers)
    assert del_acc.status_code == 200
    assert client.get("/api/auth/me", headers=alice_headers).status_code == 401


def test_demo_account_isolation_and_restrictions(client):
    # Create a real user first with private data
    alice_headers, _ = register_and_login(client, "Alice Private", "alice.private@example.com")
    docx_bytes = build_sample_docx_bytes()
    up = client.post(
        "/api/resumes/upload",
        data={"file": (io.BytesIO(docx_bytes), "alice_secret.docx")},
        headers=alice_headers,
        content_type="multipart/form-data",
    )
    assert up.status_code == 201
    alice_resume_id = up.get_json()["resume"]["id"]

    # Demo login via dedicated endpoint
    demo_res = client.post("/api/auth/demo")
    assert demo_res.status_code == 200
    demo_body = demo_res.get_json()
    assert demo_body["is_demo"] is True
    assert demo_body["expires_in_hours"] == 2
    assert demo_body["user"]["full_name"] == "Alex Johnson"
    assert demo_body["user"]["email"] == "demo@cvgenius.com"
    assert demo_body["user"]["role"] == "demo"
    demo_headers = {"Authorization": f"Bearer {demo_body['access_token']}"}

    # Normal password login and forgot password blocked for demo@cvgenius.com
    assert client.post("/api/auth/login", json={"email": "demo@cvgenius.com", "password": "Password123"}).status_code == 403
    assert client.post("/api/auth/forgot-password", json={"email": "demo@cvgenius.com"}).status_code == 403

    # Demo dashboard returns rich seeded sample data (idempotent!)
    ov = client.get("/api/dashboard/overview", headers=demo_headers).get_json()
    assert ov["is_new_user"] is False
    assert ov["stats"]["total_resumes"] == 5
    assert ov["stats"]["completed_analyses"] == 8
    assert ov["stats"]["latest_score"] == 84
    assert ov["stats"]["previous_score"] == 79
    assert ov["stats"]["score_delta"] == 5
    assert ov["stats"]["average_match_score"] == 78
    assert ov["stats"]["total_job_matches"] == 3
    assert len(ov["recent_matches"]) == 3
    assert len(ov["recent_analyses"]) == 6
    assert len(ov["role_recommendations"]) >= 1

    # Calling demo login again does NOT duplicate sample records
    client.post("/api/auth/demo")
    assert len(client.get("/api/resumes", headers=demo_headers).get_json()["resumes"]) == 5

    # STRICT ISOLATION: demo cannot view Alice's resume
    assert client.get(f"/api/resumes/{alice_resume_id}", headers=demo_headers).status_code == 404
    demo_resumes = client.get("/api/resumes", headers=demo_headers).get_json()["resumes"]
    assert all("alice_secret" not in r["original_filename"] for r in demo_resumes)

    # Read-only mutation guards return 403
    sample_id = demo_resumes[0]["id"]
    assert client.post("/api/resumes/upload", data={"file": (io.BytesIO(docx_bytes), "x.docx")}, headers=demo_headers, content_type="multipart/form-data").status_code == 403
    assert client.patch(f"/api/resumes/{sample_id}", json={"title": "Tampered"}, headers=demo_headers).status_code == 403
    assert client.delete(f"/api/resumes/{sample_id}", headers=demo_headers).status_code == 403
    assert client.post("/api/matcher/compare", json={"resume_id": sample_id, "job_title": "Dev", "job_description": "x" * 60}, headers=demo_headers).status_code == 403
    assert client.post("/api/assistant/chat", json={"message": "hello"}, headers=demo_headers).status_code == 403
    assert client.delete("/api/assistant/messages", headers=demo_headers).status_code == 403
    assert client.put("/api/settings", json={"full_name": "Hacked"}, headers=demo_headers).status_code == 403
    assert client.delete("/api/settings/account", json={"confirmation": "DELETE"}, headers=demo_headers).status_code == 403
    assert client.post("/api/auth/change-password", json={"current_password": "a", "new_password": "Password123"}, headers=demo_headers).status_code == 403

    # Demo CAN still export sample analysis PDF & logout cleanly
    analysis_id = ov["latest_analysis"]["id"]
    pdf_rep = client.get(f"/api/resumes/analyses/{analysis_id}/export-pdf", headers=demo_headers)
    assert pdf_rep.status_code == 200
    assert pdf_rep.data.startswith(b"%PDF-")
    assert client.post("/api/auth/logout", headers=demo_headers).status_code == 200

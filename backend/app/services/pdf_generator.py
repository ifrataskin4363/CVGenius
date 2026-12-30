from io import BytesIO
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT, TA_CENTER
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    HRFlowable,
    ListFlowable,
    ListItem,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

DEFAULT_ORDER = [
    "summary",
    "education",
    "skills",
    "experience",
    "internships",
    "projects",
    "certifications",
    "achievements",
]

TEMPLATE_PALETTES = {
    "modern": {
        "primary": colors.HexColor("#5B21B6"),
        "accent": colors.HexColor("#C0267A"),
        "text": colors.HexColor("#1E2433"),
        "muted": colors.HexColor("#5B6478"),
        "rule": colors.HexColor("#D8C7F5"),
        "header_align": TA_LEFT,
    },
    "executive": {
        "primary": colors.HexColor("#182235"),
        "accent": colors.HexColor("#334155"),
        "text": colors.HexColor("#111827"),
        "muted": colors.HexColor("#4B5563"),
        "rule": colors.HexColor("#182235"),
        "header_align": TA_CENTER,
    },
    "minimal": {
        "primary": colors.HexColor("#111827"),
        "accent": colors.HexColor("#6D28D9"),
        "text": colors.HexColor("#1F2937"),
        "muted": colors.HexColor("#6B7280"),
        "rule": colors.HexColor("#E5E7EB"),
        "header_align": TA_LEFT,
    },
}


def _safe(val: str) -> str:
    return escape(str(val or "").strip()).replace("\n", "<br/>")


def generate_resume_pdf(content: dict, template: str = "modern", section_order: list | None = None) -> BytesIO:
    """Render structured resume builder data into a clean, ATS-readable PDF."""
    palette = TEMPLATE_PALETTES.get(template, TEMPLATE_PALETTES["modern"])
    order = [s for s in (section_order or DEFAULT_ORDER) if s in DEFAULT_ORDER]
    for sec in DEFAULT_ORDER:
        if sec not in order:
            order.append(sec)

    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=LETTER,
        leftMargin=0.6 * inch,
        rightMargin=0.6 * inch,
        topMargin=0.55 * inch,
        bottomMargin=0.55 * inch,
        title=(content.get("personal", {}) or {}).get("full_name") or "CVGenius Resume",
    )

    styles = getSampleStyleSheet()
    name_style = ParagraphStyle(
        "CVName",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=20 if template != "executive" else 22,
        leading=24,
        textColor=palette["primary"],
        alignment=palette["header_align"],
        spaceAfter=3,
    )
    headline_style = ParagraphStyle(
        "CVHeadline",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=10.5,
        leading=13,
        textColor=palette["accent"],
        alignment=palette["header_align"],
        spaceAfter=4,
    )
    contact_style = ParagraphStyle(
        "CVContact",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=12,
        textColor=palette["muted"],
        alignment=palette["header_align"],
        spaceAfter=8,
    )
    section_title_style = ParagraphStyle(
        "CVSectionTitle",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=11,
        leading=14,
        textColor=palette["primary"],
        spaceBefore=10,
        spaceAfter=3,
    )
    body_style = ParagraphStyle(
        "CVBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.6,
        leading=13.5,
        textColor=palette["text"],
        spaceAfter=3,
    )
    item_title_style = ParagraphStyle(
        "CVItemTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=10,
        leading=13,
        textColor=palette["text"],
    )
    item_meta_style = ParagraphStyle(
        "CVItemMeta",
        parent=styles["Normal"],
        fontName="Helvetica-Oblique",
        fontSize=8.8,
        leading=12,
        textColor=palette["muted"],
        alignment=2,  # right align
    )
    item_sub_style = ParagraphStyle(
        "CVItemSub",
        parent=styles["Normal"],
        fontName="Helvetica-Oblique",
        fontSize=9.1,
        leading=12,
        textColor=palette["muted"],
        spaceAfter=2,
    )
    bullet_style = ParagraphStyle(
        "CVBullet",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.3,
        leading=12.8,
        textColor=palette["text"],
    )

    story = []
    personal = content.get("personal") or {}
    full_name = (personal.get("full_name") or "").strip() or "Your Name"
    story.append(Paragraph(_safe(full_name), name_style))

    if personal.get("headline"):
        story.append(Paragraph(_safe(personal["headline"]), headline_style))

    contact_bits = [
        personal.get(k, "").strip()
        for k in ("email", "phone", "location", "linkedin", "github", "website")
        if personal.get(k, "").strip()
    ]
    if contact_bits:
        story.append(Paragraph("  •  ".join(_safe(b) for b in contact_bits), contact_style))

    story.append(HRFlowable(width="100%", thickness=1.5, color=palette["accent"], spaceAfter=6))

    def add_section_header(label: str):
        story.append(Paragraph(_safe(label.upper()), section_title_style))
        story.append(HRFlowable(width="100%", thickness=0.75, color=palette["rule"], spaceAfter=5))

    def add_entry_row(left_text: str, right_text: str = ""):
        if right_text:
            tbl = Table(
                [[Paragraph(_safe(left_text), item_title_style), Paragraph(_safe(right_text), item_meta_style)]],
                colWidths=["73%", "27%"],
            )
            tbl.setStyle(
                TableStyle([
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("LEFTPADDING", (0, 0), (-1, -1), 0),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                    ("TOPPADDING", (0, 0), (-1, -1), 2),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
                ])
            )
            story.append(tbl)
        else:
            story.append(Paragraph(_safe(left_text), item_title_style))

    def add_bullets(text_block: str):
        lines = [ln.strip().lstrip("•-*").strip() for ln in (text_block or "").split("\n") if ln.strip()]
        if not lines:
            return
        if len(lines) == 1 and len(lines[0]) < 160:
            story.append(Paragraph(_safe(lines[0]), body_style))
            return
        flow = ListFlowable(
            [ListItem(Paragraph(_safe(ln), bullet_style), leftIndent=12) for ln in lines],
            bulletType="bullet",
            start="•",
            bulletFontSize=9,
            spaceBefore=1,
            spaceAfter=4,
        )
        story.append(flow)

    for sec in order:
        if sec == "summary":
            summary = (content.get("summary") or "").strip()
            if summary:
                add_section_header("Professional Summary")
                story.append(Paragraph(_safe(summary), body_style))

        elif sec == "education":
            edu_items = [e for e in (content.get("education") or []) if any(str(v).strip() for v in e.values())]
            if edu_items:
                add_section_header("Education")
                for e in edu_items:
                    title = " — ".join(filter(None, [e.get("degree", "").strip(), e.get("institution", "").strip()]))
                    dates = " – ".join(filter(None, [e.get("start_date", "").strip(), e.get("end_date", "").strip()]))
                    add_entry_row(title or "Education Entry", dates)
                    sub_bits = filter(None, [e.get("location", "").strip(), f"GPA: {e['gpa']}" if e.get("gpa", "").strip() else ""])
                    sub_str = "  |  ".join(sub_bits)
                    if sub_str:
                        story.append(Paragraph(_safe(sub_str), item_sub_style))
                    if e.get("details"):
                        add_bullets(e["details"])
                    story.append(Spacer(1, 3))

        elif sec == "skills":
            skills = content.get("skills") or {}
            tech = (skills.get("technical") or "").strip()
            soft = (skills.get("soft") or "").strip()
            tools = (skills.get("tools") or "").strip()
            if isinstance(skills, list):
                tech = ", ".join(str(s) for s in skills if str(s).strip())
            if tech or soft or tools:
                add_section_header("Skills")
                if tech:
                    story.append(Paragraph(f"<b>Technical Skills:</b> {_safe(tech)}", body_style))
                if tools:
                    story.append(Paragraph(f"<b>Tools &amp; Platforms:</b> {_safe(tools)}", body_style))
                if soft:
                    story.append(Paragraph(f"<b>Soft Skills:</b> {_safe(soft)}", body_style))

        elif sec in ("experience", "internships"):
            items = [x for x in (content.get(sec) or []) if any(str(v).strip() for v in x.values())]
            if items:
                add_section_header("Work Experience" if sec == "experience" else "Internships")
                for x in items:
                    role_line = " — ".join(filter(None, [x.get("role", "").strip(), x.get("company", "").strip()]))
                    dates = " – ".join(filter(None, [x.get("start_date", "").strip(), x.get("end_date", "").strip()]))
                    add_entry_row(role_line or "Role", dates)
                    if x.get("location"):
                        story.append(Paragraph(_safe(x["location"]), item_sub_style))
                    if x.get("description"):
                        add_bullets(x["description"])
                    story.append(Spacer(1, 4))

        elif sec == "projects":
            items = [p for p in (content.get("projects") or []) if any(str(v).strip() for v in p.values())]
            if items:
                add_section_header("Projects")
                for p in items:
                    title = p.get("name", "").strip() or "Project"
                    tech = p.get("technologies", "").strip()
                    add_entry_row(title, tech)
                    if p.get("link"):
                        story.append(Paragraph(_safe(p["link"]), item_sub_style))
                    if p.get("description"):
                        add_bullets(p["description"])
                    story.append(Spacer(1, 4))

        elif sec == "certifications":
            items = [c for c in (content.get("certifications") or []) if any(str(v).strip() for v in c.values())]
            if items:
                add_section_header("Certifications")
                for c in items:
                    label = " — ".join(filter(None, [c.get("name", "").strip(), c.get("issuer", "").strip()]))
                    add_entry_row(label or "Certification", c.get("date", "").strip())
                    story.append(Spacer(1, 2))

        elif sec == "achievements":
            items = [a for a in (content.get("achievements") or []) if str(a).strip()]
            if items:
                add_section_header("Achievements")
                add_bullets("\n".join(str(a) for a in items))

    doc.build(story)
    buffer.seek(0)
    return buffer

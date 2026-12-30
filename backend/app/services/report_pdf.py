from io import BytesIO
from xml.sax.saxutils import escape
from reportlab.lib import colors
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

PRIMARY = colors.HexColor("#7654E8")
ACCENT = colors.HexColor("#D946A8")
INK = colors.HexColor("#25233A")
MUTED = colors.HexColor("#77758A")
BORDER = colors.HexColor("#EEEAF7")
BG_SOFT = colors.HexColor("#FAF9FF")


def _safe(val: str) -> str:
    return escape(str(val or "").strip()).replace("\n", "<br/>")


def generate_analysis_report_pdf(analysis_dict: dict) -> BytesIO:
    """Export a saved CVGenius ResumeAnalysis report to a clean downloadable PDF."""
    buf = BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=LETTER,
        leftMargin=0.6 * inch,
        rightMargin=0.6 * inch,
        topMargin=0.55 * inch,
        bottomMargin=0.55 * inch,
        title=f"CVGenius Analysis — {analysis_dict.get('resume_title', 'Report')}",
    )

    styles = getSampleStyleSheet()
    title_st = ParagraphStyle(
        "RepTitle", parent=styles["Heading1"], fontName="Helvetica-Bold", fontSize=20, leading=24, textColor=PRIMARY, spaceAfter=4
    )
    meta_st = ParagraphStyle(
        "RepMeta", parent=styles["Normal"], fontName="Helvetica", fontSize=9.5, leading=13, textColor=MUTED, spaceAfter=8
    )
    h2_st = ParagraphStyle(
        "RepH2", parent=styles["Heading2"], fontName="Helvetica-Bold", fontSize=11.5, leading=15, textColor=INK, spaceBefore=12, spaceAfter=4
    )
    body_st = ParagraphStyle(
        "RepBody", parent=styles["Normal"], fontName="Helvetica", fontSize=9.5, leading=13.5, textColor=INK, spaceAfter=4
    )
    bullet_st = ParagraphStyle(
        "RepBullet", parent=styles["Normal"], fontName="Helvetica", fontSize=9.2, leading=13, textColor=INK
    )
    small_st = ParagraphStyle(
        "RepSmall", parent=styles["Normal"], fontName="Helvetica-Oblique", fontSize=8.5, leading=12, textColor=MUTED, spaceBefore=10
    )

    story = []
    resume_title = analysis_dict.get("resume_title") or "Resume"
    score = analysis_dict.get("overall_score", 0)
    mode_label = "Live AI" if analysis_dict.get("ai_mode") == "live" else "Demo Mode (Local Heuristic)"
    created = (analysis_dict.get("created_at") or "")[:19].replace("T", " ")

    story.append(Paragraph("CVGenius — Resume Analysis Report", title_st))
    story.append(
        Paragraph(
            f"Resume: <b>{_safe(resume_title)}</b>  •  Score: <b>{score}/100</b>  •  Mode: {_safe(mode_label)}  •  Date: {_safe(created)}",
            meta_st,
        )
    )
    story.append(HRFlowable(width="100%", thickness=1.5, color=ACCENT, spaceAfter=10))

    story.append(Paragraph("Overall Assessment", h2_st))
    story.append(Paragraph(_safe(analysis_dict.get("summary_assessment") or ""), body_st))

    breakdown = analysis_dict.get("score_breakdown") or []
    if breakdown:
        story.append(Paragraph("Transparent Scoring Breakdown", h2_st))
        rows = [["Criterion", "Weight", "Score", "Reason"]]
        for item in breakdown:
            rows.append([
                Paragraph(_safe(item.get("criterion", "")), bullet_st),
                f"{item.get('weight', 0)}%",
                f"{item.get('score', 0)}/100",
                Paragraph(_safe(item.get("reason", "")), bullet_st),
            ])
        tbl = Table(rows, colWidths=[1.65 * inch, 0.65 * inch, 0.7 * inch, 4.3 * inch], repeatRows=1)
        tbl.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), BG_SOFT),
                ("TEXTCOLOR", (0, 0), (-1, 0), PRIMARY),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, 0), 9),
                ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ])
        )
        story.append(tbl)

    def add_bullets(heading: str, items: list):
        clean = [str(x).strip() for x in (items or []) if str(x).strip()]
        if not clean:
            return
        story.append(Paragraph(heading, h2_st))
        story.append(
            ListFlowable(
                [ListItem(Paragraph(_safe(x), bullet_st), leftIndent=12) for x in clean],
                bulletType="bullet",
                start="•",
                bulletFontSize=9,
                spaceAfter=4,
            )
        )

    add_bullets("Strengths", analysis_dict.get("strengths") or [])
    add_bullets("Improvement Areas", analysis_dict.get("weaknesses") or [])
    add_bullets("Missing Information", analysis_dict.get("missing_info") or [])

    keywords = analysis_dict.get("keywords") or []
    if keywords:
        story.append(Paragraph("Keywords to Review", h2_st))
        story.append(Paragraph(_safe(", ".join(str(k) for k in keywords)), body_st))

    suggestions = analysis_dict.get("suggestions") or []
    if suggestions:
        story.append(Paragraph("Actionable Suggestions", h2_st))
        for s in suggestions:
            sec = _safe(s.get("section", "General"))
            pri = _safe(str(s.get("priority", "medium")).upper())
            rec = _safe(s.get("recommendation", ""))
            story.append(Paragraph(f"<b>{sec}</b> [{pri}]: {rec}", body_st))

    add_bullets("Recommended Next Steps", analysis_dict.get("next_steps") or [])

    story.append(Spacer(1, 8))
    story.append(HRFlowable(width="100%", thickness=0.6, color=BORDER, spaceAfter=6))
    story.append(
        Paragraph(
            "Disclaimer: CVGenius scores and suggestions are educational improvement guides and do not guarantee ATS pass rates, interviews, or employment.",
            small_st,
        )
    )

    doc.build(story)
    buf.seek(0)
    return buf

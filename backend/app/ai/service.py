"""Public AI service facade used by Flask routes.
Automatically uses the configured live LLM provider when AI_API_KEY is set,
or clearly labelled Demo Mode fallback when credentials are unavailable.
"""

from app.ai.llm_client import (
    LLMError,
    check_and_increment_ai_quota,
    call_llm,
    is_live_ai_configured,
)
from app.ai.prompts import (
    RESUME_ANALYSIS_SYSTEM_PROMPT,
    JOB_MATCH_SYSTEM_PROMPT,
    CAREER_ASSISTANT_SYSTEM_PROMPT,
    CONTENT_IMPROVE_SYSTEM_PROMPT,
    build_resume_analysis_prompt,
    build_job_match_prompt,
)
from app.ai.analyzer_fallback import (
    fallback_analyze_resume,
    fallback_match_job,
    fallback_career_chat,
    fallback_improve_content,
)


def _clamp_int(val, default=0) -> int:
    try:
        return max(0, min(100, int(round(float(val)))))
    except (TypeError, ValueError):
        return default


def analyze_resume(user, resume_text: str, parsed_data: dict) -> tuple[dict, str, str]:
    """Returns (analysis_dict, ai_mode, model_name)."""
    if is_live_ai_configured():
        check_and_increment_ai_quota(user)
        messages = [
            {"role": "system", "content": RESUME_ANALYSIS_SYSTEM_PROMPT},
            {"role": "user", "content": build_resume_analysis_prompt(resume_text, parsed_data)},
        ]
        try:
            result, model = call_llm(messages, expect_json=True)
            # Validate and normalize expected fields
            sec_scores = result.get("section_scores") or {}
            normalized = {
                "overall_score": _clamp_int(result.get("overall_score", 0)),
                "section_scores": {k: _clamp_int(v) for k, v in sec_scores.items()},
                "score_breakdown": list(result.get("score_breakdown") or []),
                "summary_assessment": str(result.get("summary_assessment") or ""),
                "strengths": [str(x) for x in (result.get("strengths") or [])],
                "weaknesses": [str(x) for x in (result.get("weaknesses") or [])],
                "missing_info": [str(x) for x in (result.get("missing_info") or [])],
                "suggestions": list(result.get("suggestions") or []),
                "keywords": [str(x) for x in (result.get("keywords") or [])],
                "next_steps": [str(x) for x in (result.get("next_steps") or [])],
                "career_recommendations": list(result.get("career_recommendations") or []),
            }
            return normalized, "live", model
        except LLMError:
            # Propagate live LLM failure cleanly rather than pretending fake success
            raise

    return fallback_analyze_resume(resume_text, parsed_data), "demo", "cvgenius-heuristic-v1"


def match_job_description(
    user, resume_text: str, parsed_data: dict, job_title: str, job_description: str
) -> tuple[dict, str]:
    """Returns (match_dict, ai_mode)."""
    if is_live_ai_configured():
        check_and_increment_ai_quota(user)
        messages = [
            {"role": "system", "content": JOB_MATCH_SYSTEM_PROMPT},
            {"role": "user", "content": build_job_match_prompt(resume_text, job_title, job_description)},
        ]
        result, _ = call_llm(messages, expect_json=True)
        normalized = {
            "match_percentage": _clamp_int(result.get("match_percentage", 0)),
            "overall_verdict": str(result.get("overall_verdict") or ""),
            "matching_skills": [str(x) for x in (result.get("matching_skills") or [])],
            "missing_skills": [str(x) for x in (result.get("missing_skills") or [])],
            "present_skills": [str(x) for x in (result.get("present_skills") or [])],
            "required_skills": [str(x) for x in (result.get("required_skills") or [])],
            "relevant_projects": [str(x) for x in (result.get("relevant_projects") or [])],
            "relevant_experience": [str(x) for x in (result.get("relevant_experience") or [])],
            "important_keywords": [str(x) for x in (result.get("important_keywords") or [])],
            "suggestions": [str(x) for x in (result.get("suggestions") or [])],
        }
        return normalized, "live"

    return fallback_match_job(resume_text, parsed_data, job_title, job_description), "demo"


def chat_with_assistant(
    user, user_message: str, history: list[dict], resume_context: str = ""
) -> tuple[str, str]:
    """Returns (assistant_reply, ai_mode)."""
    if is_live_ai_configured():
        check_and_increment_ai_quota(user)
        system = CAREER_ASSISTANT_SYSTEM_PROMPT
        if resume_context:
            system += f"\n\nAuthorized context from the user's latest resume analysis:\n{resume_context[:3000]}"
        messages = [{"role": "system", "content": system}]
        for item in history[-10:]:
            if item.get("role") in ("user", "assistant") and item.get("content"):
                messages.append({"role": item["role"], "content": item["content"]})
        messages.append({"role": "user", "content": user_message})
        reply, _ = call_llm(messages, expect_json=False)
        return str(reply), "live"

    return fallback_career_chat(user_message, resume_context), "demo"


def improve_resume_content(user, text: str, section: str = "general") -> tuple[dict, str]:
    if is_live_ai_configured():
        check_and_increment_ai_quota(user)
        messages = [
            {"role": "system", "content": CONTENT_IMPROVE_SYSTEM_PROMPT},
            {"role": "user", "content": f"Section: {section}\nText to improve:\n{text[:2000]}"},
        ]
        result, _ = call_llm(messages, expect_json=True)
        return {
            "improved_text": str(result.get("improved_text") or text),
            "tips": [str(x) for x in (result.get("tips") or [])],
        }, "live"

    return fallback_improve_content(text, section), "demo"

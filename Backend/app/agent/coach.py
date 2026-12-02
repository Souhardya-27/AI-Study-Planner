from app.agent.llm import llm

# ============================================================
# AI COACH
# ============================================================

def get_ai_coach_response(
    student_message: str,
    plan,
    status_data: dict,
):
    """
    Generate a personalized AI Coach response
    based on the student's study plan and progress.
    """

    # ========================================================
    # BUILD CONTEXT
    # ========================================================

    context = f"""
You are StudyPilot AI Coach.

You are helping a student follow their personalized
study plan.

STUDENT STUDY GOAL: {plan.goal}
EXAM DATE: {plan.exam_date}
DAILY STUDY HOURS: {plan.daily_hours}
CURRENT STUDY STATUS: {status_data.get("status")}
COMPLETION PERCENTAGE: {status_data.get("completion_percentage")}%
COMPLETED TASKS: {status_data.get("completed_tasks")}
TOTAL TASKS: {status_data.get("total_tasks")}
MISSED TASKS: {status_data.get("missed_tasks")}
REMAINING TASKS: {status_data.get("remaining_tasks")}
DAYS REMAINING: {status_data.get("days_remaining")}
REQUIRED DAILY STUDY TIME: {status_data.get("required_daily_minutes")} minutes
AVAILABLE DAILY STUDY TIME: {status_data.get("available_daily_minutes")} minutes
"""

    # ========================================================
    # PROMPT
    # ========================================================

    prompt = f"""
    You are StudyPilot AI Coach.

    Student context:

    STUDY GOAL: {plan.goal}
    EXAM DATE: {plan.exam_date}
    CURRENT STATUS: {status_data.get("status")}
    COMPLETION: {status_data.get("completion_percentage")}%
    COMPLETED TASKS: {status_data.get("completed_tasks")} out of {status_data.get("total_tasks")}
    MISSED TASKS: {status_data.get("missed_tasks")}
    REMAINING TASKS: {status_data.get("remaining_tasks")}
    DAYS REMAINING: {status_data.get("days_remaining")}

    The student says:

    "{student_message}"

    INSTRUCTIONS:

    1. Answer ONLY what the student asks.
    2. Keep the response short and direct.
    3. Do NOT give a full study progress summary unless the student specifically asks about progress.
    4. Do NOT mention completion percentage, missed tasks, remaining tasks, exam details, study goal, subject name, or weak topics unless the student specifically asks about them.
    5. IMPORTANT: For greetings such as "Hi", "Hello", or "Hey", respond with ONLY a simple general greeting.
    6. For greetings, do NOT mention the student's study goal, subject, course, machine learning, progress, plan, or any personalized study information.
    7. A greeting response should be a maximum of 1 sentence.

    Return only the response to the student.
    """

    # ========================================================
    # GENERATE RESPONSE
    # ========================================================

    response = llm.invoke(prompt)

    # ========================================================
    # HANDLE RESPONSE
    # ========================================================

    if hasattr(response, "content"):

        content = response.content

        # ----------------------------------------------------
        # Normal text response
        # ----------------------------------------------------

        if isinstance(content, str):

            return content.strip()

        # ----------------------------------------------------
        # List response from Gemini / LangChain
        # ----------------------------------------------------

        if isinstance(content, list):

            text_parts = []

            for item in content:

                if isinstance(item, dict):

                    if item.get("type") == "text":

                        text = item.get(
                            "text",
                            ""
                        )

                        if text:

                            text_parts.append(
                                str(text)
                            )

                elif isinstance(item, str):

                    text_parts.append(item)

            return " ".join(
                text_parts
            ).strip()

        # ----------------------------------------------------
        # Fallback
        # ----------------------------------------------------

        return str(
            content
        ).strip()


    return str(
        response
    ).strip()
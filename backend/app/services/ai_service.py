import json
from google import genai
from app.core.config import settings


def get_client():
    if not settings.GEMINI_API_KEY:
        raise ValueError("GEMINI_API_KEY is missing. Add it to your .env file.")

    return genai.Client(api_key=settings.GEMINI_API_KEY)


def analyze_ticket(description: str):
    prompt = f"""
    You are an enterprise customer support ticket analyzer.

    Analyze this customer complaint:
    {description}

    Return ONLY valid JSON with these exact keys:
    category: one of Technical, Billing, Account, Delivery, General
    priority: one of Low, Medium, High, Urgent
    sentiment: one of Positive, Neutral, Negative
    summary: a short summary
    next_action: recommended support action
    """

    response = get_client().models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    raw = response.text.strip()
    raw = raw.replace("```json", "").replace("```", "").strip()

    result = json.loads(raw)

    allowed_priorities = {"Low", "Medium", "High", "Urgent"}
    allowed_sentiments = {"Positive", "Neutral", "Negative"}
    allowed_categories = {
        "Technical", "Billing", "Account", "Delivery", "General"
    }

    if result.get("priority") not in allowed_priorities:
        result["priority"] = "Medium"

    if result.get("sentiment") not in allowed_sentiments:
        result["sentiment"] = "Neutral"

    if result.get("category") not in allowed_categories:
        result["category"] = "General"

    return result


def generate_reply(message: str, tone: str = "Professional"):
    allowed_tones = {"Professional", "Friendly", "Concise"}

    if tone not in allowed_tones:
        tone = "Professional"

    prompt = f"""
    You are an experienced customer support representative.

    Write a helpful reply to this customer message:
    {message}

    Tone: {tone}

    Requirements:
    - Be polite and empathetic.
    - Address the customer's concern.
    - Do not invent actions or promises.
    - Use clear and simple language.
    - Return only the reply text.
    """

    response = get_client().models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    return response.text.strip()



from fastapi import APIRouter
from pydantic import BaseModel, Field

from ml_service import analyze_message

router = APIRouter(
    prefix="/api/v1/scan",
    tags=["Message Scanner"]
)


class MessageRequest(BaseModel):
    message: str = Field(
        ...,
        min_length=3,
        max_length=10000
    )


@router.post("/message")
def scan_message(request: MessageRequest):

    # Get prediction and feature explanations
    analysis = analyze_message(request.message)
    prediction = analysis["prediction"]

    # Assign risk level based on prediction
    risk_levels = {
        "normal": "Low",
        "spam": "Medium",
        "scam": "High"
    }

    recommendations = {
        "normal": "No scam indicators identified by this model. Still exercise normal caution.",
        "spam": "Be cautious of unwanted promotional messages. Avoid suspicious links.",
        "scam": "Do not share sensitive information or follow suspicious links."
    }

    return {
        "message": request.message,
        "status": "success",
        "classification": prediction.upper(),
        "risk_level": risk_levels.get(prediction, "Unknown"),
        "recommendation": recommendations.get(
            prediction,
            "Please exercise caution with this message."
        ),
        "influential_features": analysis["influential_features"]
    }
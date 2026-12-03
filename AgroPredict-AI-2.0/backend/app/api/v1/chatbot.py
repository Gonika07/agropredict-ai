import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from app.api.dependencies import get_current_user
from app.core.config import settings
from app.database.session import get_db
from app.models.entities import ChatMessage, ChatSession, User

router = APIRouter(prefix="/chat", tags=["AI Agricultural Chatbot"])


class CreateSessionRequest(BaseModel):
    title: str = Field(default="Agricultural Consultation", max_length=255)


class SendMessageRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=4000)


@router.post("/sessions", status_code=status.HTTP_201_CREATED)
def create_session(
    payload: CreateSessionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = ChatSession(user_id=current_user.id, title=payload.title)
    db.add(session)
    db.commit()
    db.refresh(session)
    return {"id": session.id, "title": session.title, "created_at": session.created_at}


@router.get("/sessions")
def list_sessions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sessions = (
        db.query(ChatSession)
        .filter(ChatSession.user_id == current_user.id)
        .order_by(ChatSession.created_at.desc())
        .all()
    )
    return [{"id": s.id, "title": s.title, "created_at": s.created_at} for s in sessions]


@router.get("/sessions/{session_id}")
def get_session_messages(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = (
        db.query(ChatSession)
        .filter(ChatSession.id == session_id, ChatSession.user_id == current_user.id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat session not found")
    return {
        "id": session.id,
        "title": session.title,
        "messages": [
            {"id": m.id, "role": m.role, "content": m.content, "created_at": m.created_at}
            for m in session.messages
        ],
    }


@router.post("/sessions/{session_id}/messages")
async def send_message(
    session_id: int,
    payload: SendMessageRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = (
        db.query(ChatSession)
        .filter(ChatSession.id == session_id, ChatSession.user_id == current_user.id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat session not found")

    if not settings.LLM_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AgroPredict AI Assistant is awaiting configuration (LLM_API_KEY not set).",
        )

    user_msg = ChatMessage(session_id=session.id, role="user", content=payload.content)
    db.add(user_msg)
    db.commit()

    system_prompt = (
        "You are AgroPredict AI Assistant, a cautious, science-based agricultural advisor. "
        "Provide practical guidance on crops, soil health, irrigation, fertilizers, and pest management. "
        "Explain uncertainty when context is missing and never invent government schemes or statistics."
    )

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={settings.LLM_API_KEY}"
    body = {
        "contents": [
            {"role": "user", "parts": [{"text": f"{system_prompt}\n\nUser question: {payload.content}"}]}
        ]
    }

    async with httpx.AsyncClient(timeout=20.0) as client:
        try:
            res = await client.post(url, json=body)
            res.raise_for_status()
            data = res.json()
            reply_text = data["candidates"][0]["content"]["parts"][0]["text"]
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"LLM provider error: {exc}",
            )

    assistant_msg = ChatMessage(session_id=session.id, role="assistant", content=reply_text)
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)

    return {"role": "assistant", "content": assistant_msg.content, "created_at": assistant_msg.created_at}

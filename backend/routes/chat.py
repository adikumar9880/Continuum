from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Any
from services.claude_service import get_chat_response

router = APIRouter()


class Message(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: list[Message]
    context: dict[str, Any]


@router.post('/chat')
async def chat(payload: ChatRequest):
    """
    Send a message to Continuum AI and get a response.
    Pass the full conversation history and analysis context on every request.
    """
    messages_dicts = [{'role': m.role, 'content': m.content} for m in payload.messages]

    try:
        reply = get_chat_response(messages_dicts, payload.context)
    except ValueError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'Chat service error: {e}')

    return {'message': reply, 'role': 'assistant'}

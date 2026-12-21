import json
import os
from types import SimpleNamespace

os.environ["GROQ_API_KEY"] = "test-groq-key"
os.environ["GROQ_VISION_MODEL"] = "qwen/qwen3.8-27b"

from fastapi.testclient import TestClient

import main

class FakeLLM:
    def __init__(self) -> None:
        self.messages = []

    async def ainvoke(self, messages):
        self.messages = messages
        return SimpleNamespace(content="Hello! How can I help?")


class FakeVisionLLM:
    def __init__(self, content: str) -> None:
        self.content = content
        self.messages = []

    async def ainvoke(self, messages):
        self.messages = messages
        return SimpleNamespace(content=self.content)


def test_ask_uses_supplied_order_data_and_follow_up_turns(monkeypatch) -> None:
    fake_llm = FakeLLM()
    monkeypatch.setattr(main, "llm", fake_llm)
    client = TestClient(main.app)

    response = client.post(
        "/ask",
        json={
            "question": "Where is my order?",
            "order_context": [
                {
                    "order_ref": "ABCD1234",
                    "status": "OUT_FOR_DELIVERY",
                    "restaurant": "Test Restaurant",
                    "items": [{"name": "Soup", "quantity": 1, "unit_price": 250}],
                    "total": 290,
                    "payment_method": "UPI",
                    "payment_status": "PAID",
                },
            ],
            "conversation": [
                {"role": "customer", "content": "I placed an order."},
                {"role": "assistant", "content": "I can check that."},
            ],
        },
    )

    assert response.status_code == 200
    assert response.json()["answer"] == "Hello! How can I help?"
    assert "ABCD1234" in fake_llm.messages[0][1]
    assert "OUT_FOR_DELIVERY" in fake_llm.messages[0][1]
    assert fake_llm.messages[1:] == [
        ("human", "I placed an order."),
        ("assistant", "I can check that."),
        ("human", "Where is my order?"),
    ]


def test_refund_evidence_analysis_returns_qwen_score_for_admin_review(monkeypatch) -> None:
    fake_vision_llm = FakeVisionLLM(json.dumps({
        "category": "SUSPICIOUS",
        "explanation": "The evidence appears inconsistent with the complaint.",
        "evidence_observations": ["Visible image artifacts are inconclusive."],
        "complaint_relevance": "The image does not clearly show the reported damage.",
        "confidence": 0.7,
        "ai_generated_score": 82,
    }))
    monkeypatch.setattr(main, "vision_llm", fake_vision_llm)
    client = TestClient(main.app)

    response = client.post(
        "/api/ai/image/analyze",
        json={
            "claim_id": "claim-123",
            "reason": "DAMAGED_FOOD",
            "complaint": "The meal was damaged.",
            "images": [{
                "secure_url": (
                    "https://api.cloudinary.com/v1_1/demo/image/download"
                    "?public_id=refund-evidence%2Fphoto&format=jpg&expires_at=1900000000"
                    "&signature=signed"
                ),
            }],
        },
    )

    assert response.status_code == 200
    result = response.json()
    assert result["ai_generated_score"] == 82
    assert result["ai_generated_verdict"] == "LIKELY_AI_GENERATED"
    assert result["model"] == "qwen/qwen3.8-27b"
    assert fake_vision_llm.messages[1][1][1]["image_url"]["url"].startswith(
        "https://api.cloudinary.com/"
    )


def test_refund_evidence_analysis_rejects_non_private_image_urls() -> None:
    client = TestClient(main.app)

    response = client.post(
        "/api/ai/image/analyze",
        json={
            "claim_id": "claim-123",
            "reason": "DAMAGED_FOOD",
            "complaint": "The meal was damaged.",
            "images": [{"secure_url": "https://example.com/image.jpg"}],
        },
    )

    assert response.status_code == 422


def test_ai_generated_score_labels_use_inconclusive_middle_band() -> None:
    assert main.classify_ai_generated_score(70) == "LIKELY_AI_GENERATED"
    assert main.classify_ai_generated_score(69) == "INCONCLUSIVE"
    assert main.classify_ai_generated_score(30) == "LIKELY_NOT_AI_GENERATED"
    assert main.classify_ai_generated_score(31) == "INCONCLUSIVE"

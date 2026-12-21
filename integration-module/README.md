# Foodie Hub AI API

This FastAPI service uses Groq to answer customer questions using order summaries supplied by the authenticated Express backend. The backend verifies the customer and never gives FastAPI direct database access. Refund evidence is assessed by Qwen 3.8 27B through Groq; support-chat images remain unassessed.

## Setup

Create `.env` from `.env.example`, then set `GROQ_API_KEY`, `GROQ_MODEL`, and `GROQ_VISION_MODEL`. Do not commit the `.env` file.

```powershell
py -3.12 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

The service info endpoint is `GET http://127.0.0.1:8000/`.

## API

- `POST /ask` - accepts `question`, recent `conversation` turns, and verified `order_context`; returns `{"question":"...","answer":"..."}`.
- `POST /api/ai/image/analyze` - accepts refund claim details and up to three short-lived authenticated Cloudinary image URLs; returns a visual evidence assessment and a heuristic AI-generated score from 0 to 100.
- `GET /` - API info.

The image score is not a calibrated probability or proof of image origin. Scores of 70 or higher are labeled likely AI-generated, scores of 30 or lower likely not AI-generated, and scores in between inconclusive. The score is shown only as an aid to admin review; an admin must make the final approve/reject decision. Approval is recorded in the system but does not issue a payment-provider refund. Order context excludes delivery addresses and payment credentials. Bind FastAPI to loopback as shown above; the browser should access it through Express.
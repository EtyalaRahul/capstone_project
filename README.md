# Foodie Hub 

Foodie Hub is a food-delivery application with a React/Vite frontend, an Express/MongoDB API, and a separate experimental Python integration module.

## Project layout

- `frontend/` - React application for customers, restaurant owners, delivery partners, admins, and Foodie Hub operations staff.
- `backend/` - Express REST API, Mongoose models, authorization, order assignment, notifications, and refund workflows.
- `integration-module/` - FastAPI Groq service for customer-support conversations and order-status questions.

## Requirements

- Node.js with npm
- MongoDB connection string
- Cloudinary account for image uploads
- Groq API key for customer-support conversations

### Local setup

1. If `backend/.env` does not exist, copy `backend/.env.example` to it; otherwise preserve existing values and add only missing configuration. Set the required MongoDB, JWT, Cloudinary, and port values.
2. If `integration-module/.env` does not exist, copy `integration-module/.env.example` to it; otherwise preserve existing values, including `GROQ_API_KEY`. Never put the Groq API key in the Node or frontend environment.
3. Set `AI_SERVICE_BASE_URL=http://127.0.0.1:8000` in `backend/.env`. Do not commit either `.env` file.
4. Set `RESEND_API_KEY` and `PASSWORD_RESET_EMAIL_FROM` in `backend/.env` to enable password reset emails.
5. Install and start the backend:

   ```powershell
   cd backend
   npm install
   npm run dev
   ```

6. In another terminal, start the FastAPI AI service:

   ```powershell
   cd integration-module
   py -3.12 -m venv .venv
   .venv\Scripts\python.exe -m pip install -r requirements.txt
   .venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
   ```

7. In another terminal, install and start the frontend:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

The Vite development server proxies `/api` requests to `http://localhost:3000`. The API and AI health checks are available at `http://localhost:3000/api/health` and `http://127.0.0.1:8000/health`.

## Validation

Run backend tests:

```powershell
cd backend
npm test
```

Run frontend lint and production build:

```powershell
cd frontend
npm run lint
npm run build
```

## Main workflows

- Customers browse restaurants, place and track orders, and submit refund claims for delivered orders. Checkout supports COD and an instant-success UPI demo flow; demo UPI orders are marked paid without processing a real payment. The frontend calls only the Express API; FastAPI is internal to the backend.
- Signed-in customers can ask about their orders and attach images to support issues in the chat. Image analysis is not enabled yet.
- Restaurant owners manage restaurant/menu information and progress orders. Marking an order ready starts PIN-code-based delivery-partner assignment.
- Delivery partners accept or reject offered deliveries and progress accepted orders through pickup and delivery.
- Admins can approve or reject delivery partners after registration. Document verification is not currently required for that decision; uploaded identity and vehicle-registration images remain private.
- Admins manage platform users, restaurants, and delivery-partner approvals.
- Foodie Hub team members review restaurant applications and refund claims. Claims remain available for human review if the legacy refund AI endpoints are unavailable; authorized team members make final refund decisions.
- Authenticated users can change their password, request a one-use reset link, and view in-app order/application/refund notifications. Admins can inspect the audit trail.

Refund evidence uses authenticated Cloudinary assets and short-lived signed links. FastAPI sends those controlled image references to Groq for visual assessment; configure Groq only in `integration-module/.env` and keep all service credentials server-side.

See [integration-module/README.md](./integration-module/README.md) for the AI service setup, [backend/README.md](./backend/README.md) for API details, and [frontend/README.md](./frontend/README.md) for frontend-specific setup.

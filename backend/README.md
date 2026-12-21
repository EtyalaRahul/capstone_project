# Foodie Hub API

The backend is a modular Express and MongoDB API. Controllers handle HTTP requests, services implement workflows, Mongoose models persist domain data, and middleware handles authentication, role checks, validation, uploads, rate limits, and errors.

## Setup

1. If `.env` does not exist, copy `.env.example` to `.env`; otherwise preserve its existing values and add only missing settings.
2. Configure `MONGO_URI`, `JWT_SECRET_KEY`, the Cloudinary credentials, and `PORT`.
3. Set `AI_SERVICE_BASE_URL` to connect to the Python FastAPI service; keep `GROQ_API_KEY` only in the Python service environment.
4. Configure `RESEND_API_KEY` and `PASSWORD_RESET_EMAIL_FROM` to deliver password-reset emails through Resend.
5. Install dependencies and start the API:

   ```powershell
   npm install
   npm run dev
   ```

The server connects to MongoDB before listening. `GET /api/health` reports API availability.

## Environment

Required:

- `MONGO_URI`
- `PORT`
- `JWT_SECRET_KEY`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Optional:

- `AI_SERVICE_BASE_URL`, `AI_SERVICE_TIMEOUT_MS`
- `RESEND_API_KEY`, `PASSWORD_RESET_EMAIL_FROM`
- `FRONTEND_URL` (required in production)
- `NODE_ENV`
- `DELIVERY_FEE`, `FREE_DELIVERY_THRESHOLD`, `TAX_RATE`, `DISCOUNT_THRESHOLD`, `DISCOUNT_AMOUNT`
- `DEFAULT_ADMIN_EMAIL`, `DEFAULT_ADMIN_PASSWORD`, `DEFAULT_ADMIN_PHONE`

Never commit `.env` files or expose API credentials to the frontend.

## Roles

- `CUSTOMER`
- `RESTAURANT_OWNER`
- `DELIVERY_PARTNER`
- `FOODIE_HUB_TEAM`
- `ADMIN`

## API areas

All API routes use the `/api` prefix. Authenticated endpoints require a bearer token unless otherwise indicated.

- Health: `GET /api/health`
- Authentication: `/api/auth` (`POST /register`, `POST /login`, `POST /password/forgot`, `POST /password/reset`, `PATCH /password`, `GET /me`, `PATCH /profile`)
- Restaurants: `/api/restaurants`
- Menu: `/api/restaurants/:restaurantId/menu` and `/api/menu/:foodId`
- Customer orders: `/api/orders` (create, list, inspect, cancel)
- Restaurant order operations: `/api/restaurant/orders` and `/api/restaurant/dashboard`
- Delivery: `/api/delivery/orders`, `/api/delivery/dashboard`, and `POST /api/delivery/profile/application` (multipart scanned identity and vehicle-registration images)
- Admin: `/api/admin` (dashboard, team-member creation, users, restaurants, delivery partners, orders, transactions, refund review/decisions, approvals, audit logs)
- Notifications: `/api/notifications`
- Customer support: `POST /api/support/chat` and `POST /api/support/issues` (customer only; issue images are private)
- Customer refund claims: `/api/refunds` (create/list claims, conversation messages, evidence uploads)
- Foodie Hub team: `/api/team` (restaurant application review)

Role authorization and request validation are enforced by the API; frontend route guards are not a substitute for them.

## AI service integration

The customer-support request path is React → JWT-authenticated Express API → local FastAPI `/ask` → Groq. Express verifies the customer's identity, fetches only that customer's latest 20 order summaries, and sends those summaries with recent chat turns. It does not send delivery addresses or payment credentials. Chat images are stored privately in Cloudinary with a MongoDB support-issue record; they are not sent to Groq for analysis. Keep FastAPI bound to loopback; the browser never receives the Groq API key. Refund evidence analysis uses Qwen 3.8 27B through Groq and receives only short-lived signed URLs for authenticated Cloudinary assets. The returned AI-generated score is a heuristic review signal, not proof.

The FastAPI app also serves refund image analysis at `/api/ai/image/analyze`. The separate refund conversation endpoints `/api/ai/chat/start` and `/api/ai/chat/message` are not implemented, so those assistant interactions remain unavailable. Refund approval/rejection is admin-only and records a decision; no payment-provider refund is issued automatically.

Run the AI service separately using the setup in `../integration-module/README.md`. The backend times out AI calls after `AI_SERVICE_TIMEOUT_MS` and retries transient connection failures once; FastAPI retries transient Groq provider failures once. Groq outages remain visible to the user; submitted claims and evidence are preserved for human review.

## Delivery assignment

When a restaurant marks an order ready, the API offers it to available delivery partners whose service PIN codes match. Automatic workload assignment may select an initial partner, but the offer remains visible to matching partners until one accepts; the first successful acceptance claims it atomically. Postal-code matching trims surrounding whitespace for older orders. Partners can accept or reject their offers, and rejections are recorded for that partner.

## Payment methods

Orders support cash on delivery and a demo UPI option. Demo UPI orders are marked `PAID` immediately when created; this flow does not contact a UPI provider or transfer money. Do not treat demo UPI records as real collected payments.

## Refund review and evidence

Refund claims are limited to delivered orders owned by the requesting customer and items present in those orders. Qwen may assess visual relevance and estimate whether evidence appears AI-generated, but only admins can finalize a refund decision. New evidence is uploaded to Cloudinary with authenticated delivery; API responses generate signed access URLs that expire after five minutes. Older claims may retain their original public evidence URLs.

Admins can approve or reject a delivery partner while the account is pending, without requiring uploaded documents. If documents are submitted, they are stored as authenticated Cloudinary assets; only the admin delivery-partner queue receives five-minute signed links. Rejected partners receive the recorded review reason.

Forgot-password tokens are stored as SHA-256 hashes, expire after 15 minutes, and are one-use. Successful resets and authenticated password changes increment the user's token version, invalidating existing sessions. Reset-email sending requires the Resend environment variables above. Administrative and team review decisions are recorded in `/api/admin/audit-logs`; order, application, and refund updates also generate in-app notifications.

## Operational notes

- Password-reset requests use a generic response whether or not an account exists. Delivery failures are logged server-side; configure and monitor Resend to ensure messages are delivered.
- Audit events and notifications are separate writes after their related business updates. A write failure can therefore leave the business action committed while the API reports an error; use a transactional outbox or database transactions if all-or-nothing delivery is required.
- Delivery workload reservations use an atomic partner-version check. The stored active-assignment count is raised to at least the active-order aggregate when selecting a partner, so existing active orders are included on the next assignment. Stale higher counts caused by direct database edits may require manual reconciliation.

## Tests

```powershell
npm test
```

The seed command (`npm run seed`) clears existing orders, users, restaurants, and food items before inserting sample data. Use it only with a disposable development database.

# Foodie Hub frontend

The frontend is a React application built with Vite. Its route and navigation surfaces support customers, restaurant owners, delivery partners, administrators, and Foodie Hub operations staff.

## Setup

```powershell
npm install
npm run dev
```

Vite proxies `/api` requests to `http://localhost:3000`. Set `VITE_API_BASE_URL` only when the API should use a different base URL.

## Scripts

- `npm run dev` - start the local Vite server
- `npm run lint` - run ESLint
- `npm run build` - create a production build
- `npm run preview` - preview the production build locally

## Main pages

- Customer browsing, checkout, orders, and refund claims
- Customer-only support chat for recent order details and status
- Restaurant management, menu/profile editing, and order processing
- Delivery partner order offers and active deliveries
- Admin platform management
- Admin refund review and Foodie Hub team restaurant application review

Authorization is enforced by the backend; frontend route restrictions provide navigation and user experience, not API security.

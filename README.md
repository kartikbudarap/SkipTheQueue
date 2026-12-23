# SkipTheQueue

SkipTheQueue is a full-stack campus e-canteen application for browsing menus, placing and tracking orders, processing payments, and verifying pickups. It provides separate dashboards for customers, staff, and administrators.

## Features

- Browse and search menu items by category
- Persistent cart with server-verified item prices and quantities
- Customer, staff, and administrator dashboards
- JWT authentication, email OTPs, password reset, and email verification
- Razorpay Test Mode checkout or a signed local demo payment flow
- Live order creation and status updates through Socket.io
- Encrypted, expiring QR/PIN pickup credentials
- Staff pickup verification and payment-safe status transitions
- Revenue and order analytics with report export
- Menu, restaurant profile, and user profile management
- Cloudinary image uploads for menu items, avatars, and restaurant logos

## Tech Stack

| Area | Technology |
| --- | --- |
| Frontend | React 19, Vite 7, React Router 7, Tailwind CSS 4 |
| UI and Data | Recharts, Lucide React, socket.io-client |
| QR and Pickup | qrcode.react, html5-qrcode |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs, Nodemailer |
| Payments | Razorpay and a local demo payment fallback |
| Uploads | Multer, Cloudinary |
| Realtime | Socket.io |

## Repository Structure

```text
SkipTheQueue/
├── backend/
│   ├── src/
│   │   ├── config/       # Database, CORS, and Cloudinary configuration
│   │   ├── controllers/  # HTTP request handlers
│   │   ├── middleware/   # Authentication, authorization, uploads, security
│   │   ├── models/       # Mongoose models
│   │   ├── realtime/     # Socket.io setup and order events
│   │   ├── routes/       # Express routes
│   │   ├── scripts/      # Demo data setup
│   │   ├── services/     # Auth, email, payment, pickup, and image logic
│   │   └── utils/        # Pricing and workflow helpers
│   ├── uploads/          # Legacy locally served images
│   ├── server.js         # Server startup
│   └── .env.example
└── e-canteen/
    ├── src/
    │   ├── app/          # Application shell, providers, and routes
    │   ├── features/     # Auth, customer, staff, and admin workflows
    │   └── shared/       # Shared UI, API client, hooks, and utilities
    ├── vite.config.js
    └── package.json
```

## Prerequisites

- Node.js 18 or later
- npm
- MongoDB running locally or a MongoDB Atlas connection string

## Backend Setup

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

The backend loads `backend/.env` and starts on `http://localhost:5000` by default.

### Required Environment Variables

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | JWT signing and verification secret |

If a separate pickup or OTP secret is not configured, the backend falls back to `JWT_SECRET`.

### Optional Environment Variables

| Variable | Purpose | Default |
| --- | --- |
| `PORT` | Backend port | `5000` |
| `CLIENT_URL` | Allowed frontend origin(s), separated by commas | `http://localhost:5173` plus built-in local origins |
| `NODE_ENV` | Environment mode | Development |
| `OTP_SECRET` | Secret used to sign and hash OTP data | `JWT_SECRET` |
| `PICKUP_SECRET` | Secret used for encrypted pickup credentials | `JWT_SECRET` |
| `PICKUP_TTL_SECONDS` | Pickup credential lifetime | `1800` |
| `EMAIL_USER` | Gmail/Nodemailer account | None |
| `EMAIL_PASS` | Gmail app password | None |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | None |
| `CLOUDINARY_API_KEY` | Cloudinary API key | None |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | None |
| `CLOUDINARY_URL` | Alternative complete Cloudinary configuration URL | None |
| `RAZORPAY_KEY_ID` | Razorpay Test Mode key ID | None |
| `RAZORPAY_KEY_SECRET` | Razorpay Test Mode key secret | None |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook signature secret | None |

Example `.env`:

```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://localhost:27017/e-canteen
JWT_SECRET=replace_with_a_long_random_secret
OTP_SECRET=replace_with_a_separate_long_random_secret
PICKUP_SECRET=replace_with_a_separate_long_random_secret
PICKUP_TTL_SECONDS=1800

EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-gmail-app-password

CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

RAZORPAY_KEY_ID=rzp_test_replace_me
RAZORPAY_KEY_SECRET=replace_me
RAZORPAY_WEBHOOK_SECRET=replace_with_your_webhook_secret
```

In production, `JWT_SECRET` must contain at least 32 characters.

## Frontend Setup

```powershell
cd e-canteen
npm install
```

Create `e-canteen/.env` when the API is not running at `http://localhost:5000`:

```env
VITE_API_URL=http://localhost:5000
```

The frontend also proxies `/api` and `/uploads` to `http://localhost:5000` in Vite development mode.

## Run Locally

Start MongoDB, then open two terminals.

Backend:

```powershell
cd backend
npm run dev
```

Frontend:

```powershell
cd e-canteen
npm run dev
```

Open `http://localhost:5173`.

## Demo Accounts

The demo seeder is available through `POST /api/init-demo` in non-production environments and replaces existing users, menu items, and orders.

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@food.com` | `admin123` |
| Staff | `staff@food.com` | `staff123` |
| Customer | `user@food.com` | `user123` |

To initialize demo data, sign in as an administrator and call:

```powershell
curl.exe -X POST http://localhost:5000/api/init-demo `
  -H "Authorization: Bearer YOUR_ADMIN_JWT"
```

> [!WARNING]
> The demo seeder deletes existing demo users and all existing users, food items, and orders before inserting the sample data.

## Payments

The payment flow is:

1. The customer submits cart items to `POST /api/payment/razorpay/order`.
2. The backend reads current prices from MongoDB and creates a checkout session.
3. The customer completes checkout or a local demo payment.
4. `POST /api/payment/razorpay/verify` verifies the result and creates the order.
5. Direct `POST /api/orders` requests are rejected.

When Razorpay keys are absent, development mode uses a signed demo session. Demo payments are disabled in production. Razorpay webhooks use the raw request body and require `RAZORPAY_WEBHOOK_SECRET`.

## Pickup Verification

When staff move a paid order to `ready`, the backend creates encrypted pickup credentials containing:

- An encrypted QR token
- A six-digit fallback PIN
- An expiration timestamp
- HMAC hashes for timing-safe verification

Only a staff or administrator account can verify pickup credentials. A ready order must be completed through the pickup endpoint rather than a normal status update.

## Real-Time Events

Socket.io connections use the same JWT token as the HTTP API.

| Event | Direction | Description |
| --- | --- | --- |
| `realtime:ready` | Server to client | Confirms the Socket.io connection |
| `orders:snapshot` | Server to client | Sends recent orders after connection |
| `order:created` | Server to client | Broadcast after payment verification creates an order |
| `order:updated` | Server to client | Broadcast after an order status change |

## API Reference

All API routes are prefixed with `/api`. Protected routes require `Authorization: Bearer <JWT>`.

### Authentication

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Register and request email verification |
| POST | `/api/auth/login` | Public | Log in |
| GET | `/api/auth/me` | Authenticated | Get the current user |
| POST | `/api/auth/forgot-password` | Public | Request a password reset OTP |
| POST | `/api/auth/verify-otp` | Public | Verify a password reset OTP |
| POST | `/api/auth/reset-password` | Public | Reset the password |
| POST | `/api/auth/resend-otp` | Public | Resend a password reset OTP |
| POST | `/api/auth/verify-email` | Public | Verify an email address |
| POST | `/api/auth/resend-verification` | Public | Resend verification email |

### Menu and Restaurant

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/food-items` | Public | List food items |
| GET | `/api/food-items/data/categories` | Public | List categories |
| GET | `/api/food-items/:id` | Public | Get a food item |
| POST | `/api/food-items` | Admin | Create a food item |
| PUT | `/api/food-items/:id` | Admin | Update a food item |
| DELETE | `/api/food-items/:id` | Admin | Delete a food item |
| GET | `/api/restaurant` | Public | Get restaurant details |
| PUT | `/api/restaurant` | Admin | Update restaurant details |

### Orders and Pickup

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/orders` | Authenticated | List role-filtered orders |
| GET | `/api/orders/:id` | Authenticated | Get an order |
| POST | `/api/orders` | Authenticated | Disabled; use verified payment flow |
| PATCH | `/api/orders/:id/status` | Staff/Admin | Update an allowed order status |
| GET | `/api/orders/stats/overview` | Staff/Admin | Get order statistics |
| GET | `/api/orders/analytics/overview` | Admin | Get dashboard analytics |
| GET | `/api/orders/reports/rows` | Admin | Get report rows |
| GET | `/api/orders/:id/pickup-pass` | Customer | Get the customer's pickup pass |
| POST | `/api/orders/:id/pickup-pass/reissue` | Staff/Admin | Reissue a pickup pass |
| POST | `/api/orders/:id/verify-pickup` | Staff/Admin | Verify QR/PIN and complete pickup |

### Payments and Users

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/payment/razorpay/order` | Authenticated | Create a provider or demo checkout |
| POST | `/api/payment/razorpay/verify` | Authenticated | Verify payment and create an order |
| POST | `/api/payment/razorpay/webhook` | Razorpay signature | Process captured-payment events |
| GET | `/api/payment/status` | Public | Report payment mode and configuration |
| GET | `/api/users/profile` | Authenticated | Get profile |
| PUT | `/api/users/profile` | Authenticated | Update profile or avatar |
| PUT | `/api/users/change-password` | Authenticated | Change password |

### Utility

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Health check |
| POST | `/api/init-demo` | Admin, non-production | Replace data with demo records |

## Available Scripts

### Backend

| Command | Description |
| --- | --- |
| `npm run dev` | Start with nodemon |
| `npm start` | Start the API |

### Frontend

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite |
| `npm run build` | Create a production build |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview the production build |

## Security Notes

- Passwords are hashed with bcrypt
- API routes use JWT authentication and role authorization
- Pickup credentials use AES-256-GCM, HMAC-SHA256, and timing-safe comparisons
- JSON request bodies are limited to 1 MB
- The server adds common browser security headers
- The Razorpay webhook route is registered before JSON parsing so the signature can verify the raw body

## Author

**Kartikean Budarap**

- GitHub: [@kartikbudarap](https://github.com/kartikbudarap)
- LinkedIn: [Kartikean Budarap](https://www.linkedin.com/in/kartikean-budarap-29722b2b1/)
- Email: kartikbudarap@gmail.com

## Support

Open an issue in the repository or email kartikbudarap@gmail.com.

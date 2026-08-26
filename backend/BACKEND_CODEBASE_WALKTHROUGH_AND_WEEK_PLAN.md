# Backend Codebase Walkthrough and Week Plan

## Study window

- Dates: Monday, 24 August 2026 to Saturday, 29 August 2026
- Daily time: 10:00 AM to 12:00 PM
- Available time: 12 hours
- Expected time for the complete first walkthrough: about 10 hours
- Recommended finish: Friday, 28 August
- Saturday, 29 August: optional consolidation, manual API tracing, and viva/demo preparation

This plan covers only the `backend` directory. It does not include the React frontend.

## What the backend does

The backend is an Express 5 and MongoDB API for a campus food-ordering system. It provides:

- JWT authentication and role authorization for users, sellers, and admins
- Email-verification and password-reset OTP flows
- Public menu browsing and admin menu management
- Server-authoritative order pricing
- Razorpay checkout with a signed local demo fallback
- Idempotent paid-order creation
- A controlled order-status workflow
- Encrypted QR/PIN pickup verification
- Role-scoped Socket.IO updates
- Admin analytics and reports
- Profile, restaurant, and Cloudinary image management
- Demo-data initialization for development

The active backend contains roughly 3,291 lines of JavaScript. It uses CommonJS modules (`require` and `module.exports`).

## The main mental model

```text
Client HTTP request
  -> Express application
  -> global middleware
  -> route module
  -> authentication / authorization / upload middleware
  -> controller
  -> service or utility for reusable business logic
  -> Mongoose model
  -> MongoDB
  -> JSON response

Order changes
  -> controller/service saves the order
  -> realtime event emitter
  -> Socket.IO role and user rooms
  -> connected dashboards
```

The most important architectural rule is that controllers handle HTTP concerns, while services and utilities hold reusable business rules. Mongoose models define persistence, validation, indexes, hooks, and document structure.

## Startup sequence

### `server.js`

This is the process entry point.

1. Loads `.env` from the backend directory.
2. Validates that `JWT_SECRET` exists.
3. Requires at least 32 characters for `JWT_SECRET` in production.
4. Connects to MongoDB through `src/config/db.js`.
5. Wraps the Express app in a Node HTTP server.
6. Attaches Socket.IO to that same server.
7. Listens on `PORT`, defaulting to `5000`.
8. Logs a startup failure and exits with status 1 if initialization fails.

### `src/app.js`

This creates and configures the Express application.

Middleware order matters:

```text
security headers
  -> CORS
  -> raw Razorpay webhook route
  -> JSON and URL-encoded body parsers
  -> legacy /uploads static files
  -> API route modules
  -> health and demo routes
  -> unexpected-error handler
  -> unknown-route handler
```

The Razorpay webhook is intentionally registered before `express.json()`. Razorpay signatures must be calculated from the original raw bytes; parsing the body first would break signature verification.

The application limits JSON and URL-encoded bodies to 1 MB, disables `x-powered-by`, keeps legacy `/uploads` URLs readable, and returns a structured response for unknown routes. New images are delivered by Cloudinary.

## Directory and file walkthrough

### Entry point and configuration

| File | Responsibility |
| --- | --- |
| `server.js` | Environment validation, database connection, HTTP server creation, Socket.IO initialization, and process startup. |
| `src/app.js` | Global Express middleware, route mounting, raw webhook handling, static uploads, health check, demo initialization endpoint, and final error handlers. |
| `src/config/db.js` | Connects Mongoose to `MONGODB_URI` or the local fallback database. |
| `src/config/cloudinary.js` | Configures the Cloudinary v2 SDK from `CLOUDINARY_URL` or separate credential variables. |
| `src/config/cors.js` | Builds the allowed-origin set from `CLIENT_URL` plus local development origins and supplies the callback used by Express and Socket.IO. |

### Middleware

| File | Responsibility |
| --- | --- |
| `src/middleware/auth.js` | Extracts a Bearer token, verifies JWT claims, reloads the user from MongoDB, attaches it as `req.user`, and provides `authorize(...roles)`. |
| `src/middleware/security.js` | Adds content-type, frame, referrer, permissions, resource-policy, and production HSTS headers. |
| `src/middleware/upload.js` | Keeps one JPEG/PNG/WebP/GIF image in memory, limits it to 5 MB, and passes its buffer to the Cloudinary image service. |

### Route modules

Route files contain path/method definitions and middleware composition. They should stay thin.

| File | Mounted path | Main area |
| --- | --- | --- |
| `src/routes/auth.routes.js` | `/api/auth` | Registration, login, session lookup, email verification, and password reset. |
| `src/routes/food-items.routes.js` | `/api/food-items` | Public menu reads and admin-only menu CRUD. |
| `src/routes/orders.routes.js` | `/api/orders` | Role-filtered order reads, status changes, pickup, analytics, and reports. |
| `src/routes/payment.routes.js` | `/api/payment` | Checkout creation, browser payment verification, and gateway status. |
| `src/routes/restaurant.routes.js` | `/api/restaurant` | Public restaurant details and admin-only updates. |
| `src/routes/users.routes.js` | `/api/users` | Current-user profile and password changes. |

In `orders.routes.js`, static paths such as `/analytics/overview` are declared before `/:id`. Otherwise Express could interpret `analytics` as an order ID.

### Mongoose models

#### `src/models/User.js`

Stores identity and profile data:

- `fullname`, normalized unique `email`, and password hash
- `role`: `user`, `seller`, or `admin`
- phone, address, and Cloudinary avatar URL/public ID
- seller fields: shift timing, experience, and specialization
- email-verification state
- timestamps

Its custom `toJSON()` removes the password before serialization. Public registration always assigns the `user` role in the controller; clients cannot self-register as staff.

#### `src/models/FoodItem.js`

Stores menu information:

- name, description, Cloudinary image URL/public ID, and ingredients
- price and category
- availability and popularity flags
- timestamps

Indexes support text search, category filtering, and availability filtering.

#### `src/models/Order.js`

This is the central domain model. It stores:

- readable `orderNumber`
- owning user
- item snapshots containing food-item ID, name, price, and quantity
- total and customer details
- current status and complete status history
- pickup hashes, encrypted credentials, expiry, and verification details
- payment provider data and payment status
- timestamps

Item name and price snapshots preserve historical accuracy after a menu item changes.

The pre-save hook creates an order number and inserts the initial status-history record. Indexes optimize user history, status queries, pickup-token lookup, and payment deduplication.

#### `src/models/PaymentSession.js`

Stores the trusted checkout state before an order exists:

- customer and provider order ID
- server-priced amount in paise
- item snapshots
- customer details
- demo flag
- lifecycle status: `pending`, `processing`, `completed`, or `failed`
- final order reference
- expiry time

The unique provider order ID and atomic status claim are central to payment idempotency. A TTL index removes expired sessions.

#### `src/models/OTP.js`

Stores:

- normalized email
- hidden HMAC hash of the OTP
- purpose: password reset or email verification
- expiry, attempt count, and used state

The plaintext OTP is never stored. MongoDB removes expired documents through a TTL index.

#### `src/models/Restaurant.js`

Stores the singleton public canteen profile: name, phone, email, address, opening hours, description, Cloudinary logo URL/public ID, and social-media fields. The static `getRestaurant()` method returns the existing record or creates a default record.

### Controllers

Controllers translate requests into database or service operations and choose HTTP response codes.

| File | Main behavior |
| --- | --- |
| `auth.controller.js` | Two-stage registration, login, role/workspace matching, email-verification enforcement, and `/me`. |
| `email-verification.controller.js` | Consumes verification OTPs, marks users verified, and resends codes. |
| `password.controller.js` | Account-enumeration-safe reset requests, OTP verification, scoped reset tokens, atomic OTP consumption, and password updates. |
| `user.controller.js` | Reads/updates the current profile, handles avatar replacement, adds seller fields, and changes passwords. |
| `restaurant.controller.js` | Reads the singleton restaurant and performs admin updates/logo replacement. |
| `food-item.controller.js` | Builds escaped menu filters and implements create/read/update/delete/category operations. |
| `order.controller.js` | Applies role-based visibility, returns order details, blocks direct unpaid creation, and enforces status transitions. |
| `pickup.controller.js` | Returns the owner’s pickup pass, reissues staff passes, validates PIN/QR credentials, and atomically completes pickup. |
| `payment.controller.js` | Creates Razorpay/demo checkout sessions, verifies browser callbacks, processes signed webhooks, and reports gateway mode. |
| `order-analytics.controller.js` | Produces summary counts, faceted analytics, daily revenue, top items, recent orders, and report rows. |

### Services

#### `src/services/auth.service.js`

Reusable identity helpers:

- normalizes email addresses
- validates registration input
- hashes passwords with bcrypt using 12 rounds
- compares passwords
- creates 24-hour auth JWTs
- creates and reads 10-minute password-reset JWTs
- converts a user into a safe public response
- exposes a development OTP only outside production when delivery fails

#### `src/services/email.service.js`

OTP lifecycle:

1. Generates a cryptographically random six-digit OTP.
2. Hashes it with HMAC-SHA256 using `OTP_SECRET` or `JWT_SECRET`.
3. Invalidates older unused OTPs for the same email and purpose.
4. Stores the hash with a 10-minute expiry.
5. Sends the plaintext OTP through Nodemailer.
6. Allows at most five incorrect attempts.
7. Atomically marks a valid OTP used when it is consumed.

In development, failed email delivery logs the OTP and returns it through the controlled development response path. Production delivery failure becomes an error.

#### `src/services/payment.service.js`

Contains the payment system’s reusable core:

- detects whether Razorpay keys exist
- creates the Razorpay client
- creates and timing-safely compares HMAC signatures
- creates and verifies signed local-demo tokens
- stores trusted checkout sessions
- calculates totals from stored item snapshots
- atomically claims a pending session
- creates one paid order
- reconnects duplicate callbacks to the existing order
- emits `order:created`
- restores a failed processing session to pending so confirmation can retry

#### `src/services/pickup.service.js`

Creates pickup credentials, stores only hashes plus encrypted display data, sets the configured expiry, and validates either a six-digit PIN or QR token.

#### `src/services/image.service.js`

Streams Multer memory buffers to role-specific Cloudinary folders, returns the `secure_url` and `public_id`, deletes replaced assets with CDN invalidation, and falls back to legacy local-file cleanup for records created before Cloudinary was enabled.

### Utilities

| File | Responsibility |
| --- | --- |
| `src/utils/orderPricing.js` | Validates quantities, reloads requested items from MongoDB, rejects missing/unavailable items, calculates in paise, and enforces the ₹50 minimum. |
| `src/utils/orderWorkflow.js` | Defines every order status and permitted state transition. |
| `src/utils/pickupSecurity.js` | Creates PIN/token credentials, HMAC hashes, AES-256-GCM encryption/decryption, and timing-safe comparison. |
| `src/utils/localUploads.js` | Backward-compatible cleanup for legacy `/uploads/...` records; it refuses to delete outside the uploads directory. |

### Realtime

#### `src/realtime/socket.js`

Socket.IO shares the HTTP server and CORS policy with Express.

Connection flow:

1. Reads JWT from `socket.handshake.auth.token`.
2. Verifies the token and reloads the user.
3. Joins `user:<userId>` and `role:<role>` rooms.
4. Sends `orders:snapshot` containing only orders visible to that role.
5. Sends `realtime:ready`.

Order events are sent to seller/admin rooms and the owning customer’s personal room. The public emitter functions are `emitOrderCreated()` and `emitOrderUpdated()`.

### Demo-data script

#### `src/scripts/initDemo.js`

Creates known admin, seller, and user accounts, sample menu items, a restaurant profile, and sample orders. It can manage its own database connection when run directly or reuse the application connection through `/api/init-demo`.

Important: initialization deletes current users, menu items, and orders before inserting demo data. The HTTP route is admin-only and hidden in production, but it is still destructive in development.

## Complete endpoint map

All endpoints begin with `/api`. Protected endpoints expect `Authorization: Bearer <token>`.

### Authentication

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Send registration OTP or consume OTP and create a verified user. |
| POST | `/auth/login` | Public | Validate credentials and return a JWT plus safe user data. |
| GET | `/auth/me` | Authenticated | Return the user attached by auth middleware. |
| POST | `/auth/forgot-password` | Public | Send password-reset OTP without revealing whether an account exists. |
| POST | `/auth/verify-otp` | Public | Validate reset OTP and return a scoped reset token. |
| POST | `/auth/reset-password` | Public | Validate reset token and OTP, consume OTP, and save the new hash. |
| POST | `/auth/resend-otp` | Public | Replace the previous reset OTP. |
| POST | `/auth/verify-email` | Public | Consume an email-verification OTP and mark the account verified. |
| POST | `/auth/resend-verification` | Public | Issue another email-verification OTP. |

### Menu

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/food-items` | Public | List menu items with optional category, search, and availability filters. |
| GET | `/food-items/data/categories` | Public | Return distinct categories. |
| GET | `/food-items/:id` | Public | Return one menu item. |
| POST | `/food-items` | Admin | Upload an image and create an item. |
| PUT | `/food-items/:id` | Admin | Update an item and replace its previous Cloudinary/legacy image when needed. |
| DELETE | `/food-items/:id` | Admin | Delete the item and its stored Cloudinary/legacy image. |

### Orders, pickup, and analytics

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/orders` | Authenticated | Users receive their own orders; staff receive all orders. |
| GET | `/orders/:id` | Authenticated | Users are ownership-filtered; staff can access any order. |
| POST | `/orders` | Authenticated | Always rejects direct creation because payment verification is required. |
| PATCH | `/orders/:id/status` | Seller/Admin | Apply a valid paid-order state transition. |
| GET | `/orders/:id/pickup-pass` | User | Return the owning customer’s decrypted ready-order pass. |
| POST | `/orders/:id/pickup-pass/reissue` | Seller/Admin | Replace an expired or locked pass. |
| POST | `/orders/:id/verify-pickup` | Seller/Admin | Validate PIN/QR and atomically complete the order. |
| GET | `/orders/stats/overview` | Seller/Admin | Return operational counts and total completed revenue. |
| GET | `/orders/analytics/overview` | Admin | Return date-bounded faceted analytics. |
| GET | `/orders/reports/rows` | Admin | Return up to 10,000 report rows for 1–365 days. |

### Payments

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/payment/razorpay/order` | Authenticated | Reprice items and create a Razorpay or local-demo checkout session. |
| POST | `/payment/razorpay/verify` | Authenticated | Verify the browser payment response and finalize one order. |
| POST | `/payment/razorpay/webhook` | Signed webhook | Verify raw-body signature and finalize captured payment. |
| GET | `/payment/status` | Public | Report gateway, webhook, and local-demo configuration. |

### Profiles and restaurant

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/users/profile` | Authenticated | Return the current user profile. |
| PUT | `/users/profile` | Authenticated | Update current-user fields and optional avatar. |
| PUT | `/users/change-password` | Authenticated | Verify the current password and save a new hash. |
| GET | `/restaurant` | Public | Return or create the singleton canteen profile. |
| PUT | `/restaurant` | Admin | Update canteen details and optional logo. |
| GET | `/health` | Public | Return API health and timestamp. |
| POST | `/init-demo` | Admin, development only | Replace core collections with demo data. |

## Critical end-to-end flows

### Registration

```text
POST /auth/register without OTP
  -> validate input
  -> ensure email is unused
  -> generate OTP
  -> store HMAC hash
  -> email OTP
  -> return requiresOtp

POST /auth/register with OTP
  -> atomically consume OTP
  -> bcrypt password
  -> create verified user role
  -> sign 24-hour JWT
  -> return safe user
```

### Password reset

```text
forgot-password
  -> do not reveal account existence
  -> send reset OTP

verify-otp
  -> validate OTP without consuming it
  -> return 10-minute purpose-scoped reset JWT

reset-password
  -> validate new password
  -> verify reset JWT purpose and email
  -> atomically consume OTP
  -> hash and save password
```

### Checkout and paid-order creation

```text
cart item IDs and quantities
  -> priceOrderItems reloads menu records
  -> current availability and prices
  -> paise total and ₹50 minimum
  -> Razorpay/demo provider order
  -> PaymentSession stores trusted snapshot
  -> browser callback or Razorpay webhook
  -> verify signature/token and provider details
  -> atomically claim pending session
  -> create one paid Order
  -> mark session completed
  -> emit order:created
```

Never accept price or total from the frontend. The browser supplies item IDs and quantities only; MongoDB is the pricing authority.

### Order workflow

```text
pending -> accepted -> preparing -> ready -> completed
   |           |            |         |
   +-----------+------------+---------+-> cancelled
```

- Only seller/admin can update status.
- Non-cancellation processing requires completed payment.
- Invalid jumps return conflict responses.
- Normal status updates cannot set `completed`.
- Entering `ready` issues pickup credentials.
- Only verified pickup completes the order.

### Secure pickup

```text
status becomes ready
  -> random 6-digit PIN + 32-byte token
  -> HMAC hashes saved for verification
  -> PIN/token JSON encrypted with AES-256-GCM for customer display
  -> expiry stored

customer requests pass
  -> ownership + ready + expiry checks
  -> decrypt display credentials

staff verifies PIN or QR
  -> validate hash with timing-safe comparison
  -> conditional ready/unverified database update
  -> status completed + audit entry
  -> emit order:updated
```

The conditional update prevents two simultaneous scans from collecting the same order.

### Realtime updates

```text
authenticated socket
  -> user room + role room
  -> visible order snapshot

paid order created
  -> seller room + admin room + customer room

status/pickup changed
  -> seller room + admin room + customer room
```

### Analytics

The admin analytics endpoint bounds `days` between 1 and 365. A MongoDB `$facet` calculates metrics, status distribution, daily completed revenue, and top items in one aggregate query. Recent orders are loaded in parallel. Report rows are date-bounded, sorted newest first, converted to lean objects, and limited to 10,000.

## Security and correctness rules to remember

1. Authentication proves identity; authorization checks role.
2. User order queries include the authenticated user ID to enforce ownership.
3. Public registration always creates a normal user.
4. Passwords use bcrypt; JWTs contain only necessary claims.
5. OTPs and pickup credentials are compared using derived hashes and timing-safe comparison.
6. Decryptable pickup data exists only because the customer must display the pass.
7. Prices come from MongoDB, not request totals.
8. Money is calculated in paise to avoid floating-point errors.
9. Payment sessions make callback/webhook retries idempotent.
10. Order completion requires pickup verification.
11. Upload type, count, and size are constrained before Cloudinary receives a memory buffer.
12. Cloudinary public IDs make replacement/deletion deterministic; legacy local paths remain safely removable.
13. Error and 404 middleware must remain last.
14. The raw webhook must remain before JSON parsing.
15. Demo initialization is destructive and unavailable in production.

## Environment variables

| Variable | Use |
| --- | --- |
| `NODE_ENV` | Controls development/production behavior. |
| `PORT` | API port, default `5000`. |
| `CLIENT_URL` | Comma-separated browser origins allowed by CORS. |
| `MONGODB_URI` | MongoDB connection string. |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary product-environment name. |
| `CLOUDINARY_API_KEY` | Cloudinary server-side API key. |
| `CLOUDINARY_API_SECRET` | Cloudinary server-side API secret. |
| `CLOUDINARY_URL` | Optional single-variable alternative containing all Cloudinary credentials. |
| `JWT_SECRET` | Signs auth/reset JWTs and is a fallback secret. |
| `OTP_SECRET` | Preferred HMAC secret for OTP hashes. |
| `PICKUP_SECRET` | Preferred HMAC/encryption secret for pickup credentials. |
| `RAZORPAY_KEY_ID` | Razorpay public key ID. |
| `RAZORPAY_KEY_SECRET` | Razorpay API and signature secret. |
| `RAZORPAY_WEBHOOK_SECRET` | Verifies raw webhook signatures. |
| `PICKUP_TTL_SECONDS` | Optional pickup-pass lifetime, default 1,800 seconds. |
| `EMAIL_USER` | Gmail/Nodemailer sender account used by the email service. |
| `EMAIL_PASS` | Gmail app password used by the email service. |

`EMAIL_USER`, `EMAIL_PASS`, and `PICKUP_TTL_SECONDS` are consumed by the source code but are not currently listed in `.env.example`. Remember them when tracing configuration.

## Recommended reading order

Do not read alphabetically. Follow execution and business flow:

1. `package.json`, `.env.example`, `server.js`
2. `src/app.js`, config, middleware, and route modules
3. all six models
4. auth service, email service, and auth-related controllers
5. Cloudinary config, image service, menu/profile/restaurant controllers, and upload cleanup
6. order pricing and payment session model
7. payment controller and payment service
8. order workflow, order controller, and Order model again
9. pickup security, pickup service, and pickup controller
10. Socket.IO
11. analytics controller
12. demo seeder

## Week plan: 24–29 August, 10:00 AM–12:00 PM

### Monday, 24 August — Architecture, startup, routing, and middleware

Goal: explain how any HTTP request reaches a controller.

| Time | Activity |
| --- | --- |
| 10:00–10:15 | Read `package.json` and `.env.example`; identify runtime dependencies and configuration. |
| 10:15–10:35 | Trace `server.js`: environment validation, MongoDB, HTTP server, and Socket.IO startup. |
| 10:35–11:05 | Trace `src/app.js` in exact middleware order, especially the raw Razorpay webhook. |
| 11:05–11:30 | Read database, CORS, security, auth, authorization, and upload middleware. |
| 11:30–11:50 | Read all six route files and reconstruct the endpoint map without controllers. |
| 11:50–12:00 | Recap one request aloud: `PATCH /api/orders/:id/status`. |

Deliverable: draw `request -> middleware -> route -> controller -> service/model -> response` and explain why middleware order matters.

### Tuesday, 25 August — Database models, menu, profiles, restaurant, and uploads

Goal: understand the complete persistence layer and straightforward CRUD areas.

| Time | Activity |
| --- | --- |
| 10:00–10:35 | Read `User`, `FoodItem`, and `Restaurant` schemas: validation, defaults, indexes, methods, and timestamps. |
| 10:35–11:05 | Read `Order`, `PaymentSession`, and `OTP`; focus on snapshots, embedded objects, hidden fields, TTL indexes, and unique indexes. |
| 11:05–11:30 | Trace menu filtering and admin CRUD through food-item routes/controller/model. |
| 11:30–11:45 | Trace profile and restaurant updates, including role-dependent seller fields. |
| 11:45–12:00 | Trace Multer memory buffering, Cloudinary streaming, URL/public-ID storage, replacement, and legacy cleanup. |

Deliverable: make a one-page model relationship diagram and explain why Order and PaymentSession both snapshot items.

### Wednesday, 26 August — Authentication, email verification, OTPs, and password reset

Goal: explain every identity flow and its security decisions.

| Time | Activity |
| --- | --- |
| 10:00–10:25 | Read `auth.service.js`: normalization, validation, bcrypt, JWT lifetimes, and safe responses. |
| 10:25–10:55 | Trace two-request registration and login in `auth.controller.js`. |
| 10:55–11:25 | Read the complete OTP service: generation, HMAC hashing, sending, expiry, attempts, and atomic consumption. |
| 11:25–11:45 | Trace email verification and resend behavior. |
| 11:45–12:00 | Trace forgot-password -> verify-OTP -> reset-password and explain the scoped reset token. |

Deliverable: explain why reset requests hide account existence and why OTP consumption is conditional/atomic.

### Thursday, 27 August — Pricing, checkout, Razorpay, and idempotency

Goal: understand the most important transaction flow in the backend.

| Time | Activity |
| --- | --- |
| 10:00–10:25 | Trace `orderPricing.js`: accepted input shapes, quantity bounds, database lookup, availability, paise arithmetic, and minimum total. |
| 10:25–10:45 | Revisit `PaymentSession`: trusted fields, states, indexes, ownership, and expiry. |
| 10:45–11:15 | Trace checkout creation for both Razorpay and signed local-demo mode. |
| 11:15–11:40 | Trace browser verification: demo token or Razorpay signature/provider validation. |
| 11:40–11:55 | Trace raw webhook verification and `payment.captured`. |
| 11:55–12:00 | Summarize `finalizePayment()` and why duplicate callbacks create only one order. |

Deliverable: draw the full payment state machine and explain `pending -> processing -> completed` atomic claiming.

### Friday, 28 August — Orders, pickup, realtime, analytics, and completion

Goal: finish the complete codebase walkthrough.

| Time | Activity |
| --- | --- |
| 10:00–10:25 | Trace role-filtered order reads, disabled direct creation, payment checks, and allowed status transitions. |
| 10:25–10:55 | Trace credential creation, HMAC hashes, AES-GCM encryption, pass retrieval, reissue, and atomic pickup verification. |
| 10:55–11:20 | Trace Socket.IO authentication, rooms, initial snapshots, and order event targeting. |
| 11:20–11:45 | Trace stats, `$facet` analytics, report periods, daily revenue, and top-item aggregation. |
| 11:45–11:55 | Read the demo seeder and identify its destructive behavior. |
| 11:55–12:00 | Recap the entire lifecycle from registration to completed pickup. |

Deliverable: explain one full order in sequence: login -> menu -> checkout -> payment -> pending -> accepted -> preparing -> ready -> pickup -> completed -> analytics.

At this point, the complete first walkthrough is finished in 10 hours.

### Saturday, 29 August — Optional consolidation and viva/demo preparation

Goal: turn code familiarity into confident explanation. No new backend area is introduced.

| Time | Activity |
| --- | --- |
| 10:00–10:20 | Recreate the directory map and endpoint groups from memory. |
| 10:20–10:45 | Manually trace representative requests using the running API and code: login, menu list, profile, and order list. |
| 10:45–11:10 | Explain payment idempotency and secure pickup without opening the source, then correct missing details. |
| 11:10–11:30 | Review environment variables, production behavior, CORS, uploads, and error handling. |
| 11:30–11:50 | Practice likely viva questions below. |
| 11:50–12:00 | Make a final one-page cheat sheet. |

If you already understand the code confidently by Friday, Saturday can be skipped.

## Compressed option

If you need to finish sooner, combine Monday and Tuesday into one three-hour session, keep Wednesday and Thursday unchanged, and use Friday only for orders/pickup/realtime/analytics. The minimum sensible time for a proper first walkthrough is about eight hours. Going faster will usually mean memorizing file names without understanding the transaction and security guarantees.

## Questions you should be able to answer at the end

1. Why is the Razorpay webhook registered before `express.json()`?
2. How does the backend prevent a user from reading another user’s order?
3. Why is direct `POST /orders` disabled?
4. Why are prices recalculated from MongoDB?
5. Why is money calculated in paise?
6. How can the browser callback and webhook both run without creating two orders?
7. Why do Order and PaymentSession store item snapshots?
8. What is the difference between authentication and authorization here?
9. Why can public registration never create an admin or seller?
10. How are OTPs stored, expired, attempt-limited, and consumed?
11. Why does password reset use both an OTP and a purpose-scoped JWT?
12. Why are pickup credentials both hashed and encrypted?
13. How does the atomic pickup update stop duplicate collection?
14. Which order transitions are allowed and who can perform them?
15. Which Socket.IO rooms receive a new or updated order?
16. How does the analytics `$facet` reduce database round trips?
17. How are uploaded images constrained and safely deleted?
18. Which operations behave differently in production?
19. Why must static analytics paths appear before `/:id` routes?
20. What happens from the moment the server process starts until it accepts requests?

## Final completion checklist

- [ ] I can explain startup and middleware order.
- [ ] I know every route group and access level.
- [ ] I can describe all six models and their relationships.
- [ ] I can trace registration, login, verification, and password reset.
- [ ] I can explain server-authoritative pricing.
- [ ] I can explain payment-session idempotency.
- [ ] I know the complete order state machine.
- [ ] I can explain pickup hashing, encryption, expiry, and atomic completion.
- [ ] I understand Socket.IO authentication and room targeting.
- [ ] I can explain analytics and report generation.
- [ ] I know upload, CORS, environment, error, and demo-data behavior.
- [ ] I can explain the complete customer order lifecycle without reading the code.

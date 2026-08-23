# Backend Revision Guide

This guide describes the active backend implementation. The root `README.md` contains setup instructions and the complete endpoint table.

## Architecture

```text
HTTP request
  -> Express route
  -> authentication / role / upload middleware
  -> controller
  -> service (when the use case has reusable business logic)
  -> Mongoose model
  -> MongoDB
```

Socket.IO runs beside Express on the same HTTP server. Authenticated sockets join a user room and a role room so order changes can be sent only to the relevant customer, sellers, and admins.

Route files use the `*.routes.js` suffix and controller files use `*.controller.js`, making each module's responsibility explicit.

- **Routes** match an HTTP method and path, then run middleware and a controller.
- **Controllers** translate HTTP requests into use-case calls and HTTP responses.
- **Services** contain reusable business operations such as OTP delivery, payment finalization, and pickup-pass creation.
- **Models** describe MongoDB documents, validation, indexes, hooks, and virtual fields.
- **Utilities** are small stateless helpers such as pricing arithmetic and cryptography.

## Important files

- `src/app.js`: Express instance, middleware order, route mounting, Razorpay raw-body webhook, health check, and error handling.
- `server.js`: environment validation, MongoDB connection, HTTP server, Socket.IO initialization, and process startup.
- `src/middleware/auth.js`: JWT authentication and role authorization.
- `src/middleware/security.js`: security headers added to every API response.
- `src/middleware/upload.js`: local image uploads with MIME allowlisting and randomized filenames.
- `src/services/auth.service.js`: password hashing, JWT creation/verification, input normalization, and safe response shaping.
- `src/services/email.service.js`: OTP generation, hashing, storage, consumption, and email delivery.
- `src/services/payment.service.js`: Razorpay helpers, checkout sessions, idempotent payment finalization, and paid-order creation.
- `src/services/pickup.service.js`: pickup credential issuance and matching.
- `src/utils/orderPricing.js`: authoritative item lookup, quantity validation, paise arithmetic, and the ₹50 minimum.
- `src/utils/orderWorkflow.js`: valid order states and transitions.
- `src/utils/pickupSecurity.js`: HMAC hashes, AES-256-GCM encryption, and timing-safe checks.
- `src/realtime/socket.js`: socket authentication, room membership, snapshots, and order events.

## Data model

### User

Stores email/password identity, role, contact/profile fields, email-verification state, and optional seller profile fields. Public registration always creates the `user` role.

### FoodItem

Stores name, description, price, category, availability, image, ingredients, and popularity. Search, category, and availability indexes support menu queries.

### Order

Stores the customer, item snapshots, total, workflow status, payment details, pickup state, and status history. Item snapshots preserve the original name and price after menu changes.

### PaymentSession

Stores the server-priced checkout request before payment confirmation. A unique provider order ID and atomic `pending -> processing -> completed` claim make browser callbacks and Razorpay webhooks idempotent.

### OTP

Stores only an HMAC hash of the OTP. Records expire through a MongoDB TTL index and are invalidated after five incorrect attempts or successful consumption.

### Restaurant

Represents the singleton public restaurant/canteen profile.

## Authentication flows

### Email registration

1. Validate name, normalized email, and password.
2. Generate and email a six-digit OTP.
3. Store only its HMAC hash for ten minutes.
4. Atomically consume a valid OTP.
5. Create a verified student account with a bcrypt password hash.
6. Return a 24-hour JWT.

### Password reset

1. Send a password-reset OTP without revealing whether the account exists.
2. Verify the OTP and return a JWT scoped to `password_reset` for ten minutes.
3. Require the scoped token, matching email, OTP, and a valid new password.
4. Atomically consume the OTP before updating the password.

## Payment flow

1. `POST /api/payment/razorpay/order` receives IDs and quantities.
2. `priceOrderItems()` reloads current database prices and availability.
3. The server creates a Razorpay order or signed local-demo order.
4. A `PaymentSession` stores the trusted amount and checkout details.
5. Browser verification or a signed Razorpay `payment.captured` webhook claims the session atomically.
6. The server verifies the trusted stored amount, creates one paid order, marks the session completed, and emits `order:created`.
7. Repeated callbacks return the already-created order.

Direct `POST /api/orders` creation is deliberately disabled so payment cannot be bypassed.

## Order workflow

```text
pending -> accepted -> preparing -> ready -> completed
   |           |            |         |
   +-----------+------------+---------+-> cancelled
```

Only sellers/admins can change status. Paid status is required before processing. `completed` cannot be set through the normal status endpoint; it requires pickup verification.

## Pickup flow

When an order becomes ready, the server creates a six-digit PIN and a random QR token. Verification hashes are stored separately from an AES-GCM encrypted copy used to show the pass to the owning customer.

The pass expires, can be reissued by staff, and is completed through a conditional atomic update. This prevents two scans from collecting the same order.

## Analytics and reports

`GET /api/orders/analytics/overview` runs MongoDB aggregation for revenue, order counts, status distribution, daily revenue, and top items. `GET /api/orders/reports/rows` returns up to 10,000 rows for the selected report period, while the normal orders endpoint returns every order visible to the requesting role.

## Tests

Run:

```bash
npm test
```

The Node test suite covers role authorization, disabled unpaid ordering, server-authoritative pricing, minimum order value, order transitions, and pickup cryptography.

## Production checklist

- Use separate long `JWT_SECRET`, `OTP_SECRET`, and `PICKUP_SECRET` values.
- Configure Razorpay keys and `RAZORPAY_WEBHOOK_SECRET`.
- Use MongoDB Atlas or a managed replica set.
- Replace local uploads with object storage/CDN for horizontally scaled deployment.
- Add rate limiting before production, using a shared store when running multiple server processes.
- Disable all demo credentials and seeding operations in production.
- Run `npm test`, frontend `npm run lint`, and frontend `npm run build` in CI.

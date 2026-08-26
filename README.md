# Campus E-Canteen

A full-stack food ordering system for campus canteens. Students browse the menu, add items to a cart, pay online, and pick up their food using a secure QR/PIN verification flow. Sellers manage incoming orders in real time, while admins handle menus, analytics, and platform settings.

## Features

- **Menu browsing** with category filters and search
- **Cart management** with server-side price validation (₹50 minimum order)
- **Razorpay payments** — hosted checkout in test/live mode with signed demo fallback
- **OTP-based authentication** — email verification and password reset
- **Role-based dashboards** — separate views for users, sellers, and admins
- **Real-time order updates** via Socket.io (order created / status changed)
- **Secure pickup verification** — encrypted QR code + 6-digit PIN with expiry
- **Analytics & reports** — revenue charts, order stats, and Excel export
- **Admin menu management** — CRUD food items with image upload
- **Restaurant settings** — logo, name, and configuration
- **Profile management** — avatar upload and password change

## Tech Stack

**Frontend**

| Layer        | Technology                                  |
| ------------ | ------------------------------------------- |
| Framework    | React 19                                    |
| Build        | Vite 7                                      |
| Routing      | React Router 7                              |
| Styling      | Tailwind CSS 4                              |
| Charts       | Recharts                                    |
| Icons        | Lucide React                                |
| Payments     | Razorpay Checkout                           |
| QR Codes     | qrcode.react, html5-qrcode                  |
| Realtime     | socket.io-client                            |
| Export       | Browser CSV export                          |

**Backend**

| Layer        | Technology                                  |
| ------------ | ------------------------------------------- |
| Runtime      | Node.js + Express 5                         |
| Database     | MongoDB with Mongoose                       |
| Auth         | JWT + bcrypt, OTP via Nodemailer            |
| Payments     | Razorpay + signed local demo sessions       |
| Realtime     | Socket.io                                   |
| Uploads      | Multer + Cloudinary                         |
| Security     | HMAC-SHA256 hashing, AES-256-GCM encryption, timing-safe comparison |

## Repository Structure

```text
campus-canteen/
├── backend/
│   ├── src/
│   │   ├── app.js        # Express instance, middleware, routes, and error handlers
│   │   ├── config/       # Database and CORS configuration
│   │   ├── controllers/  # Route handlers (auth, orders, payments, etc.)
│   │   ├── middleware/   # JWT auth, role authorization, security headers, file upload
│   │   ├── models/       # Mongoose schemas, including idempotent payment sessions
│   │   ├── realtime/     # Socket.io initialization and event emitters
│   │   ├── routes/       # Express route definitions (`*.routes.js`)
│   │   ├── scripts/      # Demo data seeder
│   │   ├── services/     # Reusable auth, OTP, payment, and pickup business logic
│   │   └── utils/        # Order pricing, pickup credential helpers
│   ├── uploads/          # Legacy local images (new uploads use Cloudinary)
│   ├── server.js         # Environment, database, HTTP, Socket.IO, and process startup
│   └── .env.example      # Environment variable template
│
└── e-canteen/
    └── src/
        ├── app/              # Application shell, routes, and dashboard provider
        ├── features/         # Auth, home, checkout, user, seller, and admin workflows
        ├── shared/           # Reusable UI, hooks, API client, and session storage
        ├── index.css         # Tailwind theme and global styles
        └── main.jsx          # React entry point
```

## Setup

### Prerequisites

- **Node.js** 18 or later
- **npm**
- **MongoDB** (local) or a MongoDB Atlas connection string

### Backend

```bash
cd backend
npm install
```

Copy the environment template and fill in your values:

```bash
cp .env.example .env
```

`.env.example` contents:

```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://localhost:27017/food-ordering
JWT_SECRET=replace_with_a_long_random_secret
OTP_SECRET=replace_with_a_separate_long_random_secret
PICKUP_SECRET=replace_with_a_separate_long_random_secret

# Cloudinary image storage
CLOUDINARY_CLOUD_NAME=replace_with_your_cloud_name
CLOUDINARY_API_KEY=replace_with_your_api_key
CLOUDINARY_API_SECRET=replace_with_your_api_secret

# Gmail/Nodemailer OTP delivery
EMAIL_USER=replace_with_your_gmail_address
EMAIL_PASS=replace_with_your_gmail_app_password

# Optional: add Razorpay Test Mode keys to use hosted checkout.
# Without them, the app uses the signed local demo payment simulator.
RAZORPAY_KEY_ID=rzp_test_replace_me
RAZORPAY_KEY_SECRET=replace_me
RAZORPAY_WEBHOOK_SECRET=replace_with_your_webhook_secret
```

> [!TIP]
> The app works without Razorpay keys — it falls back to a signed demo payment simulator. Add test-mode keys when you're ready to try real checkout flows.

Optional variables (add to `.env` as needed):

| Variable              | Purpose                                        |
| --------------------- | ---------------------------------------------- |
| `PICKUP_SECRET`       | Separate secret for pickup pass encryption (defaults to `JWT_SECRET`) |
| `OTP_SECRET`          | Separate HMAC secret used to hash stored OTPs |
| `PICKUP_TTL_SECONDS`  | Pickup pass expiry (default `1800` = 30 min)   |
| `RAZORPAY_WEBHOOK_SECRET` | Validates asynchronous Razorpay payment callbacks |
| `EMAIL_USER`          | Gmail address for OTP emails                   |
| `EMAIL_PASS`          | Gmail app password                             |
| `CLOUDINARY_URL`      | Optional single-variable alternative to the three Cloudinary credential variables |

### Frontend

```bash
cd e-canteen
npm install
```

Create a `.env` file in `e-canteen/`:

```env
VITE_API_URL=http://localhost:5000
```

## Run Locally

Start the backend:

```bash
cd backend
npm run dev
```

Start the frontend in a second terminal:

```bash
cd e-canteen
npm run dev
```

The frontend opens at **http://localhost:5173** and proxies API calls to port 5000.

## Secure Pickup Verification

When a seller marks a paid order as **ready**, the API creates an encrypted, expiring pickup pass. The customer can display its QR code or six-digit fallback PIN. Sellers must verify one of those credentials before the order can move from `ready` to `completed`.

- Credentials are encrypted with **AES-256-GCM** and verified via **HMAC-SHA256** with timing-safe comparison
- Pickup credentials expire automatically and are stored with the order in MongoDB
- Counter QR scanners can enter the QR token directly into the seller verification field

## Available Scripts

### Backend

| Command         | Description                                  |
| --------------- | -------------------------------------------- |
| `npm run dev`   | Start the API with nodemon (hot reload)      |
| `npm start`     | Run the API in production mode               |

### Frontend

| Command           | Description                        |
| ----------------- | ---------------------------------- |
| `npm run dev`     | Start the Vite dev server          |
| `npm run build`   | Create a production build          |
| `npm run lint`    | Run ESLint                         |
| `npm run preview` | Preview the production build       |

## API Reference

All routes are prefixed with `/api`. Protected routes require a `Bearer` token in the `Authorization` header.

### Auth — `/api/auth`

| Method | Path                  | Auth | Description              |
| ------ | --------------------- | ---- | ------------------------ |
| POST   | `/register`           | No   | Register a new user      |
| POST   | `/login`              | No   | Log in and receive JWT   |
| GET    | `/me`                 | Yes  | Get current user profile |
| POST   | `/forgot-password`    | No   | Request password reset OTP |
| POST   | `/verify-otp`         | No   | Verify OTP code          |
| POST   | `/reset-password`     | No   | Reset password with OTP  |
| POST   | `/resend-otp`         | No   | Resend OTP               |
| POST   | `/verify-email`       | No   | Verify email address     |
| POST   | `/resend-verification`| No   | Resend verification email |

### Food Items — `/api/food-items`

| Method | Path               | Auth  | Description                  |
| ------ | ------------------ | ----- | ---------------------------- |
| GET    | `/`                | No    | List all food items          |
| GET    | `/data/categories` | No    | List available categories    |
| GET    | `/:id`             | No    | Get a single food item       |
| POST   | `/`                | Admin | Create food item (with image)|
| PUT    | `/:id`             | Admin | Update food item             |
| DELETE | `/:id`             | Admin | Delete food item             |

### Orders — `/api/orders`

| Method | Path                  | Auth          | Description               |
| ------ | --------------------- | ------------- | ------------------------- |
| GET    | `/`                   | Yes           | List orders (filtered by role) |
| GET    | `/stats/overview`     | Seller/Admin  | Order statistics           |
| GET    | `/analytics/overview` | Admin         | Server-side dashboard aggregation |
| GET    | `/reports/rows`       | Admin         | Complete report rows for a selected period |
| GET    | `/:id`                | Yes           | Get order details          |
| GET    | `/:id/pickup-pass`    | User          | Get encrypted pickup pass  |
| POST   | `/`                   | Yes           | Disabled; orders require verified payment |
| PATCH  | `/:id/status`         | Seller/Admin  | Update order status        |
| POST   | `/:id/verify-pickup`  | Seller/Admin  | Verify pickup credentials  |
| POST   | `/:id/pickup-pass/reissue` | Seller/Admin | Reissue an expired/locked pass |

### Payments — `/api/payment`

| Method | Path               | Auth | Description                 |
| ------ | ------------------ | ---- | --------------------------- |
| POST   | `/razorpay/order`  | Yes  | Create a Razorpay order     |
| POST   | `/razorpay/verify` | Yes  | Verify Razorpay payment     |
| POST   | `/razorpay/webhook`| Razorpay signature | Process captured-payment callback |
| GET    | `/status`          | No   | Get payment gateway status  |

### Restaurant — `/api/restaurant`

| Method | Path | Auth  | Description               |
| ------ | ---- | ----- | ------------------------- |
| GET    | `/`  | No    | Get restaurant info       |
| PUT    | `/`  | Admin | Update restaurant details |

### Users — `/api/users`

| Method | Path               | Auth | Description          |
| ------ | ------------------ | ---- | -------------------- |
| GET    | `/profile`         | Yes  | Get user profile     |
| PUT    | `/profile`         | Yes  | Update profile/avatar|
| PUT    | `/change-password` | Yes  | Change password      |

### Utility

| Method | Path             | Auth  | Description           |
| ------ | ---------------- | ----- | --------------------- |
| GET    | `/api/health`    | No    | Health check          |
| POST   | `/api/init-demo` | Admin | Seed demo data        |

## Real-Time Events (Socket.io)

The server authenticates WebSocket connections using the same JWT token. Clients automatically join rooms based on their user ID and role.

| Event              | Direction       | Description                              |
| ------------------ | --------------- | ---------------------------------------- |
| `orders:snapshot`  | Server → Client | Initial batch of recent orders on connect |
| `realtime:ready`   | Server → Client | Connection confirmation                   |
| `order:created`    | Server → Client | Broadcast when a new order is placed      |
| `order:updated`    | Server → Client | Broadcast when an order status changes    |

## Notes

- New food images, avatars, and restaurant logos are stored in Cloudinary; legacy local files remain available from `/uploads`
- Demo data can be initialized through the admin-only `POST /api/init-demo` route
- The server sets security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) on every response
- Request body size is limited to 1 MB

## Future Enhancements

- [x] Real-time notifications using Socket.io
- [x] QR code for order pickup
- [ ] Push notifications for order updates
- [ ] Rating and review system
- [ ] Multiple restaurant support
- [ ] Loyalty points system
- [ ] Mobile app (React Native)
- [ ] Advanced analytics dashboard
- [ ] PDF invoice generation
- [ ] WhatsApp order notifications
- [ ] Rate limiting for authentication, OTP, and pickup verification

---

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

## Author

**Kartikean Budarap**

- GitHub: [@kartikbudarap](https://github.com/kartikbudarap)
- LinkedIn: [Kartikean Budarap](https://www.linkedin.com/in/kartikean-budarap-29722b2b1/)
- Email: kartikbudarap@gmail.com

---

## Acknowledgments

- [MongoDB University](https://university.mongodb.com/) for database tutorials
- [Razorpay Documentation](https://razorpay.com/docs/) for payment integration guides
- [React Documentation](https://react.dev/) for frontend best practices
- [Lucide Icons](https://lucide.dev/) for beautiful icons
- [Recharts](https://recharts.org/) for data visualization
- Campus community for testing and feedback

---

## Support

For support, email kartikbudarap@gmail.com or open an issue in the repository.

---

<div align="center">

**Built with ❤️ for campus communities**

</div>

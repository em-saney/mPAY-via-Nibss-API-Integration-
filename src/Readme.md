# NIBSS Bank — Digital Banking System

A backend REST API built on top of the **NIBSS by Phoenix** simulated interbank settlement system.
Built as part of the TS Academy Phoenix Cohort assignment (April 2026).

---

## What This Project Does

This Express.js application acts as a startup bank. It handles:

- Customer registration with BVN/NIN identity verification
- Secure login with JWT authentication
- Bank account creation (NUBAN format, ₦15,000 starting balance)
- Intra-bank and inter-bank fund transfers with PIN verification
- Live account balance from NIBSS
- Transaction history with strict data isolation

All core banking operations (identity verification, account creation, transfers, balance) are powered by the **NIBSS Phoenix API**. Your Express app sits on top of it and manages customers, authentication, PIN security, and transaction records in MongoDB.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js |
| Framework | Express.js |
| Database | MongoDB + Mongoose |
| Authentication | JWT (jsonwebtoken) |
| Password/PIN Hashing | bcryptjs |
| External API | NIBSS by Phoenix |
| HTTP Client | axios |
| Validation | express-validator |
| Dev Server | nodemon |

---

## Project Structure

```
nibss-bank/
├── .env                      ← Environment variables template
├── .gitignore
├── package.json
├── README.md                  ← You are here
├── POSTMAN_TESTING_GUIDE.md   ← All routes + JSON bodies for testing
└── src/
    ├── app.js                 ← Entry point — starts the server
    ├── config/
    │   ├── database.js        ← MongoDB connection
    │   └── nibss.js           ← NIBSS JWT manager + request helper
    ├── middlewares/
    │   └── auth.js            ← JWT verification, attaches req.customer
    ├── models/
    │   ├── Customer.js        ← Customer schema (password + PIN hashed)
    │   └── Transaction.js     ← Transaction schema
    ├── controllers/
    │   ├── authController.js
    │   ├── accountController.js
    │   └── transactionController.js
    ├── routes/
    │   ├── authRoutes.js
    │   ├── accountRoutes.js
    │   └── transactionRoutes.js
    ├── services/
    │   ├── nibssService.js    ← All NIBSS API calls
    │   ├── authService.js     ← Register + login logic
    │   ├── accountService.js  ← Balance + account info + name enquiry
    │   ├── transferService.js ← Full transfer flow
    │   └── transactionService.js ← History + single transaction
    └── utils/
        └── helpers.js         ← Response formatters, reference generator
```

---

## System Architecture

```
Customer (Postman / Frontend)
        │
        ▼
Your Express API (this project)
        │
        ├── MongoDB  ←── Stores: customers, hashed passwords,
        │                         hashed PINs, transaction records
        │
        └── NIBSS Phoenix API  ←── Handles: BVN/NIN identity,
                                            NUBAN accounts,
                                            live balances,
                                            fund transfers
```

---

## How the Two Layers Work

### Layer A — Your Bank on NIBSS (One-time setup)
You call `/api/fintech/onboard` on the NIBSS server **once manually** using Postman.
You receive `apiKey`, `apiSecret`, `bankCode`, `bankName`.
These go into your `.env` file and never change.

### Layer B — Customers on Your Bank (Runtime)
Every time a customer registers, your backend automatically:
1. Inserts their BVN/NIN into NIBSS
2. Validates the BVN/NIN (cross-checks name)
3. Creates a NUBAN account (gets 10-digit account number + ₦15,000)
4. Saves their record to MongoDB
5. Returns a JWT token

The customer never sees these internal steps.

---

## Setup Instructions

### Prerequisites
- [Node.js](https://nodejs.org) (v18 or higher)
- [MongoDB Community Server](https://www.mongodb.com/try/download/community) running locally
- [Postman](https://www.postman.com/downloads/) for testing

### Installation

**1. Clone or copy the project folder**

**2. Install dependencies**
```bash
npm install
```

**3. Set up environment variables**
```bash
# Windows
copy .env.example .env

# Mac/Linux
cp .env.example .env
```

**4. Register your bank on NIBSS (one time only)**

Open Postman and send:
```
POST https://nibssbyphoenix.onrender.com/api/fintech/onboard

Body:
{
  "name": "YourBankName",
  "email": "yourname@email.com"
}
```

You will receive:
```json
{
  "apiKey": "...",
  "apiSecret": "...",
  "bankCode": "...",
  "bankName": "..."
}
```

**5. Fill in your `.env` file**
```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/nibss_bank
JWT_SECRET=any_long_random_string_here
JWT_EXPIRES_IN=7d
NIBSS_BASE_URL=https://nibssbyphoenix.onrender.com
NIBSS_API_KEY=paste_apiKey_here
NIBSS_API_SECRET=paste_apiSecret_here
NIBSS_BANK_CODE=paste_bankCode_here
NIBSS_BANK_NAME=paste_bankName_here
```

**6. Start the development server**
```bash
npm run dev
```

You should see:
```
✅ MongoDB connected: localhost
🚀 Server running on http://localhost:3000
```

---

## API Endpoints

### Authentication
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/register` | None | Register with BVN/NIN, creates account |
| `POST` | `/api/auth/login` | None | Login, returns JWT |
| `GET` | `/api/auth/me` | ✅ JWT | Get current customer profile |

### Account
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/account/info` | ✅ JWT | Account number, bank details, KYC status |
| `GET` | `/api/account/balance` | ✅ JWT | Live balance fetched from NIBSS |
| `GET` | `/api/account/name-enquiry/:accountNo` | ✅ JWT | Look up recipient name before transfer |

### Transactions
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/transactions/transfer` | ✅ JWT | Send money (PIN required) |
| `GET` | `/api/transactions/history` | ✅ JWT | Paginated transaction history |
| `GET` | `/api/transactions/:txId` | ✅ JWT | Single transaction status |

---

## Registration Request Body

```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john.doe@example.com",
  "phone": "08012345678",
  "password": "password123",
  "pin": "1234",
  "dob": "1995-06-15",
  "kycType": "bvn",
  "kycId": "12345678901"
}
```

| Field | Type | Rules |
|-------|------|-------|
| `firstName` | string | Required |
| `lastName` | string | Required |
| `email` | string | Required, valid email, unique |
| `phone` | string | Required, unique |
| `password` | string | Required, min 6 characters |
| `pin` | string | Required, exactly 4 digits |
| `dob` | string | Required, format: `YYYY-MM-DD` |
| `kycType` | string | Required, `"bvn"` or `"nin"` |
| `kycId` | string | Required, exactly 11 digits |

> **Note:** Use invented 11-digit numbers for `kycId` — real Nigerian BVNs/NINs are not accepted since this is a simulated system.

---

## Transfer Request Body

```json
{
  "toAccount": "1084071288",
  "amount": 3000,
  "pin": "1234",
  "description": "Rent payment"
}
```

| Field | Type | Rules |
|-------|------|-------|
| `toAccount` | string | Required, recipient's 10-digit account number |
| `amount` | number | Required, must be > 0 |
| `pin` | string | Required, exactly 4 digits |
| `description` | string | Optional |

---

## Internal Transfer Flow

```
Customer sends POST /api/transactions/transfer
        │
        ├── 1. Verify PIN (bcrypt compare — no NIBSS call)
        │       └── Wrong PIN → reject immediately
        │
        ├── 2. Check live balance (NIBSS GET /api/account/balance)
        │       └── Insufficient → reject with current balance in message
        │
        ├── 3. Execute transfer (NIBSS POST /api/transfer)
        │       └── NIBSS debits sender + credits recipient at settlement layer
        │
        ├── 4. Determine transfer type
        │       ├── Recipient in our MongoDB? → intra-bank
        │       └── Recipient not found? → inter-bank
        │
        ├── 5. Save transaction records
        │       ├── Always save debit record for sender
        │       └── If intra-bank: also save credit record for recipient
        │
        └── 6. Return result to customer
```

---

## Internal Registration Flow

```
Customer sends POST /api/auth/register
        │
        ├── 1. Check no duplicate email/phone in MongoDB
        │
        ├── 2. NIBSS: POST /api/insertBvn  or  /api/insertNin
        │       └── Creates identity record on NIBSS
        │
        ├── 3. NIBSS: POST /api/validateBvn  or  /api/validateNin
        │       └── Cross-check: name from NIBSS must match submitted name
        │
        ├── 4. NIBSS: POST /api/account/create
        │       └── Returns 10-digit accountNumber + ₦15,000 starting balance
        │
        ├── 5. Save to MongoDB
        │       ├── Password hashed with bcrypt (12 rounds)
        │       ├── PIN hashed with bcrypt (12 rounds) — separately
        │       └── kycId never returned in any API response
        │
        └── 6. Return JWT token + customer data
```

---

## Data Privacy Rules

The following are strictly enforced:

- ✅ Every MongoDB transaction query filters by `customerId: req.customer._id`
- ✅ JWT middleware attaches `req.customer` on every protected route
- ✅ Passwords hashed with bcrypt (12 rounds)
- ✅ PINs hashed with bcrypt separately (12 rounds)
- ✅ `kycId` (BVN/NIN) excluded from ALL API responses via `toJSON()`
- ✅ `password` and `pin` fields marked `select: false` in schema — never returned
- ❌ A customer cannot view another customer's transactions
- ❌ A customer cannot check another customer's balance
- ❌ Transaction records are never queried without a `customerId` filter

---

## NIBSS Phoenix API Reference

These are called **internally by your backend** — customers never call these directly.

| Method | NIBSS Endpoint | When Called |
|--------|----------------|-------------|
| `POST` | `/api/auth/token` | Automatically on startup and token expiry |
| `POST` | `/api/insertBvn` | During customer registration (BVN path) |
| `POST` | `/api/insertNin` | During customer registration (NIN path) |
| `POST` | `/api/validateBvn` | During customer registration (BVN path) |
| `POST` | `/api/validateNin` | During customer registration (NIN path) |
| `POST` | `/api/account/create` | During customer registration |
| `GET` | `/api/account/name-enquiry/:no` | When customer calls name-enquiry |
| `GET` | `/api/account/balance/:no` | When customer checks balance or transfers |
| `POST` | `/api/transfer` | When customer initiates a transfer |
| `GET` | `/api/transaction/:id` | When customer checks transaction status |

---

## Available Scripts

```bash
npm run dev     # Start with nodemon (auto-restart on file changes)
npm start       # Start without nodemon (production)
```

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: 3000) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret key for signing customer JWTs |
| `JWT_EXPIRES_IN` | Token expiry e.g. `7d` |
| `NIBSS_BASE_URL` | NIBSS Phoenix base URL |
| `NIBSS_API_KEY` | From `/api/fintech/onboard` |
| `NIBSS_API_SECRET` | From `/api/fintech/onboard` |
| `NIBSS_BANK_CODE` | From `/api/fintech/onboard` |
| `NIBSS_BANK_NAME` | From `/api/fintech/onboard` |

---

## Swagger Documentation

NIBSS Phoenix API Swagger:
https://nibssbyphoenix.onrender.com/api/docs/#/

---

*Built for TS Academy — Phoenix Cohort | April 2026*
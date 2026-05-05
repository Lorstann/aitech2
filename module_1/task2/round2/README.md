# User Authentication System

Full-stack auth with React + TypeScript frontend, Node.js/Express backend, and PostgreSQL.

## Features
- ✅ Email-based registration & login
- ✅ Password validation (min 8 chars, 1 uppercase, 1 number)
- ✅ bcrypt password hashing (cost factor 12)
- ✅ JWT access tokens (15 min) + refresh tokens (7 days)
- ✅ Password reset via email (1-hour expiry)
- ✅ Protected routes

## Project Structure
```
round2/
├── backend/          # Express + TypeScript API
│   ├── src/
│   │   ├── db/       # PostgreSQL pool + schema.sql
│   │   ├── middleware/auth.ts
│   │   ├── routes/auth.ts   # All auth endpoints
│   │   ├── mailer.ts
│   │   └── index.ts
│   └── .env.example
└── frontend/         # React + TypeScript (Vite)
    ├── src/
    │   ├── context/AuthContext.tsx
    │   ├── components/ProtectedRoute.tsx
    │   ├── pages/   # Login, Register, ForgotPassword, ResetPassword, Dashboard
    │   └── services/api.ts
    └── .env.example
```

## Setup

### 1. PostgreSQL
```bash
createdb auth_db
psql auth_db < backend/src/db/schema.sql
```

### 2. Backend
```bash
cd backend
cp .env.example .env   # Fill in DB credentials, JWT secrets, SMTP settings
npm run dev            # Starts on http://localhost:3000
```

### 3. Frontend
```bash
cd frontend
cp .env.example .env
npm run dev            # Starts on http://localhost:5173
```

### 4. SMTP (for password reset emails)
Get free test credentials at https://ethereal.email/ and paste into `backend/.env`.

## API Endpoints
| Method | Path | Description |
|--------|------|-------------|
| POST | /auth/register | Register new user |
| POST | /auth/login | Login, returns JWT |
| POST | /auth/forgot-password | Send reset email |
| POST | /auth/reset-password | Reset password with token |
| POST | /auth/refresh | Refresh access token |
| GET  | /auth/me | Get current user (protected) |
| GET  | /health | Health check |

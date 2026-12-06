# Monetra — Personal Finance & Expense Management System

A clean, responsive full-stack MERN (MongoDB, Express.js, React.js, Node.js) web application for tracking income and expenses, setting monthly category budgets, monitoring recurring bills, planning savings goals, and viewing automated financial health reports.

## Live Links
- **Frontend (Vercel):** https://monetra-capstone.vercel.app
- **Backend API (Render):** https://monetra-api-9wbl.onrender.com
- **API Health Check:** https://monetra-api-9wbl.onrender.com/api/health

## Core & Extended Features
- **Authentication & Role-Based Access Control (RBAC):** Email/password signup, login, and logout backed by `bcryptjs` password hashing and signed JWT bearer tokens, plus role-protected `/admin` console and one-click Demo User / Demo Admin access.
- **Transactions Ledger (Full CRUD):** Create, edit, delete, search, sort, paginate, and filter transactions by type, category, and month, with one-click CSV export.
- **Monthly Category Budgets:** Per-category monthly spending caps computed via MongoDB aggregation pipelines, with configurable warning thresholds and over-budget alerts.
- **Interactive Analytics:** 6-month cashflow curve and bar chart, Top Spending semicircle arc gauge, and daily spending intensity heatmap.
- **Savings Goals & Milestone Tracker:** Create targets with deadlines, calculate monthly savings pace, and log contributions directly to the transaction ledger.
- **Recurring Bills & Subscriptions:** Track fixed monthly/weekly/yearly obligations, pause/resume rules, and record due bills in one click.
- **Financial Health Score (0-100) & Printable Statement:** 3-pillar score breakdown (Savings Discipline, Budget Adherence, Goal Momentum), payment channel split, and print-ready monthly statement.

## Tech Stack
| Layer | Stack |
| :--- | :--- |
| Frontend | React 18, Vite 6, Tailwind CSS v4, React Router v6, Axios, Lucide Icons |
| Backend | Node.js, Express 4, Mongoose 8, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, Helmet, CORS, Rate Limiting |
| Database | MongoDB Atlas (production) + automatic embedded MongoDB fallback for local development and tests |
| Testing | Node built-in test runner (`node --test`) + Supertest |

## Folder Structure
```text
web-dev-semester-3/
├── render.yaml
├── .gitignore
└── capstone/
    ├── README.md
    ├── Monetra_Viva_Guide.pdf
    ├── backend/
    │   ├── config/db.js
    │   ├── controllers/
    │   ├── middleware/
    │   ├── models/
    │   ├── routes/
    │   ├── tests/api.test.js
    │   ├── utils/
    │   ├── app.js
    │   └── index.js
    └── frontend/
        ├── src/
        │   ├── components/
        │   ├── context/
        │   ├── lib/
        │   ├── pages/
        │   ├── App.jsx
        │   └── index.css
        ├── vercel.json
        └── vite.config.js
```

## Local Setup

### 1. Backend (`capstone/backend`)
```bash
cd capstone/backend
npm install
cp .env.example .env   # Leave MONGO_URI blank for local dev, or paste Atlas URI
npm run dev            # Runs API at http://localhost:5000
```

### 2. Frontend (`capstone/frontend`)
```bash
cd capstone/frontend
npm install
npm run dev            # Runs Vite app at http://localhost:5173
```

### 3. Tests & Production Build
```bash
npm test --prefix capstone/backend
npm run build --prefix capstone/frontend
```

### Demo Accounts (Auto-Seeded)
- **User:** `aarav@monetra.app` / `password123`
- **Admin:** `admin@monetra.app` / `password123`

## Deployment Configuration
- **Render (Backend):** Root Directory `capstone/backend`, Build Command `npm install`, Start Command `npm start`, Health Check `/api/health`. Set `MONGO_URI`, `JWT_SECRET`, and `FRONTEND_URL`.
- **Vercel (Frontend):** Root Directory `capstone/frontend`, Build Command `npm run build`, Output Directory `dist`. Set `VITE_API_URL=https://<your-render-service>.onrender.com/api`.

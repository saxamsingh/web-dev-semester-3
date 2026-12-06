# Assignment 4: Secure Connect and Communication Platform

Backend security and real-time communication platform built strictly with **Node.js**, **Express.js**, **JWT (`jsonwebtoken`)**, **bcrypt**, **dotenv**, **Socket.IO**, **EventEmitter**, and **MongoDB / Mongoose**.

## Setup

```bash
npm install
cp .env.example .env
node server.js
```

Server starts on `http://localhost:5000` (includes a live Socket.IO test UI at `http://localhost:5000`).

## Features & Endpoints

### Authentication (`/api/auth`)
- `POST /api/auth/signup` — Register a user with bcrypt password hashing (`201 Created`)
- `POST /api/auth/login` — Verify credentials, issue signed JWT in both HTTP-only cookie (`token`) and JSON response
- `POST /api/auth/logout` — Clear auth cookie
- `GET /api/auth/me` — Protected route returning the current user's profile

### Secure Notes API (`/api/notes` — Protected by JWT)
- Requests without a token (cookie `token` or `Authorization: Bearer <jwt>`) return `403 Forbidden` with `{"message": "No token provided"}`
- `POST /api/notes` — Create a note owned by the authenticated user (`201 Created`)
- `GET /api/notes` — Fetch authenticated user's notes (`200 OK`)
- `GET /api/notes/:id` — Fetch single note (owner or admin)
- `PUT /api/notes/:id` — Update note (owner or admin)
- `DELETE /api/notes/:id` — Delete note (owner or admin)

### Role-Based Access Control (`/api/admin` — `admin` role required)
- `GET /api/admin/users` — List all registered users
- `GET /api/admin/notes` — List all notes across users
- `GET /api/admin/stats` — Platform user, note, and message counts

### Real-Time Chat (Socket.IO) & EventEmitter
- `joinRoom` — Join a chat room and receive recent message history
- `chatMessage` / `sendMessage` — Broadcast messages in real time to the room, persist to MongoDB, and emit `chat:message`
- Node.js `EventEmitter` (`events/appEvents.js`) handles `user:registered`, `user:loggedIn`, `note:created`, `note:updated`, `note:deleted`, and `chat:message`

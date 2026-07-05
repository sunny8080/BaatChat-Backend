# BaatChat Backend

BaatChat is a real-time chat application. This repo is supporting it's backend backbone, built with Node.js, Express, MongoDB, and Socket.IO. It powers authentication, user management, chat conversations, message delivery, file/avatar uploads, email flows, push notification support, and real-time socket events for the BaatChat frontend.

## Live URL

Production app: https://baatchat.online/

## GitHub Repositories

- Full-stack monorepo: https://github.com/sunny8080/BaatChat
- Frontend: https://github.com/sunny8080/BaatChat-Frontend
- Backend: https://github.com/sunny8080/BaatChat-Backend
- API Postman documentation: https://documenter.getpostman.com/view/19721099/2sBY4Jv2K2

## Tech Stack

- Node.js with Express 5
- MongoDB with Mongoose
- Socket.IO for real-time messaging
- JWT and cookie-based authentication
- Google OAuth support
- Firebase Cloud Messaging support
- Cloudinary and Multer for media uploads
- Nodemailer, Mailtrap, and Mailgen for email flows
- Winston and Morgan for logging
- Express rate limiting and CORS protection

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/sunny8080/BaatChat-Backend.git
cd BaatChat-Backend
```

If you are using the full-stack repository:

```bash
git clone https://github.com/sunny8080/BaatChat.git
cd BaatChat/backend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file from the sample env (.env.sample) file in the `backend` directory and configure the required values as mentioned in .env.sample.

```bash
cp .env.sample .env
```

For local development, the default frontend origin is usually:

```env
CORS_ORIGIN=http://localhost:5173
FED_URL=http://localhost:5173
```

### 4. Start the backend

Development mode with nodemon:

```bash
npm run dev
```

Production mode:

```bash
npm start
```

By default, the server runs on:

```text
http://localhost:5000
```

Health/basic root check:

```text
GET /
```

Expected response:

```text
Hello from BaatChat backend
```

## API Base Paths

- `GET /`
- `/api/v1/auth`
- `/api/v1/chats`
- `/api/v1/messages`
- `/api/v1/users`
- `/api/v1/seeds/users`

## Project Structure

```text
backend/
  src/
    config/        Database, Cloudinary, and Firebase configuration
    controllers/   Request handlers
    logger/        Morgan and Winston logging
    mails/         Email templates
    middlewares/   Auth, errors, uploads, rate limit, and not-found handlers
    models/        Mongoose models
    routes/        Express routes
    socket/        Socket.IO handlers and events
    utils/         Shared helpers and response/error utilities
    app.js         Express app and router setup
    server.js      Database connection and HTTP server startup
```

## Current Features

- Email/password authentication
- Google OAuth support
- JWT access and refresh token flow
- One-to-one and group chat APIs
- Real-time messaging with Socket.IO
- User profile and avatar support
- Media upload support through Multer and Cloudinary
- Email/OTP flows for account and password actions
- Push notification integration hooks
- Centralized error handling, logging, CORS, and rate limiting

## Future Scope

- Audio calls
- Video calls
- Dedicated files section
- Reply-to-message support
- Message reactions

## Last Updated

July 6, 2026

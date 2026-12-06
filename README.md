# BaatChat Backend

BaatChat is a full-stack real-time chat application with a React frontend and Node.js backend. It supports personal and group messaging, authentication, online presence, notifications, and profile and chat management. The frontend provides the interactive chat experience, while the backend exposes REST APIs and Socket.IO events for live messages, typing, presence, unread counts, and message status. MongoDB stores users, chats, memberships, and messages.

The backend exposes REST APIs for account, user, chat, group, message, upload, and notification workflows, while Socket.IO powers live message delivery, typing indicators, presence changes, unread counts, and message status updates. MongoDB stores users, chats, memberships, and messages, with support for personal-chat uniqueness, group membership history, soft-deleted chat visibility, and populated API responses.

## Project links

- Production app: https://baatchat.online/
- Full-stack repository: https://github.com/sunny8080/BaatChat
- Frontend repository: https://github.com/sunny8080/BaatChat-Frontend
- Backend repository: https://github.com/sunny8080/BaatChat-Backend
- API documentation: https://documenter.getpostman.com/view/19721099/2sBY4Jv2K2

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
git clone https://github.com/sunny8080/BaatChat-Backend.git BaatChat-backend
cd BaatChat-backend
```

If you are using the full-stack repository:

```bash
git clone  --recurse-submodules https://github.com/sunny8080/BaatChat.git
cd BaatChat/backend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file from the sample env (.env.example) file in the `backend` directory and configure the required values as mentioned in .env.example.

```bash
cp .env.example .env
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

## Run the backend with Docker

These commands run only the backend. To start the full stack, use the root [README](../README.md).

Create the backend environment file and configure `MONGO_URI`, authentication secrets, and any service credentials required by the features you use:

```bash
cp .env.example .env
```

Set `PORT=5001` for the Docker commands below. Build and run from this directory:

```bash
docker build -t baatchat-backend .
docker run --rm --name baatchat-backend \
    --env-file .env \
    -p 5001:5001 baatchat-backend -d
```

The API is available at `http://localhost:5001`; `GET /` is a basic server check. MongoDB must be reachable from the container. When MongoDB runs on the host, use an address that the container can reach instead of `localhost` in `MONGO_URI`.

## API Paths

- `GET /`
- `/api/v1/auth`
- `/api/v1/chats`
- `/api/v1/messages`
- `/api/v1/users`
- `/api/v1/seeds/users`

## Project structure

```text
backend/
└── src/
    ├── config/       # Database and service configuration
    ├── controllers/  # Request handlers
    ├── mails/        # Email templates
    ├── middlewares/  # Auth, errors, uploads, and request handling
    ├── models/       # Mongoose models
    ├── routes/       # Express routes
    ├── socket/       # Socket.IO handlers and events
    └── utils/        # Shared helpers
```

## Available scripts

- `npm start` — start the backend in production mode
- `npm run dev` — start the backend in development mode with nodemon
- `npm test` — run the Playwright test suite
- `npm run test:ui` — open the Playwright test UI
- `npm run test:debug` — run Playwright in debug mode
- `npm run test:report` — open the Playwright HTML report

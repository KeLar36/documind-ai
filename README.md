# DocuMind AI

**DocuMind AI** is a full-stack Retrieval-Augmented Generation (RAG) document analysis workspace that enables users to organize isolated knowledge bases, ingest PDF documents via an asynchronous queue pipeline, and query their content with real-time streamed AI responses grounded in verifiable source citations.

🔗 **Live Demo:** [documind-ai-sooty.vercel.app](https://documind-ai-sooty.vercel.app)
 repoguard-AI test 🤖
---

## 📸 Interface Preview

|                 Workspace & Document Management                  |             Hybrid RAG Chat & Real-Time Streaming              |
| :--------------------------------------------------------------: | :------------------------------------------------------------: |
| ![Workspace Dashboard](docs/screenshots/workspace-dashboard.png) | ![Streaming RAG Chat](docs/screenshots/rag-streaming-chat.png) |

|                 Document Ingestion & Upload UX                  |              Source Citations & Chunk Context              |
| :-------------------------------------------------------------: | :--------------------------------------------------------: |
| ![Document Processing](docs/screenshots/document-ingestion.png) | ![Source Citations](docs/screenshots/source-citations.png) |

---

## ✨ Key Features

- **Workspace-Based Knowledge Isolation:** Organize documents and chat sessions into isolated workspaces with strict multi-tenant payload filtering in Qdrant and PostgreSQL.
- **Optimistic Upload & Asynchronous Ingestion Pipeline:** Drag-and-drop multi-PDF upload with real-time progress tracking, background parsing, recursive semantic chunking, Gemini embedding generation (with exponential backoff for rate limits), and vector indexing powered by **BullMQ** and **Redis**.
- **Hybrid Search (Dense + Full-Text):** Combines semantic vector similarity with multilingual keyword indexing in **Qdrant** for high-precision context retrieval.
- **Real-Time Streaming Chat:** Low-latency Server-Sent Events (SSE) streaming responses powered by **Groq** (with automatic fallback to Qwen on token limits), featuring stream interruption (`AbortController`), Markdown/table/code rendering, response regeneration, and verifiable source citations.
- **JWT Authentication & Security:** Access/refresh token rotation, Zod environment and payload validation, and centralized error handling.

---

## 🛠 Tech Stack

### Frontend (`client/`)

- **Architecture:** Feature-Sliced Design (FSD)
- **Core:** React, TypeScript, Vite
- **Styling & UI:** Tailwind CSS, Lucide React
- **State & Data Fetching:** TanStack Query (React Query), Zustand, Axios (with automatic token refresh interceptors & upload progress tracking)
- **Streaming & Rendering:** Fetch ReadableStream / SSE parser with `AbortController`, React Markdown (`remark-gfm`)
- **Hosting & Edge Proxy:** Vercel (`vercel.json` API rewrites)

### Backend (`server/`)

- **Architecture:** Modular Monolith (`modules`, `integrations`, `workers`)
- **Runtime & Framework:** Node.js, Express, TypeScript
- **ORM & Database:** Prisma (`@prisma/adapter-pg` driver adapter) + PostgreSQL
- **Queue & Caching:** BullMQ + IORedis
- **Vector Database:** Qdrant (`@qdrant/js-client-rest`)
- **AI & Embeddings:** Google Gemini API (Embeddings), Groq SDK (Primary LLM & Fallback), OpenRouter / Tesseract OCR support
- **Validation:** Zod

### Production Infrastructure

- **Frontend:** Vercel
- **Backend API & Worker:** Render
- **PostgreSQL:** Neon (Serverless Postgres)
- **Redis:** Upstash (TLS `rediss://`)
- **Vector Store:** Qdrant Cloud

---

## 🏗 Architecture Overview

```text
┌──────────────────┐     /api/*      ┌────────────────────┐
│   React Client   │ ──────────────▶ │    Express API     │
│     (Vercel)     │ ◀══ SSE Stream ═│      (Render)      │
└──────────────────┘                 └─────────┬──────────┘
                                               │
            ┌──────────────────────────────────┼──────────────────────────────────┐
            ▼                                  ▼                                  ▼
  ┌──────────────────┐               ┌────────────────────┐             ┌────────────────────┐
  │ Neon PostgreSQL  │               │   Upstash Redis    │             │    Qdrant Cloud    │
  │  (Prisma + pg)   │               │ (BullMQ & Cache)   │             │  (Vector Search)   │
  └──────────────────┘               └─────────┬──────────┘             └─────────▲──────────┘
                                               │                                  │
                                               ▼                                  │
                                     ┌────────────────────┐                       │
                                     │  Ingestion Worker  │───────────────────────┘
                                     │ • PDF Extraction   │    Gemini Embeddings
                                     │ • Semantic Chunks  │    Groq / Qwen LLM
                                     │ • Vector Indexing  │
                                     └────────────────────┘
```

---

## 🚀 Local Development Setup

### Prerequisites

- **Node.js** v20+ (v22 LTS recommended)
- **Docker & Docker Compose**

### 1. Clone the repository

```bash
git clone [https://github.com/KeLar36/documind-ai.git](https://github.com/KeLar36/documind-ai.git)
cd documind-ai
```

### 2. Start local infrastructure (Postgres, Redis, Qdrant)

```bash
docker compose up -d
```

### 3. Configure Backend Environment

Create a `.env` file inside the `server/` directory:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# Local Docker Services
DATABASE_URL="postgresql://admin:secretpassword@localhost:5433/documind?schema=public"
REDIS_URL="redis://localhost:6379"
QDRANT_URL="http://localhost:6333"
# QDRANT_API_KEY= # Optional locally; required for Qdrant Cloud

# Auth & AI
JWT_ACCESS_SECRET="your_access_secret_here"
JWT_REFRESH_SECRET="your_refresh_secret_here"
GEMINI_API_KEY="your_gemini_api_key_here"
GROQ_API_KEY="your_groq_api_key_here"
OPENROUTER_API_KEY="your_openrouter_api_key_here"
```

### 4. Configure Frontend Environment (Optional for local dev)

If running locally without Vercel rewrites, create `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 5. Install Dependencies & Run

```bash
# Terminal 1 — Backend & Worker
cd server
npm install
npx prisma generate
npx prisma migrate deploy
npm run dev

# Terminal 2 — Frontend
cd client
npm install
npm run dev
```

The app will be available at `http://localhost:5173` and the API at `http://localhost:5000`.

---

## 📂 Project Structure

```text
documind-ai/
├── client/                     # React + TypeScript (Feature-Sliced Design)
│   ├── public/
│   ├── src/
│   │   ├── app/                # App initialization, providers, routing
│   │   ├── pages/              # Route-level page components
│   │   ├── widgets/            # Composite UI blocks (chat panel, documents panel)
│   │   ├── features/           # User interactions (upload, delete, streaming chat)
│   │   ├── entities/           # Domain models & queries (workspace, document, chat)
│   │   ├── shared/             # Reusable UI kit, Axios client, helpers, types
│   │   ├── App.css
│   │   └── main.tsx
│   └── vercel.json             # Production API proxy rewrites
├── server/                     # Node.js + Express + Prisma (Modular Architecture)
│   ├── prisma/                 # Database schema & migrations
│   └── src/
│       ├── config/             # Env validation (Zod), PrismaPg, Redis, Qdrant
│       ├── integrations/       # External AI & OCR providers (Gemini, Groq, OpenRouter)
│       ├── modules/            # Domain feature modules (auth, workspaces, documents, chat)
│       ├── shared/             # Middlewares, error classes, utils, common types
│       ├── workers/            # BullMQ background document ingestion workers
│       ├── app.ts              # Express app setup & route mounting
│       └── index.ts            # Server entry point & graceful bootstrap
├── docs/
│   └── screenshots/            # UI screenshots for READMEz
└── docker-compose.yml          # Local Postgres, Redis, and Qdrant containers
```

---

## 📄 License

MIT

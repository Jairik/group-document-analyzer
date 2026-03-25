# Group Document Analyzer

A localized, collaborative research assistant (similar to NotebookLM) that allows groups of individuals to upload documents and have AI analyze different sources, answering questions using RAG (Retrieval-Augmented Generation).

## Features

- 🔐 **Password-protected** – Secured with a master password stored in `.env`
- 📄 **Multi-format document upload** – Supports PDF, TXT, MD, DOCX, and WEBP files
- 🤖 **AI Summarization** – Each uploaded document is automatically summarized by Claude
- 🔍 **RAG Chat** – Ask questions and get answers with citations, sourced only from selected documents
- 📊 **Streaming responses** – Real-time streamed answers from the Claude API
- 🧠 **Local embeddings** – Uses `@huggingface/transformers` (all-MiniLM-L6-v2) for local embedding generation
- 🗄️ **Vector search** – ChromaDB stores document chunks for semantic retrieval

## Tech Stack

- **Framework**: Next.js 16 (App Router) + TypeScript
- **Styling**: Tailwind CSS
- **Database**: SQLite via Prisma 7 + `@prisma/adapter-better-sqlite3`
- **Vector Store**: ChromaDB (local)
- **LLM**: Anthropic Claude (`claude-opus-4-5`)
- **Embeddings**: `@huggingface/transformers` (Xenova/all-MiniLM-L6-v2, runs locally)
- **Parsers**: `pdf-parse`, `mammoth`, Claude Vision (for WEBP)

## Setup

### Prerequisites

- Node.js 18+
- Python 3 (for ChromaDB)
- An [Anthropic API key](https://console.anthropic.com/)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Edit `.env`:
```env
DATABASE_URL="file:./prisma/dev.db"
APP_PASSWORD="your_secure_password"
ANTHROPIC_API_KEY="your_anthropic_api_key"
CHROMA_URL="http://localhost:8000"
```

### 3. Initialize the database

```bash
npx prisma migrate deploy
```

### 4. Start ChromaDB (required for vector search)

```bash
pip install chromadb
chroma run --host localhost --port 8000
```

> **Note**: If ChromaDB is not running, document uploads and chat will still work but vector search will be skipped (no semantic retrieval).

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and log in with your `APP_PASSWORD`.

## Usage

1. **Login** with your configured password
2. **Upload documents** using the drag-and-drop zone or file picker (PDF, TXT, MD, DOCX, WEBP)
3. **Wait for processing** – each document is parsed, summarized by Claude, and vectorized
4. **Select documents** using the checkboxes in the document list
5. **Click the summary dropdown** on any document card to see the AI-generated summary
6. **Ask questions** in the chat panel – answers will cite the relevant source documents

## Architecture

```
app/
├── api/
│   ├── auth/         # Login/logout endpoints
│   ├── chat/         # RAG chat with streaming
│   ├── documents/    # Document list + delete
│   └── upload/       # File upload + processing pipeline
├── login/            # Login page
└── page.tsx          # Main dashboard

components/
├── ChatPanel.tsx     # Streaming chat UI
├── DocumentCard.tsx  # Document card with summary accordion
└── UploadZone.tsx    # Drag-and-drop file uploader

lib/
├── auth.ts           # Session cookie helpers
├── chroma.ts         # ChromaDB client wrapper
├── db.ts             # Prisma singleton
├── embeddings.ts     # Local embeddings + text chunking
└── parsers.ts        # Document parsing (PDF, DOCX, images)

proxy.ts              # Auth middleware (redirects unauthenticated users)
```

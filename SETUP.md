# DocuQuery - CV Query System POC

A simple RAG-powered CV query application that allows users to ask questions about candidate CVs using natural language.

## 🏗️ Architecture (Simplified for POC)

**Backend:**
- Express.js server
- OpenAI GPT-4o-mini for RAG
- pdf-parse for PDF text extraction
- Simple keyword-based relevance scoring (no complex vector DB)
- In-memory CV cache

**Frontend:**
- React + TypeScript
- Vite for build
- Tailwind CSS + shadcn/ui components

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Set up OpenAI API Key

Copy `.env.example` to `.env` and add your OpenAI API key:

```bash
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY
```

Get your API key from: https://platform.openai.com/api-keys

### 3. Generate Fake CVs

```bash
npm run generate-cvs
```

This will create 30 fake CVs in `server/data/cvs/`

### 4. Start the Development Server

```bash
npm run dev
```

The app will be available at: http://localhost:5000

## 📝 How It Works

1. **CV Generation**: Fake CVs are generated using `@faker-js/faker` with realistic data (names, experience, skills, education)

2. **PDF Processing**: When the server starts, it loads all CVs from `server/data/cvs/` and extracts text using `pdf-parse`

3. **RAG Query Flow**:
   - User asks a question in the chat interface
   - Backend finds the 5 most relevant CVs using simple keyword matching
   - Relevant CV content is passed to OpenAI as context
   - OpenAI generates an answer based only on the provided CVs
   - Response includes the answer and source CV filenames

4. **Simple Relevance Scoring**: Uses keyword matching instead of embeddings/vector DB for simplicity

## 🛠️ Available Scripts

```bash
npm run generate-cvs  # Generate 30 fake CVs
npm run dev           # Start development server
npm run build         # Build for production
```

## 📁 Project Structure

```
server/
  ├── generate-cvs.ts   # CV generation script
  ├── rag-utils.ts      # RAG logic (PDF parsing, OpenAI queries)
  ├── routes.ts         # API endpoints
  └── data/
      └── cvs/          # Generated CV PDFs

client/
  └── src/
      ├── pages/
      │   └── Chat.tsx  # Main chat interface
      └── components/   # UI components
```

## 🔌 API Endpoints

### POST /api/ask
Ask a question about the CVs

**Request:**
```json
{
  "question": "Who has Python experience?"
}
```

**Response:**
```json
{
  "answer": "Based on the CVs...",
  "sources": ["cv_001.pdf", "cv_015.pdf"],
  "timestamp": "2025-01-04T10:30:00.000Z"
}
```

### GET /api/status
Check system status

**Response:**
```json
{
  "ready": true,
  "cvsLoaded": 30,
  "timestamp": "2025-01-04T10:30:00.000Z"
}
```

## 💡 Example Questions

Try asking:
- "Who has Python experience?"
- "Find candidates with machine learning skills"
- "Who graduated from [university name]?"
- "Show me frontend developers with React experience"
- "Who has 5+ years of experience in data science?"

## ⚙️ Tech Stack

- **Runtime**: Node.js + TypeScript
- **Backend**: Express.js
- **Frontend**: React + Vite
- **UI**: Tailwind CSS + shadcn/ui
- **LLM**: OpenAI GPT-4o-mini
- **PDF**: pdf-parse, pdfkit
- **Data**: @faker-js/faker

## 🎯 POC Scope & Limitations

This is a **Proof of Concept** with intentional simplifications:

- ✅ Simple keyword-based relevance (no vector embeddings)
- ✅ In-memory CV cache (no persistent database)
- ✅ Basic error handling
- ✅ No user authentication
- ✅ No CV upload functionality (uses generated CVs)
- ✅ No pagination for large result sets

For production, consider:
- Vector database (Pinecone, Weaviate, etc.)
- Proper embedding models
- User authentication & authorization
- CV upload & management
- Advanced filtering & search
- Rate limiting & caching

## 📄 License

MIT

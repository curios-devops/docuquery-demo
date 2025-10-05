# DocuQuery - Complete Workflow Overview

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          DOCUQUERY RAG SYSTEM                                │
│                     AI-Powered CV Query Application                          │
└─────────────────────────────────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────────────────────────────────┐
│                              USER INTERFACE                                    │
│                        (React + Vite + TailwindCSS)                           │
└───────────────────────────────────────────────────────────────────────────────┘
                                      │
                    ┌─────────────────┼─────────────────┐
                    │                 │                 │
                    ▼                 ▼                 ▼
        ┌───────────────────┐ ┌──────────────┐ ┌──────────────────┐
        │  CV Generation    │ │ RAG Process  │ │  Chat Interface  │
        │     Modal         │ │    Modal     │ │   (Questions)    │
        └───────────────────┘ └──────────────┘ └──────────────────┘
                    │                 │                 │
                    │                 │                 │
                    ▼                 ▼                 ▼
        ┌───────────────────┐ ┌──────────────┐ ┌──────────────────┐
        │ POST              │ │ POST         │ │ POST             │
        │ /api/generate-cvs │ │ /api/embed   │ │ /api/ask         │
        │                   │ │              │ │                  │
        │ Body:             │ │ Body: {}     │ │ Body:            │
        │ {                 │ │              │ │ {                │
        │   count: 25,      │ │              │ │   question: "?"  │
        │   photoCount: 25  │ │              │ │ }                │
        │ }                 │ │              │ │                  │
        └───────────────────┘ └──────────────┘ └──────────────────┘
                    │                 │                 │
                    │                 │                 │
════════════════════════════════════════════════════════════════════════════════
                    │                 │                 │
                    ▼                 ▼                 ▼
┌───────────────────────────────────────────────────────────────────────────────┐
│                              EXPRESS.JS BACKEND                                │
│                          (TypeScript + Node.js)                               │
└───────────────────────────────────────────────────────────────────────────────┘
                    │                 │                 │
        ┌───────────┴─────────┐       │       ┌─────────┴─────────┐
        │                     │       │       │                   │
        ▼                     ▼       ▼       ▼                   ▼
┌──────────────┐     ┌─────────────────────────────┐      ┌─────────────┐
│ STEP 1:      │     │      STEP 2:                │      │  STEP 3:    │
│ Generate CVs │     │   Process with RAG          │      │ Query RAG   │
└──────────────┘     └─────────────────────────────┘      └─────────────┘
        │                            │                            │
        │                            │                            │
        ▼                            ▼                            ▼


═══════════════════════════════════════════════════════════════════════════════
                     STEP 1: CV GENERATION WORKFLOW
═══════════════════════════════════════════════════════════════════════════════

    ┌────────────────────────────────────────────────────────────┐
    │  generateAllCVs(count: 10, photoCount: 2)                  │
    └────────────────────────────────────────────────────────────┘
                              │
                              ▼
              ┌───────────────────────────────┐
              │  For each CV (i = 1 to 25)    │
              └───────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │  generateCV() - Create CV data         │
         │  • Generate name (faker.js)            │
         │  • Generate title, email, phone        │
         │  • Generate experience (2-4 jobs)      │
         │  • Generate education (1-2 degrees)    │
         │  • Generate skills (5-10 skills)       │
         └────────────────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │  generateRealisticText() - OpenAI API  │
         │  • Single API call per CV              │
         │  • Model: gpt-4o-mini                  │
         │  • Generate 3 text sections:           │
         │    - Professional summary (20 words)   │
         │    - Work descriptions (20 words each) │
         │    - Education notes (20 words)        │
         └────────────────────────────────────────┘
                              │
                              ▼
              ┌───────────────────────────────┐
              │  If i <= photoCount (25)?     │
              └───────────────────────────────┘
                      │                  │
                     YES                NO
                      │                  │
                      ▼                  │
    ┌──────────────────────────────┐     │
    │ generateProfilePicture()     │     │
    │ • DALL-E 3 API call          │     │
    │ • Generate realistic photo   │     │
    │ • Save to temp file          │     │
    └──────────────────────────────┘     │
                      │                  │
                      └──────────┬───────┘
                                 │
                                 ▼
              ┌───────────────────────────────────┐
              │  createPDF() - Generate PDF       │
              │  • Add profile photo (if exists)  │
              │  • Add name, title, contact info  │
              │  • Add AI-generated summary       │
              │  • Add skills list                │
              │  • Add work experience            │
              │  • Add education                  │
              │  • Save as cv_001.pdf, cv_002.pdf │
              └───────────────────────────────────┘
                                 │
                                 ▼
              ┌───────────────────────────────────┐
              │  Cleanup: Delete temp photo file  │
              └───────────────────────────────────┘
                                 │
                                 ▼
              ┌───────────────────────────────────┐
              │  Store in: /server/data/cvs/       │
              │  • cv_001.pdf (with photo)         │
              │  • cv_002.pdf (with photo)         │
              │  • cv_003.pdf (no photo)           │
              │  • cv_004.pdf (no photo)           │
              │  • ...                             │
              │  • cv_010.pdf (no photo)           │
              └───────────────────────────────────┘


═══════════════════════════════════════════════════════════════════════════════
                    STEP 2: RAG PROCESSING WORKFLOW
═══════════════════════════════════════════════════════════════════════════════

    ┌────────────────────────────────────────────────────────────┐
    │  embedAllPDFs() - Process CVs for RAG                      │
    └────────────────────────────────────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │  Clear existing vector store           │
         │  vectorStore = []                      │
         └────────────────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │  Scan /server/data/cvs/ directory      │
         │  Find all PDF files (cv_*.pdf)         │
         └────────────────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │  For each PDF file:                    │
         └────────────────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │  Stage 1: EXTRACTING                   │
         │  • Use pdf-parse library               │
         │  • Extract all text from PDF           │
         │  • Get full CV content as string       │
         └────────────────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │  Stage 2: CHUNKING                     │
         │  • Split text into chunks              │
         │  • Max 500 characters per chunk        │
         │  • Preserve sentence boundaries        │
         │  • Filter out very short chunks        │
         └────────────────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │  Stage 3: EMBEDDING                    │
         │  For each chunk:                       │
         │  • Call OpenAI Embeddings API          │
         │  • Model: text-embedding-3-small       │
         │  • Generate 1536-dim vector            │
         │  • Returns: embedding[]                │
         └────────────────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │  Stage 4: STORING                      │
         │  Store in vectorStore[]:               │
         │  {                                     │
         │    id: "cv_001.pdf_chunk_0",          │
         │    content: "chunk text...",          │
         │    embedding: [0.123, -0.456, ...],   │
         │    metadata: {                        │
         │      fileName: "cv_001.pdf",          │
         │      chunkIndex: 0,                   │
         │      totalChunks: 5                   │
         │    }                                  │
         │  }                                    │
         └────────────────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │  Stage 5: COMPLETE                     │
         │  ✅ All CVs embedded                   │
         │  ✅ Vector store populated             │
         │  ✅ Ready for queries                  │
         └────────────────────────────────────────┘


═══════════════════════════════════════════════════════════════════════════════
                      STEP 3: QUERY & ANSWER WORKFLOW
═══════════════════════════════════════════════════════════════════════════════

    ┌────────────────────────────────────────────────────────────┐
    │  User asks: "Who has Python experience?"                   │
    └────────────────────────────────────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │  queryRAG(question)                    │
         └────────────────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │  searchSimilarContent(question)        │
         │  1. Generate query embedding           │
         │     • OpenAI Embeddings API            │
         │     • Convert question to vector       │
         └────────────────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │  2. Calculate similarity scores        │
         │     • Cosine similarity with all       │
         │       vectors in vectorStore           │
         │     • Score each chunk (0.0 to 1.0)    │
         └────────────────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │  3. Rank and filter results            │
         │     • Sort by similarity (high→low)    │
         │     • Take top 5 chunks                │
         │     • Filter: similarity > 0.7         │
         └────────────────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │  4. Build context for LLM              │
         │     • Combine relevant chunks          │
         │     • Include source metadata          │
         │     • Format as context string         │
         └────────────────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │  5. Generate answer with OpenAI        │
         │     • Model: gpt-4o-mini               │
         │     • System prompt: "Answer based on  │
         │       provided CV context only"        │
         │     • User message: context + question │
         │     • Get AI-generated answer          │
         └────────────────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │  6. Return response                    │
         │     {                                  │
         │       answer: "Based on the CVs...",   │
         │       sources: [                       │
         │         "cv_001.pdf",                  │
         │         "cv_003.pdf"                   │
         │       ]                                │
         │     }                                  │
         └────────────────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │  Display in chat interface             │
         │  • Show AI answer                      │
         │  • Show source CVs                     │
         │  • User can ask follow-up questions    │
         └────────────────────────────────────────┘


═══════════════════════════════════════════════════════════════════════════════
                         DATA FLOW & STORAGE
═══════════════════════════════════════════════════════════════════════════════

┌─────────────────────────────────────────────────────────────────────────────┐
│                            FILE SYSTEM                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  /server/data/cvs/                                                          │
│  ├── cv_001.pdf  ←─────────────  Generated PDFs with CV content            │
│  ├── cv_002.pdf                   (10 files, first 2 with photos)           │
│  ├── cv_003.pdf                                                             │
│  ├── ...                                                                    │
│  └── cv_010.pdf                                                             │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
                              │
                              │ pdf-parse
                              ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          IN-MEMORY STORAGE                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  vectorStore: VectorDoc[] = [                                               │
│    {                                                                        │
│      id: "cv_001.pdf_chunk_0",                                              │
│      content: "John Doe\nSenior Software Engineer...",                      │
│      embedding: [0.123, -0.456, 0.789, ...] (1536 dimensions),             │
│      metadata: { fileName: "cv_001.pdf", chunkIndex: 0 }                    │
│    },                                                                       │
│    {                                                                        │
│      id: "cv_001.pdf_chunk_1",                                              │
│      content: "Skills: Python, JavaScript, React...",                       │
│      embedding: [0.234, -0.567, 0.890, ...],                               │
│      metadata: { fileName: "cv_001.pdf", chunkIndex: 1 }                    │
│    },                                                                       │
│    ... (50+ chunks total from all CVs)                                      │
│  ]                                                                          │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘


═══════════════════════════════════════════════════════════════════════════════
                            OPENAI API USAGE
═══════════════════════════════════════════════════════════════════════════════

┌─────────────────────────────────────────────────────────────────────────────┐
│                          OPENAI API ENDPOINTS                                │
└─────────────────────────────────────────────────────────────────────────────┘

    1. TEXT GENERATION (CV Content)
       ┌────────────────────────────────────┐
       │  Model: gpt-4o-mini                │
       │  Purpose: Generate realistic text  │
       │  Usage: 1 call per CV              │
       │  Output: Summary, descriptions     │
       └────────────────────────────────────┘

    2. IMAGE GENERATION (Profile Photos)
       ┌────────────────────────────────────┐
       │  Model: dall-e-3                   │
       │  Purpose: Generate profile photos  │
       │  Usage: Only for photoCount CVs    │
       │  Output: PNG image file            │
       └────────────────────────────────────┘

    3. TEXT EMBEDDINGS (Vector Search)
       ┌────────────────────────────────────┐
       │  Model: text-embedding-3-small     │
       │  Purpose: Convert text to vectors  │
       │  Usage: All chunks + each query    │
       │  Output: 1536-dim float array      │
       └────────────────────────────────────┘

    4. CHAT COMPLETION (Answer Generation)
       ┌────────────────────────────────────┐
       │  Model: gpt-4o-mini                │
       │  Purpose: Generate answers         │
       │  Usage: Each user question         │
       │  Output: Natural language answer   │
       └────────────────────────────────────┘


═══════════════════════════════════════════════════════════════════════════════
                       COMPLETE USER JOURNEY
═══════════════════════════════════════════════════════════════════════════════

┌──────────────┐
│ 1. User      │  Opens http://localhost:5000
│    Opens App │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ 2. Click     │  Opens CV Generation Modal
│   "Generate  │  • Choose count: 10
│    CVs"      │  • Choose photos: 2
└──────┬───────┘  • Click "Generate 10 CVs (2 with Photos)"
       │
       │ POST /api/generate-cvs
       │
       ▼
┌──────────────┐
│ 3. Backend   │  Generates 10 CVs with AI text
│    Generates │  First 2 have DALL-E photos
│    CVs       │  Saves to /server/data/cvs/
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ 4. Click     │  Opens RAG Processing Modal
│   "Process   │  Shows progress: extracting, chunking,
│    with RAG" │  embedding, storing
└──────┬───────┘
       │
       │ POST /api/embed-pdfs
       │
       ▼
┌──────────────┐
│ 5. Backend   │  Reads all PDFs
│    Processes │  Creates embeddings
│    PDFs      │  Stores in vectorStore
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ 6. Ready     │  Green banner: "Ready to ask questions"
│    Banner    │  User can now query the CVs
│    Appears   │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ 7. User      │  "Who has Python experience?"
│    Types     │
│    Question  │
└──────┬───────┘
       │
       │ POST /api/ask
       │
       ▼
┌──────────────┐
│ 8. RAG       │  • Generate query embedding
│    System    │  • Search vector store
│    Processes │  • Find relevant chunks
│    Query     │  • Generate answer with GPT
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ 9. Display   │  Shows AI answer + sources
│    Answer    │  User can ask follow-up questions
│              │  Repeat steps 7-9
└──────────────┘


═══════════════════════════════════════════════════════════════════════════════
                         KEY TECHNOLOGIES
═══════════════════════════════════════════════════════════════════════════════

Frontend:                    Backend:                    AI/ML:
├─ React                    ├─ Node.js                  ├─ OpenAI API
├─ TypeScript               ├─ Express.js               │  ├─ gpt-4o-mini
├─ Vite                     ├─ TypeScript               │  ├─ dall-e-3
├─ TailwindCSS              ├─ pdf-parse                │  └─ text-embedding-3-small
├─ shadcn/ui                ├─ pdfkit                   │
└─ lucide-react             ├─ faker.js                 └─ Vector Search
                            └─ dotenv                      └─ Cosine Similarity


═══════════════════════════════════════════════════════════════════════════════
                    SECURITY & BEST PRACTICES
═══════════════════════════════════════════════════════════════════════════════

✅ Environment Variables
   • OPENAI_API_KEY stored in .env
   • .env added to .gitignore
   • Never committed to version control

✅ API Key Protection
   • Lazy initialization pattern
   • Server-side only (never exposed to client)
   • Validated before use

✅ Clean Architecture
   • Clear separation: Frontend ↔ Backend ↔ AI
   • RESTful API design
   • Error handling at each layer

✅ Data Management
   • Clean slate on each CV generation
   • Vector store cleared before re-embedding
   • No stale data in queries


═══════════════════════════════════════════════════════════════════════════════
                          END OF DIAGRAM
═══════════════════════════════════════════════════════════════════════════════
```

## Quick Reference

### API Endpoints
- `POST /api/generate-cvs` - Generate CVs with optional photos
- `POST /api/embed-pdfs` - Process CVs for RAG
- `GET /api/embed-progress` - Check embedding progress
- `POST /api/ask` - Query the RAG system
- `GET /api/status` - Check system status

### Environment Variables
```bash
OPENAI_API_KEY=sk-your-key-here
```

### File Structure
```
/server/data/cvs/        → Generated PDF files
vectorStore[]            → In-memory embeddings
.env                     → API keys (gitignored)
```

### Token Optimization
- **CV Generation**: 1 API call per CV (max 150 tokens)
- **Photo Generation**: Only for specified photoCount
- **Embeddings**: Reused after initial processing
- **Queries**: Efficient context building (top 5 chunks)

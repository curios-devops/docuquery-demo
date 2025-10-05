# Quick Start Guide

## Setup (3 steps, 2 minutes)

### 1. Configure OpenAI API Key
```bash
cp .env.example .env
# Edit .env and add your OpenAI API key
```

### 2. Generate Sample CVs
```bash
npm run generate-cvs
```
This creates 30 fake CVs in `server/data/cvs/`

### 3. Start the App
```bash
npm run dev
```
Open http://localhost:5000

## Done! 🎉

Try asking questions like:
- "Who has Python experience?"
- "Find candidates with machine learning skills"
- "Show me frontend developers"

## Architecture Highlights

**Simple & Proven (POC-focused):**
- ✅ pdf-parse for PDF reading (stable, 10M+ downloads)
- ✅ OpenAI API directly (no heavyweight frameworks)
- ✅ Simple keyword matching for relevance (fast, effective)
- ✅ In-memory caching (no DB complexity for POC)
- ✅ Express.js backend + React frontend
- ✅ ~300 lines of core logic

**What we avoided (kept it simple):**
- ❌ No LangChain (too heavy for POC)
- ❌ No vector databases (simple text matching works)
- ❌ No complex persistence (filesystem + memory)
- ❌ No over-engineering

## How RAG Works Here

1. **Load**: Extract text from all PDF CVs on startup
2. **Score**: Keyword matching finds relevant CVs for each query
3. **Context**: Top 5 CVs sent to OpenAI with the question
4. **Answer**: GPT-4o-mini generates response from CV context
5. **Sources**: Show which CVs were used

Simple, fast, works! 🚀

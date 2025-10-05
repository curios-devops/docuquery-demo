# RAG System with Vector Embeddings - Implementation Summary

## Overview
Implemented a barebones RAG (Retrieval-Augmented Generation) system using ChromaDB for vector embeddings with fallback to keyword-based search.

## Architecture

### Backend Components

#### 1. Vector Database - ChromaDB
- **Location**: `server/embedding-utils.ts`
- **Purpose**: Store and search CV document embeddings using vector similarity
- **Key Features**:
  - Text extraction from PDF files
  - Intelligent text chunking (max 1000 chars per chunk)
  - OpenAI embeddings (text-embedding-3-small model)
  - Vector similarity search
  - Automatic fallback to keyword search if embedding search fails

#### 2. RAG Query System
- **Location**: `server/rag-utils.ts`
- **Enhanced**: Updated `findRelevantCVs()` to use vector search first, then keyword fallback
- **Flow**:
  1. Try vector similarity search using ChromaDB
  2. If successful, group chunks by filename and combine content
  3. If vector search fails, fallback to original keyword-based scoring
  4. Pass relevant content to OpenAI for answer generation

#### 3. API Endpoints
- **Location**: `server/routes.ts`
- **New Endpoints**:
  - `POST /api/embed-pdfs` - Start the embedding process
  - `GET /api/embed-progress` - Get current progress of embedding process
- **Existing Endpoints**:
  - `POST /api/ask` - Now uses vector search automatically
  - `GET /api/status` - Check system status
  - `POST /api/generate-cvs` - Generate fake CVs

### Frontend Components

#### 1. PDF Upload Modal
- **Location**: `client/src/components/PDFUploadModal.tsx`
- **Features**:
  - Trigger button: "Upload CVs to Database"
  - Progress tracking with stages:
    - Reading PDF files
    - Extracting text
    - Generating embeddings
    - Storing in database
  - Progress counter (e.g., "5/25")
  - Current file name display
  - Success/error state indication
  - Auto-close on completion

#### 2. Chat Interface Updates
- **Location**: `client/src/pages/Chat.tsx`
- **Changes**:
  - Added toolbar with two action buttons:
    - "Generate CVs" - Creates fake CVs
    - "Upload CVs to Database" - Processes PDFs for vector search
  - Both buttons accessible at all times

## Process Flow

### Embedding Pipeline
1. User clicks "Upload CVs to Database"
2. Frontend calls `POST /api/embed-pdfs`
3. Backend starts async processing:
   - Reads all PDF files from `server/data/cvs`
   - Extracts text from each PDF
   - Chunks text into manageable pieces
   - Generates embeddings for each chunk using OpenAI
   - Stores embeddings in ChromaDB with metadata
4. Frontend polls `GET /api/embed-progress` every 1 second
5. Progress updates shown in real-time
6. Modal auto-closes on completion

### Query Flow with Vector Search
1. User asks a question
2. System generates embedding for the question
3. ChromaDB searches for similar document chunks
4. Results grouped by CV filename
5. If vector search fails, fallback to keyword search
6. Relevant content sent to OpenAI for answer generation
7. Answer returned to user with source citations

## Technical Details

### Dependencies Added
- `chromadb` - Vector database for embeddings
- Existing: `openai`, `pdf-parse`, `pdfkit`

### Chunking Strategy
- Maximum chunk size: 1000 characters
- Splits on sentence boundaries (., !, ?)
- Filters out very short chunks (< 10 chars)
- Preserves context within chunks

### Embedding Model
- Model: `text-embedding-3-small`
- Fast and cost-effective
- Good balance of quality and performance
- Format: float array

### Error Handling
- Graceful fallback to keyword search if:
  - OpenAI API fails
  - ChromaDB connection issues
  - No embeddings found
- Progress tracking includes error states
- User-friendly error messages

## Key Design Decisions

1. **Simplicity First**: Minimal dependencies, straightforward implementation
2. **Fallback Strategy**: Always have keyword search as backup
3. **Async Processing**: Embedding happens asynchronously with progress tracking
4. **Chunking**: Balances context vs granularity for better retrieval
5. **UI Integration**: Non-intrusive toolbar buttons, clear progress indication

## Usage

### First Time Setup
1. Start the application: `npm run dev`
2. Click "Generate CVs" to create sample CVs
3. Click "Upload CVs to Database" to process and embed them
4. Wait for embedding process to complete
5. Ask questions - system will use vector search automatically

### Benefits Over Keyword Search
- Semantic understanding (finds similar meaning, not just keywords)
- Better handling of synonyms and related concepts
- More relevant results for complex queries
- Improved accuracy for specific candidate matching

## Future Enhancements (Optional)
- Batch embedding for faster processing
- Incremental updates (add new CVs without reprocessing all)
- Different chunk sizes based on content type
- Hybrid search (combine vector + keyword scores)
- Persistent ChromaDB storage (currently in-memory)

import { ChromaClient, Collection } from 'chromadb';
import OpenAI from 'openai';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { createRequire } from 'module';

// For ES modules - pdf-parse is a CommonJS module
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');

// Custom OpenAI embedding function for ChromaDB
// Following the pattern from RAG_DOC.md tutorial
class OpenAIEmbeddingFunction {
  private apiKey: string;
  private model: string;
  private openai: OpenAI;

  constructor({ apiKey, model = 'text-embedding-3-small' }: { apiKey: string; model?: string }) {
    this.apiKey = apiKey;
    this.model = model;
    this.openai = new OpenAI({ apiKey });
  }

  async generate(texts: string[]): Promise<number[][]> {
    const response = await this.openai.embeddings.create({
      model: this.model,
      input: texts,
      encoding_format: 'float'
    });
    return response.data.map(item => item.embedding);
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const OUTPUT_DIR = path.join(__dirname, 'data', 'cvs');
const COLLECTION_NAME = 'cv_embeddings';

interface EmbeddingProgress {
  currentFile: number;
  totalFiles: number;
  currentFileName: string;
  stage: 'uploading' | 'extracting' | 'embedding' | 'storing' | 'complete';
  error?: string;
}

// Global progress state
let embeddingProgress: EmbeddingProgress | null = null;

// Simple in-memory vector store (ChromaDB alternative for demo)
// This showcases vector similarity without needing a ChromaDB server
interface VectorDoc {
  id: string;
  content: string;
  embedding: number[];
  metadata: any;
}

let vectorStore: VectorDoc[] = [];

// Lazy-initialize OpenAI client (after dotenv loads)
let openai: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (!openai) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is not set in environment variables');
    }
    openai = new OpenAI({ apiKey });
    console.log('✅ OpenAI client initialized');
  }
  return openai;
}

/**
 * Calculate cosine similarity between two vectors
 */
function cosineSimilarity(vec1: number[], vec2: number[]): number {
  const dotProduct = vec1.reduce((sum, val, i) => sum + val * vec2[i], 0);
  const mag1 = Math.sqrt(vec1.reduce((sum, val) => sum + val * val, 0));
  const mag2 = Math.sqrt(vec2.reduce((sum, val) => sum + val * val, 0));
  return dotProduct / (mag1 * mag2);
}

/**
 * Extract text content from a PDF file
 */
async function extractTextFromPDF(filePath: string): Promise<string> {
  const dataBuffer = fs.readFileSync(filePath);
  const pdfData = await pdfParse(dataBuffer);
  return pdfData.text;
}

/**
 * Split text into chunks for better embedding
 */
function chunkText(text: string, maxChunkSize: number = 1000): string[] {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const chunks: string[] = [];
  let currentChunk = '';

  for (const sentence of sentences) {
    const trimmedSentence = sentence.trim();
    if (currentChunk.length + trimmedSentence.length > maxChunkSize) {
      if (currentChunk) {
        chunks.push(currentChunk.trim());
        currentChunk = trimmedSentence;
      } else {
        // If single sentence is too long, split it
        chunks.push(trimmedSentence.substring(0, maxChunkSize));
      }
    } else {
      currentChunk += (currentChunk ? '. ' : '') + trimmedSentence;
    }
  }

  if (currentChunk) {
    chunks.push(currentChunk.trim());
  }

  return chunks.filter(chunk => chunk.length > 10); // Filter out very short chunks
}

/**
 * Generate embeddings using OpenAI
 */
async function generateEmbedding(text: string): Promise<number[]> {
  const client = getOpenAIClient();
  
  const response = await client.embeddings.create({
    model: 'text-embedding-3-small',
    input: text,
    encoding_format: 'float'
  });

  return response.data[0].embedding;
}

/**
 * Process all PDF files and store embeddings
 */
export async function embedAllPDFs(): Promise<void> {
  if (!fs.existsSync(OUTPUT_DIR)) {
    throw new Error('CV directory does not exist');
  }

  const pdfFiles = fs.readdirSync(OUTPUT_DIR)
    .filter(file => file.endsWith('.pdf'))
    .sort();

  if (pdfFiles.length === 0) {
    throw new Error('No PDF files found to process');
  }

  embeddingProgress = {
    currentFile: 0,
    totalFiles: pdfFiles.length,
    currentFileName: '',
    stage: 'uploading'
  };

  try {
    // Clear existing vector store
    vectorStore = [];

    for (let i = 0; i < pdfFiles.length; i++) {
      const fileName = pdfFiles[i];
      const filePath = path.join(OUTPUT_DIR, fileName);

      embeddingProgress.currentFile = i + 1;
      embeddingProgress.currentFileName = fileName;
      embeddingProgress.stage = 'extracting';

      console.log(`Processing ${fileName} (${i + 1}/${pdfFiles.length})...`);

      // Extract text from PDF
      const fullText = await extractTextFromPDF(filePath);
      
      embeddingProgress.stage = 'embedding';

      // Chunk the text
      const chunks = chunkText(fullText);

      // Process each chunk
      for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex++) {
        const chunk = chunks[chunkIndex];
        const chunkId = `${fileName}_chunk_${chunkIndex}`;

        // Generate embedding
        const embedding = await generateEmbedding(chunk);

        // Store in simple vector store
        vectorStore.push({
          id: chunkId,
          content: chunk,
          embedding,
          metadata: {
            fileName,
            chunkIndex,
            totalChunks: chunks.length,
            source: 'cv_pdf'
          }
        });
      }

      embeddingProgress.stage = 'storing';
    }

    embeddingProgress.stage = 'complete';
    console.log(`✅ Successfully processed ${pdfFiles.length} PDFs and stored ${vectorStore.length} chunks`);

  } catch (error) {
    console.error('Error processing PDFs:', error);
    embeddingProgress = {
      ...embeddingProgress!,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    };
    throw error;
  }
}

/**
 * Search for similar content using vector similarity
 */
export async function searchSimilarContent(query: string, maxResults: number = 5): Promise<any[]> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key not configured for search');
    }

    if (vectorStore.length === 0) {
      console.log('No embeddings in vector store');
      return [];
    }
    
    // Generate embedding for the query
    const queryEmbedding = await generateEmbedding(query);

    // Calculate similarity for all documents
    const similarities = vectorStore.map(doc => ({
      ...doc,
      similarity: cosineSimilarity(queryEmbedding, doc.embedding)
    }));

    // Sort by similarity (highest first) and take top results
    const topResults = similarities
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, maxResults);

    return topResults.map(result => ({
      content: result.content,
      metadata: result.metadata,
      similarity: result.similarity
    }));

  } catch (error) {
    console.error('Error searching embeddings:', error);
    return [];
  }
}

/**
 * Get current embedding progress
 */
export function getEmbeddingProgress(): EmbeddingProgress | null {
  return embeddingProgress;
}

/**
 * Reset embedding progress
 */
export function resetEmbeddingProgress(): void {
  embeddingProgress = null;
}
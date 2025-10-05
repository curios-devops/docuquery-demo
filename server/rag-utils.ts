import * as fs from 'fs';
import * as path from 'path';
import OpenAI from 'openai';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { createRequire } from 'module';
import { searchSimilarContent } from './embedding-utils.js';

// For ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const require = createRequire(import.meta.url);

// Load pdf-parse using require (it's a CommonJS module)
const pdfParse = require('pdf-parse');

const CVS_DIR = path.join(__dirname, 'data', 'cvs');

interface CVDocument {
  filename: string;
  content: string;
}

let cachedCVs: CVDocument[] | null = null;
let openaiClient: OpenAI | null = null;

/**
 * Initialize OpenAI client
 */
export function initializeOpenAI(apiKey: string) {
  openaiClient = new OpenAI({ apiKey });
}

/**
 * Extract text from a single PDF file
 */
async function extractTextFromPDF(filePath: string): Promise<string> {
  try {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);
    return data.text;
  } catch (error) {
    console.error(`Error reading PDF ${filePath}:`, error);
    return '';
  }
}

/**
 * Load all CVs from the directory and extract their text
 */
export async function loadAllCVs(): Promise<CVDocument[]> {
  if (cachedCVs) {
    return cachedCVs;
  }

  console.log('Loading CVs from:', CVS_DIR);

  if (!fs.existsSync(CVS_DIR)) {
    console.warn('CVs directory does not exist:', CVS_DIR);
    return [];
  }

  const files = fs.readdirSync(CVS_DIR).filter(f => f.endsWith('.pdf'));
  console.log(`Found ${files.length} PDF files`);

  const cvs: CVDocument[] = [];

  for (const file of files) {
    const filePath = path.join(CVS_DIR, file);
    const content = await extractTextFromPDF(filePath);
    if (content) {
      cvs.push({ filename: file, content });
    }
  }

  cachedCVs = cvs;
  console.log(`Loaded ${cvs.length} CVs successfully`);
  return cvs;
}

/**
 * Simple relevance scoring based on keyword matching
 */
function scoreRelevance(content: string, query: string): number {
  const queryWords = query.toLowerCase().split(/\s+/);
  const contentLower = content.toLowerCase();
  
  let score = 0;
  for (const word of queryWords) {
    if (word.length > 3) { // Only count meaningful words
      const matches = (contentLower.match(new RegExp(word, 'g')) || []).length;
      score += matches;
    }
  }
  
  return score;
}

/**
 * Find most relevant CVs for a given query using vector similarity search with fallback
 */
export async function findRelevantCVs(query: string, topK: number = 5): Promise<CVDocument[]> {
  try {
    // Try vector similarity search first
    const vectorResults = await searchSimilarContent(query, topK);
    
    if (vectorResults && vectorResults.length > 0) {
      console.log(`Using vector search: found ${vectorResults.length} relevant chunks`);
      
      // Group chunks by filename and combine content
      const cvMap = new Map<string, string>();
      
      vectorResults.forEach(result => {
        const filename = result.metadata?.fileName;
        if (filename) {
          const existing = cvMap.get(filename) || '';
          cvMap.set(filename, existing + '\n\n' + result.content);
        }
      });
      
      // Convert map to CVDocument array
      const relevantCVs: CVDocument[] = Array.from(cvMap.entries()).map(([filename, content]) => ({
        filename,
        content: content.trim()
      }));
      
      return relevantCVs.slice(0, topK);
    }
  } catch (error) {
    console.warn('Vector search failed, falling back to keyword search:', error);
  }
  
  // Fallback to keyword-based search
  console.log('Using keyword-based search fallback');
  const allCVs = await loadAllCVs();
  
  // Score and sort CVs by relevance
  const scoredCVs = allCVs.map(cv => ({
    ...cv,
    score: scoreRelevance(cv.content, query)
  }));
  
  scoredCVs.sort((a, b) => b.score - a.score);
  
  return scoredCVs.slice(0, topK).map(({ filename, content }) => ({ filename, content }));
}

/**
 * Query the RAG system with a question
 */
export async function queryRAG(question: string): Promise<{
  answer: string;
  sources: string[];
}> {
  if (!openaiClient) {
    throw new Error('OpenAI client not initialized. Call initializeOpenAI first.');
  }

  // Find relevant CVs
  const relevantCVs = await findRelevantCVs(question, 5);
  
  if (relevantCVs.length === 0) {
    return {
      answer: "I couldn't find any relevant CVs to answer your question. Please make sure CVs have been generated.",
      sources: []
    };
  }

  // Build context from relevant CVs
  const context = relevantCVs
    .map((cv) => `[Source: ${cv.filename}]\n${cv.content}`)
    .join('\n\n---\n\n');

  // Create prompt for OpenAI
  const systemPrompt = `You are an AI assistant helping to answer questions about job candidates based on their CVs. 
You will be provided with relevant CV excerpts and a question. 
Answer the question based ONLY on the information provided in the CVs.
If you cannot answer based on the provided CVs, say so clearly.

IMPORTANT FORMATTING RULES:
1. Always refer to CVs by their filename (e.g., "cv_001.pdf", "cv_015.pdf") NOT by numbers like "CV 1" or "CV 2"
2. Use PLAIN TEXT only - no bold (**), italics, or special markdown formatting
3. Keep your answer clear and concise`;

  const userPrompt = `Context from CVs:
${context}

Question: ${question}

Please provide a comprehensive answer based on the CVs provided above.`;

  // Query OpenAI
  try {
    const response = await openaiClient.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.7,
      max_tokens: 1000
    });

    const answer = response.choices[0]?.message?.content || 'No response generated';
    const sources = relevantCVs.map(cv => cv.filename);

    return { answer, sources };
  } catch (error) {
    console.error('Error querying OpenAI:', error);
    throw new Error('Failed to generate answer from OpenAI');
  }
}

/**
 * Clear the CV cache (useful for testing or reloading)
 */
export function clearCache() {
  cachedCVs = null;
}

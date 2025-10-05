import { cleanCVDirectory, getCVGenerationProgress, resetCVGenerationProgress, markCVGenerationComplete } from "./generate-cvs";
import { embedAllPDFs, getEmbeddingProgress, resetEmbeddingProgress } from "./embedding-utils";

// Clean CV directory on server start for a clean environment
cleanCVDirectory();
export async function registerRoutes(app: Express): Promise<Server> {
	// Initialize OpenAI with API key from environment
	const apiKey = process.env.OPENAI_API_KEY;
	if (!apiKey) {
		console.warn('⚠️  OPENAI_API_KEY not set. RAG functionality will not work.');
	} else {
		initializeOpenAI(apiKey);
		// Preload CVs on startup
		loadAllCVs().catch(err => console.error('Error preloading CVs:', err));
	}

	// POST /api/ask - Query the RAG system
	app.post("/api/ask", async (req, res) => {
		try {
			const { question } = req.body;

			if (!question || typeof question !== 'string') {
				return res.status(400).json({ error: 'Question is required' });
			}

			if (!process.env.OPENAI_API_KEY) {
				return res.status(500).json({
					error: 'OpenAI API key not configured. Please set OPENAI_API_KEY environment variable.'
				});
			}

			const result = await queryRAG(question);

			res.json({
				answer: result.answer,
				sources: result.sources,
				timestamp: new Date().toISOString()
			});
		} catch (error) {
			console.error('Error in /api/ask:', error);
			res.status(500).json({
				error: error instanceof Error ? error.message : 'Failed to process question'
			});
		}
	});

	// GET /api/status - Check system status
	app.get("/api/status", async (req, res) => {
		try {
			const cvs = await loadAllCVs();
			res.json({
				ready: !!process.env.OPENAI_API_KEY,
				cvsLoaded: cvs.length,
				timestamp: new Date().toISOString()
			});
		} catch (error) {
			res.status(500).json({
				ready: false,
				error: error instanceof Error ? error.message : 'Unknown error'
			});
		}
	});

	// POST /api/generate-cvs - Generate fake CVs
	app.post("/api/generate-cvs", async (req, res) => {
		try {
			const { count, photoCount } = req.body;
			const numCVs = count && typeof count === 'number' ? Math.min(count, 50) : 25; // Max 50 for safety
			const numPhotos = photoCount && typeof photoCount === 'number' ? Math.min(photoCount, numCVs) : 0;

			const photoText = numPhotos > 0 ? ` (${numPhotos} with photos)` : '';
			console.log(`Generating ${numCVs} CVs${photoText}...`);

			// Reset progress
			resetCVGenerationProgress();

			// Clear existing cache
			clearCache();

			// Start generation asynchronously
			generateAllCVs(numCVs, numPhotos).then(async () => {
				console.log('CV generation completed, loading CVs into cache...');
				// Reload CVs into cache
				await loadAllCVs();
				console.log('CVs loaded into cache');
				
				// Now mark as complete (after CVs are fully loaded)
				markCVGenerationComplete(numCVs);
			}).catch(error => {
				console.error('CV generation failed:', error);
			});

			res.json({
				success: true,
				message: 'CV generation started',
				timestamp: new Date().toISOString()
			});
		} catch (error) {
			console.error('Error starting CV generation:', error);
			res.status(500).json({
				success: false,
				error: error instanceof Error ? error.message : 'Failed to start CV generation'
			});
		}
	});

	// GET /api/generate-progress - Get CV generation progress
	app.get("/api/generate-progress", async (req, res) => {
		const progress = getCVGenerationProgress();
		
		if (!progress) {
			return res.json({
				currentCV: 0,
				totalCVs: 0,
				stage: 'idle',
				currentName: ''
			});
		}

		res.json(progress);
	});

	// POST /api/embed-pdfs - Process PDFs and create embeddings
	app.post("/api/embed-pdfs", async (req, res) => {
		try {
			// Reset progress
			resetEmbeddingProgress();

			// Start the embedding process asynchronously
			embedAllPDFs().catch(error => {
				console.error('Embedding process failed:', error);
			});

			res.json({
				success: true,
				message: 'Embedding process started',
				timestamp: new Date().toISOString()
			});
		} catch (error) {
			console.error('Error starting embedding process:', error);
			res.status(500).json({
				success: false,
				error: error instanceof Error ? error.message : 'Failed to start embedding process'
			});
		}
	});

	// GET /api/embed-progress - Get current embedding progress
	app.get("/api/embed-progress", async (req, res) => {
		const progress = getEmbeddingProgress();
		
		if (!progress) {
			return res.json({
				currentFile: 0,
				totalFiles: 0,
				currentFileName: '',
				stage: 'complete',
				message: 'No embedding process in progress'
			});
		}

		res.json(progress);
	});

	const httpServer = createServer(app);
	return httpServer;
}
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { queryRAG, initializeOpenAI, loadAllCVs, clearCache } from "./rag-utils";
import { generateAllCVs } from "./generate-cvs";


import React, { useState } from 'react';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Progress } from './ui/progress';
import { X, Check, Upload } from 'lucide-react';

interface UploadProgress {
  currentFile: number;
  totalFiles: number;
  currentFileName: string;
  stage: 'uploading' | 'extracting' | 'embedding' | 'storing' | 'complete';
  error?: string;
}

interface PDFUploadModalProps {
  disabled?: boolean;
  onComplete?: () => void;
}

export function PDFUploadModal({ disabled = false, onComplete }: PDFUploadModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgress | null>(null);

  const handleUpload = async () => {
    setIsUploading(true);
    setProgress({
      currentFile: 0,
      totalFiles: 0,
      currentFileName: '',
      stage: 'uploading'
    });

    try {
      // First, get the list of available PDFs
      const statusResponse = await fetch('/api/status');
      const statusData = await statusResponse.json();
      const totalFiles = statusData.cvCount;

      setProgress(prev => prev ? { ...prev, totalFiles } : null);

      // Start the embedding process
      const response = await fetch('/api/embed-pdfs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        throw new Error('Failed to start embedding process');
      }

      // Poll for progress updates
      const pollProgress = async () => {
        try {
          const progressResponse = await fetch('/api/embed-progress');
          const progressData = await progressResponse.json();

          setProgress({
            currentFile: progressData.currentFile,
            totalFiles: progressData.totalFiles,
            currentFileName: progressData.currentFileName,
            stage: progressData.stage,
            error: progressData.error
          });

          if (progressData.stage === 'complete' || progressData.error) {
            setIsUploading(false);
            if (progressData.stage === 'complete') {
              onComplete?.(); // Notify parent that RAG processing is complete
              setTimeout(() => {
                setIsOpen(false);
                setProgress(null);
              }, 2000);
            }
          } else {
            setTimeout(pollProgress, 1000);
          }
        } catch (error) {
          console.error('Error polling progress:', error);
          setProgress(prev => prev ? { ...prev, error: 'Failed to get progress updates' } : null);
          setIsUploading(false);
        }
      };

      // Start polling
      setTimeout(pollProgress, 1000);

    } catch (error) {
      console.error('Error starting upload:', error);
      setProgress(prev => prev ? { ...prev, error: error instanceof Error ? error.message : 'Unknown error' } : null);
      setIsUploading(false);
    }
  };

  const getStageText = (stage: string) => {
    switch (stage) {
      case 'uploading': return 'Reading PDF files';
      case 'extracting': return 'Extracting text';
      case 'embedding': return 'Generating embeddings';
      case 'storing': return 'Storing in database';
      case 'complete': return 'Complete!';
      default: return 'Processing';
    }
  };

  const progressPercentage = progress ? 
    progress.totalFiles > 0 ? Math.round((progress.currentFile / progress.totalFiles) * 100) : 0 
    : 0;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          size="lg"
          className="gap-2"
          disabled={disabled}
        >
          <Upload className="h-4 w-4" />
          2. Process RAG
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Upload CVs to Embedding Database</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {!isUploading && !progress && (
            <div className="text-center space-y-4">
              <p className="text-sm text-muted-foreground">
                This will process all existing CV PDFs and create embeddings for semantic search.
              </p>
              <Button onClick={handleUpload} className="w-full">
                Start Processing CVs
              </Button>
            </div>
          )}

          {progress && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">
                    {getStageText(progress.stage)}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {progress.currentFile}/{progress.totalFiles}
                  </span>
                </div>
                <Progress value={progressPercentage} className="w-full" />
              </div>

              {progress.currentFileName && (
                <p className="text-sm text-muted-foreground">
                  Processing: {progress.currentFileName}
                </p>
              )}

              {progress.stage === 'complete' && (
                <div className="flex items-center gap-2 text-green-600">
                  <Check className="h-4 w-4" />
                  <span className="text-sm">Successfully processed all CVs!</span>
                </div>
              )}

              {progress.error && (
                <div className="flex items-center gap-2 text-red-600">
                  <X className="h-4 w-4" />
                  <span className="text-sm">{progress.error}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { NumberInput } from "@/components/ui/number-input";


interface CVGenerationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerationComplete: () => void;
}

export default function CVGenerationModal({
  isOpen,
  onClose,
  onGenerationComplete,
}: CVGenerationModalProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [cvCount, setCvCount] = useState(25);
  const [photoCount, setPhotoCount] = useState(0);
  const minCVs = 1;
  const maxCVs = 100;

  const generateCVs = async () => {
    setIsGenerating(true);
    setProgress(0);

    try {
      // Start generation
      const response = await fetch('/api/generate-cvs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ count: cvCount, photoCount }),
      });

      if (!response.ok) {
        throw new Error('Failed to start CV generation');
      }

      // Poll for progress updates
      const pollInterval = setInterval(async () => {
        try {
          const progressRes = await fetch('/api/generate-progress');
          const progressData = await progressRes.json();
          
          if (progressData.stage === 'generating') {
            setProgress(progressData.currentCV);
          } else if (progressData.stage === 'complete') {
            clearInterval(pollInterval);
            setProgress(cvCount);
            
            // Wait for backend to finish loading CVs into cache
            setTimeout(async () => {
              // Verify CVs are loaded
              const statusRes = await fetch('/api/status');
              const statusData = await statusRes.json();
              
              if (statusData.cvsLoaded > 0) {
                onGenerationComplete();
                onClose();
                setIsGenerating(false);
                setProgress(0);
              } else {
                // If not loaded yet, wait a bit more
                setTimeout(() => {
                  onGenerationComplete();
                  onClose();
                  setIsGenerating(false);
                  setProgress(0);
                }, 1000);
              }
            }, 1000);
          }
        } catch (err) {
          console.error('Error fetching progress:', err);
        }
      }, 500); // Poll every 500ms

      // Safety timeout to clear interval after 5 minutes
      setTimeout(() => clearInterval(pollInterval), 300000);

    } catch (error) {
      console.error('Error generating CVs:', error);
      alert('Failed to generate CVs. Please try again.');
      setIsGenerating(false);
      setProgress(0);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-bold text-blue-600">
            Talent Scout AI
          </DialogTitle>
          <DialogDescription className="text-center text-lg">
            Ready to generate your dataset of fake CVs.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center space-y-6 py-4">
          {isGenerating ? (
            <div className="text-center space-y-4">
              <div className="text-xl font-semibold text-gray-700 dark:text-gray-200">
                Generating CVs{photoCount > 0 ? ` (${photoCount} with Photos)` : ''}...
              </div>
              <div className="text-3xl font-extrabold text-blue-700 dark:text-blue-300 drop-shadow-sm" style={{ fontSize: '2.5rem' }}>
                {progress}/{cvCount}
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${(progress / cvCount) * 100}%` }}
                ></div>
              </div>
              <div className="text-sm text-gray-500">
                {photoCount > 0 ? 'Generating photos takes longer... please wait.' : 'This may take a few moments...'}
              </div>
            </div>
          ) : (
            <div className="text-center space-y-4 w-full">
              <div className="text-gray-600 dark:text-gray-300">
                Choose how many CVs to generate:
              </div>
              <div className="flex justify-center py-2">
                <NumberInput
                  value={cvCount}
                  min={minCVs}
                  max={maxCVs}
                  onChange={(val) => {
                    setCvCount(val);
                    // Reset photoCount if it exceeds new cvCount
                    if (photoCount > val) {
                      setPhotoCount(val);
                    }
                  }}
                  disabled={isGenerating}
                />
              </div>
              
              <div className="space-y-2">
                <div className="text-gray-600 dark:text-gray-300 text-sm">
                  How many should have profile photos? (0-{cvCount})
                </div>
                <div className="flex justify-center">
                  <NumberInput
                    value={photoCount}
                    min={0}
                    max={cvCount}
                    onChange={setPhotoCount}
                    disabled={isGenerating}
                  />
                </div>
                {photoCount > 0 && (
                  <div className="text-xs text-amber-600 dark:text-amber-400">
                    ⚠️ Photos make generation slower and use more API credits
                  </div>
                )}
              </div>
              
              <div className="text-gray-600 dark:text-gray-300 text-sm">
                This will create {cvCount} realistic fake CVs{photoCount > 0 ? ` (first ${photoCount} with AI-generated profile photos)` : ''} for testing the RAG system.
              </div>
              <Button
                onClick={generateCVs}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white dark:bg-blue-500 dark:hover:bg-blue-400 dark:text-black font-bold shadow-md"
                size="lg"
                disabled={isGenerating}
              >
                Generate {cvCount} CVs{photoCount > 0 ? ` (${photoCount} with Photos)` : ''}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

"use client";
import { useState, useEffect } from "react";
import { getVoiceConfigByLocale, VOICEOVER_CONFIG } from "../lib/voiceover-config";
import { Volume2, Play, Loader2, AlertCircle } from "lucide-react";
import type { ScriptRender } from "../lib/voiceover-types";

interface VoiceOverButtonProps {
  meal: {
    title: string;
    prep_minutes?: number;
    cook_minutes?: number;
    total_minutes?: number;
    servings?: number;
    steps?: string[];
    rationale?: string;
    method?: string;
    macros?: {
      kcal?: number;
      protein_g?: number;
      carbs_g?: number;
      fat_g?: number;
    };
  };
  ingredients?: {
    on_hand?: any[];
    staples?: any[];
    missing?: any[];
  };
}

export function VoiceOverButton({ meal, ingredients }: VoiceOverButtonProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [audioUrls, setAudioUrls] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  const generateVoiceOver = async () => {
    setIsGenerating(true);
    setShowError(false); // Clear any previous errors
    
    try {
      // Log the meal data for debugging
      console.log('Generating voice-over for meal:', meal);
      console.log('Ingredients:', ingredients);
      
      // Validate required meal properties
      if (!meal.title || !meal.steps || !Array.isArray(meal.steps)) {
        throw new Error('Invalid meal data: missing required properties');
      }
      
      // Step 1: Generate script segments with the new modular system
      const response = await fetch('/api/generate-voiceover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          meal, 
          ingredients, 
          tone: 'default', 
           locale: 'en-GB',
          narrativeGuide: 'tone down storytelling; neutral-warm; open by naming the meal and listing 3–6 key ingredients in one sentence; then a brief 3–5 sentence overview of the approach; avoid enumerating steps; minimal adjectives; include safety note only if relevant'
        })
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to generate voice-over script: ${errorText}`);
      }
      
      const scriptData: ScriptRender = await response.json();
      console.log('Generated script data:', scriptData);
      
      // Step 2: Convert the single narrative segment to speech
      const firstSegment = scriptData.segments[0];
      if (!firstSegment) {
        throw new Error('No segments generated');
      }
      const urls: string[] = [];
      {
        const audioResponse = await fetch('/api/text-to-speech', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            text: firstSegment.text,
            voice_id: getVoiceConfigByLocale('en-GB').id,
            model_id: VOICEOVER_CONFIG.elevenlabs.models.standard
          })
        });
        if (!audioResponse.ok) {
          const errorText = await audioResponse.text();
          throw new Error(`Failed to generate audio: ${errorText}`);
        }
        const audioBlob = await audioResponse.blob();
        urls.push(URL.createObjectURL(audioBlob));
      }

      if (urls.length === 0) {
        throw new Error('No segments generated');
      }

      setAudioUrls(urls);
      setCurrentIndex(0);

      // Create and wire the audio element for playback
      const audio = new Audio(urls[0]);
      audio.onended = () => setIsPlaying(false);
      audio.onerror = () => setIsPlaying(false);
      setAudioElement(audio);
      
    } catch (error) {
      console.error('Error generating voice-over:', error);
      // Show error message to user
      const errorMsg = error instanceof Error ? error.message : 'Unknown error occurred';
      setErrorMessage(errorMsg);
      setShowError(true);
      
      // Auto-hide error after 5 seconds
      setTimeout(() => {
        setShowError(false);
      }, 5000);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleButtonClick = () => {
    if (audioUrls.length === 0) {
      // First click: generate voice-over
      generateVoiceOver();
    } else if (isPlaying) {
      // Second click: stop playing
      if (audioElement) {
        audioElement.pause();
        audioElement.currentTime = 0;
      }
      setIsPlaying(false);
    } else {
      // Third click: start from beginning
      if (audioElement) {
        try {
          audioElement.src = audioUrls[0];
          audioElement.currentTime = 0;
          audioElement.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
        }
      }
    }
  };

  // Reset state when meal changes
  const resetVoiceOver = () => {
    if (audioElement) {
      audioElement.pause();
      audioElement.currentTime = 0;
    }
    try {
      audioUrls.forEach(u => URL.revokeObjectURL(u));
    } catch {}
    setAudioUrls([]);
    setCurrentIndex(0);
    setAudioElement(null);
    setIsPlaying(false);
    setShowError(false); // Clear errors when meal changes
  };

  // Reset when meal changes, then pre-generate voice-over in the background
  useEffect(() => {
    resetVoiceOver();
    // Pre-generate to reduce click latency
    generateVoiceOver();
  }, [meal.title]); // Reset and prefetch when meal title changes

  return (
    <div className="relative">
      {/* Main Voice-Over Button */}
      <button
        onClick={handleButtonClick}
        disabled={isGenerating}
        className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 ${
          isGenerating
            ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
            : isPlaying
            ? 'bg-emerald-200 text-emerald-600 hover:bg-emerald-100'
            : audioUrls.length > 0
            ? 'bg-emerald-100 text-emerald-600 hover:bg-emerald-200 hover:shadow-sm'
            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:shadow-sm'
        }`}
        title={
          isGenerating
            ? 'Generating voice guide...'
            : isPlaying
            ? 'Click to stop'
            : audioUrls.length > 0
            ? 'Click to play from beginning'
            : 'Generate voice guide'
        }
      >
        {isGenerating ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : isPlaying ? (
          <Volume2 className="w-4 h-4" />
        ) : audioUrls.length > 0 ? (
          <Play className="w-4 h-4" />
        ) : (
          <Volume2 className="w-4 h-4" />
        )}
      </button>

      {/* Error Message Banner - Floating above bottom navigation */}
      {showError && (
        <div className="fixed bottom-20 left-4 right-4 z-50 bg-red-50 border border-red-200 rounded-xl p-4 shadow-lg">
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center">
                <AlertCircle className="w-4 h-4 text-red-600" />
              </div>
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-red-800">
                Voice-over generation failed
              </p>
              <p className="text-xs text-red-600 mt-1">
                {errorMessage}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

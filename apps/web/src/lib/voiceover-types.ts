// Voice-over type definitions for improved modular architecture

export type Tone = "default" | "quick" | "kidFriendly" | "calm" | "asmr";
export type Locale = "en-US" | "en-GB" | "fr-CA";

export interface MealStep {
  index: number;
  action: string;              // "Chop the onions"
  details?: string;            // extra guidance
  estimatedSeconds?: number;
  timerType?: "active" | "rest";
  safetyNote?: string;         // "Use oven mitts..."
  soundCue?: "ding" | "beep" | "none";
}

export interface ScriptOutline {
  mealId: string;
  title: string;
  introBullets: string[];      // quick talking points
  miseEnPlace: string[];       // gather/prepare list
  steps: MealStep[];
  tips?: string[];
  outro?: string;
  narrative?: string;          // optional freeform story from the LLM
}

export interface ScriptSegment {
  id: string;                  // "intro" | "miseEnPlace" | "step-3" | ...
  text: string;                // plain text
  ssml: string;                // rendered SSML
  approxSeconds?: number;      // for pre-roll loading bars
}

export interface ScriptRender {
  mealId: string;
  tone: Tone;
  locale: Locale;
  segments: ScriptSegment[];   // ordered
  totalApproxSeconds?: number;
}

export interface TonePreset {
  prosodyRate: "slow" | "medium" | "fast";
  breakMs: number;
  addEncouragement?: boolean;
  energyLevel: "low" | "medium" | "high";
}

export interface VoiceConfig {
  id: string;
  name: string;
  description: string;
  locale: Locale;
  gender: "male" | "female" | "neutral";
}

// Voice-over stylist: converts outlines into natural language segments with SSML
import type { ScriptOutline, ScriptRender, ScriptSegment, Tone, Locale, TonePreset } from "./voiceover-types";

// Tone presets for different cooking experiences
export const tonePresets: Record<Tone, TonePreset> = {
  default: { 
    prosodyRate: "medium", 
    breakMs: 400, 
    energyLevel: "medium" 
  },
  quick: { 
    prosodyRate: "fast", 
    breakMs: 200, 
    energyLevel: "high" 
  },
  calm: { 
    prosodyRate: "slow", 
    breakMs: 500, 
    energyLevel: "low" 
  },
  kidFriendly: { 
    prosodyRate: "medium", 
    breakMs: 450, 
    addEncouragement: true, 
    energyLevel: "high" 
  },
  asmr: { 
    prosodyRate: "slow", 
    breakMs: 800, 
    energyLevel: "low" 
  }
};

// Voice mapping for different locales
const voiceMap: Record<Locale, string> = {
  "en-US": "Rachel",
  "en-GB": "Domi", 
  "fr-CA": "Antoine"
};

// SSML helper functions
function createBreak(ms: number): string {
  return `<break time="${ms}ms"/>`;
}

function createEmphasis(text: string, level: "strong" | "moderate" | "reduced" = "moderate"): string {
  return `<emphasis level="${level}">${text}</emphasis>`;
}

function createProsody(text: string, rate: "slow" | "medium" | "fast"): string {
  return `<prosody rate="${rate}">${text}</prosody>`;
}

function createSayAs(text: string, interpretAs: "cardinal" | "ordinal" | "time" | "date"): string {
  return `<say-as interpret-as="${interpretAs}">${text}</say-as>`;
}

// Generate SSML for different segment types
function generateSSML(text: string, tone: Tone, locale: Locale): string {
  const preset = tonePresets[tone];
  const voice = voiceMap[locale];
  
  // Apply tone-specific SSML modifications
  let ssmlText = text;
  
  // Add breaks for pacing
  ssmlText = ssmlText.replace(/\./g, `.${createBreak(preset.breakMs)}`);
  ssmlText = ssmlText.replace(/!/g, `!${createBreak(preset.breakMs * 1.5)}`);
  
  // Apply prosody based on tone
  if (tone === "quick") {
    ssmlText = createProsody(ssmlText, "fast");
  } else if (tone === "calm" || tone === "asmr") {
    ssmlText = createProsody(ssmlText, "slow");
  }
  
  // Add emphasis for important parts
  ssmlText = ssmlText.replace(/\*\*(.*?)\*\*/g, createEmphasis("$1", "strong"));
  
  // Format numbers and times
  ssmlText = ssmlText.replace(/(\d+)(?=\s*(?:minutes?|seconds?|servings?))/g, createSayAs("$1", "cardinal"));
  
  return `<speak version="1.1" xmlns="http://www.w3.org/2001/10/synthesis">
    <voice name="${voice}">
      ${ssmlText}
    </voice>
  </speak>`.trim();
}

// Generate text content based on tone
function generateText(outline: ScriptOutline, tone: Tone): string {
  const preset = tonePresets[tone];
  
  switch (tone) {
    case "quick":
      return `Let's make ${outline.title} fast! ${outline.introBullets.join(". ")}. We'll start with what you'll need, then go step by step. Ready? Go!`;
      
    case "kidFriendly":
      return `Hey there, little chef! Today we're making ${outline.title}. ${outline.introBullets.join(". ")}. First we'll gather ingredients, then I'll guide you through each step. Let's have fun cooking together!`;
      
    case "calm":
      return `Welcome to a peaceful cooking session. Today we'll prepare ${outline.title}. ${outline.introBullets.join(". ")}. We'll begin with the ingredients, then move gently through each step. Take your time and enjoy the process.`;
      
    case "asmr":
      return `Welcome to your mindful cooking journey. We'll be creating ${outline.title}. ${outline.introBullets.join(". ")}. We'll start by gathering ingredients, then flow through each preparation step with intention.`;
      
    default:
      return `Welcome! Today we're making ${outline.title}. ${outline.introBullets.join(". ")}. First, the ingredients—then the steps to bring it together.`;
  }
}

// Generate mise en place text
function generateMiseEnPlaceText(outline: ScriptOutline, tone: Tone): string {
  const preset = tonePresets[tone];
  
  let text = `Ingredients you'll need: ${outline.miseEnPlace.join(", ")}.`;
  
  if (preset.addEncouragement) {
    text += " Great job getting organized!";
  }
  
  return text;
}

// Generate step text
function generateStepText(step: any, tone: Tone): string {
  const preset = tonePresets[tone];
  let text = `Preparation step ${step.index}: ${step.action}`;
  
  if (step.details) {
    text += `. ${step.details}`;
  }
  
  if (step.safetyNote) {
    text += `. **Safety tip**: ${step.safetyNote}`;
  }
  
  if (step.estimatedSeconds && step.estimatedSeconds > 60) {
    const minutes = Math.ceil(step.estimatedSeconds / 60);
    text += `. This will take about ${minutes} minute${minutes > 1 ? 's' : ''}`;
  }
  
  if (preset.addEncouragement && step.index % 3 === 0) {
    text += ". You're doing great!";
  }
  
  return text;
}

// Generate tips text
function generateTipsText(outline: ScriptOutline, tone: Tone): string {
  if (!outline.tips || outline.tips.length === 0) return "";
  
  const preset = tonePresets[tone];
  let text = "Pro tips: ";
  
  if (tone === "quick") {
    text += outline.tips.join("; ");
  } else {
    text += outline.tips.join(". ");
  }
  
  if (preset.addEncouragement) {
    text += ". These tips will make you an even better chef!";
  }
  
  return text;
}

// Generate outro text
function generateOutroText(outline: ScriptOutline, tone: Tone): string {
  const preset = tonePresets[tone];
  
  let text = outline.outro || `That's it—enjoy your ${outline.title}!`;
  
  if (preset.addEncouragement) {
    text += " You did an amazing job cooking today!";
  }
  
  if (tone === "quick") {
    text += " Quick and delicious!";
  } else if (tone === "calm") {
    text += " Take a moment to appreciate what you've created.";
  }
  
  return text;
}

// Main function to render segments
export function renderSegments(outline: ScriptOutline, tone: Tone, locale: Locale): ScriptRender {
  // Validate outline
  if (!outline || !outline.title) {
    throw new Error('Invalid outline: missing required properties');
  }
  
  const segments: ScriptSegment[] = [];

  // If a freeform narrative exists, render it as a single cohesive segment
  if (outline.narrative && outline.narrative.trim()) {
    const t = outline.narrative.trim();
    segments.push({
      id: 'story-1',
      text: t,
      ssml: generateSSML(t, tone, locale),
      approxSeconds: Math.min(Math.ceil(t.split(/\s+/).length / 2.5), 60)
    });

    const totalApproxSeconds = segments.reduce((sum, seg) => sum + (seg.approxSeconds || 0), 0);
    return {
      mealId: outline.mealId,
      tone,
      locale,
      segments,
      totalApproxSeconds
    };
  }
  
  // Intro segment
  const introText = generateText(outline, tone);
  segments.push({
    id: "intro",
    text: introText,
    ssml: generateSSML(introText, tone, locale),
    approxSeconds: 8
  });
  
  // Mise en place segment
  const miseText = generateMiseEnPlaceText(outline, tone);
  segments.push({
    id: "miseEnPlace",
    text: miseText,
    ssml: generateSSML(miseText, tone, locale),
    approxSeconds: 6
  });
  
  // Steps segments
  outline.steps.forEach(step => {
    if (step && step.action) {
      const stepText = generateStepText(step, tone);
      segments.push({
        id: `step-${step.index}`,
        text: stepText,
        ssml: generateSSML(stepText, tone, locale),
        approxSeconds: step.estimatedSeconds ? Math.min(step.estimatedSeconds, 30) : 15
      });
    }
  });
  
  // Tips segment (if any)
  if (outline.tips && outline.tips.length > 0) {
    const tipsText = generateTipsText(outline, tone);
    segments.push({
      id: "tips",
      text: tipsText,
      ssml: generateSSML(tipsText, tone, locale),
      approxSeconds: 10
    });
  }
  
  // Outro segment
  const outroText = generateOutroText(outline, tone);
  segments.push({
    id: "outro",
    text: outroText,
    ssml: generateSSML(outroText, tone, locale),
    approxSeconds: 6
  });
  
  // Calculate total approximate duration
  const totalApproxSeconds = segments.reduce((sum, seg) => sum + (seg.approxSeconds || 0), 0);
  
  return {
    mealId: outline.mealId,
    tone,
    locale,
    segments,
    totalApproxSeconds
  };
}

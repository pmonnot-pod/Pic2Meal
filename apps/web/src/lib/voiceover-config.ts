// Voice-over configuration for the new modular architecture
import type { Tone, Locale } from './voiceover-types';

export const VOICEOVER_CONFIG = {
  // OpenAI Configuration
  openai: {
    model: 'gpt-4o-mini',
    maxTokens: 1500,
    temperature: 0.7,
    systemPrompt: 'You are a cooking instruction planner. Create structured outlines for voice-over cooking guides. Return only valid JSON matching the provided schema.'
  },
  
  // ElevenLabs Configuration
  elevenlabs: {
    // Available voices mapped to locales
    voices: {
      rachel: {
        id: '21m00Tcm4TlvDq8ikWAM',
        name: 'Rachel',
        description: 'Professional, warm, and encouraging voice perfect for cooking guides',
        locale: 'en-US' as Locale,
        gender: 'female' as const
      },
      domi: {
        id: 'AZnzlk1XvdvUeBnXmlld',
        name: 'Domi',
        description: 'Clear and friendly voice with good pacing for instructions',
        locale: 'en-GB' as Locale,
        gender: 'female' as const
      },
      bella: {
        id: 'EXAVITQu4vr4xnSDxMaL',
        name: 'Bella',
        description: 'Calm and soothing voice that works well for longer content',
        locale: 'en-US' as Locale,
        gender: 'female' as const
      }
    },
    
    // Default settings
    defaultVoice: 'rachel',
    defaultLocale: 'en-US' as Locale,
    defaultTone: 'default' as Tone,
    
    // Audio quality settings
    models: {
      standard: 'eleven_monolingual_v1',
      hd: 'eleven_turbo_v2'
    },
    
    // Voice settings for natural speech
    voiceSettings: {
      stability: 0.5,        // How stable the voice remains (0-1)
      similarityBoost: 0.5,  // How similar to the original voice (0-1)
      style: 0.0,            // Style control (0-1)
      useSpeakerBoost: true  // Enhance speaker clarity
    }
  },
  
  // Available tones and locales
  tones: ['default', 'quick', 'kidFriendly', 'calm', 'asmr'] as Tone[],
  locales: ['en-US', 'en-GB', 'fr-CA'] as Locale[],
  
  // Default configuration
  defaults: {
    tone: 'default' as Tone,
    locale: 'en-US' as Locale,
    autoPlay: false,
    showCaptions: true,
    enableTimers: true,
    soundEffects: true
  }
};

// Helper function to get voice configuration by locale
export function getVoiceConfigByLocale(locale: Locale = 'en-US') {
  const voices = Object.values(VOICEOVER_CONFIG.elevenlabs.voices);
  return voices.find(voice => voice.locale === locale) || VOICEOVER_CONFIG.elevenlabs.voices.rachel;
}

// Helper function to get voice configuration by name
export function getVoiceConfig(voiceName: string = 'rachel') {
  return VOICEOVER_CONFIG.elevenlabs.voices[voiceName as keyof typeof VOICEOVER_CONFIG.elevenlabs.voices] || VOICEOVER_CONFIG.elevenlabs.voices.rachel;
}

// Helper function to get available tones
export function getAvailableTones(): Tone[] {
  return VOICEOVER_CONFIG.tones;
}

// Helper function to get available locales
export function getAvailableLocales(): Locale[] {
  return VOICEOVER_CONFIG.locales;
}

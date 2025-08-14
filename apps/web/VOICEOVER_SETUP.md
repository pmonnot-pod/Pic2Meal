# Voice-Over Feature Setup Guide

This guide explains how to set up the voice-over feature for meal details, which uses OpenAI to generate cooking scripts and ElevenLabs for text-to-speech conversion.

## Overview

The voice-over feature allows users to:
1. Generate AI-powered cooking guides for any meal
2. Listen to step-by-step cooking instructions
3. Get encouragement and tips while cooking
4. Choose from different voice personalities

## Prerequisites

- OpenAI API key
- ElevenLabs API key
- Next.js development environment

## API Setup

### 1. OpenAI Configuration

1. Get an API key from [OpenAI](https://platform.openai.com/api-keys)
2. Add to your environment variables:

```bash
# .env.local
OPENAI_API_KEY=your_openai_api_key_here
```

### 2. ElevenLabs Configuration

1. Get an API key from [ElevenLabs](https://elevenlabs.io/)
2. Add to your environment variables:

```bash
# .env.local
ELEVENLABS_API_KEY=your_elevenlabs_api_key_here
```

## Available Voices

The system comes pre-configured with these ElevenLabs voices:

- **Rachel** (Default): Professional, warm, and encouraging - perfect for cooking guides
- **Domi**: Clear and friendly with good pacing for instructions
- **Bella**: Calm and soothing voice for longer content

## Configuration

Voice-over settings can be customized in `src/lib/voiceover-config.ts`:

```typescript
export const VOICEOVER_CONFIG = {
  openai: {
    model: 'gpt-4o-mini',        // OpenAI model to use
    maxTokens: 1000,             // Maximum tokens for script
    temperature: 0.7,            // Creativity level (0-1)
  },
  elevenlabs: {
    voices: { /* voice configurations */ },
    models: {
      standard: 'eleven_monolingual_v1',
      hd: 'eleven_turbo_v2'
    }
  }
};
```

## Usage

### For Users

1. Navigate to any meal detail page
2. Look for the "🎙️ Voice-Over Guide" section
3. Click "Generate Voice-Over" to create a cooking script
4. Click "▶️ Play" to listen to the audio guide
5. Use "⏹️ Stop" to pause and "🔄 New" to regenerate

### For Developers

The voice-over system consists of:

- **VoiceOverButton Component** (`src/components/VoiceOverButton.tsx`)
- **Configuration** (`src/lib/voiceover-config.ts`)
- **OpenAI API Route** (`src/app/api/generate-voiceover/route.ts`)
- **ElevenLabs API Route** (`src/app/api/text-to-speech/route.ts`)

## API Endpoints

### Generate Voice-Over Script

```http
POST /api/generate-voiceover
Content-Type: application/json

{
  "prompt": "AI prompt for meal cooking script"
}
```

Response:
```json
{
  "script": "Generated cooking script text"
}
```

### Text-to-Speech

```http
POST /api/text-to-speech
Content-Type: application/json

{
  "text": "Script to convert to speech",
  "voice_id": "elevenlabs_voice_id",
  "model_id": "elevenlabs_model_id"
}
```

Response: Audio file (audio/mpeg)

## Customization

### Adding New Voices

1. Get voice ID from ElevenLabs dashboard
2. Add to `VOICEOVER_CONFIG.elevenlabs.voices`
3. Update voice selection logic if needed

### Modifying Prompts

Edit prompt templates in `voiceover-config.ts`:

```typescript
promptTemplates: {
  custom: (meal, ingredients) => `Your custom prompt template here...`
}
```

### Changing AI Models

Update OpenAI configuration:

```typescript
openai: {
  model: 'gpt-4',           // Different model
  maxTokens: 1500,          // More tokens
  temperature: 0.9,         // More creative
}
```

## Troubleshooting

### Common Issues

1. **"OpenAI API key not configured"**
   - Check `.env.local` file
   - Restart development server

2. **"ElevenLabs API key not configured"**
   - Verify API key in environment variables
   - Check API key permissions

3. **Audio not playing**
   - Check browser console for errors
   - Verify audio format support

4. **Script generation fails**
   - Check OpenAI API quota
   - Verify prompt format

### Debug Mode

Enable debug logging by adding to environment:

```bash
DEBUG_VOICEOVER=true
```

## Cost Considerations

- **OpenAI**: ~$0.01-0.03 per script generation
- **ElevenLabs**: ~$0.30 per 1000 characters of speech

## Future Enhancements

- Voice selection dropdown
- Audio quality options
- Script customization
- Multi-language support
- Offline audio caching
- Voice cloning for custom personalities

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review API documentation
3. Check environment configuration
4. Review browser console for errors

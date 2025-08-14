import { NextRequest, NextResponse } from 'next/server';
import { VOICEOVER_CONFIG } from '../../../lib/voiceover-config';

export async function POST(request: NextRequest) {
  try {
    const { text, voice_id, model_id } = await request.json();
    
    if (!text) {
      return NextResponse.json(
        { error: 'Text is required' },
        { status: 400 }
      );
    }

    // Read API key from server env (prefer non-public var, fallback to NEXT_PUBLIC for flexibility)
    const elevenLabsApiKey = process.env.ELEVENLABS_API_KEY || process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY;
    
    if (!elevenLabsApiKey) {
      return NextResponse.json({
        error: 'ElevenLabs API key not configured',
        hint: 'Set ELEVENLABS_API_KEY in apps/web/.env.local and restart the dev server'
      }, { status: 500 });
    }

    // Build ElevenLabs request
    const voiceId = voice_id || VOICEOVER_CONFIG.elevenlabs.voices.rachel.id;
    const modelId = model_id || VOICEOVER_CONFIG.elevenlabs.models.standard;
    const vs = VOICEOVER_CONFIG.elevenlabs.voiceSettings as any;
    const payload = {
      text,
      model_id: modelId,
      voice_settings: {
        stability: vs.stability,
        similarity_boost: vs.similarityBoost,
        style: vs.style,
        use_speaker_boost: vs.useSpeakerBoost,
      },
    };

    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream`, {
      method: 'POST',
      headers: {
        'Accept': 'audio/mpeg',
        'Content-Type': 'application/json',
        'xi-api-key': elevenLabsApiKey,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      return NextResponse.json(
        { error: `ElevenLabs API error: ${response.status} ${errText}` },
        { status: 502 }
      );
    }

    // Stream audio back to the client
    return new Response(response.body, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'no-store',
      },
    });
    
  } catch (error) {
    console.error('Error generating text-to-speech:', error);
    return NextResponse.json(
      { error: 'Failed to generate text-to-speech' },
      { status: 500 }
    );
  }
}

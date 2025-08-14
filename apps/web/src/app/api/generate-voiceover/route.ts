import { NextRequest, NextResponse } from 'next/server';
import { VOICEOVER_CONFIG } from '../../../lib/voiceover-config';
import { planOutline } from '../../../lib/voiceover-planner';
import { renderSegments } from '../../../lib/voiceover-stylist';
import type { ScriptRender, Tone, Locale } from '../../../lib/voiceover-types';

export async function POST(request: NextRequest) {
  try {
    const { meal, ingredients, tone = 'default', locale = 'en-US', narrativeGuide } = await request.json();
    
    if (!meal) {
      return NextResponse.json(
        { error: 'Meal data is required' },
        { status: 400 }
      );
    }

    // Step 1: Plan the outline or freeform narrative using the planner
    const outline = await planOutline(meal, ingredients, narrativeGuide);
    
    // Step 2: Render segments using the stylist
    const scriptRender = renderSegments(outline, tone as Tone, locale as Locale);
    
    // TODO: In the future, you can add OpenAI integration here:
    // const openaiApiKey = process.env.OPENAI_API_KEY;
    // if (openaiApiKey) {
    //   // Call OpenAI to enhance the outline
    //   const enhancedOutline = await enhanceOutlineWithAI(outline, openaiApiKey);
    //   scriptRender = renderSegments(enhancedOutline, tone as Tone, locale as Locale);
    // }

    return NextResponse.json(scriptRender);
    
  } catch (error) {
    console.error('Error generating voice-over script:', error);
    return NextResponse.json(
      { error: 'Failed to generate voice-over script' },
      { status: 500 }
    );
  }
}

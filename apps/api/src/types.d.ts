// Type declarations for @ftm/vision package
declare module '@ftm/vision' {
  export interface DetectedItem {
    ingredient_id: string;
    confidence: number;
    source_category: "fridge" | "pantry" | "freezer";
    display_name?: string;
    quantity_estimate?: string;
    freshness_indicator?: "fresh" | "frozen" | "canned" | "dried" | "unknown";
  }

  export interface VisionProvider {
    detectFromBuffer(buf: Buffer, category: "fridge" | "pantry" | "freezer"): Promise<DetectedItem[]>;
  }

  export class OpenAIVisionProvider implements VisionProvider {
    constructor(apiKey: string);
    detectFromBuffer(buf: Buffer, category: "fridge" | "pantry" | "freezer"): Promise<DetectedItem[]>;
  }

  export function detectAll(files: { category: "fridge" | "pantry" | "freezer"; buffer: Buffer }[], vp: VisionProvider): Promise<DetectedItem[]>;
}

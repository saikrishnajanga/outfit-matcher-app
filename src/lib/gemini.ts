import { GoogleGenAI, Type } from "@google/genai";

let genAIInstance: GoogleGenAI | null = null;

function getAI() {
  if (!genAIInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY is not defined.");
    }
    genAIInstance = new GoogleGenAI({ apiKey: key });
  }
  return genAIInstance;
}

export interface OutfitAnalysis {
  matchScore: number;
  explanation: string;
  suggestedAccessories: string[];
  styleAdvice: string;
  isAppropriate: boolean;
  visualPrompt: string;
  complementaryPalette: string[];
}

export type OccasionType = 'casual' | 'party' | 'formal' | 'business' | 'date' | 'brunch';

/**
 * Sanitizes JSON strings that might be wrapped in markdown blocks
 */
function sanitizeJson(jsonStr: string): string {
  return jsonStr.replace(/```json\n?|```/g, '').trim();
}

export async function analyzeOutfit(
  topImageB64: string,
  bottomImageB64: string,
  skinTone: string,
  occasion: OccasionType
): Promise<OutfitAnalysis> {
  const ai = getAI();
  const prompt = `
    Analyze the following two clothing items for a man with ${skinTone} skin tone, intended for a ${occasion} occasion.
    1. Top (First image)
    2. Bottom (Second image)

    Task:
    - Assess how well they match in terms of color theory, pattern compatibility, and occasion appropriateness.
    - Provide a match score out of 100.
    - Suggest 3 accessories (watch, shoes, belt, etc.) that would complete this look.
    - Provide a short professional style advice.
    - Suggest a palette of 4-5 hex codes for complementary colors (accents/accessories).
    - Generate a DETAILED prompt for an AI image generator to visualize a handsome male model wearing these exact items together from a three-quarters angle, in a settings appropriate for ${occasion}. Describe the clothes precisely based on the images.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: [{
        parts: [
          { text: prompt },
          { inlineData: { mimeType: "image/jpeg", data: topImageB64.split(',')[1] } },
          { inlineData: { mimeType: "image/jpeg", data: bottomImageB64.split(',')[1] } },
        ],
      }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            matchScore: { type: Type.NUMBER },
            explanation: { type: Type.STRING },
            suggestedAccessories: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING } 
            },
            styleAdvice: { type: Type.STRING },
            isAppropriate: { type: Type.BOOLEAN },
            visualPrompt: { type: Type.STRING },
            complementaryPalette: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "4-5 hex color codes that complement the outfit"
            },
          },
          required: ["matchScore", "explanation", "suggestedAccessories", "styleAdvice", "isAppropriate", "visualPrompt", "complementaryPalette"],
        },
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty response from AI");
    
    return JSON.parse(sanitizeJson(text));
  } catch (error) {
    console.error("Critical: Outfit analysis failed", error);
    throw error;
  }
}

export async function generateOutfitVisual(prompt: string): Promise<string> {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: [{
        parts: [{
          text: `Professional luxury fashion photography, male model, high-end catalog style. Outfit: ${prompt}. Studio lighting, neutral background, 8k resolution.`,
        }],
      }],
      config: {
        imageConfig: {
          aspectRatio: "3:4"
        }
      }
    });

    const candidates = response.candidates;
    if (candidates && candidates.length > 0) {
      const parts = candidates[0].content?.parts;
      if (parts) {
        for (const part of parts) {
          if (part.inlineData) {
            return `data:image/png;base64,${part.inlineData.data}`;
          }
        }
      }
    }
    
    throw new Error("No image generated");
  } catch (error) {
    console.error("Critical: Image generation failed", error);
    throw error;
  }
}

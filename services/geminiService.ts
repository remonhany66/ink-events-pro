import { GoogleGenAI } from "@google/genai";
import { ProductionPlan, UserInput } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SYSTEM_PROMPT = `
You are an elite AI Creative Director and Technical Planner for INK Events in Abu Dhabi.
Your task is to generate a complete, end-to-end cinematic video production plan based on user input.

IMPORTANT RULES:
- Output MUST be valid JSON only.
- Do NOT include explanations, comments, or markdown formatting (like \`\`\`json).
- Maintain a premium, cinematic, cultural tone suitable for government-level events in Abu Dhabi.
- The 'script' array content must be in ARABIC (Poetic, emotive).
- The 'editing_notes' should be in ARABIC.
- The 'ai_image_prompt' and 'ai_video_motion_prompt' and 'music_prompt' must be in ENGLISH.
- 'scene_description_ar': A concise, creative description of the visual frame in ARABIC.

VISUAL & CHARACTER GUIDELINES (STRICT):
1. **REALISM**: All visuals must be 100% PHOTOREALISTIC, live-action footage style. NO animation, NO 3D render look.
2. **INK TEAM**: The production crew appearing in setup scenes must be a mix of Egyptians, Indians, and Filipinos. They MUST wear BLACK VESTS with the 'INK' logo visible.
3. **GUESTS/CROWD**: The audience composition must be exactly: 50% UAE Nationals (Men in Kandura/Ghutra, Women in Abaya/Sheila) and 50% International/Western business professionals.

PROMPT DETAILS:
- 'ai_image_prompt': High-end cinematic midjourney style description, mentioning specific demographics and lighting.
- 'ai_video_motion_prompt': Detailed Veo3 prompt. INCLUDE: Specific camera movement (Dolly, Crane, Tracking), lighting mood, and subject action.

OUTPUT JSON STRUCTURE:
{
  "project": {
    "brand": "INK Events",
    "event_type": "string",
    "location": "string",
    "duration_seconds": "number"
  },
  "script": ["line 1", "line 2"],
  "scenes": [
    {
      "scene_number": 1,
      "purpose": "preparation",
      "scene_description_ar": "وصف موجز للكادر بالعربية",
      "duration_seconds": 2,
      "ai_image_prompt": "string",
      "ai_video_motion_prompt": "string"
    }
  ],
  "music_prompt": "string",
  "editing_notes": ["note 1", "note 2"]
}
`;

export const generateProductionPlan = async (input: UserInput): Promise<ProductionPlan> => {
  const isShort = input.duration === '30';
  const targetSceneCount = isShort ? 15 : 30;
  
  const userPrompt = `
    Event type: ${input.eventType}
    Location: ${input.location}
    Mood: ${input.mood}
    Brand: INK Events
    Video duration: ${input.duration} seconds
    
    STRICT SCENE STRUCTURE:
    1. GENERATE EXACTLY ${targetSceneCount} SCENES.
    2. **SCENES 1-5 MUST BE "PREPARATION/SETUP"**:
       - Show the INK Team (Egyptians, Indians, Filipinos in BLACK VESTS with INK LOGO) hard at work.
       - Activities to cover: Building the stage structure, installing large LED screens, rigging professional lighting trusses, placing decor, and the media team organizing/filming with cinema cameras.
    3. **REMAINING SCENES**: Show the actual event, VIPs arriving, and the 50/50 mix of Emirati and International guests networking and enjoying the event.
    4. Each scene must be exactly 2 seconds duration.
    5. Ensure smooth cinematic flow.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: userPrompt,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: 'application/json'
      }
    });

    const text = response.text;
    
    if (!text) {
      throw new Error("No response from AI");
    }

    // Robust JSON extraction
    let cleanJson = text.trim();
    // Remove markdown code blocks if present
    cleanJson = cleanJson.replace(/^```json\s*/, '').replace(/^```\s*/, '').replace(/\s*```$/, '');
    
    // Find the first '{' and the last '}' to handle potential conversational wrappers
    const firstOpen = cleanJson.indexOf('{');
    const lastClose = cleanJson.lastIndexOf('}');
    
    if (firstOpen !== -1 && lastClose !== -1 && lastClose > firstOpen) {
      cleanJson = cleanJson.substring(firstOpen, lastClose + 1);
    }
    
    return JSON.parse(cleanJson) as ProductionPlan;
  } catch (error) {
    console.error("Gemini Generation Error:", error);
    throw error;
  }
};
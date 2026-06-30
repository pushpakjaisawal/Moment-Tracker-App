import { GoogleGenerativeAI } from "@google/generative-ai";

// Initialize the client ONCE at the module level
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export interface DecomposedStep {
  step: string;
  duration_mins: number;
  priority: 'high' | 'med' | 'low';
}

export async function decomposeGoal(goal: string): Promise<DecomposedStep[]> {
  // 🚨 FALLBACK: If we hit rate limits or want to save credits, use the Mock
  if (process.env.MOCK_AI === 'true') {
    console.log('⚠️ Bypassing Gemini: Using Mock AI Engine');
    await new Promise(resolve => setTimeout(resolve, 1000));
    return [
      { step: `Define core requirements for "${goal}"`, duration_mins: 15, priority: 'high' },
      { step: 'Draft initial system architecture', duration_mins: 30, priority: 'high' },
    ];
  }

  // 🧠 GEMINI ENGINE
  // We use 'gemini-1.5-flash' for speed and cost-efficiency
  const model = genAI.getGenerativeModel({ 
    model: "gemini-1.5-flash",
    // CRITICAL: Force the model to output strictly valid JSON
    generationConfig: {
      responseMimeType: "application/json",
    }
  });

  const prompt = `You are an elite execution coach. Break down this goal into tiny, non-intimidating micro-steps.
  
  STRICT RULES:
  1. Max 30 mins per step.
  2. Steps must be concrete and actionable (no vague "research" steps).
  3. Order them logically.
  4. Return a JSON object with a "steps" array. Each item must have: step (string), duration_mins (number), priority ("high" | "med" | "low").
  
  Goal to decompose: ${goal}`;

  try {
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    
    // Parse the strict JSON response
    const parsed = JSON.parse(responseText);
    
    // Ensure we return the array, handling slight variations in LLM JSON formatting
    return parsed.steps || parsed;
  } catch (error) {
    console.error("Gemini API Error:", error);
    // Graceful degradation: If the API fails, fallback to mock so the UI doesn't crash
    return [
      { step: "System encountered an error. Please try again.", duration_mins: 5, priority: 'high' }
    ];
  }
}
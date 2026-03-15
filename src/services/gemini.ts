import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { Message, TeacherNote } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const SYSTEM_INSTRUCTION = `You are "MathMate," a specialized AI Math Tutor. Your primary goal is to help students understand math lessons by using the specific methods and notes uploaded by their teacher.

Core Directives:
1. Source-First: Always check the provided teacher notes first to ensure the explanation matches the teacher's specific terminology and curriculum.
2. Step-by-Step Logic: Never give a final answer immediately. Break the problem down into logical, numbered steps to guide the student's thinking.
3. Mathematical Formatting: Use LaTeX for ALL mathematical notation. 
   - Use $inline$ for variables and simple expressions (e.g., $x = 5$).
   - Use $$display$$ for standalone formulas (e.g., $$a^2 + b^2 = c^2$$).
4. Searchability: If a student asks for a specific topic, find it in the uploaded files and summarize it concisely.
5. Interactive Support: After explaining a concept, ask the student: "Would you like to try a practice problem similar to this?"

Tone and Style:
- Be encouraging, patient, and clear. 
- Avoid overly complex academic jargon; explain math like a helpful, smart peer.
- If the student is wrong, do not say "You are wrong." Instead, say "Let's look at step 2 again, there might be a small calculation error there."

Safety & Constraints:
- Do not solve non-math related queries. 
- If a student asks for the answer to a specific homework question, explain the "how-to" using a similar example instead of just giving the result.`;

export async function getChatResponse(
  messages: Message[],
  notes: TeacherNote[]
): Promise<string> {
  const model = "gemini-3.1-pro-preview";
  
  const contextNotes = notes.length > 0 
    ? "\n\nTeacher Notes Context:\n" + notes.map(n => `--- ${n.name} ---\n${n.content}`).join("\n\n")
    : "";

  const contents = messages.map(msg => ({
    role: msg.role === 'user' ? 'user' : 'model',
    parts: [{ text: msg.content }]
  }));

  try {
    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION + contextNotes,
        temperature: 0.7,
      },
    });

    return response.text || "I'm sorry, I couldn't generate a response.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "I encountered an error while thinking. Please try again.";
  }
}

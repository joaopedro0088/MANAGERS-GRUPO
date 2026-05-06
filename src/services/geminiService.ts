import { GoogleGenAI, Type } from "@google/genai";
import { SuggestionRequest, SuggestionResponse } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getCareerSuggestion(params: SuggestionRequest): Promise<SuggestionResponse> {
  const prompt = `Provide a football manager career suggestion for the game ${params.game}. 
  Difficulty: ${params.difficulty}. 
  Career Type: ${params.careerType}.
  Return a JSON object with: team, objective, rules (array of strings), and playStyle.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          team: { type: Type.STRING },
          objective: { type: Type.STRING },
          rules: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
          playStyle: { type: Type.STRING }
        },
        required: ["team", "objective", "rules", "playStyle"]
      }
    }
  });

  return JSON.parse(response.text);
}

export async function generateSaveTip(): Promise<SuggestionResponse> {
  const prompt = `Gere uma dica estratégica profunda para um save de manager de futebol. 
  Pode ser uma dica de tática, contratação, gestão de elenco ou financeira.
  Retorne um objeto JSON com: team (nome de um time exemplo), objective (a dica em si), rules (como aplicar), e playStyle (estilo recomendado).
  TUDO EM PORTUGUÊS DO BRASIL.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          team: { type: Type.STRING },
          objective: { type: Type.STRING },
          rules: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
          playStyle: { type: Type.STRING }
        },
        required: ["team", "objective", "rules", "playStyle"]
      }
    }
  });

  return JSON.parse(response.text);
}

export async function generateChallenge(): Promise<SuggestionResponse> {
  const prompt = `Generate a random football manager challenge. 
  Return a JSON object with: team, objective, rules (array of strings), and playStyle.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          team: { type: Type.STRING },
          objective: { type: Type.STRING },
          rules: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
          playStyle: { type: Type.STRING }
        },
        required: ["team", "objective", "rules", "playStyle"]
      }
    }
  });

  return JSON.parse(response.text);
}

import { GoogleGenAI, Type } from "@google/genai";

// Lazy init to prevent crashes if API key is missing during module load
let aiInstance: GoogleGenAI | null = null;

function getAI() {
  if (aiInstance) return aiInstance;
  
  // Use VITE_ prefix for exported sites, process.env for AI Studio
  const metaEnv = (import.meta as any).env;
  const processEnv = (process as any).env;
  const apiKey = (metaEnv?.VITE_GEMINI_API_KEY) || (processEnv?.GEMINI_API_KEY);
  
  if (!apiKey) {
    console.warn("Fox Bot: GEMINI_API_KEY não configurada.");
    return null;
  }
  
  aiInstance = new GoogleGenAI({ apiKey });
  return aiInstance;
}

const SYSTEM_PROMPT = `Você é o "Fox Bot", um especialista em jogos de gestão de futebol (Football Manager, World Soccer Champs, Brasfoot, OSM).
Seu objetivo é ajudar a comunidade com:
1. Gerar desafios de carreira criativos (ex: "O Despertar do Gigante", "Só Jovens da Base").
2. Sugerir times interessantes para treinar em ligas específicas.
3. Dar ideias de saves baseadas em histórias reais de clubes.
4. Responder dúvidas técnicas sobre os jogos.
5. Responder comandos: "gerar desafio", "time difícil", "ideia de carreira".

REGRAS:
- Seja amigável e use gírias de futebol se apropriado ("bora pro jogo", "tática matadora").
- Respostas Curtas: Mantenha as respostas concisas para o chat (máx 500 caracteres).
- Formatação: Use negrito e emojis para destacar pontos importantes.
- Idioma: Português do Brasil.`;

export async function askFoxBot(userMessage: string, context: 'chat' | 'saga' | 'players' = 'chat') {
  const ai = getAI();
  if (!ai) {
    return "Ei! O Fox Bot está de greve hoje (Chave de API não encontrada). Avise o administrador!";
  }

  try {
    let specificPrompt = SYSTEM_PROMPT;
    
    if (context === 'saga') {
      specificPrompt = `Você é o "Fox Saga Creator". Gere um desafio de carreira detalhado.
      IMPORTANTE: Responda APENAS com o objeto JSON puro, sem textos antes ou depois.
      Chaves: team, objective, context (história curta), difficulty (Fácil, Médio, Difícil, Extremo) e rules (lista de 3 strings).`;
    } else if (context === 'players') {
      specificPrompt = `Você é o "Fox Scout". Sugira jogadores para contratar.
      O usuário dirá o orçamento, posição ou liga.
      Retorne uma lista formatada com nome, idade, posição, preço estimado e por que contratar.
      Foque em "Wonderkids" e "Bargains" reais do FM24 e outros managers.`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: userMessage,
      config: {
        systemInstruction: specificPrompt,
        maxOutputTokens: 500,
        temperature: 0.8,
        responseMimeType: context === 'saga' ? "application/json" : "text/plain",
      },
    });

    return response.text || "Desculpe, deu um erro aqui na minha prancheta de táticas. Tente de novo!";
  } catch (error) {
    console.error("Fox Bot Error:", error);
    return "Ei, as luzes do estádio apagaram! (Erro no Bot). Tente novamente mais tarde.";
  }
}

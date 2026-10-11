import { GoogleGenAI } from '@google/genai';
import { gapGptChatCompletion } from '@/lib/ai/gapgpt';
import { getGoogleGenAiKey, resolveChatProvider } from '@/lib/ai/config';

export async function runEducationalAdvisorChat(params: {
  systemInstruction: string;
  userPrompt: string;
  temperature?: number;
}): Promise<string> {
  const provider = resolveChatProvider();

  if (provider === 'gapgpt') {
    return gapGptChatCompletion({
      messages: [
        { role: 'system', content: params.systemInstruction },
        { role: 'user', content: params.userPrompt },
      ],
      temperature: params.temperature,
    });
  }

  if (provider === 'google') {
    const apiKey = getGoogleGenAiKey();
    const genAI = new GoogleGenAI({ apiKey });
    const model =
      process.env.GOOGLE_GENAI_CHAT_MODEL?.trim() || 'gemini-2.0-flash';
    const response = await genAI.models.generateContent({
      model,
      contents: params.userPrompt,
      config: {
        systemInstruction: params.systemInstruction,
        temperature: params.temperature ?? 0.7,
      },
    });
    return response.text || 'متاسفانه نتوانستم تحلیل تولید کنم.';
  }

  throw new Error('No AI provider configured');
}

import { GoogleGenAI } from '@google/genai';
import { gapGptChatCompletion } from '@/lib/ai/gapgpt';
import {
  getResolvedAiConfig,
  resolveChatProviderAsync,
} from '@/lib/ai/settings';

export async function runEducationalAdvisorChat(params: {
  systemInstruction: string;
  userPrompt: string;
  temperature?: number;
}): Promise<string> {
  const provider = await resolveChatProviderAsync();
  const cfg = await getResolvedAiConfig();

  if (provider === 'gapgpt') {
    return gapGptChatCompletion({
      messages: [
        { role: 'system', content: params.systemInstruction },
        { role: 'user', content: params.userPrompt },
      ],
      temperature: params.temperature,
      config: cfg,
    });
  }

  if (provider === 'google') {
    const apiKey = cfg.google.apiKey;
    const genAI = new GoogleGenAI({ apiKey });
    const model = cfg.google.chatModel;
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

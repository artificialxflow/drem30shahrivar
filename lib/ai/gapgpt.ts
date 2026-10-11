import { getGapGptConfig } from '@/lib/ai/config';

export type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export async function gapGptChatCompletion(params: {
  messages: ChatMessage[];
  temperature?: number;
  model?: string;
}): Promise<string> {
  const { apiKey, baseUrl, chatModel } = getGapGptConfig();
  if (!apiKey) {
    throw new Error('GAPGPT_API_KEY is not set');
  }

  const url = `${baseUrl.replace(/\/$/, '')}/chat/completions`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: params.model ?? chatModel,
      messages: params.messages,
      temperature: params.temperature ?? 0.7,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GapGPT HTTP ${res.status}: ${body.slice(0, 500)}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error('GapGPT returned empty completion');
  }
  return text;
}

export async function gapGptEmbed(texts: string[], model?: string): Promise<number[][]> {
  const { apiKey, baseUrl, embeddingModel } = getGapGptConfig();
  if (!apiKey) {
    throw new Error('GAPGPT_API_KEY is not set');
  }

  const url = `${baseUrl.replace(/\/$/, '')}/embeddings`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: model ?? embeddingModel,
      input: texts,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GapGPT embeddings HTTP ${res.status}: ${body.slice(0, 500)}`);
  }

  const data = (await res.json()) as {
    data?: { embedding: number[] }[];
  };
  const rows = data.data;
  if (!rows?.length) {
    throw new Error('GapGPT returned no embeddings');
  }
  return rows.map((r) => r.embedding);
}

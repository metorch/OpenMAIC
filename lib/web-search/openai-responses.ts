/**
 * OpenAI-compatible Responses API web search integration.
 *
 * Works with providers exposing POST {baseUrl}/responses plus the `web_search`
 * tool, including OpenAI-compatible relay services.
 */

import type { WebSearchResult, WebSearchSource } from '@/lib/types/web-search';
import { proxyFetch } from '@/lib/server/proxy-fetch';

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

export async function searchWithOpenAIResponses(params: {
  query: string;
  apiKey: string;
  baseUrl?: string;
  model?: string;
}): Promise<WebSearchResult> {
  const { query, apiKey, baseUrl = 'https://api.openai.com/v1', model = 'gpt-4.1' } = params;
  const startedAt = Date.now();

  const response = await proxyFetch(`${stripTrailingSlash(baseUrl)}/responses`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      input: query,
      tool_choice: 'required',
      tools: [{ type: 'web_search' }],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(
      `OpenAI Responses web search error (${response.status}): ${errorText || response.statusText}`,
    );
  }

  const data = (await response.json()) as {
    output?: Array<{
      type?: string;
      content?: Array<{
        type?: string;
        text?: string;
        annotations?: Array<{
          type?: string;
          title?: string;
          url?: string;
        }>;
      }>;
    }>;
  };

  const message = (data.output || []).find((item) => item.type === 'message');
  const content = message?.content || [];
  const answer = content
    .filter((item) => item.type === 'output_text')
    .map((item) => item.text || '')
    .join('\n')
    .trim();

  const sources: WebSearchSource[] = [];
  const seen = new Set<string>();
  for (const item of content) {
    for (const annotation of item.annotations || []) {
      if (annotation.type !== 'url_citation' || !annotation.url || seen.has(annotation.url)) {
        continue;
      }
      seen.add(annotation.url);
      sources.push({
        title: annotation.title || annotation.url,
        url: annotation.url,
        content: '',
        score: 1,
      });
    }
  }

  return {
    answer,
    sources,
    query,
    responseTime: Date.now() - startedAt,
  };
}

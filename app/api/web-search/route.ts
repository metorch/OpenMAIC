/**
 * Web Search API
 *
 * POST /api/web-search
 * Simple JSON request/response using the configured web-search provider.
 */

import { createLogger } from '@/lib/logger';
import { apiError, apiSuccess } from '@/lib/server/api-response';
import {
  getServerWebSearchProviders,
  resolveWebSearchApiKey,
  resolveWebSearchBaseUrl,
  resolveWebSearchModel,
} from '@/lib/server/provider-config';
import { searchWithOpenAIResponses } from '@/lib/web-search/openai-responses';
import type { WebSearchProviderId } from '@/lib/web-search/types';
import { formatSearchResultsAsContext, searchWithTavily } from '@/lib/web-search/tavily';

const log = createLogger('WebSearch');

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      query,
      providerId: rawProviderId,
      apiKey: clientApiKey,
      baseUrl: clientBaseUrl,
      model: clientModel,
    } = body as {
      query?: string;
      providerId?: WebSearchProviderId;
      apiKey?: string;
      baseUrl?: string;
      model?: string;
    };

    if (!query || !query.trim()) {
      return apiError('MISSING_REQUIRED_FIELD', 400, 'query is required');
    }

    const serverProviders = getServerWebSearchProviders();
    const providerId =
      rawProviderId ||
      (serverProviders['openai-responses']
        ? 'openai-responses'
        : serverProviders.tavily
          ? 'tavily'
          : 'tavily');

    const apiKey = resolveWebSearchApiKey(providerId, clientApiKey);
    if (!apiKey) {
      return apiError(
        'MISSING_API_KEY',
        400,
        'Web-search API key is not configured. Set it in Settings -> Web Search or configure it in server-providers.yml.',
      );
    }

    const result =
      providerId === 'openai-responses'
        ? await searchWithOpenAIResponses({
            query: query.trim(),
            apiKey,
            baseUrl: resolveWebSearchBaseUrl(providerId, clientBaseUrl),
            model: resolveWebSearchModel(providerId, clientModel),
          })
        : await searchWithTavily({ query: query.trim(), apiKey });

    const context = formatSearchResultsAsContext(result);

    return apiSuccess({
      providerId,
      answer: result.answer,
      sources: result.sources,
      context,
      query: result.query,
      responseTime: result.responseTime,
    });
  } catch (err) {
    log.error('[WebSearch] Error:', err);
    const message = err instanceof Error ? err.message : 'Web search failed';
    return apiError('INTERNAL_ERROR', 500, message);
  }
}

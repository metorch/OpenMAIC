const GEMINI_DEFAULT_BASE_URL = 'https://generativelanguage.googleapis.com';
const GEMINI_DEFAULT_PATH = '/v1beta';
const GEMINI_NATIVE_HOST = 'generativelanguage.googleapis.com';

function normalizePathname(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '');
  if (!trimmed || trimmed === '/' || trimmed === '/v1') {
    return GEMINI_DEFAULT_PATH;
  }
  return trimmed;
}

export function normalizeGeminiBaseUrl(baseUrl?: string): string {
  const rawBaseUrl = (baseUrl || GEMINI_DEFAULT_BASE_URL).trim();

  try {
    const parsed = new URL(rawBaseUrl);
    parsed.pathname = normalizePathname(parsed.pathname);
    parsed.search = '';
    parsed.hash = '';
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    const trimmed = rawBaseUrl.replace(/\/+$/, '');
    if (!trimmed || trimmed.endsWith('/v1')) {
      return `${trimmed.replace(/\/v1$/, '')}${GEMINI_DEFAULT_PATH}`;
    }
    return trimmed;
  }
}

export function isNativeGeminiBaseUrl(baseUrl?: string): boolean {
  const normalized = normalizeGeminiBaseUrl(baseUrl);
  try {
    return new URL(normalized).hostname === GEMINI_NATIVE_HOST;
  } catch {
    return normalized.includes(GEMINI_NATIVE_HOST);
  }
}

export function getGeminiAuthHeaders(apiKey: string, baseUrl?: string): Record<string, string> {
  if (!apiKey) {
    return {};
  }
  if (isNativeGeminiBaseUrl(baseUrl)) {
    return { 'x-goog-api-key': apiKey };
  }
  return {
    Authorization: `Bearer ${apiKey}`,
    'x-goog-api-key': apiKey,
  };
}

export function getGeminiModelsUrl(baseUrl?: string): string {
  return `${normalizeGeminiBaseUrl(baseUrl)}/models`;
}

export function getGeminiGenerateContentUrl(baseUrl: string | undefined, model: string): string {
  return `${normalizeGeminiBaseUrl(baseUrl)}/models/${model}:generateContent`;
}

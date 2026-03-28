import { spawnSync } from 'node:child_process';
import { NextRequest } from 'next/server';
import { createLogger } from '@/lib/logger';
import { apiError, apiSuccess } from '@/lib/server/api-response';
import { resolvePDFApiKey, resolvePDFBaseUrl } from '@/lib/server/provider-config';
import { validateUrlForSSRF } from '@/lib/server/ssrf-guard';
import { ensureJavaRuntimeOnPath, resolveJavaExecutable } from '@/lib/pdf/java-runtime';

const log = createLogger('Verify PDF Provider');

export async function POST(req: NextRequest) {
  try {
    const { providerId, apiKey, baseUrl } = await req.json();

    if (!providerId) {
      return apiError('MISSING_REQUIRED_FIELD', 400, 'Provider ID is required');
    }

    const clientBaseUrl = (baseUrl as string | undefined) || undefined;
    if (clientBaseUrl && process.env.NODE_ENV === 'production') {
      const ssrfError = validateUrlForSSRF(clientBaseUrl);
      if (ssrfError) {
        return apiError('INVALID_URL', 403, ssrfError);
      }
    }

    const resolvedBaseUrl = clientBaseUrl ? clientBaseUrl : resolvePDFBaseUrl(providerId, baseUrl);
    if (providerId === 'opendataloader') {
      ensureJavaRuntimeOnPath();
      const javaCheck = spawnSync(resolveJavaExecutable(), ['-version'], {
        encoding: 'utf8',
        timeout: 10000,
        windowsHide: true,
      });
      if (javaCheck.error || javaCheck.status !== 0) {
        const reason =
          javaCheck.error?.message ||
          javaCheck.stderr ||
          javaCheck.stdout ||
          'Java 11+ is not available on PATH.';
        return apiError('INTERNAL_ERROR', 500, `OpenDataLoader PDF requires Java 11+: ${reason}`);
      }
      if (!resolvedBaseUrl) {
        return apiSuccess({
          message: 'Java runtime is available. OpenDataLoader local mode is ready.',
          status: 200,
        });
      }
    } else if (!resolvedBaseUrl) {
      return apiError('MISSING_REQUIRED_FIELD', 400, 'Base URL is required');
    }

    const resolvedApiKey = clientBaseUrl
      ? (apiKey as string | undefined) || ''
      : resolvePDFApiKey(providerId, apiKey);

    const headers: Record<string, string> = {};
    if (resolvedApiKey) {
      headers['Authorization'] = `Bearer ${resolvedApiKey}`;
    }

    const response = await fetch(resolvedBaseUrl, {
      headers,
      signal: AbortSignal.timeout(10000),
      redirect: 'manual',
    });

    if (response.status >= 300 && response.status < 400) {
      return apiError('REDIRECT_NOT_ALLOWED', 403, 'Redirects are not allowed');
    }

    // MinerU / OpenDataLoader hybrid backends may return 404 at root; any HTTP
    // response means the remote service itself is reachable.
    return apiSuccess({
      message:
        providerId === 'opendataloader'
          ? 'Java runtime is available and the hybrid backend is reachable.'
          : 'Connection successful',
      status: response.status,
    });
  } catch (error) {
    log.error('PDF provider test error:', error);

    let errorMessage = 'Connection failed';
    if (error instanceof Error) {
      if (error.message.includes('ECONNREFUSED')) {
        errorMessage = 'Cannot connect to server, please check the Base URL';
      } else if (error.message.includes('ENOTFOUND')) {
        errorMessage = 'Server not found, please check the Base URL';
      } else if (error.message.includes('timeout') || error.name === 'TimeoutError') {
        errorMessage = 'Connection timed out';
      } else {
        errorMessage = error.message;
      }
    }

    return apiError('INTERNAL_ERROR', 500, errorMessage);
  }
}

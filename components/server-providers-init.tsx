'use client';

import { useEffect } from 'react';
import { useSettingsStore } from '@/lib/store/settings';
import type { ProviderId } from '@/lib/types/provider';
import type { TTSProviderId } from '@/lib/audio/types';
import type { ImageProviderId, VideoProviderId } from '@/lib/media/types';
import type { PDFProviderId } from '@/lib/pdf/types';

const OPENCLAW_SYNC_QUERY_KEYS = [
  'openclawProviderId',
  'openclawModelId',
  'openclawTtsProviderId',
  'openclawTtsModelId',
  'openclawImageProviderId',
  'openclawImageModelId',
  'openclawVideoProviderId',
  'openclawVideoModelId',
  'openclawPdfProviderId',
] as const;

const OPENCLAW_TTS_PROVIDER_IDS: readonly TTSProviderId[] = [
  'openai-tts',
  'minimax-tts',
  'azure-tts',
  'glm-tts',
  'qwen-tts',
  'doubao-tts',
  'elevenlabs-tts',
  'browser-native-tts',
];

const OPENCLAW_IMAGE_PROVIDER_IDS: readonly ImageProviderId[] = [
  'seedream',
  'qwen-image',
  'nano-banana',
  'grok-image',
];

const OPENCLAW_VIDEO_PROVIDER_IDS: readonly VideoProviderId[] = [
  'seedance',
  'kling',
  'veo',
  'sora',
  'grok-video',
];

const OPENCLAW_PDF_PROVIDER_IDS: readonly PDFProviderId[] = ['unpdf', 'mineru', 'opendataloader'];

function readQueryValue(params: URLSearchParams, key: (typeof OPENCLAW_SYNC_QUERY_KEYS)[number]): string {
  return params.get(key)?.trim() || '';
}

function cleanupOpenClawSyncQueryParams(url: URL): void {
  let mutated = false;
  for (const key of OPENCLAW_SYNC_QUERY_KEYS) {
    if (!url.searchParams.has(key)) continue;
    url.searchParams.delete(key);
    mutated = true;
  }
  if (!mutated) return;
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
}

function applyOpenClawEmbedSelectionOverrides(): void {
  if (typeof window === 'undefined') return;

  const url = new URL(window.location.href);
  const params = url.searchParams;
  const hasOverrides = OPENCLAW_SYNC_QUERY_KEYS.some((key) => params.has(key));
  if (!hasOverrides) return;

  const llmProviderId = readQueryValue(params, 'openclawProviderId') as ProviderId;
  const llmModelId = readQueryValue(params, 'openclawModelId');
  const ttsProviderId = readQueryValue(params, 'openclawTtsProviderId');
  const ttsModelId = readQueryValue(params, 'openclawTtsModelId');
  const imageProviderId = readQueryValue(params, 'openclawImageProviderId');
  const imageModelId = readQueryValue(params, 'openclawImageModelId');
  const videoProviderId = readQueryValue(params, 'openclawVideoProviderId');
  const videoModelId = readQueryValue(params, 'openclawVideoModelId');
  const pdfProviderId = readQueryValue(params, 'openclawPdfProviderId');

  const store = useSettingsStore.getState();

  if (llmProviderId && llmModelId) {
    store.setModel(llmProviderId, llmModelId);
  }
  if (OPENCLAW_TTS_PROVIDER_IDS.includes(ttsProviderId as TTSProviderId)) {
    store.setTTSProvider(ttsProviderId as TTSProviderId);
  }
  if (ttsModelId) {
    store.setTtsModel(ttsModelId);
  }
  if (OPENCLAW_IMAGE_PROVIDER_IDS.includes(imageProviderId as ImageProviderId)) {
    store.setImageProvider(imageProviderId as ImageProviderId);
  }
  if (imageModelId) {
    store.setImageModelId(imageModelId);
  }
  if (OPENCLAW_VIDEO_PROVIDER_IDS.includes(videoProviderId as VideoProviderId)) {
    store.setVideoProvider(videoProviderId as VideoProviderId);
  }
  if (videoModelId) {
    store.setVideoModelId(videoModelId);
  }
  if (OPENCLAW_PDF_PROVIDER_IDS.includes(pdfProviderId as PDFProviderId)) {
    store.setPDFProvider(pdfProviderId as PDFProviderId);
  }

  cleanupOpenClawSyncQueryParams(url);
}

/**
 * Fetches server-configured providers on mount and merges into settings store.
 * Also applies provider/model overrides passed in from the OpenClaw shell iframe URL.
 */
export function ServerProvidersInit() {
  const fetchServerProviders = useSettingsStore((state) => state.fetchServerProviders);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await fetchServerProviders();
      if (cancelled) return;
      applyOpenClawEmbedSelectionOverrides();
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchServerProviders]);

  return null;
}

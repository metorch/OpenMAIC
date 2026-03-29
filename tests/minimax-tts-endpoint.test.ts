import { describe, expect, it } from 'vitest';
import { resolveMiniMaxTtsEndpoint } from '@/lib/audio/tts-providers';

describe('resolveMiniMaxTtsEndpoint', () => {
  it('uses the native MiniMax endpoint for the official host root', () => {
    expect(resolveMiniMaxTtsEndpoint('https://api.minimaxi.com')).toBe(
      'https://api.minimaxi.com/v1/t2a_v2',
    );
  });

  it('uses the relay endpoint for a relay root', () => {
    expect(resolveMiniMaxTtsEndpoint('https://api.bltcy.ai')).toBe(
      'https://api.bltcy.ai/minimax/v1/t2a_v2',
    );
  });

  it('preserves explicit v1 bases', () => {
    expect(resolveMiniMaxTtsEndpoint('https://api.minimaxi.com/v1')).toBe(
      'https://api.minimaxi.com/v1/t2a_v2',
    );
    expect(resolveMiniMaxTtsEndpoint('https://api.bltcy.ai/minimax/v1')).toBe(
      'https://api.bltcy.ai/minimax/v1/t2a_v2',
    );
  });

  it('does not double-append the endpoint when already fully specified', () => {
    expect(resolveMiniMaxTtsEndpoint('https://api.minimaxi.com/v1/t2a_v2')).toBe(
      'https://api.minimaxi.com/v1/t2a_v2',
    );
  });
});

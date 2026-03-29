import { describe, expect, it } from 'vitest';
import {
  getGeminiAuthHeaders,
  getGeminiGenerateContentUrl,
  getGeminiModelsUrl,
  isNativeGeminiBaseUrl,
  normalizeGeminiBaseUrl,
} from '@/lib/utils/gemini-relay';

describe('gemini relay helpers', () => {
  it('normalizes native Gemini roots to v1beta', () => {
    expect(normalizeGeminiBaseUrl('https://generativelanguage.googleapis.com')).toBe(
      'https://generativelanguage.googleapis.com/v1beta',
    );
  });

  it('normalizes relay OpenAI-style v1 roots to Gemini v1beta', () => {
    expect(normalizeGeminiBaseUrl('https://relay.example.com/v1')).toBe(
      'https://relay.example.com/v1beta',
    );
  });

  it('keeps explicit Gemini-compatible v1beta relay paths intact', () => {
    expect(normalizeGeminiBaseUrl('https://relay.example.com/v1beta')).toBe(
      'https://relay.example.com/v1beta',
    );
  });

  it('detects native Google hosts', () => {
    expect(isNativeGeminiBaseUrl('https://generativelanguage.googleapis.com/v1beta')).toBe(true);
    expect(isNativeGeminiBaseUrl('https://relay.example.com/v1beta')).toBe(false);
  });

  it('uses bearer auth for relay hosts and x-goog for native hosts', () => {
    expect(getGeminiAuthHeaders('test-key', 'https://relay.example.com/v1')).toEqual({
      Authorization: 'Bearer test-key',
      'x-goog-api-key': 'test-key',
    });
    expect(
      getGeminiAuthHeaders('test-key', 'https://generativelanguage.googleapis.com/v1beta'),
    ).toEqual({
      'x-goog-api-key': 'test-key',
    });
  });

  it('builds Gemini models and generateContent endpoints from normalized bases', () => {
    expect(getGeminiModelsUrl('https://relay.example.com/v1')).toBe(
      'https://relay.example.com/v1beta/models',
    );
    expect(getGeminiGenerateContentUrl('https://relay.example.com/v1', 'gemini-2.5-flash')).toBe(
      'https://relay.example.com/v1beta/models/gemini-2.5-flash:generateContent',
    );
  });
});

'use client';

import katex from 'katex';
import type { PPTTextElement } from '@/lib/types/slides';
import { useElementShadow } from '../hooks/useElementShadow';
import { ElementOutline } from '../ElementOutline';

export interface BaseTextElementProps {
  elementInfo: PPTTextElement;
  target?: string;
}

/**
 * Base text element component (read-only)
 * Renders static text content with styling
 */
export function BaseTextElement({ elementInfo, target }: BaseTextElementProps) {
  const { shadowStyle } = useElementShadow(elementInfo.shadow);
  const renderedContent = renderTextElementContent(elementInfo.content);

  return (
    <div
      className="base-element-text absolute"
      style={{
        top: `${elementInfo.top}px`,
        left: `${elementInfo.left}px`,
        width: `${elementInfo.width}px`,
        height: `${elementInfo.height}px`,
      }}
    >
      <div
        className="rotate-wrapper w-full h-full"
        style={{ transform: `rotate(${elementInfo.rotate}deg)` }}
      >
        <div
          className="element-content relative p-[10px] leading-[1.5] break-words"
          style={{
            width: elementInfo.vertical ? 'auto' : `${elementInfo.width}px`,
            height: elementInfo.vertical ? `${elementInfo.height}px` : 'auto',
            backgroundColor: elementInfo.fill,
            opacity: elementInfo.opacity,
            textShadow: shadowStyle,
            lineHeight: elementInfo.lineHeight,
            letterSpacing: `${elementInfo.wordSpace || 0}px`,
            color: elementInfo.defaultColor,
            fontFamily: elementInfo.defaultFontName,
            writingMode: elementInfo.vertical ? 'vertical-rl' : 'horizontal-tb',
            // @ts-expect-error - CSS custom property
            '--paragraphSpace': `${elementInfo.paragraphSpace === undefined ? 5 : elementInfo.paragraphSpace}px`,
          }}
        >
          <ElementOutline
            width={elementInfo.width}
            height={elementInfo.height}
            outline={elementInfo.outline}
          />
          <div
            className={`text ProseMirror-static relative ${target === 'thumbnail' ? 'pointer-events-none' : ''}`}
            dangerouslySetInnerHTML={{ __html: renderedContent }}
          />
        </div>
      </div>
    </div>
  );
}

const DISPLAY_MATH_PATTERN = /(?:\\{1,2})\[([\s\S]+?)(?:\\{1,2})\]/g;
const INLINE_MATH_PATTERN = /(?:\\{1,2})\(([\s\S]+?)(?:\\{1,2})\)/g;
const STANDALONE_BLOCK_PATTERN =
  /(<(p|li|div|span)[^>]*>)([^<>]+)(<\/(p|li|div|span)>)/gi;

export function renderTextElementContent(content: string): string {
  const html = String(content || '');
  if (!html.trim()) {
    return '';
  }

  let rendered = replaceDelimitedLatex(html, DISPLAY_MATH_PATTERN, true);
  rendered = replaceDelimitedLatex(rendered, INLINE_MATH_PATTERN, false);
  rendered = replaceStandaloneLatexBlocks(rendered);
  return rendered;
}

function replaceDelimitedLatex(
  html: string,
  pattern: RegExp,
  displayMode: boolean,
): string {
  return html.replace(pattern, (match, body: string) => {
    const rendered = renderLatexFragment(body, displayMode);
    return rendered ?? match;
  });
}

function replaceStandaloneLatexBlocks(html: string): string {
  return html.replace(
    STANDALONE_BLOCK_PATTERN,
    (match, openTag: string, _tagName: string, innerText: string, closeTag: string) => {
      const candidate = decodeHtmlEntities(innerText).trim();
      if (!looksLikeStandaloneLatex(candidate)) {
        return match;
      }
      const rendered = renderLatexFragment(candidate, true);
      return rendered ? `${openTag}${rendered}${closeTag}` : match;
    },
  );
}

function renderLatexFragment(source: string, displayMode: boolean): string | undefined {
  const latex = normalizeLatexSource(source);
  if (!latex) {
    return undefined;
  }
  try {
    return katex.renderToString(latex, {
      throwOnError: false,
      displayMode,
      output: 'html',
    });
  } catch {
    return undefined;
  }
}

function normalizeLatexSource(source: string): string {
  return String(source || '')
    .trim()
    .replace(/\r/g, '')
    .replace(/\\{2}([A-Za-z])/g, '\\$1')
    .replace(/\\{2}([()[\]])/g, '\\$1');
}

function looksLikeStandaloneLatex(input: string): boolean {
  const text = String(input || '').trim();
  if (!text || text.length > 240) {
    return false;
  }
  if (
    /(?:\\{1,2})\(|(?:\\{1,2})\[/.test(text) ||
    /^(?:\\{1,2})(?:frac|boxed|sqrt|sum|int|lim|left|right|alpha|beta|gamma|theta|pi|times|cdot|approx|leq|geq|neq|Delta|lambda|mu|sigma|phi|vec|overline|underline|mathrm|text|begin|end)\b/.test(
      text,
    )
  ) {
    return true;
  }
  return /[{}_^]/.test(text) && /(?:\\{1,2})[A-Za-z]+/.test(text);
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"');
}

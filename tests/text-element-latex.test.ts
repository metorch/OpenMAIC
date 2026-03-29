import { describe, expect, it } from 'vitest';
import { renderTextElementContent } from '../components/slide-renderer/components/element/TextElement/BaseTextElement';

describe('renderTextElementContent', () => {
  it('renders delimited latex inside text html', () => {
    const rendered = renderTextElementContent('<p>速度公式：\\(v=\\frac{s}{t}\\)</p>');

    expect(rendered).toContain('katex');
    expect(rendered).not.toContain('\\(');
    expect(rendered).not.toContain('\\frac');
  });

  it('renders standalone latex blocks that were emitted as plain text', () => {
    const rendered = renderTextElementContent('<p>\\\\boxed{E=mc^2}</p>');

    expect(rendered).toContain('katex');
    expect(rendered).not.toContain('\\\\boxed');
  });
});

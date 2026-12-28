import { describe, it, expect } from 'vitest';
import { esc, crumbTrail } from '../../src/pages/html.js';

describe('esc', () => {
  it('escapes HTML special characters', () => {
    expect(esc(`<a href="x">Tom & 'Jerry'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;',
    );
  });

  it('turns null and undefined into an empty string', () => {
    expect(esc(null)).toBe('');
    expect(esc(undefined)).toBe('');
  });

  it('stringifies numbers', () => {
    expect(esc(3)).toBe('3');
  });
});

describe('crumbTrail', () => {
  it('links every item but the last, which is marked as the current page', () => {
    expect(crumbTrail([{ label: 'Earth', href: '/curiola/' }, { label: 'Nature' }])).toBe(
      '<a href="/curiola/">Earth</a><span class="sep" aria-hidden="true">›</span><span aria-current="page">Nature</span>',
    );
  });

  it('hides an optional icon from screen readers', () => {
    expect(crumbTrail([{ icon: '🌍', label: 'Earth', href: '/' }, { icon: '🌿', label: 'Nature' }])).toBe(
      '<a href="/"><span aria-hidden="true">🌍</span> Earth</a><span class="sep" aria-hidden="true">›</span><span aria-current="page"><span aria-hidden="true">🌿</span> Nature</span>',
    );
  });

  it('escapes labels and links', () => {
    expect(crumbTrail([{ label: '<b>', href: '/?a="1"' }, { label: 'x' }])).toContain(
      '<a href="/?a=&quot;1&quot;">&lt;b&gt;</a>',
    );
  });
});

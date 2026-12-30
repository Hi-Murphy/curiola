// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createSearch } from '../../src/ui/search.js';

const ITEMS = [
  { kind: 'thing', id: 'volcano', section: 'nature', name: 'Volcano', emoji: '🌋', keywords: ['lava'], note: 'Nature', href: '/curiola/things/volcano/' },
  { kind: 'thing', id: 'ocean', section: 'nature', name: 'Ocean', emoji: '🌊', keywords: ['whale'], note: 'Nature', href: '/curiola/things/ocean/' },
  { kind: 'place', id: 'animals', section: 'animals', name: 'Animals', emoji: '🐾', keywords: [], open: false, note: 'Soon', href: null },
];

let onPick, search;
const $ = (s) => document.querySelector(s);
const type = (text) => {
  $('.search-input').value = text;
  $('.search-input').dispatchEvent(new Event('input'));
};

beforeEach(() => {
  document.body.innerHTML = `<a class="search-link" href="/curiola/list/">Search</a>
<button type="button" class="search-btn" aria-expanded="false" aria-controls="search" hidden>Search</button>
<section id="search" hidden></section>`;
  onPick = vi.fn();
  search = createSearch({ link: $('.search-link'), button: $('.search-btn'), panel: $('#search'), items: ITEMS, onPick });
});

describe('createSearch', () => {
  it('swaps the list link for the button, which opens the panel and focuses the field', () => {
    expect($('.search-link').hidden).toBe(true);
    expect($('.search-btn').hidden).toBe(false);
    $('.search-btn').click();
    expect($('#search').hidden).toBe(false);
    expect($('.search-btn').getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe($('.search-input'));
    expect(document.querySelectorAll('.search-result')).toHaveLength(2);   // every thing, before typing
  });

  it('filters as you type and says how many it found', () => {
    search.open(true);
    type('whale');
    expect([...document.querySelectorAll('.search-result')].map((r) => r.textContent)).toEqual(['🌊 Ocean Nature']);
    expect($('#search-count').textContent).toBe('1 found');
    type('zzz');
    expect($('.search-empty').textContent).toBe('No match. Try “volcano” or “rain”.');
  });

  it('picks the first result on Enter and closes', () => {
    search.open(true);
    type('lav');
    $('.search-form').dispatchEvent(new Event('submit', { cancelable: true }));
    expect(onPick).toHaveBeenCalledWith(ITEMS[0]);
    expect($('#search').hidden).toBe(true);
    expect($('.search-input').value).toBe('');
  });

  it('picks a clicked result, a link or a soon place', () => {
    search.open(true);
    type('anim');
    $('.search-result').click();
    expect(onPick).toHaveBeenCalledWith(ITEMS[2]);
    search.open(true);
    type('oce');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    $('.search-result').dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);                             // the app plans the trip
    expect(onPick).toHaveBeenLastCalledWith(ITEMS[1]);
  });

  it('moves through the results with the arrow keys', () => {
    search.open(true);
    $('.search-input').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(document.querySelectorAll('.search-result')[0]);
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    expect(document.activeElement).toBe($('.search-input'));
  });

  it('closes on Escape and gives the focus back to the button', () => {
    search.open(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect($('#search').hidden).toBe(true);
    expect(document.activeElement).toBe($('.search-btn'));
  });
});

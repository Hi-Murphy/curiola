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
<div id="search" hidden></div>`;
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

  it('lists every thing for an empty query, but caps what is typed', () => {
    const many = Array.from({ length: 12 }, (_, i) => ({
      kind: 'thing', id: `t${i}`, section: 'nature', name: `Thing ${i}`, emoji: '🌋', keywords: [], note: 'Nature', href: `/curiola/things/t${i}/`,
    }));
    document.body.innerHTML = `<button type="button" class="search-btn" hidden>Search</button><div id="search" hidden></div>`;
    search = createSearch({ button: $('.search-btn'), panel: $('#search'), items: many, onPick });
    search.open(true);
    expect(document.querySelectorAll('.search-result')).toHaveLength(12);
    type('thing');
    expect(document.querySelectorAll('.search-result')).toHaveLength(8);
  });

  it('ignores Enter on an empty query', () => {
    search.open(true);
    $('.search-form').dispatchEvent(new Event('submit', { cancelable: true }));
    type('  ');
    $('.search-form').dispatchEvent(new Event('submit', { cancelable: true }));
    expect(onPick).not.toHaveBeenCalled();
    expect($('#search').hidden).toBe(false);
  });

  it('gives the focus back to the button after a pick', () => {
    search.open(true);
    type('lav');
    $('.search-form').dispatchEvent(new Event('submit', { cancelable: true }));
    expect(document.activeElement).toBe($('.search-btn'));
  });

  it('keeps the panel open and shows the message when onPick has something to say', () => {
    onPick.mockReturnValue('Animals is still under the clouds. Coming soon!');
    search.open(true);
    type('anim');
    $('.search-result').click();
    expect($('#search').hidden).toBe(false);
    expect($('.search-note').getAttribute('role')).toBe('status');
    expect($('.search-note').textContent).toBe('Animals is still under the clouds. Coming soon!');
    expect($('.search-input').value).toBe('anim');
    type('anima');                                   // typing again clears it
    expect($('.search-note').textContent).toBe('');
    $('.search-btn').click();                        // closing and reopening too
    $('.search-btn').click();
    expect($('.search-note').textContent).toBe('');
  });

  it('sits the panel just under the button', () => {
    $('.search-btn').getBoundingClientRect = () => ({ bottom: 170 });
    window.scrollY = 0;
    search.open(true);
    expect($('#search').style.top).toBe('178px');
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

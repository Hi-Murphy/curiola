// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { wireSayIt } from '../../src/ui/say-it.js';

class FakeUtterance {
  constructor(text) { this.text = text; }
}

let wired;
beforeEach(() => {
  document.body.innerHTML = '<button type="button" data-say="Volcano" hidden>🔊</button>';
});
afterEach(() => wired?.destroy());

describe('wireSayIt', () => {
  it('shows the buttons and speaks the word slowly', () => {
    const speech = { speak: vi.fn(), cancel: vi.fn() };
    wired = wireSayIt(document, speech, FakeUtterance);
    const button = document.querySelector('button');
    expect(button.hidden).toBe(false);
    button.click();
    expect(speech.cancel).toHaveBeenCalledTimes(1);
    expect(speech.speak).toHaveBeenCalledTimes(1);
    const said = speech.speak.mock.calls[0][0];
    expect(said.text).toBe('Volcano');
    expect(said.rate).toBe(0.85);
    expect(said.lang).toBe('en-US');
  });

  it('keeps the buttons hidden without speech support', () => {
    wired = wireSayIt(document, undefined, undefined);
    expect(document.querySelector('button').hidden).toBe(true);
  });

  it('reveal() shows buttons added later', () => {
    wired = wireSayIt(document, { speak: vi.fn(), cancel: vi.fn() }, FakeUtterance);
    document.body.innerHTML = '<button type="button" data-say="Rainbow" hidden>🔊</button>';
    wired.reveal();
    expect(document.querySelector('button').hidden).toBe(false);
  });
});

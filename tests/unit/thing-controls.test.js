// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createThingControls } from '../../src/ui/thing-controls.js';

let container, handlers, controls;
beforeEach(() => {
  container = document.createElement('div');
  handlers = { onSpin: vi.fn(), onToy: vi.fn(), onInside: vi.fn() };
  controls = createThingControls(container, handlers);
});
const button = (name) => [...container.querySelectorAll('button')].find((b) => b.textContent.includes(name));

describe('createThingControls', () => {
  it('starts hidden', () => {
    expect(controls.element.hidden).toBe(true);
  });

  it('shows Spin, the toy and Look inside, and calls back', () => {
    controls.show({ toy: { label: 'Erupt!', icon: '🌋' }, meter: 'Pressure' });
    expect(controls.element.hidden).toBe(false);
    button('Spin').click();
    button('Erupt!').click();
    button('Look inside').click();
    expect(handlers.onSpin).toHaveBeenCalled();
    expect(handlers.onToy).toHaveBeenCalled();
    expect(handlers.onInside).toHaveBeenCalled();
    expect(container.querySelector('.meter').hidden).toBe(false);
    expect(container.querySelector('.meter-label').textContent).toBe('Pressure');
    expect(container.querySelector('.spin-hint').hidden).toBe(false);
  });

  it('hides the toy and meter for a thing without a toy', () => {
    controls.show({ toy: null, meter: null });
    expect(button('Spin').hidden).toBe(false);
    expect(container.querySelector('[data-act="toy"]').hidden).toBe(true);
    expect(container.querySelector('.meter').hidden).toBe(true);
  });

  it('fills the meter and marks Look inside as pressed in inside mode', () => {
    controls.show({ toy: { label: 'Erupt!', icon: '🌋' }, meter: 'Pressure' });
    controls.setMeter(0.42);
    const bar = container.querySelector('.meter');
    expect(bar.getAttribute('aria-valuenow')).toBe('42');
    expect(bar.querySelector('i').style.height).toBe('42%');
    controls.setMode('inside');
    expect(button('Look inside').getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelector('[data-act="toy"]').hidden).toBe(true);   // the toy waits while looking inside
    controls.setMode('play');
    expect(button('Look inside').getAttribute('aria-pressed')).toBe('false');
    expect(container.querySelector('[data-act="toy"]').hidden).toBe(false);
    controls.hide();
    expect(controls.element.hidden).toBe(true);
    expect(container.querySelector('.meter').hidden).toBe(true);
    expect(container.querySelector('.spin-hint').hidden).toBe(true);
  });
});

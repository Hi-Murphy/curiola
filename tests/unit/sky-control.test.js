// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { createSkyControl } from '../../src/ui/sky-control.js';

const button = (root, name) => root.querySelector(`[aria-label="${name}"]`);

describe('createSkyControl', () => {
  it('starts hidden, then picks a time and a weather', () => {
    const container = document.createElement('div');
    const onChange = vi.fn();
    const control = createSkyControl(container, { onChange });
    expect(control.element.hidden).toBe(true);
    control.show(true);
    control.set({ weather: 'sun', time: 'day' });
    expect(button(container, 'Day').getAttribute('aria-pressed')).toBe('true');
    button(container, 'Night').click();
    expect(onChange).toHaveBeenLastCalledWith({ weather: 'sun', time: 'night' });
    button(container, 'Rain').click();
    expect(onChange).toHaveBeenLastCalledWith({ weather: 'rain', time: 'night' });
    expect(button(container, 'Rain').getAttribute('aria-pressed')).toBe('true');
    expect(button(container, 'Sunny').getAttribute('aria-pressed')).toBe('false');
  });

  it('draws the ring behind the time buttons', () => {
    const container = document.createElement('div');
    createSkyControl(container, { onChange: () => {} });
    const ring = container.querySelector('.sky-arc > svg');
    expect(ring.getAttribute('aria-hidden')).toBe('true');
    expect(ring.getAttribute('viewBox')).toBe('0 0 204 100');
    expect(ring.querySelector('path').getAttribute('d')).toBe('M22 78 A80 52 0 0 1 182 78');
    expect(container.querySelectorAll('.sky-arc > button')).toHaveLength(4);
  });

  it('has a toggle for small screens', () => {
    const container = document.createElement('div');
    const control = createSkyControl(container, { onChange: () => {} });
    const toggle = container.querySelector('.sky-toggle');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(control.element.classList.contains('open')).toBe(true);
  });
});

// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { createRotateControl } from '../../src/ui/rotate-control.js';

describe('createRotateControl', () => {
  it('starts hidden and turns left or right', () => {
    const container = document.createElement('div');
    const onTurn = vi.fn();
    const control = createRotateControl(container, { onTurn });
    expect(control.element.hidden).toBe(true);
    control.show(true);
    expect(control.element.hidden).toBe(false);
    container.querySelector('[aria-label="Turn the island left"]').click();
    container.querySelector('[aria-label="Turn the island right"]').click();
    expect(onTurn.mock.calls).toEqual([[-90], [90]]);
  });

  it('points the compass needle', () => {
    const control = createRotateControl(document.createElement('div'), { onTurn: () => {} });
    control.setHeading(89.6);
    expect(control.element.querySelector('.compass i').style.transform).toBe('rotate(90deg)');
  });
});

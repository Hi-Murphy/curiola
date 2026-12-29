// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { deoverlap, createLabels } from '../../src/ui/labels.js';

describe('deoverlap', () => {
  it('leaves labels that do not touch where they are', () => {
    expect(deoverlap([{ x: 100, y: 100, w: 80, h: 40 }, { x: 300, y: 100, w: 80, h: 40 }])).toEqual([0, 0]);
  });

  it('pushes the higher of two overlapping labels up', () => {
    const offsets = deoverlap([{ x: 100, y: 100, w: 80, h: 40 }, { x: 110, y: 90, w: 80, h: 40 }]);
    expect(offsets[0]).toBe(0);
    expect(offsets[1]).toBe(-(90 - (100 - 40)) - 4);
  });

  it('stacks three labels in a column', () => {
    const boxes = [0, 1, 2].map((i) => ({ x: 100, y: 200 - i, w: 80, h: 40 }));
    const tops = deoverlap(boxes).map((dy, i) => boxes[i].y - boxes[i].h + dy);
    const sorted = [...tops].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) expect(sorted[i] - sorted[i - 1]).toBeGreaterThanOrEqual(44);
  });
});

describe('createLabels', () => {
  let container, onSoon, labels;
  const ITEMS = [
    { id: 'nature', kind: 'open', text: '🌿 Nature', href: '/curiola/nature/' },
    { id: 'animals', kind: 'soon', text: '🐾 Animals' },
    { id: 'wild-east', kind: 'fog', text: '❓ Not explored yet' },
  ];

  beforeEach(() => {
    container = document.createElement('div');
    onSoon = vi.fn();
    labels = createLabels(container, { onSoon });
    labels.set(ITEMS);
  });

  const tag = (id) => container.querySelector(`[data-id="${id}"]`);

  it('makes a link for open places, a button for soon places and text for fog', () => {
    expect(tag('nature').tagName).toBe('A');
    expect(tag('nature').getAttribute('href')).toBe('/curiola/nature/');
    expect(tag('nature').className).toBe('tag open');
    expect(tag('animals').tagName).toBe('BUTTON');
    expect(tag('animals').textContent).toBe('🐾 Animals soon');
    expect(tag('wild-east').tagName).toBe('SPAN');
  });

  it('starts hidden and shows labels that are on the visible side', () => {
    expect(tag('nature').hidden).toBe(true);
    labels.place([{ id: 'nature', x: 200, y: 150, visible: true }, { id: 'animals', x: 0, y: 0, visible: false }]);
    expect(tag('nature').hidden).toBe(false);
    expect(tag('nature').style.transform).toBe('translate(200px, 150px)');
    expect(tag('animals').hidden).toBe(true);
  });

  it('keeps labels inside the stage', () => {
    Object.defineProperty(labels.element, 'clientWidth', { value: 300 });
    Object.defineProperty(tag('nature'), 'offsetWidth', { value: 100 });
    labels.place([{ id: 'nature', x: 10, y: 150, visible: true }]);
    expect(tag('nature').style.transform).toBe('translate(4px, 150px)');
    labels.place([{ id: 'nature', x: 290, y: 150, visible: true }]);
    expect(tag('nature').style.transform).toBe('translate(196px, 150px)');
  });

  it('clamps labels into the stage before pushing overlapping ones apart', () => {
    Object.defineProperty(labels.element, 'clientWidth', { value: 300 });
    for (const id of ['nature', 'animals']) {
      Object.defineProperty(tag(id), 'offsetWidth', { value: 100 });
      Object.defineProperty(tag(id), 'offsetHeight', { value: 20 });
    }
    // Far apart before clamping, but both end up at the right edge.
    labels.place([{ id: 'nature', x: 200, y: 150, visible: true }, { id: 'animals', x: 400, y: 150, visible: true }]);
    expect(tag('nature').style.transform).toBe('translate(150px, 122px)');
    expect(tag('animals').style.transform).toBe('translate(196px, 98px)');
  });

  it('tells the app when a soon place is pressed', () => {
    tag('animals').click();
    expect(onSoon).toHaveBeenCalledWith('animals');
  });

  it('can make a label glow', () => {
    labels.glow('nature');
    expect(tag('nature').classList.contains('glow')).toBe(true);
    labels.glow('nature', false);
    expect(tag('nature').classList.contains('glow')).toBe(false);
  });

  it('replaces all labels on set() and clears them with an empty list', () => {
    labels.set([ITEMS[0]]);
    expect(container.querySelectorAll('.tag')).toHaveLength(1);
    labels.set([]);
    expect(container.querySelectorAll('.tag')).toHaveLength(0);
  });
});

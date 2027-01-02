// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { deoverlap, createLabels } from '../../src/ui/labels.js';

const dys = (offsets) => offsets.map((o) => o.dy);

describe('deoverlap', () => {
  it('leaves labels that do not touch where they are', () => {
    expect(deoverlap([{ x: 100, y: 100, w: 80, h: 40 }, { x: 300, y: 100, w: 80, h: 40 }])).toEqual([{ dx: 0, dy: 0 }, { dx: 0, dy: 0 }]);
  });

  it('pushes the higher of two overlapping labels up', () => {
    const offsets = dys(deoverlap([{ x: 100, y: 100, w: 80, h: 40 }, { x: 110, y: 90, w: 80, h: 40 }]));
    expect(offsets[0]).toBe(0);
    expect(offsets[1]).toBe(-(90 - (100 - 40)) - 4);
  });

  it('stacks three labels in a column', () => {
    const boxes = [0, 1, 2].map((i) => ({ x: 100, y: 200 - i, w: 80, h: 40 }));
    const tops = dys(deoverlap(boxes)).map((dy, i) => boxes[i].y - boxes[i].h + dy);
    const sorted = [...tops].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) expect(sorted[i] - sorted[i - 1]).toBeGreaterThanOrEqual(44);
  });

  it('pushes labels up out of fixed boxes (Ola’s bubble)', () => {
    const bubble = { left: 60, top: 60, right: 140, bottom: 100 };
    expect(deoverlap([{ x: 100, y: 100, w: 80, h: 30 }], 4, [bubble])).toEqual([{ dx: 0, dy: -44 }]);
    expect(deoverlap([{ x: 300, y: 100, w: 80, h: 30 }], 4, [bubble])).toEqual([{ dx: 0, dy: 0 }]);
  });

  it('with no room above a fixed box (the corner bubble, the quest card), takes the shortest way out', () => {
    const card = { left: 0, top: 10, right: 200, bottom: 50 };
    const label = { x: 100, y: 60, w: 80, h: 30 };          // top 30
    expect(deoverlap([label], 4, [card], { width: 400, height: 400 })).toEqual([{ dx: 0, dy: 24 }]);    // down to top 54
    expect(deoverlap([label], 4, [card], { width: 400, height: 70 })).toEqual([{ dx: 144, dy: 0 }]);    // no room below: right
    expect(deoverlap([label], 4, [card], { width: 200, height: 70 })).toEqual([{ dx: 0, dy: -54 }]);    // no room anywhere: up, as before
  });

  it('finds the nearest free spot, not one far down past every label in the way', () => {
    const card = { left: 0, top: 10, right: 200, bottom: 50 };
    const below = [0, 1, 2].map((i) => ({ x: 100, y: 100 + i * 40, w: 120, h: 36 }));   // a column of labels under the card
    const offsets = deoverlap([...below, { x: 150, y: 60, w: 80, h: 30 }], 4, [card], { width: 400, height: 400 });
    expect(offsets[3]).toEqual({ dx: 54, dy: 24 });           // just under the card, beside the column
  });

  it('never leaves two labels on top of each other, however many there are', () => {
    const boxes = Array.from({ length: 12 }, (_, i) => ({ x: 100 + (i % 3) * 20, y: 120 + i * 3, w: 90, h: 36 }));
    const card = { left: 0, top: 0, right: 160, bottom: 40 };
    const offsets = deoverlap(boxes, 4, [card], { width: 390, height: 700 });
    const rects = boxes.map((b, i) => ({ left: b.x - b.w / 2 + offsets[i].dx, right: b.x + b.w / 2 + offsets[i].dx, top: b.y - b.h + offsets[i].dy, bottom: b.y + offsets[i].dy }));
    for (const [i, a] of rects.entries()) {
      for (const c of [...rects.slice(i + 1), card]) {
        expect(a.left < c.right && a.right > c.left && a.top < c.bottom && a.bottom > c.top).toBe(false);
      }
    }
  });
});

describe('createLabels', () => {
  let container, onSoon, onFocus, labels;
  const ITEMS = [
    { id: 'nature', kind: 'open', text: '🌿 Nature', href: '/curiola/nature/' },
    { id: 'animals', kind: 'soon', text: '🐾 Animals' },
    { id: 'wild-east', kind: 'fog', text: '❓ Not explored yet' },
  ];

  beforeEach(() => {
    container = document.createElement('div');
    onSoon = vi.fn();
    onFocus = vi.fn();
    labels = createLabels(container, { onSoon, onFocus });
    labels.set(ITEMS);
  });

  const tag = (id) => container.querySelector(`[data-id="${id}"]`);

  it('makes a link for open places, a button for soon places and text for fog', () => {
    expect(tag('nature').tagName).toBe('A');
    expect(tag('nature').getAttribute('href')).toBe('/curiola/nature/');
    expect(tag('nature').className).toBe('tag open away');
    expect(tag('animals').tagName).toBe('BUTTON');
    expect(tag('animals').textContent).toBe('🐾 Animals soon');
    expect(tag('wild-east').tagName).toBe('SPAN');
  });

  it('makes thing labels into links, with a star once discovered', () => {
    labels.set([
      { id: 'volcano', kind: 'thing', text: '🌋 Volcano', href: '/curiola/things/volcano/', found: true },
      { id: 'rock', kind: 'thing', text: '🪨 Rock', href: '/curiola/things/rock/', found: false },
    ]);
    const volcano = tag('volcano');
    expect(volcano.tagName).toBe('A');
    expect(volcano.getAttribute('href')).toBe('/curiola/things/volcano/');
    expect(volcano.classList.contains('found')).toBe(true);
    expect(volcano.textContent).toBe('★ 🌋 Volcano');
    expect(tag('rock').classList.contains('found')).toBe(false);
    expect(tag('rock').textContent).toBe('🪨 Rock');
  });

  const away = (id) => tag(id).classList.contains('away');

  it('starts away and shows labels that are on the visible side', () => {
    expect(away('nature')).toBe(true);
    labels.place([{ id: 'nature', x: 200, y: 150, visible: true }, { id: 'animals', x: 0, y: 0, visible: false }]);
    expect(away('nature')).toBe(false);
    expect(tag('nature').style.transform).toBe('translate(200px, 150px)');
    expect(away('animals')).toBe(true);
    expect(tag('animals').hidden).toBe(false);   // still focusable
  });

  it('never marks the focused label as away', () => {
    document.body.append(container);
    labels.place([{ id: 'animals', x: 100, y: 100, visible: true }]);
    tag('animals').focus();
    labels.place([{ id: 'animals', x: 0, y: 0, visible: false }]);
    expect(away('animals')).toBe(false);
    tag('animals').blur();
    labels.place([{ id: 'animals', x: 0, y: 0, visible: false }]);
    expect(away('animals')).toBe(true);
    container.remove();
  });

  it('reports which label has keyboard focus', () => {
    document.body.append(container);
    tag('nature').focus();
    expect(onFocus).toHaveBeenLastCalledWith('nature');
    tag('nature').blur();
    expect(onFocus).toHaveBeenLastCalledWith(null);
    onFocus.mockClear();
    tag('wild-east').dispatchEvent(new Event('focus'));
    expect(onFocus).not.toHaveBeenCalled();
    container.remove();
  });

  it('does not report focus from a press, so the label holds still until the click lands', () => {
    document.body.append(container);
    tag('nature').dispatchEvent(new Event('pointerdown'));
    tag('nature').focus();
    expect(onFocus).not.toHaveBeenCalled();
    tag('nature').click();
    tag('nature').blur();
    onFocus.mockClear();
    tag('nature').focus();   // a later Tab still turns the world
    expect(onFocus).toHaveBeenLastCalledWith('nature');
    container.remove();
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

  it('checks a label where it is drawn, 8px above its anchor, against the bubble', () => {
    Object.defineProperty(labels.element, 'clientWidth', { value: 400 });
    Object.defineProperty(tag('nature'), 'offsetWidth', { value: 100 });
    Object.defineProperty(tag('nature'), 'offsetHeight', { value: 20 });
    const point = [{ id: 'nature', x: 200, y: 150, visible: true }];
    // drawn box: top 122, bottom 142. A bubble ending at 118 is 4px clear (the gap), so it stays; at 119 it moves 1px down.
    labels.place(point, { avoid: [{ left: 150, top: 90, right: 250, bottom: 118 }] });
    expect(tag('nature').style.transform).toBe('translate(150px, 122px)');
    labels.place(point, { avoid: [{ left: 150, top: 90, right: 250, bottom: 119 }] });
    expect(tag('nature').style.transform).toBe('translate(150px, 123px)');
  });

  it('keeps labels inside the stage at the top too', () => {
    Object.defineProperty(tag('nature'), 'offsetHeight', { value: 30 });
    labels.place([{ id: 'nature', x: 100, y: 20, visible: true }]);
    expect(tag('nature').style.transform).toBe('translate(100px, 4px)');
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

  it('keeps keyboard focus and glow when the labels are rebuilt', () => {
    document.body.append(container);
    tag('animals').focus();
    labels.glow('nature');
    labels.set(ITEMS);
    expect(document.activeElement).toBe(tag('animals'));
    expect(tag('nature').classList.contains('glow')).toBe(true);
    container.remove();
  });

  it('moves focus to the first tag when the focused one is gone', () => {
    document.body.append(container);
    tag('animals').focus();
    labels.set([ITEMS[0]]);
    expect(document.activeElement).toBe(tag('nature'));
    container.remove();
  });

  it('does not grab focus when nothing in the labels had it', () => {
    document.body.append(container);
    labels.set(ITEMS);
    expect(document.activeElement).toBe(document.body);
    container.remove();
  });

  it('makes feather labels into buttons that collect the feather', () => {
    const onFeather = vi.fn();
    const box = document.createElement('div');
    const featherLabels = createLabels(box, { onFeather });
    featherLabels.set([{ id: 'feather:lantern', kind: 'feather', text: '🪶', label: 'Golden feather' }]);
    const el = box.querySelector('[data-id="feather:lantern"]');
    expect(el.tagName).toBe('BUTTON');
    expect(el.getAttribute('aria-label')).toBe('Golden feather');
    el.click();
    expect(onFeather).toHaveBeenCalledWith('feather:lantern');
  });

  it('shows numbered step labels that screen readers skip (the facts have the same steps)', () => {
    labels.set([{ id: 'step:1', kind: 'step', n: 1, text: 'Magma' }]);
    const el = tag('step:1');
    expect(el.tagName).toBe('SPAN');
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelector('i').textContent).toBe('1');
    expect(el.textContent).toBe('1Magma');
  });
});

describe('Animals island labels', () => {
  let container, labels, onAnimal;
  beforeEach(() => {
    container = document.createElement('div');
    document.body.replaceChildren(container);
    onAnimal = vi.fn();
    labels = createLabels(container, { onAnimal });
    labels.set([
      { id: 'habitat:savanna', kind: 'pin', text: '🌾', label: 'Savanna', href: '/curiola/animals/savanna/' },
      { id: 'animal:lion', kind: 'animal', text: 'Lion', found: true },
      { id: 'peek:meerkat', kind: 'peek', text: '👀', label: 'Someone is hiding here' },
    ]);
  });
  const tag = (id) => container.querySelector(`[data-id="${id}"]`);

  it('makes an animal with a page a link to it (a 👀 stays a button)', () => {
    labels.set([
      { id: 'animal:lion', kind: 'animal', text: 'Lion', href: '/curiola/things/lion/' },
      { id: 'peek:meerkat', kind: 'peek', text: '👀', label: 'Someone is hiding here' },
    ]);
    expect(tag('animal:lion').tagName).toBe('A');
    expect(tag('animal:lion').getAttribute('href')).toBe('/curiola/things/lion/');
    expect(tag('peek:meerkat').tagName).toBe('BUTTON');
  });

  it('makes a habitat pin a link: the emoji shows, the name slides out, and readers hear the name', () => {
    const pin = tag('habitat:savanna');
    expect(pin.tagName).toBe('A');
    expect(pin.getAttribute('href')).toBe('/curiola/animals/savanna/');
    expect(pin.getAttribute('aria-label')).toBe('Savanna');
    expect(pin.className).toContain('tag pin');
    expect(pin.querySelector('.pin-name').textContent).toBe('Savanna');
    expect(pin.textContent).toBe('🌾Savanna');
    expect([...pin.children].map((c) => c.getAttribute('aria-hidden'))).toEqual(['true', 'true']);
  });

  it('places a pin by its width without the name, even when it is measured while the name shows', () => {
    const pin = tag('habitat:savanna');
    const name = pin.querySelector('.pin-name');
    name.style.marginLeft = '6px';
    Object.defineProperty(pin, 'offsetWidth', { value: 90 });   // icon 34 + margin 6 + name 50
    Object.defineProperty(pin, 'offsetHeight', { value: 20 });
    Object.defineProperty(name, 'offsetWidth', { value: 50 });
    Object.defineProperty(labels.element, 'clientWidth', { value: 300 });
    labels.place([{ id: 'habitat:savanna', x: 100, y: 150, visible: true }]);
    expect(pin.style.transform).toBe('translate(83px, 122px)');   // 100 - 34 / 2
  });

  it('makes animals and 👀 tags buttons that call onAnimal', () => {
    tag('animal:lion').click();
    tag('peek:meerkat').click();
    expect(onAnimal.mock.calls).toEqual([['animal:lion'], ['peek:meerkat']]);
    expect(tag('animal:lion').tagName).toBe('BUTTON');
    expect(tag('animal:lion').textContent).toBe('★ Lion');
    expect(tag('peek:meerkat').getAttribute('aria-label')).toBe('Someone is hiding here');
  });
});

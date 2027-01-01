// Framing shared by the island scenes (Nature and Animals): how much is in view, and how far the island starts turned.

const VIEW = 12.2;                                  // world units visible vertically on wide screens
const PORTRAIT = 1.2;                               // narrower than this (width / height), the island starts turned
const MIN_WIDTH = 13.5;                             // narrow screens show the whole island (tile corners may crop)

/** Visible height of the orthographic view for a screen aspect. */
export function viewHeight(aspect) {
  return Math.max(VIEW, MIN_WIDTH / aspect);
}

/** How far the island starts turned, in degrees clockwise: on narrow screens, by the section's portraitTurn. */
export function startTurn(aspect, island) {
  return aspect < PORTRAIT ? island.portraitTurn ?? 0 : 0;
}

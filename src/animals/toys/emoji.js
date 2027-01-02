// An emoji on a little card that always faces the camera (the food in Feed it, the 👀 in Hide it).
import * as THREE from 'three';

/** A sprite showing `icon`, one unit across; a plain ball of `color` where there is no 2D canvas (tests). */
export function emojiSprite(icon, { name = 'Emoji', color = '#e8a05a' } = {}) {
  const canvas = globalThis.document?.createElement?.('canvas');
  const ctx = canvas?.getContext?.('2d');
  if (!ctx) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshStandardMaterial({ color }));
    ball.name = name;
    return ball;
  }
  canvas.width = 128;
  canvas.height = 128;
  ctx.font = '96px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(icon, 64, 70);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.name = name;
  return sprite;
}

/** Free a sprite (or the test ball) made by emojiSprite. */
export function disposeSprite(sprite) {
  sprite.material.map?.dispose();
  sprite.material.dispose();
  if (!sprite.isSprite) sprite.geometry.dispose();
}

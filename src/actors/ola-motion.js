// Ola's little life (Part 3c): breathing, blinking, waving or flapping, and a squash-and-stretch
// bounce when Ola lands. Works on any Ola from createOla (it finds OlaRig, WingL, WingR and Eye).

const SQUASH_SECONDS = 0.35;

/**
 * update(dt) every frame; squash() starts a landing bounce; rest() puts Ola back as built.
 * @param rand random 0..1, so several Olas do not blink together
 */
export function createOlaMotion(ola, { rand = Math.random } = {}) {
  const rig = ola.getObjectByName('OlaRig');
  const pose = ola.userData.pose;
  const eyes = [];
  ola.traverse((o) => { if (o.name === 'Eye') eyes.push({ mesh: o, open: o.scale.y }); });
  const [left, right] = ['WingL', 'WingR'].map((name) => {
    const wing = ola.getObjectByName(name);
    return { wing, z: wing.rotation.z };
  });
  let time = rand() * 10;
  let nextBlink = 1 + rand() * 3;
  let blinkLeft = 0;
  let squashLeft = 0;

  return {
    rest() {
      squashLeft = 0;
      blinkLeft = 0;
      rig.scale.set(1, 1, 1);
      for (const eye of eyes) eye.mesh.scale.y = eye.open;
      left.wing.rotation.z = left.z;
      right.wing.rotation.z = right.z;
    },
    squash() {
      squashLeft = SQUASH_SECONDS;
    },
    update(dt) {
      time += dt;

      // breathing: slow and deep at rest, small and quicker when awake
      const breath = pose === 'rest' ? Math.sin(time * 1.2) * 0.035 : Math.sin(time * 2.2) * 0.02;
      let sy = 1 + breath;
      let sxz = 1 - breath / 2;
      if (squashLeft > 0) {
        squashLeft = Math.max(0, squashLeft - dt);
        const k = 1 - squashLeft / SQUASH_SECONDS;                     // 0 → 1
        const bounce = Math.sin(k * Math.PI * 2) * (1 - k) * 0.18;     // squash, stretch, settle
        sy -= bounce;
        sxz += bounce / 2;
      }
      rig.scale.set(sxz, sy, sxz);

      // blinking (resting eyes are already closed)
      if (pose !== 'rest') {
        nextBlink -= dt;
        if (nextBlink <= 0) {
          blinkLeft = 0.14;
          nextBlink = 2.5 + rand() * 3;
        }
        const shut = blinkLeft > 0;
        blinkLeft = Math.max(0, blinkLeft - dt);
        for (const eye of eyes) eye.mesh.scale.y = shut ? eye.open * 0.12 : eye.open;
      }

      // wings: flap in flight, a little wave with the raised wing
      if (pose === 'fly') {
        const flap = Math.sin(time * 10) * 0.45;
        left.wing.rotation.z = left.z - flap;
        right.wing.rotation.z = right.z + flap;
      } else if (pose === 'wave') {
        right.wing.rotation.z = right.z + Math.sin(time * 5) * 0.22;
      }
    },
  };
}

/**
 * How many draw calls the camera pass needs for `root`: one per visible mesh, points, line or sprite,
 * and one per material group for a mesh with a material list (spec §14). Shadow passes are not counted.
 */
export function drawCalls(root) {
  let calls = 0;
  root.traverseVisible((o) => {
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return;
    if (!Array.isArray(o.material)) {
      calls += 1;
      return;
    }
    calls += o.geometry.groups.filter((g) => o.material[g.materialIndex]).length;
  });
  return calls;
}

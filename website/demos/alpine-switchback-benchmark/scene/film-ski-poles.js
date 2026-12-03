import { MathUtils, Quaternion, Vector3 } from 'three';

function poleMarkers(mesh, side) {
  const points = mesh.geometry.getAttribute('position');
  let lowest = Infinity, highest = -Infinity, tip = -1, top = -1;
  for (let i = 0; i < points.count; i++) {
    if (points.getX(i) * side <= 0) continue;
    const y = points.getY(i);
    if (y < lowest) { lowest = y; tip = i; }
    if (y > highest) { highest = y; top = i; }
  }
  const indices = mesh.geometry.getAttribute('skinIndex'), weights = mesh.geometry.getAttribute('skinWeight');
  let strongest = 0;
  for (let i = 1; i < 4; i++) if (weights.getComponent(tip, i) > weights.getComponent(tip, strongest)) strongest = i;
  return { tip, top, bone: mesh.skeleton.bones[indices.getComponent(tip, strongest)], anchor: new Vector3() };
}

export function createFilmPoleSupport(skis, appearance, height) {
  let mesh;
  skis.traverse(node => { if (node.isSkinnedMesh && node.name.includes('SkiPoles_001')) mesh = node; });
  if (!mesh) return () => [];
  const poles = [1, -1].map(side => poleMarkers(mesh, side));
  const tipPosition = new Vector3(), grip = new Vector3(), anchoredTip = new Vector3();
  const originalDirection = new Vector3(), aim = new Vector3(), shift = new Vector3(), origin = new Vector3();
  const parentRotation = new Quaternion(), worldRotation = new Quaternion(), arc = new Quaternion();
  let currentBeat, planted = false;
  return cue => {
    if (!cue) return [];
    const { id, seconds, contact, release, lift } = cue;
    if (currentBeat !== id) { currentBeat = id; planted = false; }
    const weight = MathUtils.smootherstep(seconds, contact - .16, contact)
      * (1 - MathUtils.smootherstep(seconds, release, lift));
    if (weight <= 0) return [];
    const impact = seconds >= contact && !planted;
    const marks = [];
    mesh.updateMatrixWorld(true);
    for (const [index, { bone, tip, top, anchor }] of poles.entries()) {
      mesh.getVertexPosition(tip, tipPosition).applyMatrix4(mesh.matrixWorld);
      mesh.getVertexPosition(top, grip).applyMatrix4(mesh.matrixWorld).lerp(tipPosition, .070);
      if (!planted) {
        const ground = height(tipPosition.x, tipPosition.z);
        if (!Number.isFinite(ground)) continue;
        anchor.set(tipPosition.x, ground + .006, tipPosition.z);
      }
      anchoredTip.copy(tipPosition).lerp(anchor, weight);
      originalDirection.copy(tipPosition).sub(grip);
      const length = originalDirection.length();
      if (length < .05) continue;
      aim.copy(anchoredTip).sub(grip);
      const distance = aim.length();
      aim.normalize();
      shift.copy(aim).multiplyScalar(distance - length);
      arc.setFromUnitVectors(originalDirection.divideScalar(length), aim);
      bone.getWorldPosition(origin).sub(grip).applyQuaternion(arc).add(grip).add(shift);
      bone.getWorldQuaternion(worldRotation).premultiply(arc);
      bone.parent.getWorldQuaternion(parentRotation).invert();
      bone.quaternion.copy(parentRotation.multiply(worldRotation));
      bone.position.copy(bone.parent.worldToLocal(origin));
      bone.updateWorldMatrix(false, true);
      appearance.placeFilmHand(index, shift, arc);
      if (impact) marks.push([anchor.x, anchor.z]);
    }
    if (impact) planted = true;
    return marks;
  };
}

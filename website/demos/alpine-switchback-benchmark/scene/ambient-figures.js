import { onFixedEffects } from './fixed-effects.js';
import { Color, Euler, Group, MathUtils, Quaternion, Sphere, Vector3 } from 'three';
import { layout } from './layout.js';
import { performanceFigures, performanceSequence } from './performance-shots.js';

// The reference palettes use linear RGB factors from the matching UEFN GLBs.
// All variants share the rider's mesh and inverse bind matrices.
const palettes = {
  'rose-mint': [[.133464, .004544, .049442], [.381326, .012983, .141263], [.386429, 1, .745404]],
  'teal-apricot': [[0, .046504, .050445], [0, .132868, .144128], [1, .637597, .391572]],
  'royal-blue-apricot': [[.006175, .022681, .131692], [.017642, .064803, .376262], [1, .745404, .366253]],
  'green-pink': [[.002999, .037458, .012460], [.008568, .107023, .035601], [1, .479320, .730461]],
  'purple-lemon': [[.055636, .009184, .178108], [.158961, .026241, .508881], [1, .879622, .181164]],
  'cyan-plum': [[0, .468896, .496810], [0, .520996, .552011], [.068478, .005182, .049706]],
  'lime-slate': [0x9ace29, 0xcdff45, 0x35452a].map(hex => new Color(hex).toArray()),
};
// The guard stands in the porch shadow against cool blue-gray snow.
const paletteShadowFill = { 'lime-slate': .38 };
const materialSlots = ['Palette_Cross_Outline', 'Palette_Body', 'Palette_Face_InnerEar'];
const up = new Vector3(0, 1, 0), right = new Vector3(1, 0, 0);
const stance = new Euler(0, 0, 0, 'YXZ');

function groundFigure(figure, { position: [x, z], facing: [tx, tz] }, height) {
  const yaw = Math.atan2(tx - x, tz - z), sin = Math.sin(yaw), cos = Math.cos(yaw);
  const ground = height(x, z);
  if (!Number.isFinite(ground)) throw new Error(`No snow surface at NPC ${figure.name}`);
  const span = .17 * figure.scale.x;
  function grade(dx, dz) {
    const high = height(x + dx, z + dz) ?? ground;
    const low = height(x - dx, z - dz) ?? ground;
    return MathUtils.clamp(Math.atan2(high - low, span * 2), -.22, .22);
  }
  figure.quaternion.setFromEuler(stance.set(-grade(sin * span, cos * span), yaw, grade(cos * span, -sin * span)));
  figure.position.set(x, ground + .002, z);
  figure.updateMatrixWorld(true);
}

function createPose(figure, action, phase) {
  const rotation = new Quaternion(), parent = new Quaternion(), swing = new Quaternion();
  const direction = new Vector3(), current = new Vector3(), start = new Vector3(), reach = new Vector3();
  const wrist = new Vector3(), bend = new Vector3(), elbow = new Vector3(), finger = new Vector3();
  const lateral = new Vector3(), yaw = new Vector3();
  const head = figure.getObjectByName('head'), chest = figure.getObjectByName('spine_03');
  const headRest = head.quaternion.clone(), chestRest = chest.quaternion.clone();
  function joint(name, next) {
    const bone = figure.getObjectByName(name);
    const point = figure.getObjectByName(next).getWorldPosition(new Vector3());
    const length = bone.getWorldPosition(new Vector3()).distanceTo(point);
    return { bone, rest: bone.quaternion.clone(), axis: bone.worldToLocal(point).normalize(), length };
  }
  const arms = [[1, 'l'], [-1, 'r']].map(([side, suffix]) => ({
    side,
    upper: joint(`upperarm_${suffix}`, `lowerarm_${suffix}`),
    lower: joint(`lowerarm_${suffix}`, `hand_${suffix}`),
    hand: joint(`hand_${suffix}`, `middle_metacarpal_${suffix}`),
  }));
  function aim({ bone, rest, axis }, target) {
    bone.parent.getWorldQuaternion(parent);
    rotation.copy(parent).multiply(rest);
    current.copy(axis).applyQuaternion(rotation);
    rotation.premultiply(swing.setFromUnitVectors(current, target));
    bone.quaternion.copy(parent.invert().multiply(rotation));
  }
  function moveArm({ upper, lower, hand, side }, lift, extend, inward) {
    const x = side * (.226 + inward);
    figure.localToWorld(wrist.set(x, .883 + lift, .066 + extend));
    figure.localToWorld(finger.set(x - side * (.025 + lift * .18), .815 + lift * 1.30, .105 + extend));
    finger.sub(wrist).normalize();
    upper.bone.getWorldPosition(start);
    reach.copy(wrist).sub(start);
    const distance = reach.length();
    const span = MathUtils.clamp(distance, Math.abs(upper.length - lower.length) + .001, upper.length + lower.length - .002);
    reach.divideScalar(distance);
    figure.localToWorld(bend.set(side * .37, .97, -.075)).sub(start);
    bend.addScaledVector(reach, -bend.dot(reach)).normalize();
    const along = (upper.length ** 2 - lower.length ** 2 + span ** 2) / (2 * span);
    elbow.copy(start).addScaledVector(reach, along).addScaledVector(bend, Math.sqrt(Math.max(0, upper.length ** 2 - along ** 2)));
    wrist.copy(start).addScaledVector(reach, span);
    aim(upper, direction.copy(elbow).sub(start).normalize());
    aim(lower, direction.copy(wrist).sub(elbow).normalize());
    aim(hand, finger);
  }
  function modelAxis(bone, axis, result) {
    figure.getWorldQuaternion(rotation);
    bone.parent.getWorldQuaternion(parent).invert();
    return result.copy(axis).applyQuaternion(rotation).applyQuaternion(parent);
  }
  return (seconds, cue) => {
    const t = seconds + phase;
    const breath = Math.sin(t * 1.91), pulse = MathUtils.smoothstep(Math.sin(t * .79), .07, .86);
    const warming = action === 'warm';
    modelAxis(chest, right, lateral);
    chest.quaternion.copy(chestRest).premultiply(swing.setFromAxisAngle(lateral, (warming ? .078 : .004) + breath * .019));
    modelAxis(head, up, yaw);
    modelAxis(head, right, lateral);
    const glance = Math.sin(t * (action === 'scan' ? .79 : .57)) * (action === 'scan' ? .36 : .12) + (cue?.look ?? 0);
    const nod = (warming ? .16 : 0) + (action === 'listen' ? (cue?.gesture ?? pulse) * .12 : breath * .027);
    head.quaternion.copy(headRest).premultiply(swing.setFromAxisAngle(lateral, nod)).premultiply(swing.setFromAxisAngle(yaw, glance));
    for (const arm of arms) {
      const shift = Math.sin(t * 2.07 + arm.side * 1.6);
      let lift = .014 + shift * .012, extend = .009 + shift * .012, inward = 0;
      if (warming) {
        lift = .23 + shift * .025;
        extend = .24 + shift * .04;
        inward = -.134 + shift * .018;
      } else if (action === 'point' && arm.side === -1) {
        const gesture = cue?.gesture ?? pulse;
        lift += .45 * gesture;
        extend += .47 * gesture;
        inward -= .14 * gesture;
      } else if (action === 'talk' && arm.side === 1) {
        lift += .22 * pulse + shift * .034 * pulse;
        extend += .25 * pulse;
        inward -= .065 * pulse;
      }
      moveArm(arm, lift, extend, inward);
    }
  };
}

export function installAmbientFigures(world, cloneFigure, height) {
  const root = new Group();
  root.name = 'Camp and lift NPCs';
  const materials = new Map(), skeletons = new Set();
  const bounds = new Sphere(new Vector3(0, .82, 0), 1.05);
  const pageOptions = new URLSearchParams(location.search);
  const playingFullTake = pageOptions.get('take') === layout.campTake.id && pageOptions.get('sequence') === performanceSequence;
  const entries = playingFullTake ? [...layout.figures, ...performanceFigures] : layout.figures;
  const figures = entries.map((entry, index) => {
    const figure = cloneFigure();
    figure.name = 'film-npc-' + entry.id;
    figure.userData = { assetId: 'uefn-reference/' + entry.palette, action: entry.action };
    figure.traverse(mesh => {
      if (!mesh.isSkinnedMesh) return;
      skeletons.add(mesh.skeleton);
      const source = mesh.material;
      const key = entry.palette + ':' + source.name;
      if (!materials.has(key)) {
        const material = source.clone();
        material.color.setRGB(...palettes[entry.palette][materialSlots.indexOf(source.name)]);
        const shadowFill = paletteShadowFill[entry.palette];
        if (shadowFill) {
          material.emissive.copy(material.color);
          material.emissiveIntensity = shadowFill;
        }
        materials.set(key, material);
      }
      mesh.material = materials.get(key);
      mesh.boundingSphere = bounds;
      mesh.frustumCulled = true;
    });
    groundFigure(figure, entry, height);
    const phase = entry.action === 'talk' || entry.action === 'point' ? .95 : index * .91;
    const pose = createPose(figure, entry.action, phase);
    pose(0);
    root.add(figure);
    return { figure, pose };
  });
  world.addEntity({ id: 'film-ambient-figures', role: 'decoration', object: root });
  let time = 0;
  const stopTick = onFixedEffects(world, ({ deltaSeconds }) => {
    time += deltaSeconds;
    for (const { figure, pose } of figures) {
      if (figure.position.distanceToSquared(world.camera.position) < 115 ** 2) pose(time, figure.userData.performanceCue);
    }
  });
  const stopReset = world.onReset(() => {
    time = 0;
    for (const { pose } of figures) pose(0);
  });
  world.onDispose(() => {
    stopTick(); stopReset();
    for (const material of materials.values()) material.dispose();
    for (const skeleton of skeletons) skeleton.dispose();
  });
  return figures.length;
}

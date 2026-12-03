import { createFilmPoleSupport } from './film-ski-poles.js';

function save(node, pose) {
  pose.position.copy(node.position);
  pose.rotation.copy(node.quaternion);
  pose.scale.copy(node.scale);
}

function slot(node) {
  return { position: node.position.clone(), rotation: node.quaternion.clone(), scale: node.scale.clone() };
}

// The mounted asset controller samples clip time at the fixed step. Render
// the driver and the paired ski rig at the same fraction as the camera.
export function createFilmPoseSampler(world, appearance, height) {
  const skis = world.humanoid.objects.get('skis');
  const bones = new Set(appearance.filmSourceBones);
  skis.traverse(node => { if (node.isBone) bones.add(node); });
  const channels = [...bones].map(node => ({ node, previous: slot(node), current: slot(node) }));
  const before = world.scene.onBeforeRender;
  const placePoles = createFilmPoleSupport(skis, appearance, height);
  let renderPose, plants;
  function draw(renderer, scene, camera, ...rest) {
    if (camera === world.camera && renderPose) {
      const { alpha, delta, lookYaw, lookPitch } = renderPose;
      for (const { node, previous, current } of channels) {
        node.position.lerpVectors(previous.position, current.position, alpha);
        node.quaternion.slerpQuaternions(previous.rotation, current.rotation, alpha);
        node.scale.lerpVectors(previous.scale, current.scale, alpha);
      }
      skis.updateWorldMatrix(true, true);
      appearance.drawFilmPose(delta, lookYaw, lookPitch);
    }
    before.call(this, renderer, scene, camera, ...rest);
    if (camera === world.camera && renderPose?.pole) plants = placePoles(renderPose.pole);
  }
  world.scene.onBeforeRender = draw;
  appearance.setFilmSampling(true);
  return {
    capture(cut) {
      for (const channel of channels) {
        [channel.current, channel.previous] = [channel.previous, channel.current];
        save(channel.node, channel.current);
        if (cut) save(channel.node, channel.previous);
      }
    },
    render(alpha, delta, lookYaw = 0, lookPitch = 0, pole) {
      renderPose = { alpha, delta, lookYaw, lookPitch, pole };
      plants = [];
      try { world.render(alpha); }
      finally {
        renderPose = undefined;
        for (const { node, current } of channels) {
          node.position.copy(current.position);
          node.quaternion.copy(current.rotation);
          node.scale.copy(current.scale);
        }
        skis.updateWorldMatrix(true, true);
      }
      return plants;
    },
    dispose() {
      if (world.scene.onBeforeRender === draw) world.scene.onBeforeRender = before;
      appearance.setFilmSampling(false);
    },
  };
}

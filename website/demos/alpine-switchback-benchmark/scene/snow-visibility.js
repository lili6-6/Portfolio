import { Box3, BufferGeometry, Mesh, Sphere, Vector3 } from 'three';

// Draw the exact visible triangles in small cullable regions. The parent retains
// the continuous arrays used by snow contact sampling and seam validation.
export function partitionVisibleSnow(world, surface) {
  const geometry = surface.geometry, position = geometry.getAttribute('position');
  const index = geometry.index.array;
  const cellSize = 112, chunks = new Map(), point = new Vector3();
  for (let i = 0; i < index.length; i += 3) {
    const vertex = index[i];
    const column = Math.floor(position.getX(vertex) / cellSize);
    const row = Math.floor(position.getZ(vertex) / cellSize);
    const key = column + ':' + row;
    if (!chunks.has(key)) chunks.set(key, { indices: [], bounds: new Box3() });
    const chunk = chunks.get(key);
    for (let k = 0; k < 3; k++) {
      chunk.indices.push(index[i + k]);
      chunk.bounds.expandByPoint(point.fromBufferAttribute(position, index[i + k]));
    }
  }
  const pieces = [];
  for (const { indices, bounds } of chunks.values()) {
    const tile = new BufferGeometry();
    for (const [name, attribute] of Object.entries(geometry.attributes)) tile.setAttribute(name, attribute);
    tile.setIndex(indices);
    tile.boundingBox = bounds;
    tile.boundingSphere = bounds.getBoundingSphere(new Sphere());
    const mesh = new Mesh(tile, surface.material);
    mesh.userData.castPresentationShadow = false;
    mesh.userData.receivePresentationShadow = surface.userData.receivePresentationShadow;
    surface.add(mesh);
    pieces.push(tile);
  }
  geometry.setDrawRange(0, 0);
  world.onDispose(() => { for (const tile of pieces) tile.dispose(); });
}

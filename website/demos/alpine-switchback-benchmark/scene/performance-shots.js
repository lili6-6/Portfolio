import { lowerIcePass } from './lower-landscape.js';

export const performanceSequence = 'full';

export const performanceFigures = [
  { id: 'performance-lake-talk', position: [-128.9, 1712.8], facing: [-124.6, 1715.1], palette: 'royal-blue-apricot', action: 'point' },
  { id: 'performance-lake-listen', position: [-129.7, 1710.7], facing: [-125, 1714.3], palette: 'rose-mint', action: 'listen' },
  { id: 'performance-guard', position: [-208.5, 2751.8], facing: [-202, 2753], palette: 'lime-slate', action: 'scan' },
];

// Points are planar metres. Each take samples the current snow surface for its height.
export const descentShots = [
  {
    id: 'glacier-drop', label: '滑出冰洞悬口',
    route: [[181.8, 2282], [184.2, 2289.5], [185, 2293.6], [186.2, 2311], [186.7, 2335], [190.2, 2358]],
    edgeZ: lowerIcePass.startZ + lowerIcePass.length + lowerIcePass.exitLip,
    lens: {
      panFrom: [175.8, 2306.1], eye: 1.18, focus: .87, lead: [.32, 1.3], fov: [32, 39],
      follow: { side: -6.25, trail: 6.8, eye: 1.42 },
    },
  },
  {
    id: 'ice-lake', label: '掠过冰湖',
    route: [[-121.8, 1726.6], [-123.8, 1721], [-125.1, 1715], [-125.0, 1710], [-123.8, 1703.8]],
    wake: .34,
    lens: { side: [-5.5, -6.15], along: [2.15, 3.05], eye: 1.82, focus: 1.04, lead: [1.05, 1.7], fov: [40, 44] },
  },
  {
    id: 'forest', label: '入林转弯',
    route: [[-69, 2631], [-84, 2654], [-124, 2692], [-153, 2720], [-174, 2735]],
    lens: { side: [-5.2, -6.6], along: [-1.15, -4.8], eye: 1.22, focus: .87, lead: [1.4, 2.0], fov: [38, 40] },
  },
  {
    id: 'guard-hut', label: '巡护屋停板',
    route: [[-178, 2735], [-189, 2740], [-197, 2748], [-203, 2753]],
    lens: {
      position: [-196, 2759.0], endPosition: [-195.7, 2760.9], eye: 2.38, focus: 1.22, fov: [37, 41],
      hold: { position: [-202.13, 4.93, 2768.64], pitch: 13.1, yaw: 10.05, fov: 60, blend: [4.5, 8] },
    },
  },
];

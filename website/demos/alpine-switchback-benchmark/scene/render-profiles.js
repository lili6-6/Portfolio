// Shared by the entry panel and renderer so labels and behavior stay in sync.
export const presentationProfiles = Object.freeze([
  {
    id: 'white', label: '白模', english: 'FORM', modelLabel: 'LOD2 白模', description: '灰白地形与建筑，人物用配色区分，配清晰下落的雪点',
    detail: 0, modelDetail: 0, lod: { model: 2, lighting: 2, effects: 2 }, color: false, textures: false, lighting: false,
    weather: { label: '落雪', flakes: [940, 780, 0], tint: '#fafafa', opacity: .98, wind: 0, gust: 0, haze: 0 },
  },
  {
    id: 'color', label: '彩模', english: 'COLOR', modelLabel: 'LOD2 彩模', description: '主要构造与基础配色，配大小错落的斜向飘雪',
    detail: 1, modelDetail: 1, lod: { model: 2, lighting: 2, effects: 2 }, color: true, textures: false, lighting: false,
    weather: { label: '风向飘雪', flakes: [1450, 2520, 0], tint: '#edf5fb', opacity: 1, wind: 1.03, gust: 0, haze: 0 },
  },
  {
    id: 'material', label: '彩模 + 材质', english: 'MATERIAL', modelLabel: 'LOD1 精细构造', description: '分件建筑、实拍材质、环境光与分层雪粒',
    detail: 2, modelDetail: 3, lod: { model: 1, lighting: 1, effects: 1 }, color: true, textures: true, lighting: false,
    weather: { label: '分层大雪', flakes: [2170, 4150, 2780], tint: '#eef6fa', opacity: 1.06, wind: 1.25, gust: 0, haze: .00046, groundDrift: .47 },
  },
  {
    id: 'lit', label: '彩模 + 材质 + 光影', english: 'LIGHT', modelLabel: 'LOD0 近景细节', description: '碎岩、积雪檐口、局部暖光和实时阴影，配贴地飞雪与火星',
    detail: 3, modelDetail: 4, lod: { model: 0, lighting: 0, effects: 0 }, color: true, textures: true, lighting: true,
    weather: { label: '阵风大雪', flakes: [3200, 6250, 4970], tint: '#edf5fb', opacity: 1.07, wind: 1.74, gust: 1.86, haze: .00058, groundDrift: .94 },
  },
]);
export function findPresentationProfile(id) { return presentationProfiles.find(profile => profile.id === id) ?? null; }
export function rememberPresentation(id) {
  try { localStorage.setItem('alpine-presentation', id); } catch { /* Storage may be blocked by the browser. */ }
}

function savedPresentation() {
  try { return findPresentationProfile(localStorage.getItem('alpine-presentation')); }
  catch { return null; }
}

export const selectedProfile = findPresentationProfile(new URLSearchParams(location.search).get('quality'))
  ?? savedPresentation() ?? findPresentationProfile('lit');

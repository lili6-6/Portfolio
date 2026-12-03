import { findPresentationProfile, presentationProfiles } from './scene/render-profiles.js';
const form = document.querySelector('#presentation-form');
let saved;
try { saved = localStorage.getItem('alpine-presentation'); } catch {}
const initial = findPresentationProfile(saved) ?? presentationProfiles[0];
function sketch(p) {
  const snow = p.color ? '#dce7ed' : '#d8dcdf', timber = p.color ? '#956b4c' : '#9fa7ad';
  const roof = p.color ? '#ecf1f4' : '#eef0f1', pine = p.color ? '#33554e' : '#a1a9ad';
  return `<svg viewBox="0 0 320 188" aria-hidden="true"><defs><linearGradient id="sky-${p.id}" x2="0" y2="1"><stop stop-color="${p.lighting ? '#304e6c' : '#6d8495'}"/><stop offset="1" stop-color="#b0c4cf"/></linearGradient><pattern id="grain-${p.id}" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 2H7M0 6H7" stroke="#302219" stroke-opacity=".35"/></pattern></defs><path fill="url(#sky-${p.id})" d="M0 0h320v188H0z"/><path fill="${p.color ? '#a9bbc8' : '#bfc6cb'}" d="M0 105 57 31 91 71 142 19 214 100 265 39 320 88V188H0Z"/><path fill="${roof}" d="m57 31-22 29 22-10 16 9Zm85-12-31 42 31-14 22 9Zm123 20-23 29 24-10 14 6Z"/><path fill="${snow}" d="M0 123Q78 103 153 130T320 127v61H0Z"/>${p.lighting ? '<path fill="#829aaf" opacity=".6" d="m106 144 56 35 100-8-81-33Z"/>' : ''}<path fill="${timber}" d="M91 103h91v45H91Z"/><path fill="${p.color ? '#72543e' : '#8a949b'}" d="m182 103 29-17v47l-29 15Z"/><path fill="${roof}" d="m79 105 56-44 58 43-11 6-47-34-43 33Z"/><path fill="${p.color ? '#b6c9d4' : '#b8bec3'}" d="m135 61 30-17 58 42-30 18Z"/>${p.textures ? `<path fill="url(#grain-${p.id})" d="M91 110h91v38H91Z"/>` : ''}<path fill="${p.lighting ? '#ffd28b' : p.color ? '#b6d0db' : '#bdc5ca'}" d="M102 115h16v16h-16Zm48 0h17v16h-17Z"/><path fill="${p.color ? '#40372f' : '#7f898f'}" d="M128 122h13v26h-13Z"/><path fill="${pine}" d="m38 98-19 35h12l-18 23h49l-18-23h12Zm223-4-20 38h13l-18 25h52l-20-25h13Z"/><path fill="${roof}" d="m38 98-12 23h24Zm223-4-13 25h26Z"/><path fill="${p.color ? '#ec9458' : '#a9b1b6'}" d="m223 158 7-18 5 12 5-8 5 15Z"/>${p.lighting ? '<ellipse cx="234" cy="160" rx="28" ry="7" fill="#ffc78a" opacity=".25"/>' : ''}</svg>`;
}
document.querySelector('#profile-grid').innerHTML = presentationProfiles.map(p => `<label class="profile-card"><input type="radio" name="quality" value="${p.id}" ${p.id === initial.id ? 'checked' : ''}><span class="profile-preview">${sketch(p)}</span><span class="profile-copy"><span class="profile-topline"><span class="profile-english">${p.english}</span><span class="selection-mark" aria-hidden="true">✓</span></span><span class="profile-title">${p.label}</span><span class="profile-description">${p.description}</span></span></label>`).join('');
function update() { document.querySelector('#selected-label').textContent = findPresentationProfile(new FormData(form).get('quality')).label; }
form.addEventListener('change', update);
form.addEventListener('submit', event => {
  event.preventDefault();
  const profile = findPresentationProfile(new FormData(form).get('quality'));
  if (!profile) return;
  try { localStorage.setItem('alpine-presentation', profile.id); } catch {}
  location.assign('./player.html?quality=' + encodeURIComponent(profile.id));
});
update();

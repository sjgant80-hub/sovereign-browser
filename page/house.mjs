// page/house.mjs — the house layer: the crystal. It loads after the page's own module and changes nothing it does.
// Its faces are the tested parts the page lists (cyan: every planted break caught) and one red face for what is not
// built here (the browser wrap).
import CRYSTAL from '../vendor/house/crystal.js';
import { reveal, light, bindScroll } from '../vendor/house/house.js';

const $ = (id) => document.getElementById(id);
const faces = [], labels = [];
for (const r of document.querySelectorAll('#built .srow')) { faces.push(!r.classList.contains('red')); labels.push(r.title + ' · ' + r.querySelector('.tag').textContent); }
faces.push('wait'); labels.push('the browser wrap is not built here · kept in gold');
const crystal = CRYSTAL.mount($('crystal'), { energy: 0.9 });
if (crystal) {
  crystal.setFaces(Array.from({ length: CRYSTAL.FACES }, (_, i) => (faces[i % faces.length] === 'wait' ? 2 : faces[i % faces.length] ? 1 : 3)));
  crystal.onHover((i) => { $('facet').textContent = labels[i % labels.length]; });
  bindScroll(crystal, 0.9);
}
reveal(document);
light(document);

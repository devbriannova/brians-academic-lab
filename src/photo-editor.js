let bitmap = null, canvas = null, zoom = 1, rotation = 0, offset = { x: 0, y: 0 }, root = null, dirty = false;
let loadVersion = 0;
export function photoEditorMarkup(hasPhoto = false) {
  const safe = typeof hasPhoto === 'string' && /^https:\/\//i.test(hasPhoto) ? hasPhoto.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])) : '';
  return `<section class="photo-editor full" aria-label="Founder photo editor"><h3>Founder photo</h3>${safe ? `<img class="current-photo" src="${safe}" alt="Current public founder photo" referrerpolicy="no-referrer">` : ''}<label class="photo-drop" tabindex="0"><input id="profile-file" type="file" accept="image/jpeg,image/png,image/webp"><strong>Drop a photo here or tap to choose</strong><span>JPG, PNG or WebP · up to 8 MB · your own photo</span></label><div id="photo-workspace" hidden><canvas id="profile-crop" width="640" height="640" aria-label="Square crop preview. Drag to reposition; use zoom and position controls below."></canvas><div class="photo-controls"><label>Zoom<input id="photo-zoom" type="range" min="1" max="4" step="0.01" value="1"></label><label>Horizontal position<input id="photo-x" type="range" min="-1" max="1" step="0.01" value="0"></label><label>Vertical position<input id="photo-y" type="range" min="-1" max="1" step="0.01" value="0"></label><div class="button-row"><button type="button" class="btn small outline" id="photo-rotate">Rotate 90°</button><button type="button" class="btn small outline" id="photo-reset">Reset crop</button><button type="button" class="btn small outline" id="photo-cancel">Cancel photo</button></div></div></div><p id="photo-status" class="muted fineprint" role="status">${hasPhoto ? "Your current public photo is saved. Choose a new one to replace it." : "No photo added yet."} Drag to reposition, zoom and rotate. Save business settings to publish the crop.</p>${hasPhoto ? '<button type="button" class="btn small outline" data-action="remove-profile-photo">Remove current photo</button>' : ''}</section>`;
}
function geometry() {
  const swapped = rotation % 180 !== 0;
  const w = swapped ? bitmap.height : bitmap.width;
  const h = swapped ? bitmap.width : bitmap.height;
  const scale = Math.max(640 / w, 640 / h) * zoom;
  return { scale, maxX: Math.max(0, (w * scale - 640) / 2), maxY: Math.max(0, (h * scale - 640) / 2) };
}
function draw() {
  if (!bitmap || !canvas) return;
  const ctx = canvas.getContext('2d');
  const g = geometry();
  offset.x = Math.max(-g.maxX, Math.min(g.maxX, offset.x));
  offset.y = Math.max(-g.maxY, Math.min(g.maxY, offset.y));
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 640, 640);
  ctx.save(); ctx.translate(320 + offset.x, 320 + offset.y); ctx.rotate(rotation * Math.PI / 180); ctx.scale(g.scale, g.scale);
  ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2); ctx.restore();
  root.querySelector('#photo-x').value = g.maxX ? offset.x / g.maxX : 0;
  root.querySelector('#photo-y').value = g.maxY ? offset.y / g.maxY : 0;
}
export function clearPhotoEditor() {
  loadVersion++; bitmap?.close(); bitmap = null; dirty = false; zoom = 1; rotation = 0; offset = { x: 0, y: 0 };
  if (root?.isConnected) { root.querySelector('#photo-workspace').hidden = true; root.querySelector('#profile-file').value = ''; }
}
export function initPhotoEditor(container) {
  clearPhotoEditor(); root = container.querySelector('.photo-editor'); canvas = root.querySelector('#profile-crop');
  const input = root.querySelector('#profile-file'), drop = root.querySelector('.photo-drop'), status = root.querySelector('#photo-status');
  async function load(file) {
    if (!file) return;
    const version = ++loadVersion;
    try {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024 || !file.size) throw new Error('Choose a JPG, PNG or WebP photo up to 8 MB.');
      const image = await createImageBitmap(file);
      if (version !== loadVersion || !root?.isConnected) { image.close(); return; }
      if (image.width * image.height > 16000000) { image.close(); throw new Error('Choose a photo under 16 megapixels.'); }
      bitmap?.close(); bitmap = image; dirty = true; zoom = 1; rotation = 0; offset = { x: 0, y: 0 };
      root.querySelector('#photo-zoom').value = '1'; root.querySelector('#photo-workspace').hidden = false;
      status.textContent = 'Photo ready. Adjust your crop, then save business settings to publish.'; draw();
    } catch (e) { status.textContent = e.message || 'This image could not be opened.'; }
  }
  input.addEventListener('change', () => load(input.files[0]));
  drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('dragging'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('dragging'));
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('dragging'); load(e.dataTransfer.files[0]); });
  root.querySelector('#photo-zoom').addEventListener('input', e => { zoom = Number(e.target.value); draw(); });
  for (const axis of ['x','y']) root.querySelector('#photo-' + axis).addEventListener('input', e => { const g = geometry(); offset[axis] = Number(e.target.value) * g[axis === 'x' ? 'maxX' : 'maxY']; draw(); });
  root.querySelector('#photo-rotate').addEventListener('click', () => { rotation = (rotation + 90) % 360; offset = { x: 0, y: 0 }; draw(); });
  root.querySelector('#photo-reset').addEventListener('click', () => { zoom = 1; rotation = 0; offset = { x: 0, y: 0 }; root.querySelector('#photo-zoom').value = '1'; draw(); });
  root.querySelector('#photo-cancel').addEventListener('click', () => { clearPhotoEditor(); status.textContent = 'Photo change cancelled; your saved photo is unchanged.'; });
  let drag = null;
  canvas.addEventListener('pointerdown', e => { if (!bitmap) return; canvas.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y }; });
  canvas.addEventListener('pointermove', e => { if (!drag) return; const rect = canvas.getBoundingClientRect(); offset = { x: drag.ox + (e.clientX - drag.x) * 640 / rect.width, y: drag.oy + (e.clientY - drag.y) * 640 / rect.height }; draw(); });
  canvas.addEventListener('pointerup', () => { drag = null; }); canvas.addEventListener('pointercancel', () => { drag = null; });
}
export async function croppedPhoto() {
  if (!dirty || !bitmap || !root?.isConnected) return null;
  draw();
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.88));
  if (!blob || blob.size > 2 * 1024 * 1024) throw new Error('Photo export failed. Choose a smaller photo.');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = ''; for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

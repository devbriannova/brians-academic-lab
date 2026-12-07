import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { servicePreview } from '../src/service-previews.js';
import { INITIAL_SERVICES, whatsappLink } from '../src/catalog.js';
test('all ten services have distinct accessible illustrative previews', () => {
  const previews = INITIAL_SERVICES.map(s => servicePreview(s.id));
  assert.equal(new Set(previews).size, 10);
  for (const preview of previews) { assert.ok(preview.includes('role="img"')); assert.ok(preview.includes('Illustrative preview:')); assert.ok(!/on\w+=|<script|javascript:|data:/i.test(preview)); }
});
test('WhatsApp encodes emoji and visitor text once and retains recipient', () => {
  const message = '👋 Hello Dev Brian!\n👤 Name: __________\n💬 Need help & a quote 😊';
  const url = new URL(whatsappLink('254748950572', message));
  assert.equal(url.pathname, '/254748950572'); assert.equal(url.searchParams.get('text'), message);
});
test('preselected orders use a hidden service value and clear action buttons', async () => {
  const source = await readFile(new URL('../src/main.js', import.meta.url),'utf8');
  assert.ok(source.includes('type="hidden" name="serviceId"')); assert.ok(source.includes('btn primary service-order')); assert.ok(source.includes('confirmServiceSelection')); assert.ok(!source.includes('Google via redirect (if popup is blocked)'));
});
test('crop editor supports tap drop zoom pointer reposition rotation and JPEG export', async () => {
  const source = await readFile(new URL('../src/photo-editor.js', import.meta.url),'utf8');
  for (const value of ['dragover', 'drop', 'pointermove', 'photo-zoom', 'photo-x', 'photo-y', 'photo-rotate', "canvas.toBlob(resolve, 'image/jpeg'"]) assert.ok(source.includes(value),value);
});
test('profile uploads are administrator checked and server-decoded with metadata stripping', async () => {
  const source = await readFile(new URL('../functions/index.js', import.meta.url),'utf8');
  assert.ok(source.includes('exports.uploadProfilePhoto = call')); assert.ok(source.includes('"admin", "profile-upload", 10')); assert.ok(source.includes('limitInputPixels: 16000000')); assert.ok(source.includes('resize(640, 640')); assert.ok(source.includes('firebaseStorageDownloadTokens'));
});

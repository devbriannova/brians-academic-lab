import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {catalogueIssue} from '../src/connection-status.js';
// The browser event listener is not needed for pure URL tests.
globalThis.document = {addEventListener(){}};
const {whatsappDestination} = await import('../src/whatsapp-composer.js');
test('WhatsApp emoji text round trips once on app and desktop routes',()=>{
 const text='👋 Hello Dev Brian!\n👤 Name: Zoë\n🌐 From: DEV BRIAN DIGITAL LAB website\n\n📝 Need a CV & layout, 50% ready. Thank you! 😊';
 for(const desktop of [false,true]){
  const url=new URL(whatsappDestination('254748950572',text,desktop));
  assert.equal(url.searchParams.get('text'),text);assert.equal(url.searchParams.get('phone'),'254748950572');
  assert.equal(url.hostname,desktop?'web.whatsapp.com':'api.whatsapp.com');
 }
});
test('invalid WhatsApp recipients are rejected',()=>{assert.throws(()=>whatsappDestination('','test'));});
test('permission failures explain rules and App Check',()=>{assert.match(catalogueIssue({code:'permission-denied'}),/Firestore read rules and App Check/);});
test('network failures do not pretend the database is missing',()=>{assert.match(catalogueIssue({code:'unavailable'}),/could not reach Firestore/);});
test('missing seed data has a separate operator action',()=>{assert.match(catalogueIssue({message:'Database not seeded.'}),/seed the catalogue/);});
test('unexpected catalogue failures keep a diagnostic path',()=>{assert.match(catalogueIssue({}),/browser console/);});
test('server reads and bounded connection wait prevent cached data from claiming online readiness',async()=>{
 const s=await readFile(new URL('../src/firebase.js',import.meta.url),'utf8');
 assert.ok(s.includes('getDocsFromServer(collection(db, "services"))'));assert.ok(s.includes('getDocFromServer'));assert.ok(s.includes('15000'));assert.ok(s.includes('clearTimeout(timer)'));
});
test('home notice is replaced with a services button without dropping the ordering guard',async()=>{
 const s=await readFile(new URL('../src/main.js',import.meta.url),'utf8');
 assert.ok(s.includes('View all services'));assert.ok(!s.includes('Prices are editable launch placeholders'));assert.ok(!s.includes('Editable placeholder rate.'));
 assert.ok(s.includes('!configured || !catalogReady || !legalReady'));assert.ok(s.includes('Connection details'));
});

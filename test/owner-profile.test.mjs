import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {OWNER_EMAIL,ownerIdentity,profileUrl,cardRating}=require('../functions/owner-policy.js');
test('owner identity requires the exact designated email and a verified token',()=>{
 assert.equal(OWNER_EMAIL,'devbriannova@gmail.com');
 assert.ok(ownerIdentity({email:OWNER_EMAIL,email_verified:true}));
 assert.ok(ownerIdentity({email:OWNER_EMAIL.toUpperCase(),email_verified:true}));
 for(const token of [null,{}, {email:OWNER_EMAIL,email_verified:false},{email:'someone@example.com',email_verified:true},{email:OWNER_EMAIL,email_verified:'true'}])assert.equal(ownerIdentity(token),false);
});
test('profile image accepts only empty or credential-free HTTPS URLs',()=>{
 assert.equal(profileUrl(''),'');assert.equal(profileUrl('https://example.com/photo.jpg'),'https://example.com/photo.jpg');
 for(const value of ['http://example.com/photo.jpg','javascript:alert(1)','data:image/png;base64,abc','https://user:pass@example.com/photo.jpg','not-a-url'])assert.throws(()=>profileUrl(value));
});
test('editable service scores are optional and bounded to 0–5 with one decimal place',()=>{
 for(const value of [0,1,4.5,5])assert.equal(cardRating(value),value);
 assert.equal(cardRating(null),null);assert.equal(cardRating(''),null);
 for(const value of [-1,5.1,4.55,'5',Infinity,NaN])assert.throws(()=>cardRating(value));
});
test('Google authentication uses real Firebase popup/redirect and guest linking methods',async()=>{
 const source=await readFile(new URL('../src/firebase.js',import.meta.url),'utf8');
 for(const name of ['GoogleAuthProvider','signInWithPopup','linkWithPopup','getRedirectResult','linkWithRedirect','signInWithRedirect'])assert.ok(source.includes(name));
 assert.ok(source.includes('"../firebase.web.json"'));
 assert.ok(source.includes('"./public-app-config.json"'));
});
test('Netlify publishes the Vite build with SPA fallback and reduced-motion auth support',async()=>{
 const netlify=await readFile(new URL('../netlify.toml',import.meta.url),'utf8');
 assert.ok(netlify.includes('publish = "dist"'));assert.ok(netlify.includes('command = "npm run build"'));assert.ok(netlify.includes('status = 200'));
 const css=await readFile(new URL('../src/styles.css',import.meta.url),'utf8');
 assert.ok(css.includes('@keyframes auth-enter'));assert.ok(css.includes('prefers-reduced-motion:reduce'));
});

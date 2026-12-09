import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const source=readFileSync(new URL('../functions/index.js',import.meta.url),'utf8');
const defaults=JSON.parse(readFileSync(new URL('../functions/initial-catalog.json',import.meta.url),'utf8'));
class HttpsError extends Error {constructor(code,message){super(message);this.code=code;}}
function harness(initial={}) {
 const store=new Map(Object.entries(initial)); let forcedError=null;
 const snapshot=(path)=>({exists:store.has(path),id:path.split('/').at(-1),data:()=>store.get(path)});
 const ref=path=>({path,get:async()=>snapshot(path),set:async(data,opts)=>store.set(path,opts?.merge?{...store.get(path),...data}:data)});
 const collection=path=>{
  let filters=[],ordering=[],cap=Infinity;
  const q={doc:id=>ref(path+'/'+(id || 'generated'+store.size)),where:(key,op,value)=>{filters.push([key,op,value]);return q;},orderBy:(key,dir)=>{ordering.push([key,dir]);return q;},limit:n=>{cap=n;return q;},startAfter:()=>q,
   get:async()=>{if(forcedError)throw forcedError;let docs=[...store.keys()].filter(k=>k.startsWith(path+'/')&&k.split('/').length===path.split('/').length+1).map(snapshot);
    docs=docs.filter(d=>filters.every(([k,op,v])=>op==='=='?d.data()[k]===v:op==='>='?d.data()[k]>=v:true));
    for(const [k,dir] of ordering.reverse())docs.sort((a,b)=>(String(a.data()[k]).localeCompare(String(b.data()[k])))*(dir==='desc'?-1:1));
    docs=docs.slice(0,cap);return {docs,size:docs.length};},count:()=>({get:async()=>{const s=await q.get();return {data:()=>({count:s.size})};}})};return q;
 };
 const db={doc:ref,collection,runTransaction:async fn=>{
  const writes=[];const result=await fn({get:async r=>{if(forcedError)throw forcedError;return snapshot(r.path);},set:(r,data,opts)=>writes.push(()=>store.set(r.path,opts?.merge?{...store.get(r.path),...data}:data)),create:(r,data)=>writes.push(()=>{if(store.has(r.path))throw new Error('Duplicate');store.set(r.path,data);}),update:(r,data)=>writes.push(()=>store.set(r.path,{...store.get(r.path),...data}))});writes.forEach(f=>f());return result;
 }};
 const record={uid:'owner',email:'devbriannova@gmail.com',emailVerified:true,providerData:[{providerId:'password'}],metadata:{creationTime:'2026-12-01T00:00:00Z'},customClaims:{}};
 const auth={getUser:async()=>record,setCustomUserClaims:async(uid,claims)=>{record.customClaims=claims;}};
 const modules={sharp:()=>{throw new Error('Not used in these tests');},'firebase-functions/v2/https':{onCall:(options,handler)=>handler,HttpsError},'firebase-functions/v2/scheduler':{onSchedule:()=>()=>{}},'firebase-admin/app':{initializeApp:()=>{}},'firebase-admin/firestore':{getFirestore:()=>db,FieldPath:{documentId:()=> '__name__'}},'firebase-admin/auth':{getAuth:()=>auth},'firebase-admin/storage':{getStorage:()=>({bucket:()=>({})})},'./owner-policy':require('../functions/owner-policy.js'),'./validation':{...require('../functions/validation.js'),fail:m=>{throw new HttpsError('invalid-argument',m);}},'./legal-policy':{assertPolicyLaunchReady:()=>{},legal:{}},'./initial-catalog.json':defaults};
 const exports={};vm.runInNewContext(source,{exports,require:n=>n in modules?modules[n]:require(n),process:{env:{FUNCTIONS_EMULATOR:'true'}},console:{error:()=>{}},Buffer,Date,Map,Set},{filename:'functions/index.js'});
 const request=(admin=true)=>({auth:{uid:'owner',token:{admin,email:record.email,email_verified:true}},data:{},rawRequest:{ip:'127.0.0.1'}});
 return {exports,request,store,record,fail:e=>{forcedError=e;}};
}
test('secure initialization fills missing records and preserves customized prices/settings',async()=>{
 const h=harness({['services/'+defaults.services[0].id]:{startingPrice:999},'public/settings':{name:'Custom lab',ownerVerified:true}});
 const result=await h.exports.initializeSite(h.request());assert.equal(result.createdServices,9);assert.equal(h.store.get('services/'+defaults.services[0].id).startingPrice,999);assert.equal(h.store.get('public/settings').name,'Custom lab');assert.equal(h.store.get('public/settings').ownerVerified,true);assert.equal(h.store.get('public/settings').instagram,'_.encrypted_soul');assert.equal((await h.exports.initializeSite(h.request())).createdServices,0);
});
test('ordinary customers cannot initialize or publish private administrator settings',async()=>{
 const h=harness();for(const name of ['initializeSite','savePublicProfile','adminOverview','adminAnalytics'])await assert.rejects(()=>h.exports[name](h.request(false)),e=>e.code==='permission-denied');
});
test('profile-only endpoint cannot overwrite business settings or photo metadata',async()=>{
 const h=harness({'public/settings':{name:'My live business',whatsapp:'254748950572',profilePhotoUrl:'https://example.com/real.jpg'}});const r=h.request();r.data={profileName:'Dev Brian',profileBio:'My bio',email:'devbriannova@gmail.com',instagram:'_.encrypted_soul',twitter:'devbriann',name:'Unwanted overwrite',profilePhotoUrl:'https://example.com/other.jpg'};
 await h.exports.savePublicProfile(r);assert.equal(h.store.get('public/settings').name,'My live business');assert.equal(h.store.get('public/settings').profilePhotoUrl,'https://example.com/real.jpg');assert.equal(h.store.get('public/settings').profileName,'Dev Brian');
});
test('profile endpoint validates social handles server-side',async()=>{const h=harness();const r=h.request();r.data={profileName:'Brian',profileBio:'',email:'devbriannova@gmail.com',instagram:'https://instagram.com/invalid',twitter:'devbriann'};await assert.rejects(()=>h.exports.savePublicProfile(r),e=>e.code==='invalid-argument');});
test('database errors during rate limiting are translated, not leaked as generic internal 0',async()=>{
 for(const [code,expected] of [[9,'index'],[7,'permissions']]){const h=harness();h.fail(Object.assign(new Error('raw private backend error'),{code}));await assert.rejects(()=>h.exports.adminOverview(h.request()),e=>e.code==='failed-precondition'&&e.message.toLowerCase().includes(expected));}
});
test('analytics counts ISO-date orders and real registrations, not guest customer documents',async()=>{
 const now=new Date().toISOString();const h=harness({'orders/o1':{createdAt:now,status:'Pending',serviceName:'Website development'},'registrations/r1':{createdAt:now},'customers/guest':{createdAt:now}});const a=await h.exports.adminAnalytics(h.request());assert.equal(a.totals.orders,1);assert.equal(a.totals.customers,1);assert.equal(a.totals.newWeek,1);assert.equal(a.days.reduce((n,d)=>n+d.orders,0),1);assert.equal(a.weeks.reduce((n,d)=>n+d.customers,0),1);assert.equal(a.months.reduce((n,d)=>n+d.orders,0),1);assert.equal(a.topServices[0].count,1);
});
test('registration sync derives creation date from Auth, ignores request-supplied identity',async()=>{
 const h=harness();const r=h.request(false);r.data={uid:'attacker',createdAt:'fake'};await h.exports.syncRegistration(r);assert.equal(h.store.get('registrations/owner').createdAt,'2026-12-01T00:00:00.000Z');assert.equal(h.store.has('registrations/attacker'),false);
});
test('owner provisioning rejects unrelated verified email',async()=>{const h=harness();const r=h.request(false);r.auth.token.email='not-owner@example.com';await assert.rejects(()=>h.exports.provisionOwner(r),e=>e.code==='permission-denied');});

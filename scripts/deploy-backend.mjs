import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const require=createRequire(import.meta.url);
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
if(Number(process.versions.node.split('.')[0])<24)throw new Error('Use Node.js 24 or newer for the project deployment tools.');
const project='academic-lab';
if(process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST)throw new Error('Unset emulator variables before a production deployment.');
const env={...process.env,GCLOUD_PROJECT:project};
function run(command,args){const result=spawnSync(command,args,{cwd:root,env,stdio:'inherit'});if(result.error)throw result.error;if(result.status!==0)throw new Error('Deployment stopped at a failed step. Fix the error above and retry; no success is being reported.');}
console.log('Deploying Firebase backend to academic-lab. This does not deploy Netlify or approve draft policies.');
run('npm',['ci','--prefix','functions']);
const cli=require.resolve('firebase-tools/lib/bin/firebase.js');
run(process.execPath,[cli,'deploy','--project',project,'--only','functions,firestore:rules,firestore:indexes,storage']);
run(process.execPath,['scripts/seed.mjs']);
run(process.execPath,['scripts/seed.mjs','owner']);
run(process.execPath,['scripts/seed.mjs','registrations']);
console.log('Backend deployed and catalogue/registered accounts initialized. Wait for indexes to be ready. Redeploy the frontend and sign out/in to refresh owner claims. Test a real order after legal approval before announcing launch.');

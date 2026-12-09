from pathlib import Path
import shutil, subprocess, json, mimetypes
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
from PIL import Image
root=Path(__file__).resolve().parents[1]; fixture=root/'test-results'/'resilience-fixture';fixture.mkdir(parents=True,exist_ok=True)
for n in ['src','public']:shutil.copytree(root/n,fixture/n,dirs_exist_ok=True)
for n in ['index.html','package.json','vite.config.js','firebase.web.json']:shutil.copy2(root/n,fixture/n)
if not (fixture/'node_modules').exists():(fixture/'node_modules').symlink_to(root/'node_modules',target_is_directory=True)
(fixture/'src/firebase.js').write_text('''import { BRAND, INITIAL_SERVICES, INITIAL_CONTENT } from './catalog.js';
export const configured=true;
const scenario=new URLSearchParams(location.search).get('scenario')||'ok';
const failure=()=>Object.assign(new Error('Backend deployment is incomplete. Test fixture error.'),{code:'functions/internal'});
let person={uid:'fixture-owner',email:scenario==='customer'?'customer@example.com':'devbriannova@gmail.com',emailVerified:true,isAnonymous:false,displayName:'unknown'};
let admin=scenario!=='missing-role' && scenario!=='customer';
window.testCalls=[];
export const friendlyError=e=>e.message;
export const api={watchAuth:cb=>setTimeout(()=>cb(person),20),roles:async()=>({admin,verifiedOwner:admin}),completeGoogleRedirect:async()=>{},
provisionOwner:async()=>{if(scenario==='missing-role')throw failure();admin=true;return {provisioned:true}},
publicData:async()=>{if(scenario==='delayed-catalogue')await new Promise(r=>setTimeout(r,1500));return {settings:BRAND,services:INITIAL_SERVICES,content:INITIAL_CONTENT}},
updateDisplayName:async name=>{person.displayName=name},reset:async()=>{},call:async(name,data={})=>{window.testCalls.push({name,data});
if(name==='syncRegistration')return {synced:true};
if(name==='adminOverview'){if(scenario==='failed-overview'||scenario==='all-fail')throw failure();if(scenario==='stale')await new Promise(r=>setTimeout(r,1000));return {total:0,active:0,completed:0,recent:[]}}
if(name==='adminAnalytics'){if(scenario==='all-fail')throw failure();if(scenario==='stale')await new Promise(r=>setTimeout(r,1000));return {days:Array.from({length:14},(_,i)=>({day:'2026-12-'+String(i+1).padStart(2,'0'),orders:0,customers:0})),weeks:Array.from({length:8},(_,i)=>({label:'Week '+(i+1),orders:0,customers:0})),months:[{label:'Oct 2026',orders:0,customers:0},{label:'Nov 2026',orders:0,customers:0},{label:'Dec 2026',orders:0,customers:0}],topServices:[],statusCounts:{},totals:{customers:0,newWeek:0,periodOrders:0}}}
if(name==='myOrders'){if(scenario==='customer-fail')throw failure();if(scenario==='stale')await new Promise(r=>setTimeout(r,1000));return {orders:[],nextCursor:null}}
if(name==='initializeSite')return {createdServices:10,initialized:true};
if(name==='uploadProfilePhoto'){if(scenario==='upload-fail')throw failure();return {url:'https://example.com/portrait.jpg'}}
return {saved:true};}};
''')
node=shutil.which('node');vite=str(root/'node_modules'/'vite'/'bin'/'vite.js')
subprocess.run([node,vite,'build',str(fixture)],check=True,capture_output=True)
base=fixture/'dist';out=root/'test-results'/'resilience-preview';out.mkdir(parents=True,exist_ok=True);portrait=out/'fixture-portrait.png';Image.new('RGB',(900,700),'#0ea5a4').save(portrait)
checks=[];errors=[]
def check(label,condition):
 checks.append({'name':label,'passed':bool(condition)})
 if not condition:raise AssertionError(label)
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,args=['--no-sandbox'])
 def open_page(scenario,path='/admin',width=1440):
  c=b.new_context(viewport={'width':width,'height':1000 if width>500 else 844})
  def route(r):
   if r.request.url.startswith('http://lab.test/'):
    file=base/(urlparse(r.request.url).path.lstrip('/') or 'index.html')
    if file.is_file():r.fulfill(path=str(file),content_type=mimetypes.guess_type(str(file))[0] or 'application/octet-stream')
    else:r.fulfill(status=404,body='Not found')
   else:r.abort()
  c.route('**/*',route);pg=c.new_page();pg.on('pageerror',lambda e:errors.append(str(e)));pg.goto('http://lab.test/?scenario='+scenario+'#'+path);return c,pg
 c,pg=open_page('all-fail');pg.wait_for_selector('.request-problem');check('Failed backend preserves five KPI cards',pg.locator('.kpi-card').count()==5);check('Failed backend preserves six analytics panels',pg.locator('.chart-panel').count()==6);check('Failed backend does not invent zero order KPI',pg.locator('.kpi-card strong').first.inner_text()=='—');check('Both failed requests reported',pg.locator('.request-problem').count()==2);check('Prominent upload link available',pg.locator('.owner-command-bar a[href="#/admin?tab=profile"]').is_visible());pg.screenshot(path=str(out/'dashboard-failure-desktop.png'));c.close()
 c,pg=open_page('failed-overview');pg.wait_for_selector('.request-problem');check('Analytics survive order summary failure',pg.locator('.chart-wrap svg').count()==1);check('Only one failure warning',pg.locator('.request-problem').count()==1);c.close()
 c,pg=open_page('missing-role','/admin?tab=profile');pg.wait_for_selector('#profile-file');check('Verified owner sees photo input despite failed role activation',pg.locator('#profile-file').count()==1);check('Locked server warning visible','Server-issued administrator access is not active' in pg.locator('#main').inner_text());pg.locator('[name=profileBio]').fill('My local bio stays here');pg.wait_for_timeout(400);check('Failed provisioning does not discard form',pg.locator('[name=profileBio]').input_value()=='My local bio stays here');c.close()
 c,pg=open_page('customer','/admin');pg.wait_for_timeout(300);check('Ordinary customer cannot see administrator form',pg.locator('#profile-file').count()==0);check('Ordinary customer cannot see admin dashboard',pg.locator('#admin-body').count()==0);c.close()
 c,pg=open_page('upload-fail','/admin?tab=profile');pg.wait_for_selector('#profile-file');pg.locator('#profile-file').set_input_files(str(portrait));pg.wait_for_selector('#photo-workspace',state='visible');check('Real canvas crop shown',pg.locator('#profile-crop').is_visible());pg.locator('#photo-zoom').fill('1.8');pg.locator('#photo-rotate').click();pg.locator('[name=profileBio]').fill('Bio retained after failed upload');pg.locator('#profile-form button[type=submit]').click();pg.wait_for_selector('#profile-save-result .notice');check('Upload failure appears inline',pg.locator('#profile-save-result').inner_text().find('not fully published')>=0);check('Crop retained after failed upload',pg.locator('#photo-workspace').is_visible());check('Bio retained after failed upload',pg.locator('[name=profileBio]').input_value()=='Bio retained after failed upload');check('Publish did not proceed after upload failure',not any(x['name']=='savePublicProfile' for x in pg.evaluate('testCalls')));c.close()
 c,pg=open_page('ok','/admin?tab=profile');pg.wait_for_selector('#profile-file');pg.locator('#profile-file').set_input_files(str(portrait));pg.wait_for_selector('#photo-workspace',state='visible');pg.locator('#profile-form button[type=submit]').click();pg.wait_for_timeout(250);calls=pg.evaluate('testCalls');check('Photo upload receives actual encoded canvas',any(x['name']=='uploadProfilePhoto' and len(x['data']['imageBase64'])>100 for x in calls));check('Profile uses dedicated publish endpoint',any(x['name']=='savePublicProfile' for x in calls));check('Profile does not overwrite business settings',not any(x['name']=='saveSettings' for x in calls));c.close()
 c,pg=open_page('delayed-catalogue','/admin?tab=profile');pg.wait_for_selector('#profile-file');pg.locator('[name=profileBio]').fill('Keep edits while catalogue loads');pg.wait_for_timeout(1800);check('Catalogue load does not discard local profile',pg.locator('[name=profileBio]').input_value()=='Keep edits while catalogue loads');c.close()
 c,pg=open_page('stale');pg.wait_for_selector('.owner-command-bar');pg.locator('.dashboard-sidebar [data-tab=profile]').click();pg.wait_for_selector('#profile-file');pg.wait_for_timeout(1200);check('Stale overview cannot replace profile editor',pg.locator('#profile-file').count()==1);check('Active profile tab reflected in URL','tab=profile' in pg.url);c.close()
 c,pg=open_page('stale','/dashboard');pg.wait_for_selector('[data-action=customer-tab][data-tab=profile]');pg.locator('[data-action=customer-tab][data-tab=profile]').click();pg.wait_for_selector('[name=displayName]');pg.wait_for_timeout(1200);check('Stale customer orders cannot replace personal profile',pg.locator('[name=displayName]').count()==1);pg.locator('[name=displayName]').fill('Brian Updated');pg.locator('#profile-form button[type=submit]').click();pg.wait_for_timeout(250);check('Personal name can be saved by administrator','Brian Updated' in pg.locator('#main').inner_text());c.close()
 c,pg=open_page('customer-fail','/dashboard');pg.wait_for_selector('.request-problem');check('Customer failed-history pane retains heading',pg.locator('#main').inner_text().find('This request failed')>=0);check('Customer sees owner photo shortcut',pg.locator('.owner-shortcut').count()==2);c.close()
 c,pg=open_page('ok');pg.wait_for_selector('.kpi-grid');pg.locator('[data-action=initialize-site]').click();pg.wait_for_timeout(200);check('Initialize action invokes secure endpoint',any(x['name']=='initializeSite' for x in pg.evaluate('testCalls')));pg.screenshot(path=str(out/'dashboard-desktop.png'));pg.locator('.analytics-grid').scroll_into_view_if_needed();pg.screenshot(path=str(out/'analytics-desktop.png'))
 for w,h in [(360,800),(390,844),(768,1024),(1440,1000)]:
  pg.set_viewport_size({'width':w,'height':h})
  for path in ['/','/services','/about','/admin','/admin?tab=profile','/dashboard','/order','/contact']:
   pg.goto('http://lab.test/?scenario=ok#'+path);pg.wait_for_timeout(150);check(f'No horizontal overflow {w}px {path}',pg.evaluate('document.documentElement.scrollWidth <= innerWidth'))
   if w==390 and path=='/admin':pg.screenshot(path=str(out/'dashboard-mobile.png'))
   if w==1440 and path=='/admin?tab=profile':
    check('Exact social handles retained',pg.locator('[name=instagram]').input_value()=='_.encrypted_soul' and pg.locator('[name=twitter]').input_value()=='devbriann');pg.locator('#profile-file').set_input_files(str(portrait));pg.wait_for_selector('#photo-workspace',state='visible');pg.screenshot(path=str(out/'profile-editor-desktop.png'))
 c.close();check('No uncaught browser JavaScript errors',not errors);b.close()
(out/'results.json').write_text(json.dumps({'checks':checks,'errors':errors,'scope':'Production source rendered with a controlled mock Firebase adapter; no production deployment or OAuth'},indent=2));print(str(len(checks))+' browser checks passed, including forced backend and upload failures.')

from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse,parse_qs
import mimetypes,json
r=Path(__file__).resolve().parents[1];out=r/'test-results'/'connection-whatsapp-preview';out.mkdir(exist_ok=True)
checks=[];errors=[]
def check(name,result):
 assert result,name
 checks.append(name)
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,args=['--no-sandbox']);c=b.new_context(viewport={'width':1440,'height':1000})
 def route(q):
  if q.request.url.startswith('http://127.0.0.1:4173/'):
   f=r/'dist'/(urlparse(q.request.url).path.lstrip('/') or 'index.html')
   if f.is_file():q.fulfill(path=str(f),content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
   else:q.fulfill(status=404,body='Not found')
  else:q.abort()
 c.route('**/*',route)
 c.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copiedMessage=text;}}});")
 page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto('http://127.0.0.1:4173/');page.wait_for_timeout(17000)
 check('Homepage no editable-price statement','Prices are editable' not in page.locator('#main').inner_text())
 check('Services CTA points to catalogue',page.locator('.all-services-cta a').get_attribute('href')=='#/services')
 check('Failed connection stays explicit','Online ordering is temporarily unavailable' in page.locator('.setup-strip').inner_text())
 page.locator('summary').click();check('Connection detail explains network failure','could not reach Firestore' in page.locator('.connection-notice').inner_text() or 'online catalogue could not load' in page.locator('.connection-notice').inner_text())
 page.locator('.all-services-cta').scroll_into_view_if_needed();page.screenshot(path=str(out/'home-cta.png'))
 page.locator('.all-services-cta a').click();page.wait_for_timeout(500)
 check('All ten services preserved',page.locator('.service-card').count()==10)
 page.locator('.service-card[data-service=cv-creation] a[data-whatsapp]').click()
 area=page.locator('#wa-message');text=area.input_value()
 check('Preview contains real emojis',all(x in text for x in ['👋','👤','🌐','🛠️','📝','😊']))
 check('Greeting appears only once',text.count('Hello')==1)
 check('Redundant generic sentence removed',"I'd love your help" not in text and 'Please share the next steps' not in text)
 check('Guest name stays blank','Name: __________' in text)
 for selector,host in [('#wa-open','api.whatsapp.com'),('#wa-web','web.whatsapp.com')]:
  u=urlparse(page.locator(selector).get_attribute('href'));q=parse_qs(u.query)
  check(host+' recipient and Unicode preserved',u.hostname==host and q['text'][0]==text and q['phone'][0]=='254748950572')
 area.fill(text.replace('__________','Visitor',1)+'\nExtra: 50% & ready ✨')
 updated=area.input_value()
 check('Edited message updates both WhatsApp destinations',all(parse_qs(urlparse(page.locator(sel).get_attribute('href')).query)['text'][0]==updated for sel in ['#wa-open','#wa-web']))
 page.locator('#wa-copy').click();page.wait_for_timeout(100)
 check('Copy preserves full Unicode text',page.evaluate('window.copiedMessage')==updated)
 page.screenshot(path=str(out/'whatsapp-desktop.png'))
 page.set_viewport_size({'width':390,'height':844})
 check('Composer mobile does not overflow',page.locator('.wa-dialog').evaluate('(e)=>e.scrollWidth<=e.clientWidth'))
 page.screenshot(path=str(out/'whatsapp-mobile.png'));page.locator('#wa-close').click()
 check('Close returns to services',not page.locator('.wa-dialog').evaluate('(e)=>e.open'))
 page.goto('http://127.0.0.1:4173/#/contact');page.wait_for_timeout(100)
 page.locator('#enquiry-form [name=name]').fill('Visitor Sample');page.locator('#enquiry-form [name=message]').fill('Please format my document. ✨');page.locator('#enquiry-form button[type=submit]').click();page.wait_for_timeout(100)
 check('Contact form opens the same editable message preview','Name: Visitor Sample' in area.input_value() and 'Please format my document. ✨' in area.input_value())
 page.locator('#wa-close').click();page.goto('http://127.0.0.1:4173/#/order?service=cv-creation');page.wait_for_timeout(100)
 check('Selected service remains direct',page.locator('select[name=serviceId]').count()==0 and page.locator('[name=serviceId]').input_value()=='cv-creation')
 check('Orders remain blocked when unavailable',page.locator('#order-form button[type=submit]').is_disabled())
 page.goto('http://127.0.0.1:4173/#/dashboard?mode=signup');page.wait_for_timeout(700)
 check('Google control and required consent preserved',page.locator('[data-action=google-auth]').count()==1 and page.locator('[name=terms]').count()==1)
 check('No frontend runtime errors',not errors)
 b.close()
(out/'checks.json').write_text(json.dumps({'checks':checks,'errors':errors,'network':'External requests blocked. WhatsApp receipt and live Firebase not tested.'},indent=2))
print(len(checks),'browser checks passed')

from pathlib import Path
from playwright.sync_api import sync_playwright
import json, mimetypes, os
root=Path(__file__).resolve().parents[1]
base=Path(os.environ.get('LAB_PREVIEW_DIST', str(root/'dist')))
out=root/'test-results'/'screenshots';out.mkdir(parents=True,exist_ok=True)
checks=[];errors=[]
def check(label,condition):
 checks.append({'name':label,'passed':bool(condition)})
 if not condition: raise AssertionError(label)
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
 context=browser.new_context(viewport={'width':1440,'height':1000},device_scale_factor=1)
 def route(r):
  url=r.request.url
  if url.startswith('http://lab.test/'):
   from urllib.parse import urlparse
   name=urlparse(url).path.lstrip('/') or 'index.html'
   path=base/name
   if path.is_file():r.fulfill(path=str(path),content_type=mimetypes.guess_type(str(path))[0] or 'application/octet-stream')
   else:r.fulfill(status=404,body='Not found')
  else:r.abort()
 context.route('**/*',route)
 page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto('http://lab.test/');page.wait_for_selector('.hero')
 check('Hero exact requested headline',page.locator('.hero h1').inner_text().replace('\n',' ')=='Your Ideas. Our Technology. Amazing Results.')
 check('Setup preview disclosed',page.locator('.setup-strip').inner_text().find('Firebase is not connected')>=0)
 check('Homepage no horizontal overflow',page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
 page.screenshot(path=str(out/'home-desktop.png'),full_page=False)
 routes=['/about','/services','/pricing','/order','/track','/contact','/dashboard','/admin','/terms','/privacy','/refunds','/acceptable-use','/setup','/confirmation','/unknown']
 for path in routes:
  page.goto('http://lab.test/#'+path);page.wait_for_timeout(100)
  check('Route '+path+' has visible content',page.locator('#main').inner_text().strip()!='')
  check('No overflow '+path,page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
 policies=json.loads((root/'src/policies.json').read_text())
 for key,doc in policies['documents'].items():
  page.goto('http://lab.test/#'+doc['path']);page.wait_for_timeout(75)
  check('Complete policy sections '+key,page.locator('.prose section').count()==len(doc['sections']))
  check('Every policy paragraph rendered '+key,page.locator('.prose p').all_text_contents()==[t for section in doc['sections'] for t in section['paragraphs']])
  check('Draft warning '+key,'proposed policies' in page.locator('.notice.warning').inner_text())
  if key=='privacy':page.screenshot(path=str(out/'privacy-desktop.png'),full_page=False)
 page.goto('http://lab.test/#/about');page.wait_for_timeout(100)
 check('All public About paragraphs rendered',all(t in page.locator('#main').inner_text() for section in policies['aboutSections'][:-1] for t in section['paragraphs']))
 page.screenshot(path=str(out/'about-desktop.png'),full_page=False)
 page.goto('http://lab.test/#/services')
 check('Exactly ten service cards',page.locator('.service-card').count()==10)
 page.locator('#service-search').fill('website')
 check('Service search returns website',page.locator('.service-card').count()==1 and 'WEBSITE DEVELOPMENT' in page.locator('.service-card').inner_text())
 page.locator('#service-search').fill('not-found-service')
 check('Service search empty state',page.locator('.empty-state').is_visible())
 page.goto('http://lab.test/#/order?service=cv-creation')
 check('Service order button preselection',page.locator('[name=serviceId]').input_value()=='cv-creation')
 check('Submission disabled without backend',page.locator('#order-form button[type=submit]').is_disabled())
 page.locator('#order-files').set_input_files([{'name':'reference.pdf','mimeType':'application/pdf','buffer':b'%PDF-1.4\n%%EOF'}])
 check('Attachment selected with visible name', 'reference.pdf' in page.locator('#selected-files').inner_text())
 page.locator('[data-action=remove-file]').click()
 check('Remove attachment works',page.locator('.selected-file').count()==0)
 page.locator('#order-files').set_input_files([{'name':'bad.exe','mimeType':'application/octet-stream','buffer':b'MZbad'}])
 check('Executable rejected',page.locator('.selected-file').count()==0)
 # Form validator remains testable although real submission stays disabled.
 page.locator('#order-form').evaluate('(form)=>form.requestSubmit()')
 check('Required field errors shown',page.locator('[data-error=fullName]').inner_text()!='')
 page.screenshot(path=str(out/'order-desktop.png'),full_page=False)
 page.goto('http://lab.test/#/admin')
 check('Admin controls not rendered for anonymous visitors',page.locator('#admin-body').count()==0)
 check('Admin login disabled without configuration',page.locator('#auth-form button[type=submit]').is_disabled())
 page.goto('http://lab.test/#/track')
 page.locator('[name=reference]').fill('DBL-20990101-0123456789012345')
 page.locator('[name=trackingCode]').fill('a'*32)
 page.locator('#track-form button').click()
 page.wait_for_timeout(100)
 check('Tracking cannot fake success offline',page.locator('.order-details').count()==0 and 'setup' in page.locator('#toast').inner_text().lower())
 page.goto('http://lab.test/#/contact')
 page.locator('[name=name]').fill('Sample Enquiry')
 page.locator('[name=message]').fill('I need help formatting a document.')
 check('Owner-supplied WhatsApp number used',any('wa.me/254748950572?' in a for a in page.locator('a').evaluate_all('(els)=>els.map(a=>a.href)')))
 check('WhatsApp message identifies website source',any('DEV%20BRIAN%20DIGITAL%20LAB%20website' in a for a in page.locator('a').evaluate_all('(els)=>els.map(a=>a.href)')))
 page.locator('[data-action=theme]').click()
 check('Light theme switches',page.locator('html').get_attribute('data-theme')=='light')
 page.evaluate("location.hash='/'");page.wait_for_timeout(100)
 page.screenshot(path=str(out/'home-light.png'),full_page=False)
 check('Light theme survives route navigation',page.locator('html').get_attribute('data-theme')=='light')
 page.locator('[data-action=theme]').click()
 # Verify all visible navigation destinations resolve to known implemented routes.
 links=page.locator('a[href^="#/"]').evaluate_all('(els)=>els.map(a=>a.getAttribute("href").split("?")[0])')
 check('All navigation links resolve',all(l in ['#/','#/about','#/services','#/pricing','#/order','#/track','#/contact','#/dashboard','#/admin','#/terms','#/privacy','#/refunds','#/acceptable-use','#/setup'] for l in links))
 for width,height in [(390,844),(360,800),(768,1024),(1280,800)]:
  page.set_viewport_size({'width':width,'height':height})
  for path in ['/','/services','/pricing','/order','/track','/dashboard','/admin','/privacy','/terms','/refunds','/acceptable-use']:
   page.goto('http://lab.test/#'+path);page.wait_for_timeout(50)
   check(f'Responsive overflow {width}px {path}',page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
  if width==390:
   page.goto('http://lab.test/');page.locator('.menu-toggle').click()
   check('Mobile menu opens',page.locator('.mobile-nav').is_visible() and page.locator('.menu-toggle').get_attribute('aria-expanded')=='true')
   page.locator('.mobile-nav a[href="#/services"]').click();page.wait_for_timeout(100)
   check('Mobile menu navigation closes',not page.locator('.mobile-nav').is_visible())
   page.screenshot(path=str(out/'services-mobile.png'),full_page=False)
   page.goto('http://lab.test/')
   page.screenshot(path=str(out/'home-mobile.png'),full_page=False)
   page.goto('http://lab.test/#/terms')
   page.screenshot(path=str(out/'terms-mobile.png'),full_page=False)
 check('No browser JavaScript errors',not errors)
 browser.close()
(root/'test-results'/'frontend-checks.json').write_text(json.dumps({'checks':checks,'errors':errors,'passed':len(checks)},indent=2))
print(f'{len(checks)} browser checks passed; {len(errors)} JavaScript errors. Screenshots saved.')

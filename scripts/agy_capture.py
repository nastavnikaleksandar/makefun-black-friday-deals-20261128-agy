import json, base64, urllib.request, os, time, sys

# WebDriver capture + smoke test for the Black Friday Deal Finder.
# Drives a headless Firefox through geckodriver, asserts the filters/sort/detail
# routing, and writes the four deliverable screenshots. Dev tool only.
GECKO = 'http://127.0.0.1:4449'
SITE = 'http://127.0.0.1:8788/'
OUT = '/home/aleksandar/makefun-black-friday-20261128-agy/repo/screenshots'

def wd(method, path, data=None):
    body = json.dumps(data).encode() if data is not None else None
    req = urllib.request.Request(GECKO + path, data=body, method=method)
    req.add_header('Content-Type', 'application/json')
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)

caps = {"alwaysMatch": {"browserName": "firefox",
        "moz:firefoxOptions": {"args": ["-headless"]}}}
sess = wd('POST', '/session', {"capabilities": caps})
sid = sess['value']['sessionId']
print('session', sid)

def ex(script):
    return wd('POST', f'/session/{sid}/execute/sync', {"script": script, "args": []})['value']

def nav(url):
    wd('POST', f'/session/{sid}/url', {"url": url})

def rect(w, h):
    wd('POST', f'/session/{sid}/window/rect', {"width": w, "height": h, "x": 0, "y": 0})

def wait_ready(timeout=15):
    end = time.time() + timeout
    while time.time() < end:
        if ex('return window.__shotReady === true && document.readyState === "complete";'):
            return True
        time.sleep(0.2)
    return False

def shot(name):
    data = wd('GET', f'/session/{sid}/screenshot')['value']
    raw = base64.b64decode(data)
    path = os.path.join(OUT, name)
    with open(path, 'wb') as f:
        f.write(raw)
    return path, len(raw)

results = []
def check(label, cond, extra=''):
    results.append((label, bool(cond), extra))
    print(('PASS' if cond else 'FAIL'), label, extra)

try:
    rect(1280, 800)
    nav(SITE)
    wait_ready()
    time.sleep(0.4)

    base = ex('return {cards: document.querySelectorAll(".card").length, hasControls: !!document.querySelector(".controls"), title: document.title};')
    check('initial 17 cards', base['cards'] == 17, str(base['cards']))
    check('controls present', base['hasControls'])
    check('title updated', 'Black Friday' in base['title'], base['title'])

    ex('var e=document.querySelector("#search"); e.value="Sony"; e.dispatchEvent(new Event("input",{bubbles:true}));')
    s = ex('return {n:document.querySelectorAll(".card").length, t:(document.querySelector(".card .title")||{}).textContent||"", val:document.querySelector("#search").value};')
    check('search Sony -> 1', s['n'] == 1, str(s['n']))
    check('search result is Sony', 'Sony' in s['t'], s['t'])
    check('search keeps typed text', s['val'] == 'Sony', s['val'])

    nav(SITE + '#/deal/12'); wait_ready(); time.sleep(0.3)
    nav(SITE + '#/'); wait_ready(); time.sleep(0.3)
    after = ex('return {val:document.querySelector("#search").value, n:document.querySelectorAll(".card").length};')
    check('search text survives detail round-trip', after['val'] == 'Sony', after['val'])
    check('grid filtered to 1 after return', after['n'] == 1, str(after['n']))

    ex('var e=document.querySelector("#search"); e.value=""; e.dispatchEvent(new Event("input",{bubbles:true}));')

    ex('var e=document.querySelector("#category"); e.value="TVs"; e.dispatchEvent(new Event("change",{bubbles:true}));')
    c = ex('return {n:document.querySelectorAll(".card").length, cats:[...document.querySelectorAll(".card .title")].map(x=>x.textContent)};')
    check('category TVs -> 3', c['n'] == 3, str(c['n']))
    check('all TVs are TV titles', all(('TV' in t or 'OLED' in t) for t in c['cats']), str(c['cats']))
    ex('var e=document.querySelector("#category"); e.value=""; e.dispatchEvent(new Event("change",{bubbles:true}));')

    ex('var e=document.querySelector("#retailer"); e.value="Best Buy"; e.dispatchEvent(new Event("change",{bubbles:true}));')
    r = ex('return {n:document.querySelectorAll(".card").length, rets:[...document.querySelectorAll(".card .retailer")].map(x=>x.textContent)};')
    check('retailer Best Buy -> 2', r['n'] == 2, str(r['n']))
    check('all Best Buy', all(x=='Best Buy' for x in r['rets']), str(r['rets']))
    ex('var e=document.querySelector("#retailer"); e.value=""; e.dispatchEvent(new Event("change",{bubbles:true}));')

    ex('var e=document.querySelector("#minDiscount"); e.value="50"; e.dispatchEvent(new Event("change",{bubbles:true}));')
    m = ex('return {n:document.querySelectorAll(".card").length, ds:[...document.querySelectorAll(".card .discount")].map(x=>parseFloat(x.textContent))};')
    check('min discount 50 -> 5', m['n'] == 5, str(m['n']))
    check('all discounts >= 50', all(d >= 50 for d in m['ds']), str(m['ds']))
    ex('var e=document.querySelector("#minDiscount"); e.value=""; e.dispatchEvent(new Event("change",{bubbles:true}));')

    ex('var e=document.querySelector("#sort"); e.value="priceLow"; e.dispatchEvent(new Event("change",{bubbles:true}));')
    sl = ex('return {first:parseFloat(document.querySelector(".card .sale").textContent.replace(/[^0-9.]/g,""))};')
    check('sort priceLow first is 28', sl['first'] == 28, str(sl['first']))
    ex('var e=document.querySelector("#sort"); e.value="priceHigh"; e.dispatchEvent(new Event("change",{bubbles:true}));')
    sh = ex('return {first:parseFloat(document.querySelector(".card .sale").textContent.replace(/[^0-9.]/g,""))};')
    check('sort priceHigh first is 1599', sh['first'] == 1599, str(sh['first']))
    ex('var e=document.querySelector("#sort"); e.value="discount"; e.dispatchEvent(new Event("change",{bubbles:true}));')

    ex('var e=document.querySelector("#search"); e.value="zzzznope"; e.dispatchEvent(new Event("input",{bubbles:true}));')
    nr = ex('return {nr:!!document.querySelector(".no-results"), n:document.querySelectorAll(".card").length};')
    check('no-results shown', nr['nr'] and nr['n'] == 0, str(nr))
    ex('var e=document.querySelector("#search"); e.value=""; e.dispatchEvent(new Event("input",{bubbles:true}));')

    ex('var a=document.querySelector("#category"); a.value="TVs"; a.dispatchEvent(new Event("change",{bubbles:true}));'
       'var b=document.querySelector("#retailer"); b.value="Best Buy"; b.dispatchEvent(new Event("change",{bubbles:true}));')
    j = ex('return document.querySelectorAll(".card").length;')
    check('joint TVs+BestBuy -> 2', j == 2, str(j))
    ex('var a=document.querySelector("#category"); a.value=""; a.dispatchEvent(new Event("change",{bubbles:true}));'
       'var b=document.querySelector("#retailer"); b.value=""; b.dispatchEvent(new Event("change",{bubbles:true}));')

    nav(SITE + '#/deal/12'); wait_ready(); time.sleep(0.3)
    d = ex('return {hidden:document.querySelector(".detail").hidden, title:(document.querySelector(".detail .title")||{}).textContent||"", ev:(document.querySelector(".detail .evidence")||{}).textContent||"", src:(document.querySelector(".detail .source-link")||{}).href||"", store:(document.querySelector(".detail .store-btn")||{}).href||"", back:!!document.querySelector(".detail .back")};')
    check('detail visible', not d['hidden'])
    check('detail title Sony', 'Sony' in d['title'], d['title'])
    check('detail evidence present', len(d['ev']) > 20, str(len(d['ev'])))
    check('detail source link cnet', 'cnet.com' in d['src'], d['src'])
    check('detail store link amazon', 'amazon.com' in d['store'], d['store'])
    check('detail back link', d['back'])

    os.makedirs(OUT, exist_ok=True)
    # Full reloads (unique query) force a fresh paint per shot; hash drives the view.
    rect(1280, 800); nav(SITE + '?shot=1#/'); wait_ready()
    ex('void document.body.offsetHeight;'); time.sleep(0.8)
    ex('window.scrollTo(0,0);'); time.sleep(0.5)
    p1 = shot('1-board.png')
    nav(SITE + '?shot=2#/'); wait_ready(); time.sleep(0.4)
    ex('window.scrollTo(0, 430);'); ex('void document.body.offsetHeight;'); time.sleep(0.7)
    p2 = shot('2-deals.png')
    rect(1280, 800); nav(SITE + '?shot=3#/deal/12'); wait_ready()
    dend = time.time() + 6
    while time.time() < dend and ex('return (document.querySelector(".detail")||{hidden:true}).hidden;'):
        time.sleep(0.2)
    ex('void document.querySelector(".detail").offsetHeight;'); time.sleep(0.8)
    p3 = shot('3-detail.png')
    rect(390, 844); nav(SITE + '?shot=4#/'); wait_ready()
    ex('void document.body.offsetHeight;'); time.sleep(0.8)
    ex('window.scrollTo(0,0);'); time.sleep(0.5)
    p4 = shot('4-mobile.png')

    print('shots', [os.path.basename(p[0]) + ':' + str(p[1]) for p in (p1, p2, p3, p4)])

finally:
    try:
        wd('DELETE', f'/session/{sid}')
    except Exception as e:
        print('session close warn', e)

fails = [r for r in results if not r[1]]
print('\n==== %d checks, %d failed ====' % (len(results), len(fails)))
for f in fails:
    print('FAILED:', f[0], f[2])
sys.exit(1 if fails else 0)
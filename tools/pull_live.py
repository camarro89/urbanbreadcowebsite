import re, os, urllib.request, urllib.parse
BASE = "https://www.urbanbreadco.com/"
UA = {"User-Agent": "Mozilla/5.0 (UBC live sync)"}
def get(path):
    req = urllib.request.Request(urllib.parse.urljoin(BASE, path), headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()
sm = get("sitemap.xml").decode("utf-8", "ignore")
pages = set(["", "404", "sitemap", "faq", "privacy", "terms", "tips", "holiday", "event-packages", "atlas"])
for loc in re.findall(r"<loc>([^<]+)</loc>", sm):
    p = urllib.parse.urlparse(loc).path.strip("/")
    if "." not in p: pages.add(p)
assets = set(["robots.txt", "sitemap.xml", "manifest.json", "favicon.svg", "llms.txt"])
done = []
for p in sorted(pages):
    name = (p or "index") + ".html"
    try:
        b = get("/" + p)
    except Exception as e:
        print("skip", p, e); continue
    open(name, "wb").write(b); done.append(name)
    html = b.decode("utf-8", "ignore")
    for ref in re.findall(r'(?:src|href)=["\']([^"\'#]+)["\']', html):
        u = urllib.parse.urlparse(urllib.parse.urljoin(BASE, ref))
        if u.netloc.replace("www.", "") != "urbanbreadco.com": continue
        path = u.path.lstrip("/")
        if re.search(r"\.(js|css|json|svg|txt|xml)$", path): assets.add(path)
if os.environ.get("WITH_IMG"):
    for f in ["atlas.html"]:
        for ref in set(re.findall(r'["\'(]((?:img|images)/[^"\'()\s]+\.(?:jpg|jpeg|png|webp|svg))', open(f, encoding="utf-8", errors="ignore").read())):
            assets.add(ref)
for a in sorted(assets):
    try:
        b = get("/" + a)
    except Exception as e:
        print("skip", a, e); continue
    os.makedirs(os.path.dirname(a) or ".", exist_ok=True)
    open(a, "wb").write(b); done.append(a)
print("\n".join(done))

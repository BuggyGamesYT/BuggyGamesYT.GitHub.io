"""Swap the newest YouTube upload into the Latest upload section of index.html."""
import re, os, sys, json, html, urllib.request, xml.etree.ElementTree as ET
from datetime import datetime

FEED = "https://www.youtube.com/feeds/videos.xml?channel_id=UCbQEjz-XWsJdWfzIdTqOc5Q"
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
import time
req = urllib.request.Request(FEED, headers={"User-Agent": "Mozilla/5.0"})
root = None
for attempt in range(5):
    try:
        root = ET.fromstring(urllib.request.urlopen(req, timeout=30).read())
        break
    except Exception as e:
        print(f"Feed attempt {attempt + 1} failed:", e)
        time.sleep(15 * (attempt + 1))
if root is None:
    # YouTube's feed 404s now and then; skip this run quietly instead of failing (stats still commit).
    print("Could not read feed; skipping the latest upload this run."); sys.exit(0)
entry = root.find("a:entry", NS)
if entry is None:
    print("Feed had no videos; skipping."); sys.exit(0)
vid = entry.find("yt:videoId", NS).text
title = entry.find("a:title", NS).text.strip()
date = datetime.fromisoformat(entry.find("a:published", NS).text).strftime("%b %-d, %Y")
t = html.escape(title, quote=True)
print("Latest:", vid, title, date)

path = "index.html"
page = open(path, encoding="utf-8").read()
if os.environ.get("FORCE") != "true" and f'watch?v={vid}"' in page.split('id="latest"', 1)[-1].split("</section>", 1)[0]:
    print("Already showing the newest video."); sys.exit(0)

def written_copy(title):
    """Use the headline and joke the workflow's writer step produced; None if unavailable."""
    resp = os.environ.get("COPY_RESPONSE", "")
    try:
        out = json.loads(resp[resp.find("{"):resp.rfind("}") + 1])
        h, j = out["headline"].strip(), out["joke"].strip()
        if h and j and len(h) <= 90 and len(j) <= 90:
            return h, j
    except Exception:
        if os.environ.get("FORCE") == "true":
            open("copy-debug.log", "w").write("Writer step reply: " + resp[:400])
    return None

copy = written_copy(title)
headline, joke = (html.escape(copy[0]), " " + html.escape(copy[1])) if copy else ("Fresh out of the void.", "")
print("Headline:", headline, "| Joke:", joke)

block = f'''<section class="section" id="latest" data-nav="Latest">
          <div class="head">
            <p class="head__eyebrow">Latest upload</p>
            <h2>{headline}</h2>
          </div>
          <div class="pair">
            <figure class="band">
              <div class="band__thumb"><img src="https://i.ytimg.com/vi/{vid}/hqdefault.jpg" alt="{t}" /></div>
              <figcaption>{t}</figcaption>
            </figure>
            <aside class="callout" aria-label="Latest upload">
              <p class="callout__head"><span class="chip chip--solid">New</span> {date}</p>
              <p class="callout__lead">
                <strong>{t}</strong>{joke}
              </p>
              <a class="btn x-rgb" href="https://www.youtube.com/watch?v={vid}" target="_blank" rel="noopener">Watch now</a>
            </aside>
          </div>
        </section>'''
new, n = re.subn(r'<section class="section" id="latest".*?</section>', lambda m: block, page, count=1, flags=re.S)
if n != 1:
    print("Latest section not found."); sys.exit(1)
open(path, "w", encoding="utf-8").write(new)
print("index.html updated.")

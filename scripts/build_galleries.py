#!/usr/bin/env python3
"""Pre-render the /memes and /photos grids (plain <a><img> tiles + JSON-LD) so search engines see them without JS."""
import json, os, re, html

BASE = "https://buggygamesyt.github.io/"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COLLS = {"memes": "Memes", "photos": "Photos"}

def load(coll):
    try:
        d = json.load(open(os.path.join(ROOT, coll, coll + ".json"), encoding="utf-8"))
    except Exception:
        d = {}
    if isinstance(d, list):
        d = {"items": d}
    return d.get("sections") or [], d.get("items") or []

def tile(m):
    e = html.escape
    img = m.get("poster") or m["src"]
    size = f' width="{int(m["w"])}" height="{int(m["h"])}"' if m.get("w") and m.get("h") else ""
    badge = '<span class="gl-badge">▶</span>' if m.get("type") == "video" else ""
    return (f'<a class="gl-tile" href="{e(m["src"])}" data-id="{e(m["id"])}"><img src="{e(img)}" alt="{e(m["title"])}"'
            f' loading="lazy"{size}>{badge}</a>')

def ld(coll, title, items):
    page = BASE + coll + "/"
    parts = []
    for m in items:
        common = {"name": m["title"], "url": page + "#" + m["id"], "creator": {"@type": "Person", "name": "Buggy Games YT"},
                  "creditText": "Buggy Games YT", "copyrightNotice": "Buggy Games YT"}
        if m.get("caption"):
            common["description"] = m["caption"]
        if m.get("type") == "video":
            v = {"@type": "VideoObject", **common, "contentUrl": page + m["src"],
                 "thumbnailUrl": page + (m.get("poster") or m["src"]), "uploadDate": m.get("created", "")[:10] or None,
                 "description": m.get("caption") or m["title"]}
            if m.get("duration"):
                s = int(round(m["duration"]))
                v["duration"] = f"PT{s // 60}M{s % 60}S"
            parts.append({k: x for k, x in v.items() if x})
        else:
            parts.append({"@type": "ImageObject", **common, "contentUrl": page + m["src"]})
    obj = {"@context": "https://schema.org", "@type": "CollectionPage", "name": title + " · Buggy Games YT", "url": page, "hasPart": parts}
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False).replace("</", "<\\/") + "</script>"

for coll, title in COLLS.items():
    path = os.path.join(ROOT, coll, "index.html")
    if not os.path.exists(path):
        continue
    secs, items = load(coll)
    out = []
    if not items:
        out.append('<p class="gl-empty">Nothing here yet. Check back soon.</p>')
    elif secs:
        ids = {s["id"] for s in secs}
        groups = [(s["name"], [m for m in items if m.get("section") == s["id"]]) for s in secs]
        groups.append(("More", [m for m in items if m.get("section") not in ids]))
        for name, its in groups:
            if its:
                out.append(f'<section class="gl-sec"><h2>{html.escape(name)}</h2><div class="gl-grid">' + "".join(map(tile, its)) + "</div></section>")
    else:
        out.append('<div class="gl-grid">' + "".join(map(tile, items)) + "</div>")
    src = open(path, encoding="utf-8").read()
    src = re.sub(r"<!--GALLERY:START-->.*?<!--GALLERY:END-->", lambda _: "<!--GALLERY:START-->" + "".join(out) + "<!--GALLERY:END-->", src, flags=re.S)
    src = re.sub(r"<!--GALLERY-LD:START-->.*?<!--GALLERY-LD:END-->", lambda _: "<!--GALLERY-LD:START-->" + (ld(coll, title, items) if items else "") + "<!--GALLERY-LD:END-->", src, flags=re.S)
    open(path, "w", encoding="utf-8").write(src)
    print(f"{coll}: {len(items)} items, {len(secs)} sections")

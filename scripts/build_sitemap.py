#!/usr/bin/env python3
"""Build sitemap.xml (pages + images, including review photos) for buggygamesyt.github.io."""
import json, os, re, subprocess, html
from datetime import datetime, timezone

BASE = "https://buggygamesyt.github.io/"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = {"admin", "secondhand3d/test"}

def lastmod(path):
    try:
        out = subprocess.run(["git", "log", "-1", "--format=%cI", "--", path], cwd=ROOT, capture_output=True, text=True).stdout.strip()
        return out[:10] if out else None
    except Exception:
        return None

def page_url(rel):
    d = os.path.dirname(rel)
    return BASE + (d + "/" if d else "")

def page_images(rel):
    try:
        src = open(os.path.join(ROOT, rel), encoding="utf-8").read()
    except Exception:
        return []
    imgs = []
    for m in re.finditer(r'<img\b[^>]*>', src, re.I):
        tag = m.group(0)
        s = re.search(r'src="([^"]+)"', tag)
        if not s or s.group(1).startswith(("data:", "http")):
            continue
        a = re.search(r'alt="([^"]*)"', tag)
        url = BASE + os.path.normpath(os.path.join(os.path.dirname(rel), s.group(1))).lstrip("./")
        imgs.append((url, html.unescape(a.group(1)) if a else ""))
    return imgs

entries = []
for dirpath, dirs, files in os.walk(ROOT):
    dirs[:] = [d for d in dirs if not d.startswith(".") and d not in ("node_modules", "scripts")]
    if "index.html" in files:
        rel = os.path.relpath(os.path.join(dirpath, "index.html"), ROOT)
        d = os.path.dirname(rel)
        if any(d == s or d.startswith(s + "/") for s in SKIP):
            continue
        entries.append({"loc": page_url(rel), "lastmod": lastmod(rel), "images": page_images(rel)})

# Review photos live in reviews.json (rendered by JS), so add them explicitly.
try:
    reviews = json.load(open(os.path.join(ROOT, "reviews", "reviews.json"), encoding="utf-8"))
except Exception:
    reviews = []
for e in entries:
    if e["loc"] == BASE + "reviews/":
        for r in reviews:
            e["images"].append((BASE + "reviews/" + r["image"], r.get("alt") or r.get("title", ""), r.get("title", "")))
        if reviews:
            e["lastmod"] = max([e["lastmod"] or ""] + [(r.get("updated") or "")[:10] for r in reviews]) or e["lastmod"]

# Gallery images and videos (/memes, /photos) live in <coll>.json, so add them explicitly.
for coll in ("memes", "photos"):
    try:
        d = json.load(open(os.path.join(ROOT, coll, coll + ".json"), encoding="utf-8"))
    except Exception:
        continue
    items = d if isinstance(d, list) else d.get("items") or []
    for e in entries:
        if e["loc"] != BASE + coll + "/":
            continue
        e.setdefault("videos", [])
        for m in items:
            page = BASE + coll + "/"
            if m.get("type") == "video":
                e["videos"].append(m)
                if m.get("poster"):
                    e["images"].append((page + m["poster"], m.get("title", "")))
            else:
                e["images"].append((page + m["src"], m.get("title", "")))
        dates = [(m.get("updated") or "")[:10] for m in items]
        if dates:
            e["lastmod"] = max([e["lastmod"] or ""] + dates) or e["lastmod"]

entries.sort(key=lambda e: (e["loc"] != BASE, e["loc"]))
x = ['<?xml version="1.0" encoding="UTF-8"?>',
     '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">']
for e in entries:
    x.append("  <url>")
    x.append(f"    <loc>{html.escape(e['loc'])}</loc>")
    if e["lastmod"]:
        x.append(f"    <lastmod>{e['lastmod']}</lastmod>")
    seen = set()
    for img in e["images"]:
        if img[0] in seen:
            continue
        seen.add(img[0])
        x.append("    <image:image>")
        x.append(f"      <image:loc>{html.escape(img[0])}</image:loc>")
        x.append("    </image:image>")
    for m in e.get("videos", []):
        page = e["loc"]
        x.append("    <video:video>")
        x.append(f"      <video:thumbnail_loc>{html.escape(page + (m.get('poster') or m['src']))}</video:thumbnail_loc>")
        x.append(f"      <video:title>{html.escape(m.get('title', '')[:100])}</video:title>")
        x.append(f"      <video:description>{html.escape((m.get('caption') or m.get('title', ''))[:2048])}</video:description>")
        x.append(f"      <video:content_loc>{html.escape(page + m['src'])}</video:content_loc>")
        if m.get("duration"):
            x.append(f"      <video:duration>{max(1, int(round(m['duration'])))}</video:duration>")
        if m.get("created"):
            x.append(f"      <video:publication_date>{m['created'][:19]}+00:00</video:publication_date>")
        x.append("    </video:video>")
    x.append("  </url>")
x.append("</urlset>")
open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8").write("\n".join(x) + "\n")
print(f"sitemap.xml: {len(entries)} pages, {sum(len(e['images']) for e in entries)} images")

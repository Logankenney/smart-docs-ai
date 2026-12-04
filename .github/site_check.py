"""Site guardrails, run on every pull request and push to main by .github/workflows/site-check.yml.

Fails when the page could ship one of the problems fixed on 2026-12-04: a claim the product can't stand behind, an
"LLC" before the company is filed, mail to a domain not owned, a third-party request, inline code the
Content-Security-Policy would block, a broken in-page link or a missing local file. Run locally: python3 .github/site_check.py
"""
import json, pathlib, re, sys

html = pathlib.Path("index.html").read_text(encoding="utf-8")
text = re.sub(r"<script.*?</script>|<[^>]+>", " ", html, flags=re.S)
OWNED_MAIL = {"mentisveritas.com"}   # add smartdocs.io here once the domain is bought
BANNED = ["real electronic signature", "documents never train anything", "meets ISO", "Part 11 compliant",
          "certified", "guarantee"]
bad = []

bad += [f'claim not allowed on the site: "{b}"' for b in BANNED if b.lower() in text.lower()]
if re.search(r"\bLLC\b", text):
    bad.append('visible "LLC" before the company is filed')
bad += [f"mail to a domain not owned: {d}" for d in re.findall(r'mailto:[^@"]+@([^?"]+)', html) if d not in OWNED_MAIL]
if 'http-equiv="Content-Security-Policy"' not in html:
    bad.append("Content-Security-Policy meta tag missing")
if re.search(r"<style|\sstyle=", html):
    bad.append("inline style (move it to site.css; the CSP blocks it)")
bad += ["inline script (move it to site.js; the CSP blocks it)"
        for m in re.finditer(r"<script([^>]*)>(.*?)</script>", html, flags=re.S)
        if m.group(2).strip() and "application/ld+json" not in m.group(1)]
for m in re.finditer(r'<script type="application/ld\+json">(.*?)</script>', html, flags=re.S):
    try:
        json.loads(m.group(1))
    except ValueError as e:
        bad.append(f"JSON-LD does not parse: {e}")
for m in re.finditer(r"<(script|link|img)\b([^>]*)>", html):
    url = re.search(r'\b(?:src|href)="([^"]+)"', m.group(2))
    if not url or 'rel="canonical"' in m.group(2):
        continue
    if re.match(r"https?://", url.group(1)):
        bad.append(f"third-party {m.group(1)}: {url.group(1)}")
    elif not pathlib.Path(url.group(1)).is_file():
        bad.append(f"missing local file: {url.group(1)}")
ids = set(re.findall(r'\bid="([^"]+)"', html))
bad += [f"in-page link to a missing id: #{h}" for h in set(re.findall(r'href="#([^"]+)"', html)) if h not in ids]

print("\n".join(bad) if bad else "Site checks pass.")
sys.exit(1 if bad else 0)

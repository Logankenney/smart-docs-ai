# smart-docs-ai

Smart Docs Ai — website
Static single-page site for Smart Docs Ai, served by GitHub Pages from `main` via `.github/workflows/pages.yml`.

- Third brand under common ownership with Mentis Veritas and Noodle Mind Ai; mirrors the Noodle repository setup.
- No custom domain yet. Add a `CNAME` file when the domain is bought, and add the domain to `OWNED_MAIL` in `.github/site_check.py` before any address on it goes on the page.
- Layout: `index.html` (markup only), `site.css`, `site.js`, `fonts/` (self-hosted, OFL). No inline code and no third-party requests, so the page carries a strict Content-Security-Policy; `.github/site_check.py` (workflow `site-check.yml`) fails a pull request that breaks that, adds a claim the product can't stand behind, shows "LLC" before filing, or mails a domain not owned.
- Workflow actions are pinned to commit SHAs (the tag is in the comment beside each).
- Brand name: Smart Docs Ai (capital A, lowercase i; always three words).
- Doxie, the Smart Docs Ai visual agent, comes from Jarvis: Jarvis Mee Agents is the control copy. `mee/doxie.js` and `mee/SOURCE.json` are published from Jarvis by `tools/mee_publish.py` (Jarvis PROCEDURES P89 item 12). Do not edit anything in `mee/` here; `.github/workflows/mee-check.yml` fails if the copy no longer matches what Jarvis published.

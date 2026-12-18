# Blog posts (Macaw by Stories)

One file per post: `content/blog/<slug>.json`. Commit it to `main` and the `deploy` workflow builds the site and
publishes it (Hostinger serves the `hostinger` branch). No other file needs changing: the post page, the /media list,
the sitemap and structured data all pick it up (the build also writes a plain HTML copy of each post so search
engines read it without JavaScript).

Copy an existing post and change:

- `slug` — must equal the file name (without `.json`); becomes `/media/blog/<slug>/`.
- `title`, `heroTitle` (short hero words), `description` (search snippet, ~155 characters).
- `datePublished` — `YYYY-MM-DD`. Newest posts show first.
- `image` (a file under `public/`, e.g. `/food/10.webp`) and `imageAlt`.
- `keywords` — a list of phrases.
- `sections` — each `{ "heading": "…", "paragraphs": ["…"], "list": ["…"] }` (`list` optional).
  A section may also have `"buttons": [{ "label": "Book a table", "url": "https://…" }]` (https only), shown side by side under its text.
  Bare web addresses in the text become links.

Optional: `category` (`food`, `cocktails`, `events`, `lifestyle`; default `lifestyle`) and `author`.

Facts that can change are written as placeholders, filled in from `content/blog/_facts.json` at build time:
`{{blrPhone}}`, `{{blrAddress}}`, `{{chnPhone}}`, `{{chnAddress}}`.
A typo in a placeholder, a missing field or a slug/file mismatch fails the build, so a broken post never goes live.

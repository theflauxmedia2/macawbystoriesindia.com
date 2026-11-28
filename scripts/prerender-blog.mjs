// Runs after `vite build` (postbuild). For every content/blog/<slug>.json post (D-27 in flaux-surface):
//  1. checks it (a bad post fails the build, so nothing broken goes live),
//  2. writes dist/media/blog/<slug>/index.html — the app shell with the post's title, description, canonical,
//     BlogPosting JSON-LD and full text inside #root, so search engines read it without running JavaScript
//     (the React app replaces it on load); .htaccess serves existing folders before the SPA fallback,
//  3. adds the post URLs to dist/sitemap.xml.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const SITE = "https://macawbystoriesindia.com";
const DIR = "content/blog";
const DIST = "dist";
const facts = JSON.parse(readFileSync(path.join(DIR, "_facts.json"), "utf8"));
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const isText = (v) => typeof v === "string" && v.trim() !== "";

function fill(text, file) {
  return text.replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (name.startsWith("_") || !(name in facts)) throw new Error(`${file}: unknown placeholder {{${name}}}`);
    return facts[name];
  });
}

function load(file) {
  const p = JSON.parse(readFileSync(path.join(DIR, file), "utf8"));
  for (const key of ["slug", "title", "description", "datePublished", "image", "imageAlt"]) {
    if (!isText(p[key])) throw new Error(`${file}: "${key}" is missing or empty`);
  }
  if (`${p.slug}.json` !== file) throw new Error(`${file}: slug must match the file name`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.datePublished)) throw new Error(`${file}: datePublished must be YYYY-MM-DD`);
  if (!Array.isArray(p.keywords) || !Array.isArray(p.sections) || !p.sections.length) throw new Error(`${file}: needs keywords[] and sections[]`);
  for (const s of p.sections) if (!isText(s.heading) || !Array.isArray(s.paragraphs)) throw new Error(`${file}: every section needs a heading and paragraphs[]`);
  return {
    ...p,
    title: fill(p.title, file),
    description: fill(p.description, file),
    sections: p.sections.map((s) => ({ heading: fill(s.heading, file), paragraphs: s.paragraphs.map((t) => fill(t, file)), list: s.list?.map((t) => fill(t, file)) })),
  };
}

const posts = existsSync(DIR) ? readdirSync(DIR).filter((f) => f.endsWith(".json") && !f.startsWith("_")).map(load) : [];
const shell = readFileSync(path.join(DIST, "index.html"), "utf8");
if (!shell.includes('<div id="root"></div>')) throw new Error("dist/index.html: #root not found");

for (const p of posts) {
  const url = `${SITE}/media/blog/${p.slug}/`;
  const ld = { "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, description: p.description,
    datePublished: p.datePublished, image: `${SITE}${p.image}`, mainEntityOfPage: url, keywords: p.keywords.join(", "),
    author: { "@type": "Organization", name: p.author || "Macaw by Stories" }, publisher: { "@type": "Organization", name: "Macaw by Stories" } };
  const body = `<article><h1>${esc(p.title)}</h1><p><time datetime="${p.datePublished}">${p.datePublished}</time></p>` +
    `<img src="${esc(p.image)}" alt="${esc(p.imageAlt)}">` +
    p.sections.map((s) => `<h2>${esc(s.heading)}</h2>` + s.paragraphs.map((t) => `<p>${esc(t)}</p>`).join("") +
      (s.list ? `<ul>${s.list.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : "")).join("") + `</article>`;
  const html = shell
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(p.title)} | Macaw by Stories</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(p.description)}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}" />`)
    .replace("</head>", `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script></head>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  mkdirSync(path.join(DIST, "media", "blog", p.slug), { recursive: true });
  writeFileSync(path.join(DIST, "media", "blog", p.slug, "index.html"), html);
}

if (posts.length) {
  const sm = path.join(DIST, "sitemap.xml");
  const xml = readFileSync(sm, "utf8");
  const urls = posts.map((p) => `  <url>\n    <loc>${SITE}/media/blog/${p.slug}/</loc>\n    <lastmod>${p.datePublished}</lastmod>\n    <changefreq>yearly</changefreq>\n    <priority>0.6</priority>\n  </url>\n`).join("");
  writeFileSync(sm, xml.replace("</urlset>", `${urls}</urlset>`));
}
console.log(`prerender-blog: ${posts.length} post(s) written`);

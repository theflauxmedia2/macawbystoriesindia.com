// Runs after `vite build` (postbuild). Plain-HTML copies so search engines read title, description, canonical,
// structured data and main text without running JavaScript (the React app replaces #root on load); .htaccess
// serves existing folders before the SPA fallback (D-27/D-28 in flaux-surface).
//   dist/locations/<city>/index.html               city pages (src/data/outlets.json)
//   dist/locations/<city>/blog/<slug>/index.html   city posts ("outlet" field)
//   dist/media/blog/<slug>/index.html              other JSON posts (the 6 hand-written posts stay SPA-only)
// A bad city entry or post fails the build, so nothing broken goes live.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { SITE, formatDate, outletJsonLd, outletUrl } from "../src/lib/outletCore.js";

const DIR = "content/blog";
const DIST = "dist";
// Bump when a city page's content really changes; a fresh date on every build makes lastmod meaningless to crawlers.
const CITY_PAGES_UPDATED = "2026-11-29";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const isText = (v) => typeof v === "string" && v.trim() !== "";
const ld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;

const { _note, ...outlets } = JSON.parse(readFileSync("src/data/outlets.json", "utf8"));
for (const [key, o] of Object.entries(outlets)) {
  for (const f of ["slug", "name", "area", "headline", "lede", "seoTitle", "seoDescription", "booking", "maps"]) {
    if (!isText(o[f])) throw new Error(`outlets.json ${key}: "${f}" is missing or empty`);
  }
  if (o.slug !== key) throw new Error(`outlets.json ${key}: slug must equal its key`);
  if (!o.phone?.tel || !o.geo?.lat || !o.hours?.length || !o.faqs?.length) throw new Error(`outlets.json ${key}: phone, geo, hours and faqs are required`);
  for (const img of [o.hero, ...o.gallery]) if (!existsSync(path.join("public", img.src))) throw new Error(`outlets.json ${key}: image ${img.src} not found in public/`);
}

const facts = JSON.parse(readFileSync(path.join(DIR, "_facts.json"), "utf8"));
const fill = (text, file) => text.replace(/\{\{(\w+)\}\}/g, (_, name) => {
  if (name.startsWith("_") || !(name in facts)) throw new Error(`${file}: unknown placeholder {{${name}}}`);
  return facts[name];
});

// D-55: bare web addresses become links, and a section may carry buttons (https only). Same rules as BlogBits.tsx.
const linked = (t) => t.split(/(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]'])/).map((s, i) => (i % 2 ? `<a href="${esc(s)}">${esc(s)}</a>` : esc(s))).join("");
const buttons = (list = []) => list.filter((b) => b.url?.startsWith("https://")).map((b) => `<p><a href="${esc(b.url)}">${esc(b.label)}</a></p>`).join("");

function load(file) {
  const p = JSON.parse(readFileSync(path.join(DIR, file), "utf8"));
  for (const key of ["slug", "title", "description", "datePublished", "image", "imageAlt"]) if (!isText(p[key])) throw new Error(`${file}: "${key}" is missing or empty`);
  if (`${p.slug}.json` !== file) throw new Error(`${file}: slug must match the file name`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.datePublished)) throw new Error(`${file}: datePublished must be YYYY-MM-DD`);
  if (p.outlet != null && !outlets[p.outlet]) throw new Error(`${file}: unknown outlet "${p.outlet}" (known: ${Object.keys(outlets).join(", ")})`);
  if (!Array.isArray(p.keywords) || !Array.isArray(p.sections) || !p.sections.length) throw new Error(`${file}: needs keywords[] and sections[]`);
  // heading is optional: the 2024 posts (moved from BlogDetail.tsx, 7 Dec) open and close with text under no heading.
  for (const s of p.sections) if ((s.heading != null && !isText(s.heading)) || !Array.isArray(s.paragraphs)) throw new Error(`${file}: every section needs paragraphs[] (and a heading, if any, with text)`);
  return { ...p, title: fill(p.title, file), description: fill(p.description, file),
    sections: p.sections.map((s) => ({ heading: s.heading == null ? undefined : fill(s.heading, file), paragraphs: s.paragraphs.map((t) => fill(t, file)), list: s.list?.map((t) => fill(t, file)), buttons: s.buttons })) };
}
const posts = existsSync(DIR) ? readdirSync(DIR).filter((f) => f.endsWith(".json") && !f.startsWith("_")).map(load) : [];
const postPath = (p) => (p.outlet ? `/locations/${p.outlet}/blog/${p.slug}/` : `/media/blog/${p.slug}/`);

const shell = readFileSync(path.join(DIST, "index.html"), "utf8");
if (!shell.includes('<div id="root"></div>')) throw new Error("dist/index.html: #root not found");

function page(urlPath, { title, description, image, jsonLd, body }) {
  const url = `${SITE}${urlPath}`;
  let html = shell;
  const set = (re, tag) => { if (!re.test(html)) throw new Error(`shell is missing ${re}`); html = html.replace(re, tag); };
  set(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  set(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(description)}" />`);
  set(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}" />`);
  set(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${url}" />`);
  set(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${esc(title)}" />`);
  set(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${esc(description)}" />`);
  if (image) set(/<meta property="og:image" content="[^"]*"\s*\/?>/, `<meta property="og:image" content="${SITE}${esc(image)}" />`);
  // The shell carries the homepage's structured data; a page keeps only its own.
  html = html.replace(/<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*/g, "");
  // The copy is for crawlers without JavaScript; people (JS on) would see it flash unstyled, so hide it then.
  html = html.replace("</head>", `${[jsonLd].flat().map(ld).join("")}<script>document.documentElement.classList.add("js")</script><style>.js [data-prerender]{display:none}</style></head>`);
  html = html.replace('<div id="root"></div>', `<div id="root"><div data-prerender>${body}</div></div>`);
  const dir = path.join(DIST, ...urlPath.split("/").filter(Boolean));
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "index.html"), html);
}

for (const o of Object.values(outlets)) {
  const addr = `${o.address.street}, ${o.address.locality} ${o.address.postalCode}`;
  const own = posts.filter((p) => p.outlet === o.slug);
  const body = `<main><h1>${esc(o.name)}</h1><p>${esc(o.headline)}</p><p>${esc(o.lede)}</p>` +
    `<h2>Address</h2><p>${esc(addr)}</p><p><a href="${esc(o.maps)}">Get directions</a></p>` +
    `<h2>Open ${esc(o.hoursNote.toLowerCase())}</h2><p>${o.hours.map((h) => esc(h.display)).join(", ")}</p>` +
    `<p><a href="tel:${esc(o.phone.tel)}">Call ${esc(o.phone.display)}</a> | <a href="${esc(o.booking)}">Reserve a table</a></p>` +
    `<h2>What to expect in ${esc(o.area)}</h2>${o.particulars.map((p) => `<h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>`).join("")}` +
    `<h2>Questions about Macaw ${esc(o.area)}</h2>${o.faqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}` +
    (own.length ? `<h2>From Macaw ${esc(o.area)}</h2><ul>${own.map((p) => `<li><a href="${postPath(p)}">${esc(p.title)}</a></li>`).join("")}</ul>` : "") + `</main>`;
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
    { "@type": "ListItem", position: 2, name: "Locations", item: `${SITE}/locations` },
    { "@type": "ListItem", position: 3, name: o.area, item: outletUrl(o.slug) } ] };
  page(`/locations/${o.slug}/`, { title: o.seoTitle, description: o.seoDescription, image: o.hero.src, jsonLd: [...outletJsonLd(o), crumbs], body });
}

for (const p of posts) {
  const o = p.outlet ? outlets[p.outlet] : null;
  const url = `${SITE}${postPath(p)}`;
  const body = `<main><article><h1>${esc(p.title)}</h1><p><time datetime="${p.datePublished}">${formatDate(p.datePublished)}</time>${o ? ` | <a href="/locations/${o.slug}/">${esc(o.name)}</a>` : ""}</p>` +
    `<img src="${esc(p.image)}" alt="${esc(p.imageAlt)}">` +
    p.sections.map((s) => `${s.heading ? `<h2>${esc(s.heading)}</h2>` : ""}${s.paragraphs.map((t) => `<p>${linked(t)}</p>`).join("")}${s.list ? `<ul>${s.list.map((t) => `<li>${linked(t)}</li>`).join("")}</ul>` : ""}${buttons(s.buttons)}`).join("") + `</article></main>`;
  page(postPath(p), { title: `${p.title} | Macaw by Stories`, description: p.description, image: p.image, body, jsonLd: {
    "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, description: p.description, datePublished: p.datePublished,
    image: `${SITE}${p.image}`, mainEntityOfPage: url, keywords: p.keywords.join(", "),
    author: { "@type": "Organization", name: p.author || "Macaw by Stories" }, publisher: { "@id": `${SITE}/#organization` },
    ...(o ? { about: { "@id": `${SITE}/#restaurant-${o.slug}` } } : {}) } });
}

const sm = path.join(DIST, "sitemap.xml");
const urls = [...Object.values(outlets).map((o) => ({ loc: outletUrl(o.slug), lastmod: CITY_PAGES_UPDATED, pri: "0.9" })),
  ...posts.map((p) => ({ loc: `${SITE}${postPath(p)}`, lastmod: p.datePublished, pri: "0.6" }))]
  .map((u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${u.pri}</priority>\n  </url>\n`).join("");
writeFileSync(sm, readFileSync(sm, "utf8").replace("</urlset>", `${urls}</urlset>`));
console.log(`prerender: ${Object.keys(outlets).length} city page(s), ${posts.length} post(s)`);

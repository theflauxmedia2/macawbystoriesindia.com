// Posts from content/blog/<slug>.json (D-27 in flaux-surface), in the same shape as the hand-written BLOGS in
// pages/BlogDetail.tsx and the list in pages/Media.tsx, so both pages show them next to the older posts.
// Checks and the plain-HTML copies for search engines happen at build time in scripts/prerender-blog.mjs.
import type { ReactNode } from 'react';
import { BlogButtons, Linked } from '@/components/BlogBits';
import facts from '../../content/blog/_facts.json';

type Section = { heading?: string; paragraphs: string[]; list?: string[]; buttons?: { label: string; url: string }[] };
type PostFile = {
  slug: string; title: string; description: string; datePublished: string; image: string; imageAlt: string;
  keywords: string[]; sections: Section[]; category?: string; author?: string; outlet?: string; featured?: boolean;
};

const FACTS = facts as Record<string, string>;
const fill = (t: string) => t.replace(/\{\{(\w+)\}\}/g, (_, n: string) => FACTS[n] ?? `{{${n}}}`);

const files = import.meta.glob<PostFile>('../../content/blog/[!_]*.json', { eager: true, import: 'default' });

export const filePosts = Object.values(files)
  .sort((a, b) => b.datePublished.localeCompare(a.datePublished))
  .map((p) => {
    const words = p.sections.flatMap((s) => [...s.paragraphs, ...(s.list ?? [])]).join(' ').split(/\s+/).length;
    const content: ReactNode = (
      <div>
        {p.sections.map((s, i) => (
          <section key={i} className="mb-10 last:mb-0">
            {s.heading && <h2 className="font-cinzel text-2xl md:text-3xl font-bold leading-snug text-primary mb-4">{fill(s.heading)}</h2>}
            {s.paragraphs.map((t) => (
              <p key={t} className="text-lg text-foreground leading-relaxed mb-5"><Linked text={fill(t)} /></p>
            ))}
            {s.list && (
              <ul className="list-disc marker:text-primary pl-6 space-y-2 text-lg leading-relaxed text-foreground mb-5">
                {s.list.map((t) => <li key={t}><Linked text={fill(t)} /></li>)}
              </ul>
            )}
            <BlogButtons buttons={s.buttons} />
          </section>
        ))}
      </div>
    );
    return {
      slug: p.slug,
      title: fill(p.title),
      author: p.author || 'Macaw by Stories',
      date: p.datePublished,
      readTime: `${Math.max(1, Math.round(words / 200))} min read`,
      image: p.image,
      imageAlt: p.imageAlt,
      excerpt: fill(p.description),
      category: p.category || 'lifestyle',
      outlet: p.outlet,
      featured: p.featured === true,
      content,
      // The last section may already end with a booking button (D-55): don't show two in a row.
      endsWithBooking: p.sections.slice(-1).some((s) => s.buttons?.some((b) => b.url.includes('reservego.co'))),
    };
  });

// Outlet posts ("outlet": "bengaluru") live under the city page (D-28); others under /media/blog/.
export const postUrl = (p: { slug: string; outlet?: string }) => (p.outlet ? `/locations/${p.outlet}/blog/${p.slug}/` : `/media/blog/${p.slug}/`);
export const postsFor = (outlet: string) => filePosts.filter((p) => p.outlet === outlet);

import { createPortal } from 'react-dom';
import { Link, useParams } from 'react-router-dom';
import { Navigation } from '@/components/ui/navigation';
import { Footer } from '@/components/ui/footer';
import { PageHead } from '@/components/seo/PageHead';
import NotFound from '@/pages/NotFound';
import { outlets, outletJsonLd, outletUrl, otherOutlet, type Outlet } from '@/lib/outlets';
import { postsFor, postUrl } from '@/lib/blogFiles';
import { formatDate } from '@/lib/outletCore.js';

// One page per Macaw outlet (D-28), from src/data/outlets.json: the two pages differ by real details and their
// own photos, never by a swapped name. Site theme: deep forest background, gold accents, Cinzel headings.
// Gold buttons carry dark text (the site's own pattern); contrast checked at build time of this page.
const press = 'transition-transform duration-150 ease-out active:scale-[0.97]';

const Reserve = ({ outlet, compact = false }: { outlet: Outlet; compact?: boolean }) => (
  <a
    href={outlet.booking}
    target="_blank"
    rel="noopener noreferrer"
    className={`${press} inline-flex items-center justify-center whitespace-nowrap rounded-full bg-gradient-gold font-semibold text-charcoal hover:shadow-luxury focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${compact ? 'flex-1 px-3 py-3 text-sm' : 'px-7 py-3.5'}`}
  >
    {compact ? 'Reserve' : 'Reserve a table'}
  </a>
);

const OutletPage = () => {
  const { outlet: slug = '' } = useParams();
  const outlet = outlets[slug];
  if (!outlet) return <NotFound />;

  const other = otherOutlet(outlet.slug);
  const posts = postsFor(outlet.slug);
  const fullAddress = `${outlet.address.street}, ${outlet.address.locality} ${outlet.address.postalCode}`;

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <PageHead
        title={outlet.seoTitle}
        description={outlet.seoDescription}
        canonicalUrl={outletUrl(outlet.slug)}
        ogImage={outlet.hero.src}
        structuredData={outletJsonLd(outlet)}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Locations', path: '/locations' },
          { name: outlet.area, path: `/locations/${outlet.slug}/` },
        ]}
      />
      <Navigation />

      <main>
        {/* Hero: the city is the headline; the outlet's own photo carries its character. */}
        <section className="relative isolate flex min-h-[80svh] items-end overflow-hidden">
          <img
            src={outlet.hero.src}
            width={outlet.hero.width}
            height={outlet.hero.height}
            alt={outlet.hero.alt}
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 -z-10 h-full w-full object-cover"
          />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-background from-10% via-background/75 via-50% to-transparent" />
          <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-black/60 to-transparent" />
          {/* Soft text shadow: keeps hero text legible over bright photos (Chennai sky) without darkening the photo. */}
          <div className="container mx-auto px-6 pb-14 pt-36 [text-shadow:0_1px_14px_rgba(0,0,0,0.55)] md:pb-20">
            <h1 className="outlet-rise">
              <span className="block font-cinzel text-lg tracking-[0.2em] text-foreground/90 md:text-xl">Macaw by Stories</span>
              <span className="mt-2 block font-cinzel text-6xl font-bold leading-[0.95] text-foreground md:text-8xl">{outlet.area}</span>
            </h1>
            <p className="outlet-rise mt-6 max-w-xl font-cinzel text-2xl text-primary md:text-3xl" style={{ animationDelay: '80ms' }}>
              {outlet.headline}
            </p>
            <p className="outlet-rise mt-4 max-w-xl text-lg leading-relaxed text-foreground/90" style={{ animationDelay: '160ms' }}>
              {outlet.lede}
            </p>
            <div className="outlet-rise mt-8 hidden gap-3 md:flex" style={{ animationDelay: '240ms' }}>
              <Reserve outlet={outlet} />
              <a href={`tel:${outlet.phone.tel}`} className={`${press} inline-flex items-center rounded-full border border-primary/70 px-7 py-3.5 font-medium text-foreground hover:bg-primary/10`}>
                Call {outlet.phone.display}
              </a>
            </div>
          </div>
        </section>

        {/* Visit band */}
        {/* On the page background, not bg-card: small gold labels need 4.5:1 (4.9 here, 4.1 on card). */}
        <section aria-label={`Visit ${outlet.name}`} className="border-y border-border bg-background">
          <div className="container mx-auto grid gap-8 px-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <h2 className="text-sm font-semibold text-primary">Address</h2>
              <p className="mt-2 leading-relaxed text-foreground">{fullAddress}</p>
              <a href={outlet.maps} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-medium text-foreground underline underline-offset-4">Get directions</a>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-primary">Open {outlet.hoursNote.toLowerCase()}</h2>
              <p className="mt-2 text-xl text-foreground">{outlet.hours.map((h) => h.display).join(', ')}</p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-primary">Call</h2>
              <a href={`tel:${outlet.phone.tel}`} className="mt-2 inline-block text-xl font-medium text-foreground">{outlet.phone.display}</a>
            </div>
            <div className="flex items-start lg:justify-end">
              <Reserve outlet={outlet} />
            </div>
          </div>
        </section>

        {/* What is particular to this outlet */}
        <section className="container mx-auto grid gap-12 px-6 py-20 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <div>
            <h2 className="font-cinzel text-4xl font-bold leading-tight text-primary md:text-5xl">What to expect in {outlet.area}</h2>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-muted-foreground">
              {outlet.cuisine.slice(0, -2).join(', ')}, pizzas and pastas, with signature cocktails.{' '}
              <Link to="/media" className="font-medium text-primary underline underline-offset-4">Stories from Macaw</Link>
            </p>
          </div>
          <ul className="divide-y divide-border">
            {outlet.particulars.map((p) => (
              <li key={p.title} className="py-7 first:pt-0">
                <h3 className="font-cinzel text-2xl font-semibold text-foreground">{p.title}</h3>
                <p className="mt-2 max-w-prose text-lg leading-relaxed text-muted-foreground">{p.text}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Gallery: one large image, two beside it */}
        <section aria-label={`Photos of ${outlet.name}`} className="container mx-auto px-6 pb-20">
          <div className="grid gap-4 md:grid-cols-3 md:grid-rows-2">
            {outlet.gallery.map((g, i) => (
              <img
                key={g.src}
                src={g.src}
                width={g.width}
                height={g.height}
                alt={g.alt}
                loading="lazy"
                decoding="async"
                className={`h-full w-full rounded-2xl object-cover ${i === 0 ? 'aspect-[4/3] md:col-span-2 md:row-span-2' : 'aspect-[4/3] md:aspect-auto'}`}
              />
            ))}
          </div>
        </section>

        {/* Find us */}
        <section className="border-t border-border bg-card">
          <div className="container mx-auto grid gap-10 px-6 py-20 lg:grid-cols-2">
            <div>
              <h2 className="font-cinzel text-4xl font-bold text-primary">Find us in {outlet.area}</h2>
              <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{fullAddress}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href={outlet.maps} target="_blank" rel="noopener noreferrer" className={`${press} inline-flex items-center rounded-full border border-primary px-6 py-3 font-medium text-foreground hover:bg-primary/10`}>Get directions</a>
                <a href={`tel:${outlet.phone.tel}`} className={`${press} inline-flex items-center rounded-full border border-primary px-6 py-3 font-medium text-foreground hover:bg-primary/10`}>Call {outlet.phone.display}</a>
              </div>
            </div>
            <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-border">
              <iframe src={outlet.mapEmbed} title={`Map showing ${outlet.name}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-full w-full border-0" />
            </div>
          </div>
        </section>

        {/* FAQs: native disclosure, works without JavaScript and with the keyboard */}
        <section className="container mx-auto max-w-3xl px-6 py-20">
          <h2 className="font-cinzel text-4xl font-bold text-primary">Questions about Macaw {outlet.area}</h2>
          <div className="mt-8 divide-y divide-border border-y border-border">
            {outlet.faqs.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-medium text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
                  {f.q}
                  <span aria-hidden="true" className="text-2xl text-primary transition-transform duration-200 ease-out group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-prose leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {posts.length > 0 && (
          <section className="container mx-auto px-6 pb-20">
            <h2 className="font-cinzel text-4xl font-bold text-primary">From Macaw {outlet.area}</h2>
            <ul className="mt-8 grid gap-8 md:grid-cols-3">
              {posts.slice(0, 3).map((p) => (
                <li key={p.slug}>
                  <Link to={postUrl(p)} className="group block">
                    <img src={p.image} alt={p.imageAlt} width={600} height={400} loading="lazy" decoding="async" className="aspect-[3/2] w-full rounded-2xl object-cover" />
                    <time dateTime={p.date} className="mt-4 block text-sm text-muted-foreground">{formatDate(p.date)}</time>
                    <h3 className="mt-1 text-xl font-semibold text-foreground group-hover:underline group-hover:underline-offset-4">{p.title}</h3>
                    <p className="mt-2 text-muted-foreground">{p.excerpt}</p>
                  </Link>
                </li>
              ))}
            </ul>
            <Link to="/media#blog" className="mt-8 inline-block font-medium text-foreground underline underline-offset-4">All stories</Link>
          </section>
        )}

        {other && (
          <section className="border-t border-border">
            <div className="container mx-auto flex flex-col gap-4 px-6 py-14 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-muted-foreground">Also by Macaw</p>
                <p className="mt-1 font-cinzel text-3xl font-semibold text-foreground">Macaw {other.area}</p>
                <p className="mt-1 font-cinzel text-primary">{other.headline}</p>
              </div>
              <Link to={`/locations/${other.slug}/`} className="font-medium text-foreground underline underline-offset-4">Visit Macaw {other.area}</Link>
            </div>
          </section>
        )}
      </main>

      {/* Phones: call, directions and booking one tap away. Portalled so no transformed ancestor can pin it to the page. */}
      {createPortal(
        <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-border bg-background/95 p-3 backdrop-blur md:hidden">
          <a href={`tel:${outlet.phone.tel}`} className={`${press} flex-1 rounded-full border border-primary px-3 py-3 text-center text-sm font-medium text-foreground`}>Call</a>
          <a href={outlet.maps} target="_blank" rel="noopener noreferrer" className={`${press} flex-1 rounded-full border border-primary px-3 py-3 text-center text-sm font-medium text-foreground`}>Directions</a>
          <Reserve outlet={outlet} compact />
        </div>,
        document.body,
      )}

      <Footer />
    </div>
  );
};

export default OutletPage;

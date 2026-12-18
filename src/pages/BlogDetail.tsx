import { useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Navigation } from '@/components/ui/navigation';
import { Footer } from '@/components/ui/footer';
import { PageHead } from '@/components/seo/PageHead';
import { keywordSets } from '@/components/seo/keywordSets';
import { buildArticleSchema, buildBreadcrumbSchema } from '@/components/seo/structuredData';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, ArrowLeft } from 'lucide-react';
import { filePosts, postUrl } from '@/lib/blogFiles';
import { outlets } from '@/lib/outlets';
import { formatDate } from '@/lib/outletCore.js';

const BlogDetail = () => {
  const { slug } = useParams();

  // Every post is a file in content/blog (the 2024 hand-written ones moved there 7 Dec).
  const blog = useMemo(() => filePosts.find(b => b.slug === slug), [slug]);

  if (!blog) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <main className="pt-20 px-4">
          <div className="container mx-auto max-w-3xl">
            <p className="text-foreground">Blog not found.</p>
            <Link to="/media#blog" className="text-primary underline">All stories</Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // City posts live under their city page (D-28): canonical, crumbs and booking follow that outlet.
  const extra = blog as { outlet?: string; imageAlt?: string };
  const outlet = extra.outlet ? outlets[extra.outlet] : undefined;
  const path = postUrl({ slug: blog.slug, outlet: extra.outlet });
  const imageAlt = extra.imageAlt || blog.title;

  return (
    <div className="min-h-screen bg-background">
      <PageHead
        title={`${blog.title} | Macaw by Stories`}
        description={blog.excerpt}
        keywords={keywordSets.blog(blog.title)}
        path={path}
        ogImage={blog.image}
        ogType="article"
        structuredData={[
          buildArticleSchema({
            title: blog.title,
            description: blog.excerpt,
            path,
            image: blog.image,
            datePublished: blog.date,
            author: blog.author,
          }),
          buildBreadcrumbSchema([
            { name: 'Home', path: '/' },
            ...(outlet
              ? [{ name: 'Locations', path: '/locations' }, { name: outlet.area, path: `/locations/${outlet.slug}/` }]
              : [{ name: 'Media', path: '/media' }]),
            { name: blog.title, path },
          ]),
        ]}
      />
      <Navigation />

      <main className="pt-20">
        <article>
          <header className="px-4 pt-12 pb-10 bg-gradient-primary">
            <div className="container mx-auto max-w-3xl">
              <Link to="/media#blog" className="inline-flex items-center text-primary hover:text-primary/80 mb-6">
                <ArrowLeft className="w-4 h-4 mr-2" /> All stories
              </Link>
              <h1 className="font-cinzel text-4xl md:text-5xl font-bold leading-tight text-primary mb-5">{blog.title}</h1>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-foreground">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" aria-hidden="true" />
                  <time dateTime={blog.date}>{formatDate(blog.date)}</time>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" aria-hidden="true" />
                  <span>{blog.readTime}</span>
                </div>
                {outlet && (
                  <Link to={`/locations/${outlet.slug}/`} className="underline underline-offset-4 hover:text-primary">
                    {outlet.name}
                  </Link>
                )}
              </div>
            </div>
          </header>

          <div className="px-4">
            <div className="container mx-auto max-w-5xl">
              {/* Fixed 16:9 box: any photo shape fills it without squashing or a layout jump. */}
              <img
                src={blog.image}
                alt={imageAlt}
                width={1600}
                height={900}
                fetchPriority="high"
                decoding="async"
                className="aspect-video w-full rounded-2xl object-cover shadow-luxury"
              />
            </div>
          </div>

          <section className="py-10 px-4">
            <div className="container mx-auto max-w-3xl">
              <Card className="bg-card border-border overflow-hidden p-6 sm:p-10">
                {blog.content}
                <div className="mt-10 grid sm:grid-cols-2 gap-4">
                  <Button
                    className="bg-gradient-gold text-charcoal font-semibold hover:shadow-luxury transition-smooth"
                    onClick={() => window.location.assign(outlet ? `/locations/${outlet.slug}/` : '/locations')}
                  >
                    {outlet ? `Visit Macaw ${outlet.area} →` : 'Explore Our Locations →'}
                  </Button>
                  {!blog.endsWithBooking && (
                    <Button
                      variant="outline"
                      className="border-primary text-primary hover:bg-primary/10 transition-smooth"
                      onClick={() => window.open(outlet?.booking ?? 'https://webbook.wegsoft.com/H7G6F5E4D3C2B1A0Z9Y8', '_blank', 'noopener,noreferrer')}
                    >
                      Make a Reservation →
                    </Button>
                  )}
                </div>
              </Card>
            </div>
          </section>
        </article>
      </main>

      <Footer />
    </div>
  );
};

export default BlogDetail;

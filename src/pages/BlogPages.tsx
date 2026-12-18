import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import type { BlogPost } from '../lib/mock-data';
import { getBlogPostBySlug, getBlogPosts } from '../lib/data/studio';
import { formatDateShort } from '../lib/utils';

export function BlogIndexPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);

  useEffect(() => {
    getBlogPosts().then(setPosts);
  }, []);

  return (
    <div className="bg-[#09090B] pb-24">
      <section className="border-b border-white/[0.08] py-20">
        <div className="mx-auto max-w-[1040px] px-5 sm:px-8 space-y-4">
          <p className="font-mono text-xs text-[#818CF8]">Engineering & Craft Journal</p>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#FAFAFA] sm:text-5xl">
            Notes on deterministic video.
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-[1040px] px-5 sm:px-8 pt-12 space-y-6">
        {posts.map((post) => (
          <Link
            key={post.slug}
            to={`/blog/${post.slug}`}
            className="block rounded-xl border border-white/[0.08] bg-[#101015] p-7 hover:border-[#6366F1]/50 transition-colors space-y-3"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
              <span>{post.category}</span>
              <span aria-hidden="true">·</span>
              <span>{formatDateShort(post.published_at)}</span>
              <span aria-hidden="true">·</span>
              <span>{post.read_time}</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#FAFAFA]">{post.title}</h2>
            <p className="text-sm leading-relaxed text-[#A1A1AA] max-w-2xl">{post.excerpt}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}

export function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<BlogPost | null>(null);

  useEffect(() => {
    if (!slug) return;
    getBlogPostBySlug(slug).then((p) => setPost(p ?? null));
  }, [slug]);

  if (!post) {
    return (
      <div className="mx-auto max-w-[760px] px-5 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#FAFAFA]">Article not found</h1>
        <Link to="/blog" className="text-sm text-[#818CF8] hover:underline">
          ← Back to Journal
        </Link>
      </div>
    );
  }

  return (
    <article className="bg-[#09090B] py-16 lg:py-24">
      <div className="mx-auto max-w-[760px] px-5 sm:px-8 space-y-8">
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 text-sm text-[#A1A1AA] hover:text-[#FAFAFA]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>All Articles</span>
        </Link>

        <header className="space-y-4 border-b border-white/[0.08] pb-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
            <span>{post.category}</span>
            <span aria-hidden="true">·</span>
            <span>{formatDateShort(post.published_at)}</span>
            <span aria-hidden="true">·</span>
            <span>{post.read_time}</span>
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#FAFAFA] sm:text-5xl [text-wrap:balance]">
            {post.title}
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            By <span className="text-[#FAFAFA] font-medium">{post.author_name}</span> ·{' '}
            {post.author_role}
          </p>
        </header>

        <div className="space-y-6 text-base leading-relaxed text-[#A1A1AA]">
          {post.body.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
      </div>
    </article>
  );
}

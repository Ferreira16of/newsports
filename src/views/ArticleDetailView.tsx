import React, { useState, useEffect } from 'react';
import {
  Clock,
  Eye,
  Share2,
  Bookmark,
  ChevronLeft,
  Calendar,
  User,
  Tag,
  Check,
  MessageSquare,
  Flame,
  ArrowRight
} from 'lucide-react';
import { Article } from '../types';
import { ArticleCard } from '../components/ArticleCard';
import { useApp } from '../context/AppContext';

interface ArticleDetailViewProps {
  slug: string;
}

export const ArticleDetailView: React.FC<ArticleDetailViewProps> = ({ slug }) => {
  const [article, setArticle] = useState<Article | null>(null);
  const [relatedArticles, setRelatedArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const { navigateTo } = useApp();

  useEffect(() => {
    const fetchArticle = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/articles/${slug}`);
        if (res.ok) {
          const data = await res.json();
          setArticle(data);

          // Fetch related articles
          const relRes = await fetch(`/api/articles?category=${encodeURIComponent(data.category)}`);
          if (relRes.ok) {
            const relData: Article[] = await relRes.json();
            setRelatedArticles(relData.filter(a => a.slug !== slug).slice(0, 3));
          }
        }
      } catch (e) {
        console.warn('Error fetching article details:', e);
      } finally {
        setLoading(false);
      }
    };

    fetchArticle();
  }, [slug]);

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: article?.title,
        text: article?.subtitle,
        url: window.location.href
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
        <div className="h-6 w-32 bg-slate-800 rounded" />
        <div className="h-12 w-full bg-slate-800 rounded" />
        <div className="h-96 w-full bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="max-w-xl mx-auto text-center py-16 space-y-4 bg-slate-900 border border-slate-800 rounded-2xl p-8">
        <h2 className="font-display font-black text-2xl text-white">Matéria não encontrada</h2>
        <p className="text-xs sm:text-sm text-slate-400">
          A reportagem solicitada pode ter sido movida ou não existe mais.
        </p>
        <button
          onClick={() => navigateTo('/noticias')}
          className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs uppercase tracking-wider hover:bg-emerald-400 transition-colors"
        >
          Voltar para Notícias
        </button>
      </div>
    );
  }

  const formattedDate = new Date(article.publishedAt).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <article className="max-w-4xl mx-auto space-y-8">
      {/* Breadcrumb / Back */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigateTo('/noticias')}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-emerald-400 transition-colors group cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          <span>Voltar para todas as notícias</span>
        </button>

        <span className="px-3 py-1 rounded-md text-xs font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-mono">
          {article.category}
        </span>
      </div>

      {/* Header: Title & Subtitle */}
      <div className="space-y-4">
        <h1 className="font-display font-black text-2xl sm:text-4xl md:text-5xl text-white tracking-tight leading-tight">
          {article.title}
        </h1>

        <p className="text-base sm:text-xl text-slate-300 font-light leading-relaxed">
          {article.subtitle}
        </p>

        {/* Metadata & Author Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-y border-slate-800/80">
          <div className="flex items-center gap-3">
            <img
              src={article.author.avatar}
              alt={article.author.name}
              className="w-10 h-10 rounded-full object-cover border border-emerald-500/40 shadow-sm"
            />
            <div>
              <p className="text-xs sm:text-sm font-bold text-white leading-none">
                Por <span className="text-emerald-400">{article.author.name}</span>
              </p>
              <p className="text-[11px] text-slate-400 leading-none mt-1">
                {article.author.role} • {formattedDate}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-emerald-500 text-xs font-bold text-slate-300 hover:text-white transition-all cursor-pointer"
              title="Compartilhar matéria"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copied ? 'Link copiado!' : 'Compartilhar'}</span>
            </button>

            {article.readingTime && (
              <span className="text-xs text-slate-400 font-mono px-2.5 py-1 bg-slate-900 border border-slate-800 rounded-lg">
                ⏱️ {article.readingTime} min
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Image */}
      <div className="rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 shadow-2xl">
        <img
          src={article.coverImage}
          alt={article.title}
          className="w-full max-h-[500px] object-cover"
        />
      </div>

      {/* Article Body Content */}
      <div className="prose prose-invert prose-emerald max-w-none space-y-6 text-slate-200 text-base sm:text-lg leading-relaxed">
        {article.content.split('\n\n').map((paragraph, index) => {
          if (paragraph.startsWith('### ')) {
            return (
              <h3 key={index} className="font-display font-bold text-xl sm:text-2xl text-white pt-4">
                {paragraph.replace('### ', '')}
              </h3>
            );
          }
          if (paragraph.startsWith('> ')) {
            return (
              <blockquote
                key={index}
                className="border-l-4 border-emerald-500 pl-4 py-2 my-4 bg-slate-900/60 rounded-r-xl italic text-slate-300"
              >
                {paragraph.replace('> ', '')}
              </blockquote>
            );
          }
          if (paragraph.startsWith('- ')) {
            return (
              <ul key={index} className="list-disc list-inside space-y-1.5 text-slate-300 pl-2">
                {paragraph.split('\n').map((li, i) => (
                  <li key={i}>{li.replace('- ', '')}</li>
                ))}
              </ul>
            );
          }
          return (
            <p key={index} className="text-slate-300 leading-relaxed font-sans">
              {paragraph}
            </p>
          );
        })}
      </div>

      {/* Tags */}
      {article.tags && article.tags.length > 0 && (
        <div className="pt-6 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
          <Tag className="w-4 h-4 text-slate-500" />
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tags:</span>
          {article.tags.map((t) => (
            <button
              key={t}
              onClick={() => navigateTo(`/noticias?tag=${encodeURIComponent(t)}`)}
              className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-emerald-950/60 border border-slate-800 hover:border-emerald-500/40 text-xs font-medium text-slate-300 hover:text-emerald-300 transition-colors"
            >
              #{t}
            </button>
          ))}
        </div>
      )}

      {/* Related Articles */}
      {relatedArticles.length > 0 && (
        <div className="pt-10 border-t border-slate-800 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-black text-xl text-white uppercase tracking-tight flex items-center gap-2">
              <span>MATÉRIAS RELACIONADAS</span>
              <Flame className="w-5 h-5 text-emerald-400" />
            </h3>
            <button
              onClick={() => navigateTo('/noticias')}
              className="text-xs font-bold text-emerald-400 hover:text-emerald-300"
            >
              Ver mais →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {relatedArticles.map((rel) => (
              <ArticleCard key={rel.id} article={rel} variant="standard" />
            ))}
          </div>
        </div>
      )}
    </article>
  );
};

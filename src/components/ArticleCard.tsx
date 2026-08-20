import React from 'react';
import { Clock, Eye, MessageSquare, Flame } from 'lucide-react';
import { Article } from '../types';
import { useApp } from '../context/AppContext';

interface ArticleCardProps {
  article: Article;
  variant?: 'hero' | 'featured' | 'standard' | 'compact';
}

export const ArticleCard: React.FC<ArticleCardProps> = ({ article, variant = 'standard' }) => {
  const { navigateTo } = useApp();

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'Futebol Brasileiro':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
      case 'Champions League':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/40';
      case 'Internacional':
        return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40';
      case 'Mercado da Bola':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      case 'Seleção':
        return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40';
      default:
        return 'bg-slate-500/20 text-slate-300 border-slate-500/40';
    }
  };

  const formattedDate = new Date(article.publishedAt).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });

  if (variant === 'hero') {
    return (
      <div
        onClick={() => navigateTo(`/noticias/${article.slug}`)}
        className="group relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 hover:border-emerald-500/50 shadow-xl transition-all duration-300 cursor-pointer flex flex-col justify-end min-h-[380px] sm:min-h-[460px]"
      >
        {/* Background Image with Gradient Overlay */}
        <div className="absolute inset-0 z-0">
          <img
            src={article.coverImage}
            alt={article.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 brightness-90"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-transparent" />
        </div>

        {/* Content */}
        <div className="relative z-10 p-6 sm:p-8 flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`px-3 py-1 rounded-md text-xs font-black uppercase tracking-wider border backdrop-blur-md ${getCategoryColor(
                article.category
              )}`}
            >
              {article.category}
            </span>
            <span className="flex items-center gap-1 text-xs text-slate-300 font-mono">
              <Clock className="w-3.5 h-3.5" />
              {formattedDate}
            </span>
            {article.readingTime && (
              <span className="text-xs text-slate-400 font-mono">
                • {article.readingTime} min de leitura
              </span>
            )}
          </div>

          <h2 className="font-display font-black text-2xl sm:text-3xl md:text-4xl text-white group-hover:text-emerald-400 transition-colors line-clamp-3 leading-tight tracking-tight">
            {article.title}
          </h2>

          <p className="text-slate-300 text-sm sm:text-base line-clamp-2 max-w-3xl">
            {article.subtitle}
          </p>

          {/* Author footer */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <img
                src={article.author.avatar}
                alt={article.author.name}
                className="w-7 h-7 rounded-full object-cover border border-emerald-500/40"
              />
              <div className="flex flex-col">
                <span className="text-xs font-bold text-white leading-none">{article.author.name}</span>
                <span className="text-[10px] text-slate-400 leading-none mt-0.5">{article.author.role}</span>
              </div>
            </div>

            {article.views !== undefined && (
              <div className="flex items-center gap-1 text-xs text-slate-400 font-mono">
                <Eye className="w-3.5 h-3.5" />
                <span>{article.views.toLocaleString('pt-BR')} visualizações</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        onClick={() => navigateTo(`/noticias/${article.slug}`)}
        className="group flex gap-4 p-3 rounded-xl bg-slate-900/60 hover:bg-slate-900 border border-slate-800/80 hover:border-emerald-500/40 transition-all cursor-pointer items-center"
      >
        <div className="w-24 h-20 sm:w-28 sm:h-22 rounded-lg overflow-hidden shrink-0 bg-slate-800">
          <img
            src={article.coverImage}
            alt={article.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        </div>
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border ${getCategoryColor(
                article.category
              )}`}
            >
              {article.category}
            </span>
            <span className="text-[11px] text-slate-400 font-mono">{formattedDate}</span>
          </div>
          <h4 className="font-sans font-bold text-sm text-slate-100 group-hover:text-emerald-400 transition-colors line-clamp-2 mt-1 leading-snug">
            {article.title}
          </h4>
        </div>
      </div>
    );
  }

  // Standard Card
  return (
    <div
      onClick={() => navigateTo(`/noticias/${article.slug}`)}
      className="group flex flex-col rounded-xl overflow-hidden bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/40 transition-all duration-300 cursor-pointer shadow-lg hover:shadow-emerald-950/20"
    >
      <div className="relative aspect-video overflow-hidden bg-slate-800">
        <img
          src={article.coverImage}
          alt={article.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        <div className="absolute top-3 left-3">
          <span
            className={`px-2.5 py-1 rounded-md text-[11px] font-black uppercase tracking-wider border backdrop-blur-md ${getCategoryColor(
              article.category
            )}`}
          >
            {article.category}
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
            <span>{formattedDate}</span>
            {article.readingTime && <span>• {article.readingTime} min</span>}
          </div>
          <h3 className="font-display font-bold text-base sm:text-lg text-white group-hover:text-emerald-400 transition-colors line-clamp-2 leading-snug">
            {article.title}
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 line-clamp-2">
            {article.subtitle}
          </p>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-800/80">
          <div className="flex items-center gap-2">
            <img
              src={article.author.avatar}
              alt={article.author.name}
              className="w-6 h-6 rounded-full object-cover border border-slate-700"
            />
            <span className="text-xs text-slate-300 font-medium">{article.author.name}</span>
          </div>

          <span className="text-xs font-bold text-emerald-400 group-hover:translate-x-0.5 transition-transform">
            Ler mais →
          </span>
        </div>
      </div>
    </div>
  );
};

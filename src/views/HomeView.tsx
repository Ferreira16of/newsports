import React, { useState, useEffect } from 'react';
import { Radio, Flame, Zap, ArrowRight, Trophy, Sparkles, TrendingUp } from 'lucide-react';
import { Article, Match } from '../types';
import { ArticleCard } from '../components/ArticleCard';
import { QuickNotesWidget } from '../components/QuickNotesWidget';
import { LiveMatchCard } from '../components/LiveMatchCard';
import { useApp } from '../context/AppContext';

export const HomeView: React.FC = () => {
  const { liveMatches, navigateTo } = useApp();
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchArticles = async () => {
      try {
        const res = await fetch('/api/articles');
        if (res.ok) {
          const data = await res.json();
          setArticles(data);
        }
      } catch (e) {
        console.warn('Error loading articles:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchArticles();
  }, []);

  const heroArticle = articles.find(a => a.featured) || articles[0];
  const sideArticles = articles.filter(a => a.id !== heroArticle?.id).slice(0, 3);
  const gridArticles = articles.filter(a => a.id !== heroArticle?.id).slice(3, 9);

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* 1. DESTAQUE PRINCIPAL & TOP STORIES */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Large Hero Story */}
        <div className="lg:col-span-8 flex">
          {heroArticle ? (
            <div className="w-full flex">
              <ArticleCard article={heroArticle} variant="hero" />
            </div>
          ) : (
            <div className="w-full h-96 bg-slate-900 rounded-2xl animate-pulse" />
          )}
        </div>

        {/* Side Trending Stories */}
        <div className="lg:col-span-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="font-display font-bold text-xs uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-emerald-400" />
              <span>EM DESTAQUE HOJE</span>
            </h3>
            <button
              onClick={() => navigateTo('/noticias')}
              className="text-xs text-slate-400 hover:text-white"
            >
              Ver mais →
            </button>
          </div>

          <div className="flex-1 flex flex-col justify-between gap-3">
            {sideArticles.map((art) => (
              <ArticleCard key={art.id} article={art} variant="compact" />
            ))}
          </div>
        </div>
      </section>

      {/* 2. AO VIVO HOJE (IF ANY MATCHES ACTIVE) */}
      {liveMatches.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-3 h-3 rounded-full bg-red-500 animate-ping inline-block" />
              <h2 className="font-display font-black text-xl text-white uppercase tracking-tight flex items-center gap-2">
                <span>FUTEBOL AO VIVO AGORA</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/30 font-mono">
                  {liveMatches.length} EM ANDAMENTO
                </span>
              </h2>
            </div>

            <button
              onClick={() => navigateTo('/ao-vivo')}
              className="text-xs sm:text-sm font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 group font-sans"
            >
              <span>Ver todos os placares</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {liveMatches.slice(0, 3).map((match) => (
              <LiveMatchCard key={match.id} match={match} />
            ))}
          </div>
        </section>
      )}

      {/* 3. GRID PRINCIPAL: NOTÍCIAS + NOTAS RÁPIDAS (SIDEBAR) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Feed */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="font-display font-black text-xl text-white uppercase tracking-tight flex items-center gap-2">
              <span>ÚLTIMAS NOTÍCIAS</span>
              <TrendingUp className="w-5 h-5 text-emerald-400" />
            </h2>
            <button
              onClick={() => navigateTo('/noticias')}
              className="text-xs font-bold text-emerald-400 hover:text-emerald-300"
            >
              Ver todas as matérias →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {gridArticles.map((article) => (
              <ArticleCard key={article.id} article={article} variant="standard" />
            ))}
          </div>

          {/* Banner Promo / Calendar Shortcut */}
          <div className="rounded-2xl p-6 bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900 border border-emerald-500/30 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <h3 className="font-display font-black text-lg text-white">
                CALENDÁRIO COMPLETO DE JOGOS
              </h3>
              <p className="text-xs sm:text-sm text-slate-300">
                Acesse horários, datas e transmissões de todas as competições nacionais e internacionais.
              </p>
            </div>
            <button
              onClick={() => navigateTo('/calendario')}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs uppercase tracking-wider shrink-0 transition-all cursor-pointer font-sans"
            >
              Abrir Calendário →
            </button>
          </div>
        </div>

        {/* Sidebar: Notas Rápidas & Central de Clubes */}
        <div className="lg:col-span-4 space-y-6">
          {/* Quick Notes Widget */}
          <QuickNotesWidget limit={6} />

          {/* Clubes Favoritos Banner */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-emerald-400" />
              <h3 className="font-display font-bold text-sm text-white uppercase tracking-wider">
                MEUS TIMES NO RADAR
              </h3>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Ative alertas de gols, escalações e notícias exclusivas dos seus clubes do coração.
            </p>
            <button
              onClick={() => navigateTo('/meus-times')}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-400 hover:text-emerald-300 font-bold text-xs border border-slate-700 transition-all font-sans cursor-pointer"
            >
              Gerenciar Meus Clubes →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

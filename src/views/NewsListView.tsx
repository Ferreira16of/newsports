import React, { useState, useEffect } from 'react';
import { Newspaper, Search, Filter, Flame } from 'lucide-react';
import { Article } from '../types';
import { ArticleCard } from '../components/ArticleCard';
import { useApp } from '../context/AppContext';

export const NewsListView: React.FC = () => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const { activeRoute } = useApp();

  const categories = [
    'Todos',
    'Futebol Brasileiro',
    'Champions League',
    'Internacional',
    'Mercado da Bola',
    'Libertadores',
    'Seleção'
  ];

  // Read URL query params if any
  useEffect(() => {
    const url = new URL(window.location.href);
    const hash = window.location.hash;
    if (hash.includes('?q=')) {
      const q = decodeURIComponent(hash.split('?q=')[1].split('&')[0]);
      setSearchQuery(q);
    }
    if (hash.includes('?cat=')) {
      const c = decodeURIComponent(hash.split('?cat=')[1].split('&')[0]);
      setSelectedCategory(c);
    }
  }, [activeRoute]);

  const fetchArticles = async () => {
    setLoading(true);
    try {
      let endpoint = '/api/articles';
      const params = new URLSearchParams();
      if (selectedCategory && selectedCategory !== 'Todos') {
        params.append('category', selectedCategory);
      }
      if (searchQuery.trim()) {
        params.append('search', searchQuery.trim());
      }
      if (params.toString()) {
        endpoint += `?${params.toString()}`;
      }

      const res = await fetch(endpoint);
      if (res.ok) {
        const data = await res.json();
        setArticles(data);
      }
    } catch (e) {
      console.warn('Error fetching articles:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArticles();
  }, [selectedCategory, searchQuery]);

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono font-bold uppercase tracking-wider">
            <Newspaper className="w-4 h-4" />
            <span>COBERTURA COMPLETA NEW SPORTS</span>
          </div>
          <h1 className="font-display font-black text-2xl sm:text-4xl text-white uppercase tracking-tight">
            NOTÍCIAS ESPORTIVAS
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl">
            Reportagens especiais, bastidores, análises táticas, mercado de transferências e entrevistas exclusivas.
          </p>
        </div>

        {/* Search Bar */}
        <div className="w-full md:w-80">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por termo ou clube..."
              className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-500 rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-white focus:outline-none transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === cat
                ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-950 font-black'
                : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Articles Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-80 bg-slate-900 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center space-y-3">
          <Newspaper className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="font-display font-bold text-lg text-white">Nenhuma matéria encontrada</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Não encontramos artigos correspondentes à sua busca. Tente outros termos ou limpe o filtro de categoria.
          </p>
          <button
            onClick={() => {
              setSelectedCategory('Todos');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-lg bg-slate-800 text-emerald-400 font-bold text-xs hover:bg-slate-700 transition-colors"
          >
            Limpar Filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {articles.map((article) => (
            <ArticleCard key={article.id} article={article} variant="standard" />
          ))}
        </div>
      )}
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import {
  Settings,
  PlusCircle,
  Zap,
  Radio,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Flame,
  Send,
  Newspaper,
  Image as ImageIcon,
  Tag,
  Volume2
} from 'lucide-react';
import { Article, QuickNote, Match } from '../types';
import { useApp } from '../context/AppContext';
import { ImageUploader } from '../components/ImageUploader';

export const AdminView: React.FC = () => {
  const { liveMatches, navigateTo } = useApp();
  const [activeTab, setActiveTab] = useState<'article' | 'note' | 'simulator' | 'manage'>('article');

  // Form states - Article
  const [artTitle, setArtTitle] = useState('');
  const [artSubtitle, setArtSubtitle] = useState('');
  const [artContent, setArtContent] = useState('');
  const [artCategory, setArtCategory] = useState('Futebol Brasileiro');
  const [artCoverImage, setArtCoverImage] = useState('');
  const [artTags, setArtTags] = useState('');
  const [artFeatured, setArtFeatured] = useState(false);
  const [artAuthorName, setArtAuthorName] = useState('Redação New Sports');
  const [artAuthorRole, setArtAuthorRole] = useState('Editor Chefe');
  const [artAuthorAvatar, setArtAuthorAvatar] = useState('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80');

  // Form states - Quick Note
  const [noteText, setNoteText] = useState('');
  const [noteCategory, setNoteCategory] = useState('URGENTE');
  const [noteImage, setNoteImage] = useState('');
  const [noteAuthor, setNoteAuthor] = useState('Plantão New Sports');

  // Form states - Match Simulator
  const [selectedMatchId, setSelectedMatchId] = useState<string>('');
  const [simType, setSimType] = useState<'goal' | 'yellowCard' | 'redCard'>('goal');
  const [simTeam, setSimTeam] = useState<'home' | 'away'>('home');
  const [simPlayer, setSimPlayer] = useState('');
  const [simAssist, setSimAssist] = useState('');
  const [simMinute, setSimMinute] = useState('78');

  // Status feedback
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Content management list
  const [articlesList, setArticlesList] = useState<Article[]>([]);
  const [notesList, setNotesList] = useState<QuickNote[]>([]);

  const loadContent = async () => {
    try {
      const [aRes, nRes] = await Promise.all([
        fetch('/api/articles'),
        fetch('/api/notes')
      ]);
      if (aRes.ok) setArticlesList(await aRes.json());
      if (nRes.ok) setNotesList(await nRes.json());
    } catch (e) {
      console.warn('Error loading admin lists:', e);
    }
  };

  useEffect(() => {
    loadContent();
    if (liveMatches.length > 0 && !selectedMatchId) {
      setSelectedMatchId(String(liveMatches[0].id));
    }
  }, [liveMatches]);

  const handlePublishArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!artTitle.trim() || !artContent.trim()) {
      setStatusMsg({ type: 'error', text: 'Preencha ao menos o título e o conteúdo da matéria.' });
      return;
    }

    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: artTitle.trim(),
          subtitle: artSubtitle.trim(),
          content: artContent.trim(),
          category: artCategory,
          coverImage: artCoverImage.trim() || 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=1200&auto=format&fit=crop&q=80',
          tags: artTags.split(',').map(t => t.trim()).filter(Boolean),
          featured: artFeatured,
          author: {
            name: artAuthorName.trim() || 'Redação New Sports',
            role: artAuthorRole.trim() || 'Repórter',
            avatar: artAuthorAvatar.trim() || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
          }
        })
      });

      if (res.ok) {
        const created = await res.json();
        setStatusMsg({ type: 'success', text: `Matéria "${created.title}" publicada com sucesso e notificação disparada!` });
        // Reset form
        setArtTitle('');
        setArtSubtitle('');
        setArtContent('');
        setArtTags('');
        loadContent();
      } else {
        setStatusMsg({ type: 'error', text: 'Falha ao salvar a matéria no servidor.' });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: `Erro: ${err.message}` });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) {
      setStatusMsg({ type: 'error', text: 'Informe o texto da nota rápida.' });
      return;
    }

    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: noteText.trim(),
          category: noteCategory,
          imageUrl: noteImage.trim() || undefined,
          authorName: noteAuthor.trim() || 'Plantão New Sports'
        })
      });

      if (res.ok) {
        setStatusMsg({ type: 'success', text: 'Nota rápida publicada e notificação enviada aos leitores!' });
        setNoteText('');
        setNoteImage('');
        loadContent();
      } else {
        setStatusMsg({ type: 'error', text: 'Falha ao publicar a nota rápida.' });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: `Erro: ${err.message}` });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulateIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMatchId) {
      setStatusMsg({ type: 'error', text: 'Selecione uma partida para simular o evento.' });
      return;
    }

    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/simulate-incident', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          matchId: selectedMatchId,
          type: simType,
          isHome: simTeam === 'home',
          playerName: simPlayer.trim() || (simType === 'goal' ? 'Endrick' : 'Gabriel Menino'),
          assistName: simAssist.trim() || undefined,
          time: parseInt(simMinute, 10) || 75
        })
      });

      if (res.ok) {
        const result = await res.json();
        setStatusMsg({
          type: 'success',
          text: `Evento simulado com sucesso! Placar atualizado: ${result.match.homeScore.current} x ${result.match.awayScore.current}. Alerta de gol e som disparados via SSE!`
        });
      } else {
        setStatusMsg({ type: 'error', text: 'Falha ao simular incidente no backend.' });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: `Erro: ${err.message}` });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteArticle = async (id: string) => {
    if (!confirm('Deseja realmente remover esta matéria?')) return;
    try {
      const res = await fetch(`/api/articles/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setStatusMsg({ type: 'success', text: 'Matéria removida.' });
        loadContent();
      }
    } catch (e) {
      console.warn(e);
    }
  };

  const handleDeleteNote = async (id: string) => {
    if (!confirm('Deseja realmente remover esta nota?')) return;
    try {
      const res = await fetch(`/api/notes/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setStatusMsg({ type: 'success', text: 'Nota rápida removida.' });
        loadContent();
      }
    } catch (e) {
      console.warn(e);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono font-bold uppercase tracking-wider">
            <Settings className="w-4 h-4" />
            <span>PAINEL DE ADMINISTRAÇÃO & REDAÇÃO</span>
          </div>
          <h1 className="font-display font-black text-2xl sm:text-4xl text-white uppercase tracking-tight">
            CENTRAL EDITORIAL NEW SPORTS
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl">
            Publique matérias completas, flashes e notas rápidas com disparo de notificações e teste simuladores de eventos esportivos ao vivo.
          </p>
        </div>

        <button
          onClick={() => navigateTo('/')}
          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 transition-colors self-start md:self-auto cursor-pointer"
        >
          Ver Portal ao Vivo →
        </button>
      </div>

      {/* Status Feedback Toast */}
      {statusMsg && (
        <div
          className={`p-4 rounded-xl border flex items-center gap-3 text-xs sm:text-sm font-medium animate-in fade-in slide-in-from-top-2 duration-200 ${
            statusMsg.type === 'success'
              ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-300'
              : 'bg-red-950/60 border-red-500/60 text-red-300'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTab('article')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'article'
              ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-950'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Newspaper className="w-4 h-4" />
          <span>Publicar Matéria</span>
        </button>

        <button
          onClick={() => setActiveTab('note')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'note'
              ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-950'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>Publicar Nota Rápida</span>
        </button>

        <button
          onClick={() => setActiveTab('simulator')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'simulator'
              ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-950'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Radio className="w-4 h-4" />
          <span>Simulador de Gols & SSE</span>
        </button>

        <button
          onClick={() => setActiveTab('manage')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'manage'
              ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-950'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Trash2 className="w-4 h-4" />
          <span>Gerenciar Publicações ({articlesList.length + notesList.length})</span>
        </button>
      </div>

      {/* TAB 1: PUBLISH ARTICLE */}
      {activeTab === 'article' && (
        <form onSubmit={handlePublishArticle} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <h3 className="font-display font-black text-lg text-white uppercase tracking-tight">
              NOVA MATÉRIA COMPLETA
            </h3>
            <span className="text-xs text-emerald-400 font-mono">Dispara notificação automática</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Title */}
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">Título da Notícia *</label>
              <input
                type="text"
                value={artTitle}
                onChange={(e) => setArtTitle(e.target.value)}
                placeholder="Ex: Real Madrid acerta contratação bombástica para a temporada..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>

            {/* Subtitle */}
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">Subtítulo / Linha Fina</label>
              <input
                type="text"
                value={artSubtitle}
                onChange={(e) => setArtSubtitle(e.target.value)}
                placeholder="Ex: Jogador assina contrato de cinco anos após negociações intensas em Madri."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Category */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">Categoria</label>
              <select
                value={artCategory}
                onChange={(e) => setArtCategory(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Futebol Brasileiro">Futebol Brasileiro</option>
                <option value="Champions League">Champions League</option>
                <option value="Internacional">Internacional</option>
                <option value="Mercado da Bola">Mercado da Bola</option>
                <option value="Libertadores">Libertadores</option>
                <option value="Seleção">Seleção</option>
              </select>
            </div>

            {/* Cover Image Upload / URL */}
            <div className="md:col-span-2">
              <ImageUploader
                value={artCoverImage}
                onChange={setArtCoverImage}
                label="Imagem de Capa da Matéria"
                placeholder="https://images.unsplash.com/photo-..."
              />
            </div>

            {/* Tags */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">Tags (separadas por vírgula)</label>
              <input
                type="text"
                value={artTags}
                onChange={(e) => setArtTags(e.target.value)}
                placeholder="Flamengo, Mercado da Bola, Contratação"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Author Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">Nome do Autor</label>
              <input
                type="text"
                value={artAuthorName}
                onChange={(e) => setArtAuthorName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Featured toggle */}
            <div className="md:col-span-2 flex items-center gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
              <input
                type="checkbox"
                id="featuredCheck"
                checked={artFeatured}
                onChange={(e) => setArtFeatured(e.target.checked)}
                className="w-5 h-5 accent-emerald-500 cursor-pointer"
              />
              <label htmlFor="featuredCheck" className="text-xs font-bold text-white cursor-pointer">
                Colocar como Destaque Principal no Topo da Home (Hero)
              </label>
            </div>

            {/* Body Content */}
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">Conteúdo Completo (Markdown suportado) *</label>
              <textarea
                value={artContent}
                onChange={(e) => setArtContent(e.target.value)}
                rows={8}
                placeholder="Escreva o texto completo da matéria aqui..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-4 text-sm text-white focus:outline-none focus:border-emerald-500 font-sans"
                required
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-800">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-emerald-950 transition-all cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Publicando...' : 'Publicar Matéria & Notificar'}</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: PUBLISH NOTE */}
      {activeTab === 'note' && (
        <form onSubmit={handlePublishNote} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <h3 className="font-display font-black text-lg text-white uppercase tracking-tight">
              NOVA NOTA RÁPIDA (RADAR 24H)
            </h3>
            <span className="text-xs text-amber-400 font-mono">Atualização instantânea</span>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">Texto Curto / Flash *</label>
              <textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                rows={4}
                placeholder="Ex: Escalação confirmada: Aníbal Moreno treina normalmente e deve começar como titular hoje..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-4 text-sm text-white focus:outline-none focus:border-emerald-500 font-sans"
                required
              />
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-300">Categoria da Nota</label>
                <select
                  value={noteCategory}
                  onChange={(e) => setNoteCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="URGENTE">URGENTE</option>
                  <option value="MERCADO DA BOLA">MERCADO DA BOLA</option>
                  <option value="ESCALAÇÃO">ESCALAÇÃO</option>
                  <option value="BASTIDORES">BASTIDORES</option>
                  <option value="SELEÇÃO">SELEÇÃO</option>
                </select>
              </div>

              <div>
                <ImageUploader
                  value={noteImage}
                  onChange={setNoteImage}
                  label="Imagem Opcional da Nota Rápida"
                  placeholder="https://images.unsplash.com/..."
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-800">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-amber-950 transition-all cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>{submitting ? 'Publicando...' : 'Disparar Nota Rápida'}</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: SIMULATE MATCH INCIDENT (SSE TESTER) */}
      {activeTab === 'simulator' && (
        <form onSubmit={handleSimulateIncident} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <h3 className="font-display font-black text-lg text-white uppercase tracking-tight">
                SIMULADOR DE EVENTOS AO VIVO (GOLS & CARTÕES)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Injeta um evento em tempo real no backend, atualiza o placar e dispara o alerta sonoro e push via SSE.
              </p>
            </div>
            <span className="text-xs text-emerald-400 font-mono">SSE Stream Ativo</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Match select */}
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">Escolha a Partida Alvo</label>
              <select
                value={selectedMatchId}
                onChange={(e) => setSelectedMatchId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                {liveMatches.map((m) => (
                  <option key={m.id} value={String(m.id)}>
                    {m.homeTeam.name} ({m.homeScore.current ?? 0}) x ({m.awayScore.current ?? 0}) {m.awayTeam.name} — {m.tournament.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Event Type */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">Tipo de Incidente</label>
              <select
                value={simType}
                onChange={(e) => setSimType(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="goal">⚽ Gol Marcado</option>
                <option value="yellowCard">🟨 Cartão Amarelo</option>
                <option value="redCard">🟥 Cartão Vermelho</option>
              </select>
            </div>

            {/* Team Side */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">Lado do Time</label>
              <select
                value={simTeam}
                onChange={(e) => setSimTeam(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="home">Time Mandante</option>
                <option value="away">Time Visitante</option>
              </select>
            </div>

            {/* Player Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">Nome do Jogador</label>
              <input
                type="text"
                value={simPlayer}
                onChange={(e) => setSimPlayer(e.target.value)}
                placeholder="Ex: Pedro, Endrick, Estêvão..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Assist Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">Assistência (Opcional)</label>
              <input
                type="text"
                value={simAssist}
                onChange={(e) => setSimAssist(e.target.value)}
                placeholder="Ex: Arrascaeta, Raphael Veiga..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Minute */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">Minuto do Lance</label>
              <input
                type="number"
                value={simMinute}
                onChange={(e) => setSimMinute(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-800">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-emerald-950 transition-all cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              <span>{submitting ? 'Disparando...' : 'Injetar Evento & Testar Som'}</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: MANAGE CONTENT */}
      {activeTab === 'manage' && (
        <div className="space-y-8">
          {/* Articles list */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="font-display font-black text-base uppercase text-white tracking-wider pb-3 border-b border-slate-800">
              MATÉRIAS PUBLICADAS ({articlesList.length})
            </h3>

            <div className="divide-y divide-slate-800/80">
              {articlesList.map((art) => (
                <div key={art.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={art.coverImage}
                      alt={art.title}
                      className="w-12 h-10 object-cover rounded-lg shrink-0 bg-slate-800"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-xs sm:text-sm text-slate-200 truncate">{art.title}</p>
                      <p className="text-[11px] text-slate-400 font-mono">
                        {art.category} • {new Date(art.publishedAt).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => navigateTo(`/noticias/${art.slug}`)}
                      className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-emerald-400 font-medium"
                    >
                      Ver
                    </button>
                    <button
                      onClick={() => handleDeleteArticle(art.id)}
                      className="p-1.5 rounded-lg bg-red-950/40 hover:bg-red-900/60 text-red-400 border border-red-900/50"
                      title="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Notes list */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="font-display font-black text-base uppercase text-white tracking-wider pb-3 border-b border-slate-800">
              NOTAS RÁPIDAS ({notesList.length})
            </h3>

            <div className="divide-y divide-slate-800/80">
              {notesList.map((note) => (
                <div key={note.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm text-slate-200 line-clamp-1">{note.text}</p>
                    <p className="text-[11px] text-slate-400 font-mono">
                      {note.category} • {new Date(note.publishedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>

                  <button
                    onClick={() => handleDeleteNote(note.id)}
                    className="p-1.5 rounded-lg bg-red-950/40 hover:bg-red-900/60 text-red-400 border border-red-900/50 shrink-0"
                    title="Excluir"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

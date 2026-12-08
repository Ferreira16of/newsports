import { useCallback, useEffect, useState } from 'react';
import { Clock, RefreshCw, User, Zap } from 'lucide-react';
import type { QuickNote } from '../types';
import { getNotes } from '../lib/api';
import { timeAgo } from '../lib/format';
import { Empty } from '../components/ui';

const CATEGORIES: Array<QuickNote['category'] | 'TODAS'> = [
  'TODAS',
  'URGENTE',
  'MERCADO DA BOLA',
  'ESCALAÇÃO',
  'BASTIDORES',
  'SELEÇÃO',
  'INTERNACIONAL',
];

export default function QuickNotesView() {
  const [notes, setNotes] = useState<QuickNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState<string>('TODAS');
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotes = useCallback(async () => {
    try {
      const data = await getNotes();
      setNotes(data);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível carregar as notas.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchNotes();
    const timer = window.setInterval(fetchNotes, 15000);
    return () => window.clearInterval(timer);
  }, [fetchNotes]);

  const filtered = category === 'TODAS' ? notes : notes.filter((n) => n.category === category);

  return (
    <div style={{ maxWidth: 850, margin: '0 auto' }}>
      <div className="page-intro">
        <span className="eyebrow">
          <Zap size={12} style={{ verticalAlign: -1, marginRight: 6 }} /> Plantão esportivo
        </span>
        <h1>Notas rápidas</h1>
        <p>Atualizações curtas para você acompanhar o que está acontecendo agora.</p>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
        <button
          className="btn btn-ghost"
          onClick={() => {
            setRefreshing(true);
            void fetchNotes();
          }}
          type="button"
        >
          <RefreshCw size={14} style={refreshing ? { animation: 'spin 1s linear infinite' } : undefined} />
          Atualizar feed
        </button>
      </div>

      <div className="pill-row" role="group" aria-label="Filtrar notas por categoria">
        {CATEGORIES.map((cat) => (
          <button key={cat} className={`pill ${category === cat ? 'active' : ''}`} onClick={() => setCategory(cat)} aria-pressed={category === cat}>
            {cat}
          </button>
        ))}
      </div>

      {error && (
        <p className="inline-alert" role="status">
          {error}
        </p>
      )}

      {loading ? (
        <div style={{ display: 'grid', gap: 14, marginTop: 18 }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: 110 }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Empty
          title={category === 'TODAS' ? 'Nenhuma nota publicada por enquanto' : 'Nenhuma nota nesta categoria'}
          action={
            category !== 'TODAS' ? (
              <button className="btn btn-primary" type="button" onClick={() => setCategory('TODAS')}>
                Ver todas as notas
              </button>
            ) : (
              <a className="btn btn-primary" href="/noticias">
                Ler as últimas notícias
              </a>
            )
          }
        >
          As atualizações curtas do plantão aparecem aqui assim que forem publicadas.
        </Empty>
      ) : (
        <div className="notes-feed">
          {filtered.map((n) => (
            <article className="feed-note" key={n.id}>
              {n.imageUrl && <img loading="lazy" src={n.imageUrl} alt="" />}
              <div>
                <small>
                  {n.category} · <Clock size={11} style={{ verticalAlign: -1 }} /> {timeAgo(n.publishedAt)}
                </small>
                <p>{n.text}</p>
                <small>
                  <User size={11} style={{ verticalAlign: -1 }} /> Por {n.authorName}
                </small>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { ChevronDown, Eye, Search, Trash2 } from 'lucide-react';
import type { Article, QuickNote } from '../types';
import { formatDateTime } from '../lib/format';

/**
 * Tabela de Gerenciar (Monday): dois grupos colapsáveis (Matérias /
 * Notas rápidas), cada um uma tabela densa — título, categoria, data,
 * ações (Ver, Excluir) — com busca no topo e contador.
 *
 * Cabeçalho de grupo v2 ("mostrados/total" + seta) e pílula de status
 * Publicado/Rascunho (§4.5). A pílula é sempre "Publicado" aqui: a
 * tabela lista só o conteúdo já publicado da API — não existe fonte
 * de rascunho no schema (o "Rascunho" vive só na prévia do editor),
 * e inventar um estado de rascunho seria dado falso.
 */
export default function ManageTable({
  articles,
  notes,
  onDeleteArticle,
  onDeleteNote,
}: {
  articles: Article[];
  notes: QuickNote[];
  onDeleteArticle: (id: string, title: string) => void;
  onDeleteNote: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const q = query.trim().toLowerCase();
  const filteredArticles = q
    ? articles.filter((a) => `${a.title} ${a.category}`.toLowerCase().includes(q))
    : articles;
  const filteredNotes = q
    ? notes.filter((n) => `${n.text} ${n.category}`.toLowerCase().includes(q))
    : notes;

  const groups: Array<{
    key: string;
    label: string;
    count: number;
    total: number;
    rows: React.ReactNode;
    empty: string;
  }> = [
    {
      key: 'articles',
      label: 'Matérias',
      count: filteredArticles.length,
      total: articles.length,
      empty: 'Nenhuma matéria publicada ainda.',
      rows: filteredArticles.map((a) => (
        <tr key={a.id}>
          <td className="manage-title">{a.title}</td>
          <td>{a.category}</td>
          <td>
            <span className="manage-status-pill">Publicado</span>
          </td>
          <td className="manage-date">{formatDateTime(a.publishedAt)}</td>
          <td className="manage-actions">
            <a className="btn btn-ghost btn-small" href={`/noticias/${encodeURIComponent(a.slug)}`}>
              <Eye size={13} /> Ver
            </a>
            <button
              className="btn btn-danger btn-small"
              onClick={() => onDeleteArticle(a.id, a.title)}
              type="button"
              aria-label={`Excluir ${a.title}`}
            >
              <Trash2 size={13} />
            </button>
          </td>
        </tr>
      )),
    },
    {
      key: 'notes',
      label: 'Notas rápidas',
      count: filteredNotes.length,
      total: notes.length,
      empty: 'Nenhuma nota publicada ainda.',
      rows: filteredNotes.map((n) => (
        <tr key={n.id}>
          <td className="manage-title">{n.text}</td>
          <td>{n.category}</td>
          <td>
            <span className="manage-status-pill">Publicado</span>
          </td>
          <td className="manage-date">{formatDateTime(n.publishedAt)}</td>
          <td className="manage-actions">
            <button
              className="btn btn-danger btn-small"
              onClick={() => onDeleteNote(n.id)}
              type="button"
              aria-label="Excluir nota"
            >
              <Trash2 size={13} />
            </button>
          </td>
        </tr>
      )),
    },
  ];

  return (
    <div className="manage-table">
      <label className="manage-search">
        <Search size={15} aria-hidden="true" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar nas publicações…"
          aria-label="Buscar nas publicações"
        />
      </label>

      {groups.map((g) => {
        const isCollapsed = Boolean(collapsed[g.key]);
        return (
          <section className="manage-group" key={g.key}>
            <button
              type="button"
              className="manage-group-head"
              onClick={() => setCollapsed((c) => ({ ...c, [g.key]: !c[g.key] }))}
              aria-expanded={!isCollapsed}
            >
              <ChevronDown size={15} className={isCollapsed ? '' : 'open'} aria-hidden="true" />
              {g.label} <span>{g.count}/{g.total}</span>
            </button>
            {!isCollapsed &&
              (g.count === 0 ? (
                <p className="manage-empty">{g.empty}</p>
              ) : (
                <div className="manage-table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Título</th>
                        <th>Categoria</th>
                        <th>Status</th>
                        <th>Data</th>
                        <th>Ações</th>
                      </tr>
                    </thead>
                    <tbody>{g.rows}</tbody>
                  </table>
                </div>
              ))}
          </section>
        );
      })}
    </div>
  );
}

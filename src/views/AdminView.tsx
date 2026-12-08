import { useEffect, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import { CheckCircle2, AlertCircle, Bold, Italic, Link2, List, Lock, Quote, Send, Trash2, Type, Zap } from 'lucide-react';
import type { Article, QuickNote } from '../types';
import { ApiError, createArticle, createNote, deleteArticle, deleteNote, getAdminToken, getArticles, getNotes, setAdminToken } from '../lib/api';
import { formatDateTime } from '../lib/format';

type Tab = 'article' | 'note' | 'manage';

const ARTICLE_CATEGORIES: Array<Article['category']> = [
  'Futebol Brasileiro',
  'Internacional',
  'Mercado da Bola',
  'Champions League',
  'Libertadores',
  'Seleção',
  'Geral',
];

const NOTE_CATEGORIES: Array<QuickNote['category']> = [
  'URGENTE',
  'MERCADO DA BOLA',
  'ESCALAÇÃO',
  'BASTIDORES',
  'SELEÇÃO',
  'INTERNACIONAL',
];

function RichEditor({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const exec = (command: string, arg?: string) => {
    ref.current?.focus();
    document.execCommand(command, false, arg);
    if (ref.current) onChange(ref.current.innerHTML);
  };

  const handleLink = () => {
    const url = window.prompt('URL do link (https://...)');
    if (url) exec('createLink', url);
  };

  return (
    <div>
      <div className="rich-toolbar" role="toolbar" aria-label="Formatação do texto">
        <button type="button" title="Negrito" onClick={() => exec('bold')} aria-label="Negrito">
          <Bold size={15} />
        </button>
        <button type="button" title="Itálico" onClick={() => exec('italic')} aria-label="Itálico">
          <Italic size={15} />
        </button>
        <button type="button" title="Título (H2)" onClick={() => exec('formatBlock', 'h2')} aria-label="Título H2">
          <Type size={15} />
        </button>
        <button type="button" title="Citação" onClick={() => exec('formatBlock', 'blockquote')} aria-label="Citação">
          <Quote size={15} />
        </button>
        <button type="button" title="Lista" onClick={() => exec('insertUnorderedList')} aria-label="Lista">
          <List size={15} />
        </button>
        <button type="button" title="Link" onClick={handleLink} aria-label="Link">
          <Link2 size={15} />
        </button>
      </div>
      <div
        ref={ref}
        className="rich-editor"
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={() => {
          if (ref.current) onChange(ref.current.innerHTML);
        }}
        dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(value) }}
      />
    </div>
  );
}

export default function AdminView() {
  const [token, setToken] = useState<string | null>(() => getAdminToken());
  const [tokenInput, setTokenInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [tab, setTab] = useState<Tab>('article');
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [articles, setArticles] = useState<Article[]>([]);
  const [notes, setNotes] = useState<QuickNote[]>([]);

  // Formulário de matéria
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [content, setContent] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [author, setAuthor] = useState('Redação New Sports');
  const [authorRole, setAuthorRole] = useState('Jornalista esportivo');
  const [category, setCategory] = useState<Article['category']>('Futebol Brasileiro');
  const [tags, setTags] = useState('');
  const [featured, setFeatured] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  // Formulário de nota
  const [noteText, setNoteText] = useState('');
  const [noteCategory, setNoteCategory] = useState<QuickNote['category']>('URGENTE');
  const [noteImage, setNoteImage] = useState('');
  const [noteAuthor, setNoteAuthor] = useState('Plantão New Sports');

  const loadContent = async () => {
    try {
      const [a, n] = await Promise.all([getArticles().catch(() => [] as Article[]), getNotes().catch(() => [] as QuickNote[])]);
      setArticles(a);
      setNotes(n);
    } catch {
      /* listas são opcionais */
    }
  };

  useEffect(() => {
    if (token) void loadContent();
  }, [token]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = tokenInput.trim();
    if (!value) {
      setLoginError('Informe o token de administração.');
      return;
    }
    // Valida o token com uma chamada autenticada; 401/403 = token inválido.
    setAdminToken(value);
    try {
      await getArticles();
      setToken(value);
      setLoginError('');
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setAdminToken(null);
        setLoginError('Token inválido. Confira o ADMIN_TOKEN e tente novamente.');
      } else {
        // Backend fora do ar: aceita o token localmente e deixa o erro aparecer nas ações.
        setToken(value);
        setLoginError('');
      }
    }
  };

  const handleLogout = () => {
    setAdminToken(null);
    setToken(null);
    setTokenInput('');
  };

  const resetArticleForm = () => {
    setTitle('');
    setSubtitle('');
    setContent('');
    setCoverImage('');
    setTags('');
    setFeatured(false);
    setShowPreview(false);
  };

  const handlePublishArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanContent = DOMPurify.sanitize(content);
    const textOnly = cleanContent.replace(/<[^>]*>/g, '').trim();
    if (!title.trim() || !textOnly) {
      setStatus({ type: 'error', text: 'Preencha ao menos o título e o conteúdo da matéria.' });
      return;
    }
    setSubmitting(true);
    setStatus(null);
    try {
      const created = await createArticle({
        title: title.trim(),
        subtitle: subtitle.trim(),
        content: cleanContent,
        coverImage: coverImage.trim() || undefined,
        author: { name: author.trim() || 'Redação New Sports', role: authorRole.trim() || 'Jornalista esportivo' },
        category,
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
        featured,
      });
      setStatus({ type: 'success', text: `Matéria "${created.title}" publicada com sucesso.` });
      resetArticleForm();
      void loadContent();
    } catch (err) {
      setStatus({ type: 'error', text: err instanceof Error ? err.message : 'Falha ao publicar a matéria.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) {
      setStatus({ type: 'error', text: 'Informe o texto da nota rápida.' });
      return;
    }
    setSubmitting(true);
    setStatus(null);
    try {
      await createNote({
        text: noteText.trim(),
        category: noteCategory,
        imageUrl: noteImage.trim() || undefined,
        authorName: noteAuthor.trim() || 'Plantão New Sports',
      });
      setStatus({ type: 'success', text: 'Nota rápida publicada.' });
      setNoteText('');
      setNoteImage('');
      void loadContent();
    } catch (err) {
      setStatus({ type: 'error', text: err instanceof Error ? err.message : 'Falha ao publicar a nota.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteArticle = async (id: string, titleText: string) => {
    if (!window.confirm(`Excluir a matéria "${titleText}"?`)) return;
    try {
      await deleteArticle(id);
      setStatus({ type: 'success', text: 'Matéria removida.' });
      void loadContent();
    } catch (err) {
      setStatus({ type: 'error', text: err instanceof Error ? err.message : 'Falha ao excluir.' });
    }
  };

  const handleDeleteNote = async (id: string) => {
    if (!window.confirm('Excluir esta nota rápida?')) return;
    try {
      await deleteNote(id);
      setStatus({ type: 'success', text: 'Nota removida.' });
      void loadContent();
    } catch (err) {
      setStatus({ type: 'error', text: err instanceof Error ? err.message : 'Falha ao excluir.' });
    }
  };

  if (!token) {
    return (
      <div className="admin-login">
        {/* Logo branco sobre fundo escuro (o painel usa navy no topo) */}
        <div style={{ background: 'var(--color-navy)', border: '1px solid var(--color-line)', padding: '28px 20px 22px', marginBottom: 24 }}>
          <img className="login-logo" src="/logo-ns-white.png" alt="New Sports" />
          <div style={{ color: 'var(--color-neon)', fontSize: 10, fontWeight: 800, letterSpacing: '0.2em' }}>ÁREA DA REDAÇÃO</div>
        </div>
        <h1>Redação</h1>
        <p>
          Acesso restrito à equipe do New Sports. Informe o token de administração
          (ADMIN_TOKEN) para publicar matérias e notas.
        </p>
        <form onSubmit={handleLogin} className="field" style={{ textAlign: 'left' }}>
          <label htmlFor="admin-token">Token de administração</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              id="admin-token"
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="••••••••••••••••"
              autoComplete="off"
            />
            <button className="btn btn-primary" type="submit">
              <Lock size={14} /> Entrar
            </button>
          </div>
        </form>
        {loginError && (
          <p className="inline-alert" role="status" style={{ marginTop: 16, textAlign: 'left' }}>
            {loginError}
          </p>
        )}
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 860, margin: '0 auto' }}>
      <div className="page-intro">
        <span className="eyebrow">Publicação editorial</span>
        <h1>Redação</h1>
        <p>Cadastre matérias e notas esportivas para publicação no portal.</p>
        <button className="btn btn-ghost" onClick={handleLogout} type="button" style={{ marginTop: 14 }}>
          Sair da redação
        </button>
      </div>

      {status && (
        <p className={status.type === 'success' ? 'inline-success' : 'inline-alert'} role="status" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {status.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
          {status.text}
        </p>
      )}

      <div className="tabs" role="tablist" aria-label="Seções da redação">
        <button className={`tab ${tab === 'article' ? 'active' : ''}`} onClick={() => setTab('article')} type="button">
          Nova matéria
        </button>
        <button className={`tab ${tab === 'note' ? 'active' : ''}`} onClick={() => setTab('note')} type="button">
          Nova nota rápida
        </button>
        <button className={`tab ${tab === 'manage' ? 'active' : ''}`} onClick={() => setTab('manage')} type="button">
          Publicadas ({articles.length + notes.length})
        </button>
      </div>

      {tab === 'article' && (
        <form className="editor-form" onSubmit={handlePublishArticle} style={{ marginTop: 24 }}>
          <div className="admin-panel">
            <h2>Publicar matéria</h2>
            <p className="panel-sub">O conteúdo é salvo como HTML e exibido com sanitização (DOMPurify).</p>
            <div style={{ display: 'grid', gap: 16 }}>
              <div className="field">
                <label htmlFor="art-title">Título *</label>
                <input id="art-title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={180} placeholder="Ex: Palmeiras vira sobre o Flamengo no Allianz" />
              </div>
              <div className="field">
                <label htmlFor="art-subtitle">Subtítulo</label>
                <input id="art-subtitle" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} maxLength={300} placeholder="Linha fina da matéria" />
              </div>
              <div className="field">
                <label>Conteúdo *</label>
                <RichEditor value={content} onChange={setContent} placeholder="Escreva o texto completo da matéria aqui..." />
              </div>
              <div className="field">
                <label htmlFor="art-cover">Imagem principal (URL)</label>
                <input id="art-cover" type="url" value={coverImage} onChange={(e) => setCoverImage(e.target.value)} placeholder="https://..." />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="field">
                  <label htmlFor="art-author">Autor</label>
                  <input id="art-author" value={author} onChange={(e) => setAuthor(e.target.value)} maxLength={100} />
                </div>
                <div className="field">
                  <label htmlFor="art-role">Cargo do autor</label>
                  <input id="art-role" value={authorRole} onChange={(e) => setAuthorRole(e.target.value)} maxLength={100} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="field">
                  <label htmlFor="art-category">Categoria</label>
                  <select id="art-category" value={category} onChange={(e) => setCategory(e.target.value as Article['category'])}>
                    {ARTICLE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="art-tags">Tags (separadas por vírgula)</label>
                  <input id="art-tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Palmeiras, Brasileirão, ..." />
                </div>
              </div>
              <label className="check-row">
                <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                Destacar na página inicial
              </label>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button className="btn btn-primary" type="submit" disabled={submitting}>
                  <Send size={14} /> {submitting ? 'Publicando...' : 'Publicar matéria'}
                </button>
                <button className="btn btn-ghost" type="button" onClick={() => setShowPreview((v) => !v)}>
                  {showPreview ? 'Ocultar pré-visualização' : 'Pré-visualizar'}
                </button>
              </div>
              {showPreview && (
                <div className="preview-box">
                  <span className="eyebrow">Pré-visualização (conteúdo sanitizado)</span>
                  <h2 style={{ margin: '10px 0', fontSize: 26, textTransform: 'uppercase' }}>{title || 'Sem título'}</h2>
                  {coverImage && <img src={coverImage} alt="" style={{ width: '100%', maxHeight: 300, objectFit: 'cover', marginBottom: 14 }} />}
                  <div className="article-body" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(content) }} />
                </div>
              )}
            </div>
          </div>
        </form>
      )}

      {tab === 'note' && (
        <form className="editor-form" onSubmit={handlePublishNote} style={{ marginTop: 24 }}>
          <div className="admin-panel">
            <h2>Publicar nota rápida</h2>
            <p className="panel-sub">Flash curto para o feed de notas. Máximo de 800 caracteres.</p>
            <div style={{ display: 'grid', gap: 16 }}>
              <div className="field">
                <label htmlFor="note-text">Texto *</label>
                <textarea id="note-text" value={noteText} onChange={(e) => setNoteText(e.target.value)} required maxLength={800} rows={4} placeholder="Ex: Escalação confirmada: ..." />
              </div>
              <div className="field">
                <label htmlFor="note-category">Categoria</label>
                <select id="note-category" value={noteCategory} onChange={(e) => setNoteCategory(e.target.value as QuickNote['category'])}>
                  {NOTE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="note-image">Imagem (URL, opcional)</label>
                <input id="note-image" type="url" value={noteImage} onChange={(e) => setNoteImage(e.target.value)} placeholder="https://..." />
              </div>
              <div className="field">
                <label htmlFor="note-author">Autor</label>
                <input id="note-author" value={noteAuthor} onChange={(e) => setNoteAuthor(e.target.value)} maxLength={100} />
              </div>
              <div>
                <button className="btn btn-primary" type="submit" disabled={submitting}>
                  <Zap size={14} /> {submitting ? 'Publicando...' : 'Publicar nota'}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {tab === 'manage' && (
        <div style={{ marginTop: 24, display: 'grid', gap: 24 }}>
          <div className="admin-panel">
            <h2>Matérias publicadas ({articles.length})</h2>
            {articles.length === 0 ? (
              <p className="panel-sub">Nenhuma matéria publicada ainda.</p>
            ) : (
              articles.map((a) => (
                <div className="admin-list-row" key={a.id}>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.title}</strong>
                    <small>
                      {a.category} · {formatDateTime(a.publishedAt)}
                    </small>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                    <a className="btn btn-ghost" href={`/noticias/${encodeURIComponent(a.slug)}`}>
                      Ver
                    </a>
                    <button className="btn btn-danger" onClick={() => void handleDeleteArticle(a.id, a.title)} type="button" aria-label={`Excluir ${a.title}`}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="admin-panel">
            <h2>Notas rápidas ({notes.length})</h2>
            {notes.length === 0 ? (
              <p className="panel-sub">Nenhuma nota publicada ainda.</p>
            ) : (
              notes.map((n) => (
                <div className="admin-list-row" key={n.id}>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{n.text}</strong>
                    <small>
                      {n.category} · {formatDateTime(n.publishedAt)}
                    </small>
                  </div>
                  <button className="btn btn-danger" onClick={() => void handleDeleteNote(n.id)} type="button" aria-label="Excluir nota">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

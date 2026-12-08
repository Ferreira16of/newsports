import { useEffect, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import { AlertCircle, Bold, CheckCircle2, ChevronLeft, Eye, FileText, Italic, Link2, List, Lock, PenLine, Quote, Send, Type, Zap } from 'lucide-react';
import type { Article, QuickNote } from '../types';
import { ApiError, createArticle, createNote, deleteArticle, deleteNote, getAdminToken, getArticles, getNotes, setAdminToken } from '../lib/api';
import { slugify } from '../lib/format';
import { ARTICLE_BODY_CSS, renderBody } from '../lib/articleBody';
import EditorRail, { type EditorField } from '../components/EditorRail';
import EditorInfoRail from '../components/EditorInfoRail';
import ManageTable from '../components/ManageTable';
import BrandLogo from '../components/BrandLogo';

type Mode = 'article' | 'note' | 'manage';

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

const ARTICLE_FIELDS: EditorField[] = [
  { id: 'titulo', label: 'Título', required: true },
  { id: 'subtitulo', label: 'Subtítulo' },
  { id: 'conteudo', label: 'Conteúdo', required: true },
  { id: 'capa', label: 'Capa' },
  { id: 'autor', label: 'Autor' },
  { id: 'categoria', label: 'Categoria' },
  { id: 'tags', label: 'Tags' },
  { id: 'destaque', label: 'Destaque' },
];

const NOTE_FIELDS: EditorField[] = [
  { id: 'texto', label: 'Texto', required: true },
  { id: 'categoria', label: 'Categoria' },
  { id: 'imagem', label: 'Imagem' },
  { id: 'autor', label: 'Autor' },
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

/**
 * Redação como editor em 3 colunas (Hygraph): trilho de campos +
 * formulário central + trilho INFO; top bar com Publicar fixo;
 * Gerenciar como tabela (Monday). Login compacto.
 */
export default function AdminView() {
  const [token, setToken] = useState<string | null>(() => getAdminToken());
  const [tokenInput, setTokenInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [mode, setMode] = useState<Mode>('article');
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [articles, setArticles] = useState<Article[]>([]);
  const [notes, setNotes] = useState<QuickNote[]>([]);
  const [activeField, setActiveField] = useState('titulo');
  const [showPreview, setShowPreview] = useState(false);
  const [publishedAt, setPublishedAt] = useState<string | undefined>(undefined);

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
    setPublishedAt(undefined);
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
      setPublishedAt(created.publishedAt);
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

  const scrollToField = (id: string) => {
    setActiveField(id);
    document.getElementById(`field-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (!token) {
    return (
      <div className="admin-login">
        <BrandLogo height={72} className="login-logo" />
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

  const isManage = mode === 'manage';
  const fields = mode === 'note' ? NOTE_FIELDS : ARTICLE_FIELDS;
  const formId = mode === 'note' ? 'admin-note-form' : 'admin-article-form';
  const titleText = mode === 'article' ? 'Nova matéria' : mode === 'note' ? 'Nova nota rápida' : 'Matérias publicadas';
  const charCount = content.replace(/<[^>]*>/g, '').length;

  return (
    <div className="admin-layout">
      {/* Top bar do editor: voltar + título + Pré-visualizar + Publicar fixo. */}
      <div className="editor-topbar">
        {isManage ? (
          <span className="editor-topbar-title">Redação</span>
        ) : (
          <button type="button" className="editor-topbar-back" onClick={() => setMode('manage')}>
            <ChevronLeft size={16} /> Matérias
          </button>
        )}
        <span className="editor-topbar-name">{titleText}</span>
        <span className="editor-topbar-spacer" />
        {!isManage && mode === 'article' && (
          <button className="btn btn-ghost" type="button" onClick={() => setShowPreview((v) => !v)}>
            <Eye size={14} /> {showPreview ? 'Editar' : 'Pré-visualizar'}
          </button>
        )}
        {!isManage && (
          <button className="btn btn-primary" type="submit" form={formId} disabled={submitting}>
            <Send size={14} /> {submitting ? 'Publicando...' : 'Publicar'}
          </button>
        )}
        <button className="btn btn-ghost" onClick={handleLogout} type="button">
          Sair da redação
        </button>
      </div>

      {/* Alternância de modo (compacta, sob a top bar). */}
      <div className="segmented editor-mode-switch" role="group" aria-label="Seções da redação">
        <button type="button" className={`segmented-btn ${mode === 'article' ? 'active' : ''}`} onClick={() => setMode('article')}>
          <FileText size={14} /> Nova matéria
        </button>
        <button type="button" className={`segmented-btn ${mode === 'note' ? 'active' : ''}`} onClick={() => setMode('note')}>
          <Zap size={14} /> Nova nota rápida
        </button>
        <button type="button" className={`segmented-btn ${mode === 'manage' ? 'active' : ''}`} onClick={() => setMode('manage')}>
          <PenLine size={14} /> Publicadas ({articles.length + notes.length})
        </button>
      </div>

      {status && (
        <p className={status.type === 'success' ? 'inline-success' : 'inline-alert'} role="status" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {status.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
          {status.text}
        </p>
      )}

      {isManage ? (
        <div className="admin-manage">
          <ManageTable
            articles={articles}
            notes={notes}
            onDeleteArticle={(id, t) => void handleDeleteArticle(id, t)}
            onDeleteNote={(id) => void handleDeleteNote(id)}
          />
        </div>
      ) : mode === 'article' ? (
        <div className="editor-columns">
          <EditorRail fields={fields} active={activeField} onSelect={scrollToField} />
          <div className="editor-form-col">
            {showPreview ? (
              <div className="editor-preview">
                <style>{ARTICLE_BODY_CSS}</style>
                <span className="eyebrow">Pré-visualização — layout real da matéria</span>
                <h1>{title || 'Sem título'}</h1>
                {subtitle && <p className="editor-preview-subtitle">{subtitle}</p>}
                <p className="editor-preview-byline">
                  Por {author || 'Redação New Sports'} · {category}
                </p>
                {coverImage && <img src={coverImage} alt="" className="editor-preview-cover" />}
                <div className="ns-article-body" dangerouslySetInnerHTML={{ __html: renderBody(content) }} />
                <button className="btn btn-ghost" type="button" onClick={() => setShowPreview(false)}>
                  Voltar a editar
                </button>
              </div>
            ) : (
              <form id={formId} className="editor-form" onSubmit={handlePublishArticle}>
                <div className="field" id="field-titulo">
                  <label htmlFor="art-title">
                    Título <span className="required-badge">Obrigatório</span>
                  </label>
                  <input id="art-title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={180} placeholder="Ex: Palmeiras vira sobre o Flamengo no Allianz" />
                </div>
                <div className="field" id="field-subtitulo">
                  <label htmlFor="art-subtitle">Subtítulo</label>
                  <input id="art-subtitle" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} maxLength={300} placeholder="Linha fina da matéria" />
                </div>
                <div className="field" id="field-conteudo">
                  <label>
                    Conteúdo <span className="required-badge">Obrigatório</span>
                  </label>
                  <RichEditor value={content} onChange={setContent} placeholder="Escreva o texto completo da matéria aqui..." />
                </div>
                <div className="field" id="field-capa">
                  <label htmlFor="art-cover">Imagem principal (URL)</label>
                  <input id="art-cover" type="url" value={coverImage} onChange={(e) => setCoverImage(e.target.value)} placeholder="https://..." />
                </div>
                <div className="editor-form-row" id="field-autor">
                  <div className="field">
                    <label htmlFor="art-author">Autor</label>
                    <input id="art-author" value={author} onChange={(e) => setAuthor(e.target.value)} maxLength={100} />
                  </div>
                  <div className="field">
                    <label htmlFor="art-role">Cargo do autor</label>
                    <input id="art-role" value={authorRole} onChange={(e) => setAuthorRole(e.target.value)} maxLength={100} />
                  </div>
                </div>
                <div className="editor-form-row" id="field-categoria">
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
                  <div className="field" id="field-tags">
                    <label htmlFor="art-tags">Tags (separadas por vírgula)</label>
                    <input id="art-tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Palmeiras, Brasileirão, ..." />
                  </div>
                </div>
                <label className="check-row" id="field-destaque">
                  <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                  Destacar na página inicial
                </label>
              </form>
            )}
          </div>
          <EditorInfoRail
            status={publishedAt ? 'Publicado' : 'Rascunho'}
            slug={slugify(title)}
            charCount={charCount}
            publishedAt={publishedAt}
            featured={featured}
            onToggleFeatured={() => setFeatured((v) => !v)}
          />
        </div>
      ) : (
        <div className="editor-columns">
          <EditorRail fields={fields} active={activeField} onSelect={scrollToField} />
          <div className="editor-form-col">
            <form id={formId} className="editor-form" onSubmit={handlePublishNote}>
              <div className="field" id="field-texto">
                <label htmlFor="note-text">
                  Texto <span className="required-badge">Obrigatório</span>
                </label>
                <textarea id="note-text" value={noteText} onChange={(e) => setNoteText(e.target.value)} required maxLength={800} rows={4} placeholder="Ex: Escalação confirmada: ..." />
              </div>
              <div className="field" id="field-categoria">
                <label htmlFor="note-category">Categoria</label>
                <select id="note-category" value={noteCategory} onChange={(e) => setNoteCategory(e.target.value as QuickNote['category'])}>
                  {NOTE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field" id="field-imagem">
                <label htmlFor="note-image">Imagem (URL, opcional)</label>
                <input id="note-image" type="url" value={noteImage} onChange={(e) => setNoteImage(e.target.value)} placeholder="https://..." />
              </div>
              <div className="field" id="field-autor">
                <label htmlFor="note-author">Autor</label>
                <input id="note-author" value={noteAuthor} onChange={(e) => setNoteAuthor(e.target.value)} maxLength={100} />
              </div>
            </form>
          </div>
          <EditorInfoRail
            status="Rascunho"
            slug=""
            charCount={noteText.length}
            featured={false}
            onToggleFeatured={() => undefined}
            showFeatured={false}
          />
        </div>
      )}
    </div>
  );
}

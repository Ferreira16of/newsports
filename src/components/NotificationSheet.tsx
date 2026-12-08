import { useEffect } from 'react';
import { X } from 'lucide-react';
import NotificationsPanel from './NotificationsPanel';

/**
 * Sheet de notificações (§4.3, SurveyMonkey): o sino da top bar abre
 * este sheet de 360px à direita com a timeline de notificações (o
 * mesmo conteúdo do `NotificationsPanel` — abas Gols/Início/Notícias).
 * O link profundo `/meus-times#notificacoes` continua existindo.
 */
export default function NotificationSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <aside className="notification-sheet" role="dialog" aria-label="Notificações">
        <div className="sheet-head">
          <h2>Notificações</h2>
          <button type="button" className="match-panel-close" onClick={onClose} aria-label="Fechar notificações">
            <X size={17} />
          </button>
        </div>
        <div className="sheet-body">
          <NotificationsPanel />
        </div>
        <div className="sheet-foot">
          <a className="btn btn-ghost" href="/meus-times#notificacoes" onClick={onClose}>
            Ver todas em Meus times
          </a>
        </div>
      </aside>
    </>
  );
}

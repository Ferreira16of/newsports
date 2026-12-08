import { useEffect, useState } from 'react';
import { isAuthAvailable, supabase } from '../lib/supabase';
import { translateAuthError } from '../lib/auth-utils';
import { navigate } from '../lib/router';

/**
 * /auth/callback — retorno dos links do Supabase Auth (confirmação de
 * e-mail e recuperação de senha).
 *
 * Fluxo: PKCE — o link traz `?code=...`, trocado por sessão com
 * exchangeCodeForSession. O fluxo implícito antigo (#access_token na
 * URL) é detectado sozinho pelo cliente (detectSessionInUrl) na
 * criação; aqui só confirmamos a sessão com getSession. Depois:
 * - type=recovery → /entrar?mode=reset (definir a nova senha);
 * - senão → `next` (ou /).
 */
export default function AuthCallbackView() {
  const [status, setStatus] = useState<'loading' | 'error'>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');
      const type = params.get('type');
      const next = params.get('next') || '/';
      const errorDescription = params.get('error_description') || params.get('error');
      if (errorDescription) {
        if (active) {
          setError(translateAuthError(errorDescription));
          setStatus('error');
        }
        return;
      }
      if (!isAuthAvailable || !supabase) {
        if (active) {
          setError('Login indisponível neste ambiente.');
          setStatus('error');
        }
        return;
      }
      try {
        if (code) await supabase.auth.exchangeCodeForSession(code);
        const { data } = await supabase.auth.getSession();
        if (!data.session) throw new Error('Não foi possível confirmar a sessão.');
        if (!active) return;
        navigate(type === 'recovery' ? '/entrar?mode=reset' : next);
      } catch (err) {
        if (active) {
          setError(translateAuthError(err));
          setStatus('error');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (status === 'error') {
    return (
      <div className="auth-page">
        <section className="auth-card" aria-label="Link inválido">
          <img src="/logo-ns.svg" alt="New Sports" height={36} />
          <h1>Não foi possível confirmar</h1>
          <p className="inline-alert" role="alert">
            {error || 'O link é inválido ou expirou.'}
          </p>
          <a className="btn btn-primary" href="/entrar">
            Voltar para o login
          </a>
        </section>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <section className="auth-card" aria-label="Confirmando login">
        <img src="/logo-ns.svg" alt="New Sports" height={36} />
        <h1>Confirmando...</h1>
        <p className="auth-subtitle">Só um instante enquanto confirmamos seu acesso.</p>
      </section>
    </div>
  );
}

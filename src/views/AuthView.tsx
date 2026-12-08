import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { LogIn, Mail, UserPlus } from 'lucide-react';
import { isAuthAvailable, supabase } from '../lib/supabase';
import { translateAuthError, validateAuthInput } from '../lib/auth-utils';
import { navigate } from '../lib/router';

type AuthMode = 'login' | 'signup' | 'forgot' | 'reset';

function readParams(): { mode: AuthMode; next: string } {
  const params = new URLSearchParams(window.location.search);
  const rawMode = params.get('mode');
  const mode: AuthMode =
    rawMode === 'signup' || rawMode === 'forgot' || rawMode === 'reset' ? rawMode : 'login';
  const next = params.get('next') || '/';
  return { mode, next };
}

/**
 * /entrar — Entrar / Criar conta / Esqueci a senha / Definir nova
 * senha (após o retorno do link de recuperação). E-mail + senha,
 * validação local (e-mail válido, senha mínima 6) e erros do Supabase
 * traduzidos para pt-BR. Confirmação de e-mail: comportamento padrão
 * do Supabase (link por e-mail, nada desligado).
 *
 * Sem as env vars do Supabase, a página mostra "login indisponível"
 * em vez de quebrar.
 */
export default function AuthView() {
  const [mode, setMode] = useState<AuthMode>(() => readParams().mode);
  const [next] = useState(() => readParams().next);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string; confirmPassword?: string }>({});
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  // Voltar/avançar do navegador troca o modo pela URL.
  useEffect(() => {
    const sync = () => setMode(readParams().mode);
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  if (!isAuthAvailable || !supabase) {
    return (
      <div className="auth-page">
        <section className="auth-card" aria-label="Login indisponível">
          <img src="/logo-ns.svg" alt="New Sports" height={36} />
          <h1>Login indisponível</h1>
          <p>
            O login com e-mail e senha ainda não está configurado neste ambiente. Seus times e
            alertas continuam salvos só neste navegador.
          </p>
          <a className="btn btn-primary" href="/meus-times">
            Voltar para Meus times
          </a>
        </section>
      </div>
    );
  }

  const client = supabase;

  const go = (targetMode: AuthMode) => {
    setMode(targetMode);
    setError('');
    setInfo('');
    setFieldErrors({});
    const params = new URLSearchParams(window.location.search);
    params.set('mode', targetMode);
    navigate(`/entrar?${params.toString()}`);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setInfo('');
    const needsPassword = mode !== 'forgot';
    const errors = validateAuthInput(email, password, mode === 'signup' ? confirmPassword : undefined);
    const relevant = needsPassword ? errors : { email: errors.email };
    setFieldErrors(relevant);
    if (Object.values(relevant).some(Boolean)) return;

    setBusy(true);
    try {
      if (mode === 'login') {
        const { error: authError } = await client.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
        navigate(next);
      } else if (mode === 'signup') {
        const { data, error: authError } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
        });
        if (authError) throw authError;
        if (data.session) {
          navigate(next);
        } else {
          setInfo(
            'Conta criada! Enviamos um e-mail de confirmação — abra o link para ativar sua conta e entrar.',
          );
        }
      } else if (mode === 'forgot') {
        const { error: authError } = await client.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/callback?type=recovery`,
        });
        if (authError) throw authError;
        setInfo('Se existir uma conta com esse e-mail, enviamos o link para redefinir a senha.');
      } else {
        const { error: authError } = await client.auth.updateUser({ password });
        if (authError) throw authError;
        setInfo('Senha atualizada! Você já pode usar o New Sports com a nova senha.');
        window.setTimeout(() => navigate('/'), 1200);
      }
    } catch (err) {
      setError(translateAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const titles: Record<AuthMode, { title: string; subtitle: string; submit: string }> = {
    login: {
      title: 'Entrar',
      subtitle: 'Entre com seu e-mail e senha para salvar seus times na conta.',
      submit: 'Entrar',
    },
    signup: {
      title: 'Criar conta',
      subtitle: 'Crie sua conta para levar seus times e alertas para qualquer aparelho.',
      submit: 'Criar conta',
    },
    forgot: {
      title: 'Esqueci a senha',
      subtitle: 'Enviamos um link para redefinir sua senha por e-mail.',
      submit: 'Enviar link de recuperação',
    },
    reset: {
      title: 'Definir nova senha',
      subtitle: 'Escolha a nova senha da sua conta.',
      submit: 'Salvar nova senha',
    },
  };
  const copy = titles[mode];

  return (
    <div className="auth-page">
      <section className="auth-card" aria-label={copy.title}>
        <img src="/logo-ns.svg" alt="New Sports" height={36} />
        <h1>{copy.title}</h1>
        <p className="auth-subtitle">{copy.subtitle}</p>

        {(mode === 'login' || mode === 'signup') && (
          <div className="segmented auth-tabs" role="tablist" aria-label="Entrar ou criar conta">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`segmented-btn ${mode === 'login' ? 'active' : ''}`}
              onClick={() => go('login')}
            >
              <LogIn size={14} /> Entrar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              className={`segmented-btn ${mode === 'signup' ? 'active' : ''}`}
              onClick={() => go('signup')}
            >
              <UserPlus size={14} /> Criar conta
            </button>
          </div>
        )}

        <form className="auth-form" onSubmit={(e) => void submit(e)} noValidate>
          <div className="field">
            <label htmlFor="auth-email">E-mail</label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@exemplo.com"
              aria-invalid={Boolean(fieldErrors.email)}
            />
            {fieldErrors.email && (
              <p className="auth-field-error" role="alert">
                {fieldErrors.email}
              </p>
            )}
          </div>

          {mode !== 'forgot' && (
            <div className="field">
              <label htmlFor="auth-password">{mode === 'reset' ? 'Nova senha' : 'Senha'}</label>
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo de 6 caracteres"
                aria-invalid={Boolean(fieldErrors.password)}
              />
              {fieldErrors.password && (
                <p className="auth-field-error" role="alert">
                  {fieldErrors.password}
                </p>
              )}
            </div>
          )}

          {mode === 'signup' && (
            <div className="field">
              <label htmlFor="auth-confirm">Confirmar senha</label>
              <input
                id="auth-confirm"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita a senha"
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
              />
              {fieldErrors.confirmPassword && (
                <p className="auth-field-error" role="alert">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>
          )}

          {error && (
            <p className="inline-alert" role="alert">
              {error}
            </p>
          )}
          {info && (
            <p className="inline-info" role="status">
              {info}
            </p>
          )}

          <button className="btn btn-primary auth-submit" type="submit" disabled={busy}>
            {mode === 'forgot' && <Mail size={15} />}
            {busy ? 'Aguarde...' : copy.submit}
          </button>
        </form>

        <div className="auth-links">
          {mode === 'login' && (
            <button type="button" className="settings-reset" onClick={() => go('forgot')}>
              Esqueci a senha
            </button>
          )}
          {(mode === 'forgot' || mode === 'reset') && (
            <button type="button" className="settings-reset" onClick={() => go('login')}>
              Voltar para o login
            </button>
          )}
          {mode === 'signup' && (
            <p>
              Ao criar a conta, seus times e alertas deste navegador migram para ela na primeira entrada.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

import React, { useState } from 'react';
import { useAuth, AuthModalTab } from '../context/AuthContext';
import { 
  X, 
  Mail, 
  Lock, 
  User as UserIcon, 
  AlertCircle, 
  CheckCircle2, 
  ArrowRight, 
  ShieldCheck, 
  Flame,
  KeyRound
} from 'lucide-react';

export const AuthModal: React.FC = () => {
  const { 
    isAuthModalOpen, 
    closeAuthModal, 
    authModalTab, 
    setAuthModalTab, 
    loginGoogle, 
    loginEmail, 
    registerEmail, 
    forgotPassword 
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isAuthModalOpen) return null;

  const getFriendlyErrorMessage = (err: any): string => {
    const code = err.code || err.message || '';
    if (code.includes('auth/invalid-credential') || code.includes('auth/wrong-password') || code.includes('auth/user-not-found')) {
      return 'E-mail ou senha inválidos. Por favor, verifique os dados.';
    }
    if (code.includes('auth/email-already-in-use')) {
      return 'Este e-mail já está cadastrado. Tente fazer login ou recupere sua senha.';
    }
    if (code.includes('auth/weak-password')) {
      return 'A senha é muito fraca. Utilize pelo menos 6 caracteres.';
    }
    if (code.includes('auth/invalid-email')) {
      return 'Por favor, informe um endereço de e-mail válido.';
    }
    if (code.includes('auth/popup-closed-by-user')) {
      return 'Login com Google cancelado.';
    }
    if (code.includes('auth/network-request-failed')) {
      return 'Falha de conexão com a rede. Verifique sua internet.';
    }
    return err.message || 'Ocorreu um erro ao processar sua solicitação.';
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      await loginGoogle();
    } catch (err: any) {
      setErrorMsg(getFriendlyErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      if (authModalTab === 'login') {
        if (!email || !password) {
          throw new Error('Preencha seu e-mail e senha.');
        }
        await loginEmail(email, password);
      } else if (authModalTab === 'register') {
        if (!email || !password || !name) {
          throw new Error('Preencha todos os campos para criar sua conta.');
        }
        if (password.length < 6) {
          throw new Error('A senha deve ter no mínimo 6 caracteres.');
        }
        await registerEmail(email, password, name);
      } else if (authModalTab === 'forgot') {
        if (!email) {
          throw new Error('Informe seu e-mail para receber as instruções de recuperação.');
        }
        await forgotPassword(email);
        setSuccessMsg(`Instruções de redefinição de senha enviadas para ${email}. Verifique sua caixa de entrada e spam!`);
      }
    } catch (err: any) {
      setErrorMsg(getFriendlyErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={closeAuthModal}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-bold uppercase tracking-wider mb-2">
            <Flame className="w-3.5 h-3.5" />
            <span>CONTA NEW SPORTS</span>
          </div>
          <h2 className="font-display font-black text-2xl sm:text-3xl text-white uppercase tracking-tight">
            {authModalTab === 'login' && 'Entrar na Conta'}
            {authModalTab === 'register' && 'Criar sua Conta'}
            {authModalTab === 'forgot' && 'Recuperar Senha'}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {authModalTab === 'login' && 'Acesse seus times favoritos, alertas em tempo real e preferências.'}
            {authModalTab === 'register' && 'Cadastre-se gratuitamente para personalizar seus clubes e placares.'}
            {authModalTab === 'forgot' && 'Digite seu e-mail cadastrado para receber o link de redefinição de senha.'}
          </p>
        </div>

        {/* Google One-Click Login Button */}
        {authModalTab !== 'forgot' && (
          <div className="mb-6">
            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-sm transition-all shadow-md active:scale-98 cursor-pointer disabled:opacity-50"
            >
              {/* Google G Logo SVG */}
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98Z"
                />
              </svg>
              <span>{authModalTab === 'login' ? 'Entrar com o Google' : 'Criar conta com o Google'}</span>
            </button>

            {/* Divider */}
            <div className="relative flex items-center justify-center my-5">
              <div className="border-t border-slate-800 w-full" />
              <span className="bg-slate-900 px-3 text-[11px] font-mono text-slate-500 uppercase tracking-widest absolute">
                ou com e-mail
              </span>
            </div>
          </div>
        )}

        {/* Error / Success Feedback */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-red-950/50 border border-red-500/50 text-red-300 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/50 text-emerald-300 text-xs flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {authModalTab === 'register' && (
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Seu Nome Completo
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Carlos Silva"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Endereço de E-mail
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu.email@exemplo.com"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>
          </div>

          {authModalTab !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Senha
                </label>
                {authModalTab === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setSuccessMsg(null);
                      setAuthModalTab('forgot');
                    }}
                    className="text-xs text-emerald-400 hover:text-emerald-300 font-medium"
                  >
                    Esqueceu a senha?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
              {authModalTab === 'register' && (
                <p className="text-[11px] text-slate-500 mt-1">Mínimo de 6 caracteres.</p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm uppercase tracking-wider transition-all shadow-lg shadow-emerald-950/50 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
          >
            {submitting ? (
              <span>Processando...</span>
            ) : (
              <>
                {authModalTab === 'login' && <span>Acessar Minha Conta</span>}
                {authModalTab === 'register' && <span>Criar Conta Grátis</span>}
                {authModalTab === 'forgot' && <span>Enviar E-mail de Recuperação</span>}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Footer Navigation */}
        <div className="mt-6 pt-4 border-t border-slate-800 text-center text-xs text-slate-400">
          {authModalTab === 'login' && (
            <p>
              Não tem uma conta?{' '}
              <button
                onClick={() => {
                  setErrorMsg(null);
                  setSuccessMsg(null);
                  setAuthModalTab('register');
                }}
                className="text-emerald-400 font-bold hover:underline"
              >
                Cadastre-se agora
              </button>
            </p>
          )}

          {authModalTab === 'register' && (
            <p>
              Já possui uma conta?{' '}
              <button
                onClick={() => {
                  setErrorMsg(null);
                  setSuccessMsg(null);
                  setAuthModalTab('login');
                }}
                className="text-emerald-400 font-bold hover:underline"
              >
                Faça login
              </button>
            </p>
          )}

          {authModalTab === 'forgot' && (
            <p>
              Lembrou sua senha?{' '}
              <button
                onClick={() => {
                  setErrorMsg(null);
                  setSuccessMsg(null);
                  setAuthModalTab('login');
                }}
                className="text-emerald-400 font-bold hover:underline"
              >
                Voltar para o login
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

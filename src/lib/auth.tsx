import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isAuthAvailable, supabase } from './supabase';
import { migrateLocalToAccount } from './account';
import { signOutUser } from './auth-utils';

export interface AuthState {
  /** false quando as env vars do Supabase faltam (login indisponível, sem crash). */
  authAvailable: boolean;
  /** true enquanto a sessão inicial ainda está sendo lida. */
  loading: boolean;
  user: User | null;
  session: Session | null;
  accessToken: string | null;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  authAvailable: isAuthAvailable,
  loading: true,
  user: null,
  session: null,
  accessToken: null,
  signOut: async () => undefined,
});

/**
 * Sessão persistente (padrão do Supabase: token guardado e renovado
 * sozinho). Na primeira entrada de cada usuário, migra o localStorage
 * (times + preferências) para a conta — ver lib/account.ts.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setLoading(false);
      return;
    }
    let active = true;
    void client.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setLoading(false);
    });
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, newSession) => {
      if (!active) return;
      setSession(newSession);
      setLoading(false);
      if (newSession?.user) {
        void migrateLocalToAccount(client, newSession.user.id).catch(() => undefined);
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      authAvailable: isAuthAvailable,
      loading,
      user: session?.user ?? null,
      session,
      accessToken: session?.access_token ?? null,
      signOut: () => signOutUser(supabase),
    }),
    [loading, session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  return useContext(AuthContext);
}

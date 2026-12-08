-- 003_theme.sql — tema claro/escuro/sistema (§9.3 da especificação).
-- Nova coluna `theme` em `user_prefs` (valores 'light' | 'dark' |
-- 'system', padrão 'system'). Sem mudança de RLS: a policy "own
-- user_prefs" já cobre a linha do usuário. Sem login, o tema fica só
-- em localStorage (`ns-theme`); logado, a conta é a fonte e o
-- localStorage é o espelho (mesmo padrão de times/prefs da fase 2).
alter table public.user_prefs
  add column if not exists theme text
  check (theme in ('light', 'dark', 'system'))
  default 'system';

import type { Match } from '../types';
import { isLive } from './format';

export type LiveRefreshResult = { ok: true; data: Match[] } | { ok: false };

/**
 * Aplica o resultado de um refresh do ao vivo sobre a lista anterior.
 * Sucesso substitui a lista (só com jogos ao vivo — o filtro é o
 * mesmo que a view usava); falha MANTÉM a última lista boa em vez de
 * zerá-la. É o que impede a sidebar/rail/tab bar de dizer "nenhum
 * jogo ao vivo" enquanto o hub ainda mostra os jogos: com uma única
 * fonte de verdade (App), um erro de rede não apaga o placar.
 */
export function applyLiveRefresh(
  prev: Match[],
  result: LiveRefreshResult,
): { live: Match[]; failed: boolean } {
  if (!result.ok) return { live: prev, failed: true };
  const data = Array.isArray(result.data) ? result.data : [];
  return { live: data.filter(isLive), failed: false };
}

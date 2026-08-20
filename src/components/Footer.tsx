import React from 'react';
import { BrandLogo } from './BrandLogo';
import { useApp } from '../context/AppContext';
import { Trophy, Radio, Shield, Zap, Sparkles } from 'lucide-react';

export const Footer: React.FC = () => {
  const { navigateTo } = useApp();

  return (
    <footer className="bg-slate-950 border-t border-slate-800/80 pt-12 pb-8 mt-16 text-slate-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-slate-800/80">
          {/* Col 1: Brand & Bio */}
          <div className="space-y-4 md:col-span-1">
            <BrandLogo size="lg" />
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              O portal de notícias esportivas definitivo com placares de futebol em tempo real, incidentes minuto a minuto, gols, cartões, notas exclusivas e notificações instantâneas.
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-400 font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Sistemas de monitoramento ativo 24/7</span>
            </div>
          </div>

          {/* Col 2: Seções */}
          <div>
            <h4 className="font-display font-bold text-sm uppercase text-white tracking-wider mb-3">
              Navegação
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <button onClick={() => navigateTo('/')} className="hover:text-emerald-400 transition-colors">
                  Página Inicial
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('/ao-vivo')} className="hover:text-emerald-400 transition-colors flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                  Futebol Ao Vivo
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('/noticias')} className="hover:text-emerald-400 transition-colors">
                  Todas as Matérias
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('/notas')} className="hover:text-emerald-400 transition-colors">
                  Notas Rápidas
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('/calendario')} className="hover:text-emerald-400 transition-colors">
                  Calendário de Jogos
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('/meus-times')} className="hover:text-emerald-400 transition-colors">
                  Meus Times & Alertas
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Competições */}
          <div>
            <h4 className="font-display font-bold text-sm uppercase text-white tracking-wider mb-3">
              Competições
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <button onClick={() => navigateTo('/noticias?cat=Futebol%20Brasileiro')} className="hover:text-emerald-400 transition-colors">
                  Brasileirão Série A
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('/noticias?cat=Champions%20League')} className="hover:text-emerald-400 transition-colors">
                  UEFA Champions League
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('/noticias?cat=Internacional')} className="hover:text-emerald-400 transition-colors">
                  Premier League
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('/noticias?cat=Libertadores')} className="hover:text-emerald-400 transition-colors">
                  Copa Libertadores
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('/noticias?cat=Mercado%20da%20Bola')} className="hover:text-emerald-400 transition-colors">
                  Mercado da Bola & Transferências
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('/noticias?cat=Seleção')} className="hover:text-emerald-400 transition-colors">
                  Seleção Brasileira
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: Painel & Alertas */}
          <div>
            <h4 className="font-display font-bold text-sm uppercase text-white tracking-wider mb-3">
              Painel & Alertas
            </h4>
            <p className="text-xs text-slate-400 mb-3">
              Acompanhe gols do seu clube com som de apito, incidentes em tempo real e publicação de reportagens.
            </p>
            <div className="space-y-2">
              <button
                onClick={() => navigateTo('/admin')}
                className="w-full text-center px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-emerald-500 text-xs font-bold text-slate-200 hover:text-white transition-all block"
              >
                ⚙️ Painel de Publicação (Admin)
              </button>
              <button
                onClick={() => navigateTo('/meus-times')}
                className="w-full text-center px-4 py-2.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 hover:bg-emerald-600/30 text-xs font-bold text-emerald-400 transition-all block"
              >
                🔔 Gerenciar Notificações Web
              </button>
            </div>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} New Sports Portal. Todos os direitos reservados.</p>
          <div className="flex items-center gap-4">
            <span>Privacidade</span>
            <span>•</span>
            <span>Termos de Uso</span>
            <span>•</span>
            <span>API Sofascore Live Provider</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

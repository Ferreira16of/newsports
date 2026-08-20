import React, { useState, useEffect } from 'react';
import { Bell, Check, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getNotificationPermission } from '../utils/notifications';

export const PushBanner: React.FC = () => {
  const { requestPush, preferences, updatePreferences } = useApp();
  const [show, setShow] = useState(false);
  const [permissionState, setPermissionState] = useState<string>('default');

  useEffect(() => {
    const perm = getNotificationPermission();
    setPermissionState(perm);
    const dismissed = localStorage.getItem('ns_push_banner_dismissed');
    if (perm === 'default' && !dismissed) {
      // Show after 2 seconds
      const timer = setTimeout(() => setShow(true), 2000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleEnable = async () => {
    const granted = await requestPush();
    if (granted) {
      setPermissionState('granted');
      setShow(false);
    } else {
      setPermissionState('denied');
      setShow(false);
    }
  };

  const handleDismiss = () => {
    setShow(false);
    localStorage.setItem('ns_push_banner_dismissed', 'true');
  };

  if (!show || permissionState === 'granted') return null;

  return (
    <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-950 border-y border-emerald-500/30 py-3 px-4 relative">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5 animate-bounce" />
          </div>
          <div>
            <p className="font-bold text-white flex items-center gap-1.5">
              <span>Quer receber alertas de Gols e Notícias do New Sports em tempo real?</span>
              <Sparkles className="w-4 h-4 text-emerald-400" />
            </p>
            <p className="text-xs text-slate-300">
              Notificações instantâneas de gols do seu time, cartões e matérias exclusivas.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
          <button
            onClick={handleEnable}
            className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md shadow-emerald-950 flex items-center gap-1.5 transition-all transform active:scale-95 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            Ativar Notificações
          </button>
          <button
            onClick={handleDismiss}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            title="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

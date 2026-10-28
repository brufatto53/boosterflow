import React from 'react';
import { ShieldCheck, ShieldAlert, Minus, Square, X, Zap, Key } from 'lucide-react';
import { LicenseState } from '../types';

interface HeaderProps {
  isAdmin: boolean;
  license: LicenseState | null;
  onOpenLicenseModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({ isAdmin, license, onOpenLicenseModal }) => {
  const getApi = () => window.boosterflow || window.winpulse;

  const handleMinimize = () => getApi()?.minimizeWindow();
  const handleMaximize = () => getApi()?.maximizeWindow();
  const handleClose = () => getApi()?.closeWindow();

  return (
    <header className="h-11 bg-winDark-900 border-b border-white/5 flex items-center justify-between px-3 titlebar-drag select-none z-50">
      {/* Brand & Admin Badge */}
      <div className="flex items-center gap-3 no-drag">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-md bg-gradient-to-br from-cyan-400 via-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/25">
            <Zap className="w-3.5 h-3.5 text-white fill-white" />
          </div>
          <span className="text-xs font-bold tracking-wide text-slate-100">
            Booster <span className="text-cyan-400 font-extrabold">Flow</span>
          </span>
          <span className="text-[10px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-1.5 py-0.5 rounded font-mono font-bold">
            PRO
          </span>
        </div>

        {isAdmin ? (
          <div className="flex items-center gap-1 text-[11px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full">
            <ShieldCheck className="w-3 h-3" />
            <span>Administrador</span>
          </div>
        ) : (
          <div className="flex items-center gap-1 text-[11px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full">
            <ShieldAlert className="w-3 h-3" />
            <span>Usuário Padrão</span>
          </div>
        )}
      </div>

      {/* Trial Countdown & Controls */}
      <div className="flex items-center gap-2 no-drag">
        {license && (
          <button
            onClick={onOpenLicenseModal}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all ${
              license.status === 'active'
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
                : license.status === 'expired'
                ? 'bg-rose-500/20 border-rose-500/40 text-rose-300 hover:bg-rose-500/30 animate-pulse'
                : 'bg-cyan-500/15 border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/25'
            }`}
          >
            <Key className="w-3 h-3" />
            <span>
              {license.status === 'active'
                ? 'Licença Booster Flow Ativa'
                : license.status === 'expired'
                ? 'Teste Expirado - Ativar'
                : `Teste Gratuito: ${license.trialDaysRemaining} dias`}
            </span>
          </button>
        )}

        {/* Window controls */}
        <div className="flex items-center ml-2 border-l border-white/10 pl-2">
          <button
            onClick={handleMinimize}
            className="w-8 h-8 rounded hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
            title="Minimizar"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleMaximize}
            className="w-8 h-8 rounded hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
            title="Maximizar"
          >
            <Square className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded hover:bg-rose-600 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
            title="Fechar"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};

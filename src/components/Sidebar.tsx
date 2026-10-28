import React from 'react';
import {
  LayoutDashboard,
  Stethoscope,
  Zap,
  Gauge,
  Rocket,
  HardDrive,
  Activity,
  RotateCcw,
  Settings,
  ShieldCheck,
  Cpu,
  Layers,
  Monitor,
  CreditCard
} from 'lucide-react';

export type NavTab =
  | 'dashboard'
  | 'diagnosis'
  | 'cpu'
  | 'ram'
  | 'gpu'
  | 'optimizer'
  | 'benchmark'
  | 'startup'
  | 'storage'
  | 'monitor'
  | 'restoration'
  | 'license'
  | 'settings';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  issuesCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onSelectTab, issuesCount }) => {
  const navItems = [
    { id: 'dashboard', label: 'Visão Geral', icon: LayoutDashboard },
    { id: 'diagnosis', label: 'Diagnóstico Geral', icon: Stethoscope, badge: issuesCount > 0 ? issuesCount : undefined },
    { id: 'cpu', label: 'Diagnóstico CPU', icon: Cpu },
    { id: 'ram', label: 'Diagnóstico RAM', icon: Layers },
    { id: 'gpu', label: 'Diagnóstico GPU', icon: Monitor },
    { id: 'optimizer', label: 'Motor & Perfis', icon: Zap },
    { id: 'benchmark', label: 'Benchmark', icon: Gauge },
    { id: 'startup', label: 'Inicialização & Apps', icon: Rocket },
    { id: 'storage', label: 'Limpeza de Disco', icon: HardDrive },
    { id: 'monitor', label: 'Monitor em Tempo Real', icon: Activity },
    { id: 'restoration', label: 'Snapshots & Rollback', icon: RotateCcw },
    { id: 'license', label: 'Assinatura & Licença', icon: CreditCard },
    { id: 'settings', label: 'Configurações', icon: Settings },
  ];

  return (
    <aside className="w-56 bg-winDark-800 border-r border-white/5 flex flex-col justify-between p-2 select-none">
      <div className="space-y-1">
        <div className="px-3 py-2 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
          Módulos Booster Flow
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id as NavTab)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/10 text-cyan-300 border border-cyan-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span className="bg-amber-500/20 text-amber-400 text-[10px] font-bold px-1.5 py-0.5 rounded-full border border-amber-500/30">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Safety Assurance Footer */}
      <div className="p-3 bg-white/[0.02] border border-white/5 rounded-lg text-[11px] text-slate-400">
        <div className="flex items-center gap-1.5 text-cyan-400 font-medium mb-1">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Comprovação Real</span>
        </div>
        <p className="text-[10px] text-slate-500 leading-relaxed">
          Nenhuma alteração é marcada como concluída sem validação no sistema operacional e medição antes/depois.
        </p>
      </div>
    </aside>
  );
};

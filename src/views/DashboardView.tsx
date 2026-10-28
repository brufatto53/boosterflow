import React from 'react';
import { HealthGauge } from '../components/HealthGauge';
import { DiagnosisReport } from '../types';
import {
  Cpu,
  HardDrive,
  Monitor,
  Zap,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Gauge
} from 'lucide-react';

interface DashboardViewProps {
  report: DiagnosisReport | null;
  isLoading: boolean;
  onRunScan: () => void;
  onNavigateTab: (tab: any) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  report,
  isLoading,
  onRunScan,
  onNavigateTab,
}) => {
  if (!report && isLoading) {
    return (
      <div className="h-full flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 rounded-full border-2 border-cyan-500 border-t-transparent animate-spin" />
        <p className="text-sm text-slate-400 font-medium">Inspecionando hardware e subsistemas do Windows com o Booster Flow...</p>
      </div>
    );
  }

  const score = report?.healthScore ?? 80;
  const issues = report?.issues ?? [];
  const criticalCount = issues.filter((i) => i.severity === 'CRITICAL' || i.severity === 'HIGH').length;

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto overflow-y-auto max-h-full">
      {/* Top Banner: Health Score & Quick Actions */}
      <div className="glass-panel p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-center gap-6 z-10">
          <HealthGauge score={score} size={160} />
          <div className="space-y-2 text-center md:text-left">
            <div className="flex items-center gap-2 justify-center md:justify-start">
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                Índice de Saúde Operacional
              </span>
              <span className="text-xs text-slate-400">
                Avaliado em: {report ? new Date(report.timestamp).toLocaleTimeString() : 'N/A'}
              </span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              {score >= 85
                ? 'Seu Windows está em Ótimo Estado'
                : score >= 70
                ? 'Otimizações Recomendadas Detectadas'
                : 'Ajustes Prioritários Necessários'}
            </h2>
            <p className="text-xs text-slate-400 max-w-lg leading-relaxed">
              O motor de diagnóstico identificou{' '}
              <strong className="text-slate-200">{issues.length} pontos de atenção</strong> no computador,
              sendo {criticalCount > 0 ? <span className="text-rose-400 font-bold">{criticalCount} de alta prioridade</span> : 'nenhum crítico'}.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2.5 w-full md:w-auto z-10">
          <button
            onClick={() => onNavigateTab('optimizer')}
            className="flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-xs px-5 py-3 rounded-xl shadow-lg shadow-cyan-500/25 transition-all"
          >
            <Zap className="w-4 h-4 fill-white" />
            <span>Otimizar & Medir Desempenho</span>
          </button>

          <button
            onClick={() => onNavigateTab('benchmark')}
            className="flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white font-medium text-xs px-4 py-2.5 rounded-xl border border-white/10 transition-all"
          >
            <Gauge className="w-3.5 h-3.5 text-cyan-400" />
            <span>Executar Benchmark</span>
          </button>
        </div>
      </div>

      {/* Hardware Snapshot Grid */}
      {report && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* CPU Card */}
          <div className="glass-card p-4 rounded-xl flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div className="truncate">
              <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-400">Processador</span>
              <p className="text-xs font-bold text-white truncate" title={report.hardware.cpu.name}>
                {report.hardware.cpu.name}
              </p>
              <span className="text-[10px] text-slate-400">
                {report.hardware.cpu.cores} Núcleos / {report.hardware.cpu.threads} Threads
              </span>
            </div>
          </div>

          {/* RAM Card */}
          <div className="glass-card p-4 rounded-xl flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-400">Memória RAM</span>
              <p className="text-xs font-bold text-white">
                {report.hardware.ram.usedGB} GB de {report.hardware.ram.totalGB} GB
              </p>
              <div className="w-28 bg-white/10 rounded-full h-1.5 mt-1 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    report.hardware.ram.percentUsed > 80 ? 'bg-rose-500' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${report.hardware.ram.percentUsed}%` }}
                />
              </div>
            </div>
          </div>

          {/* GPU Card */}
          <div className="glass-card p-4 rounded-xl flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <Monitor className="w-5 h-5" />
            </div>
            <div className="truncate">
              <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-400">Placa de Vídeo</span>
              <p className="text-xs font-bold text-white truncate" title={report.hardware.gpu[0]?.name || 'N/A'}>
                {report.hardware.gpu[0]?.name || 'Adaptador de Vídeo'}
              </p>
              <span className="text-[10px] text-slate-400">
                VRAM: {report.hardware.gpu[0]?.vramGB || 4} GB Dedicados
              </span>
            </div>
          </div>

          {/* Storage Card */}
          <div className="glass-card p-4 rounded-xl flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
              <HardDrive className="w-5 h-5" />
            </div>
            <div className="truncate">
              <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-400">Unidade C:</span>
              <p className="text-xs font-bold text-white">
                {report.hardware.storage[0]?.freeSpaceGB ?? 'N/A'} GB Livres
              </p>
              <span className="text-[10px] text-slate-400">
                {report.hardware.storage[0]?.mediaType || 'SSD'} - Total {report.hardware.storage[0]?.sizeGB} GB
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Issues & Quick Diagnostics Section */}
      <div className="glass-panel p-5 rounded-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-bold text-white tracking-wide">
              Resumo dos Problemas Detectados ({issues.length})
            </h3>
          </div>
          <button
            onClick={() => onNavigateTab('diagnosis')}
            className="flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 font-medium"
          >
            <span>Ver Diagnóstico Completo</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-2.5">
          {issues.slice(0, 4).map((issue) => (
            <div
              key={issue.id}
              className="p-3 bg-white/[0.02] border border-white/5 hover:border-white/10 rounded-xl flex items-start justify-between gap-4 transition-colors"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                      issue.severity === 'CRITICAL'
                        ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        : issue.severity === 'HIGH'
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                    }`}
                  >
                    {issue.severity}
                  </span>
                  <span className="text-xs font-semibold text-slate-200">{issue.title}</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{issue.description}</p>
                <div className="flex items-center gap-3 text-[10px] text-slate-500 pt-1 font-mono">
                  <span>Evidência: {issue.evidence}</span>
                </div>
              </div>

              <button
                onClick={() => onNavigateTab('optimizer')}
                className="shrink-0 text-xs text-cyan-400 hover:text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 px-2.5 py-1.5 rounded-lg border border-cyan-500/20 transition-all font-medium"
              >
                Ajustar
              </button>
            </div>
          ))}

          {issues.length === 0 && (
            <div className="py-8 text-center text-slate-500 text-xs flex flex-col items-center gap-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-400" />
              <span>Nenhum gargalo detectado! Sistema operando em nível excelente.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

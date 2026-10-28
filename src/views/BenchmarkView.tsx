import React, { useState, useEffect } from 'react';
import { Gauge, Cpu, Zap, Activity, Clock, RefreshCw, CheckCircle2, TrendingUp, ShieldAlert } from 'lucide-react';
import { BenchmarkMetrics } from '../types';

export const BenchmarkView: React.FC = () => {
  const [metrics, setMetrics] = useState<BenchmarkMetrics | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [history, setHistory] = useState<BenchmarkMetrics[]>([]);

  const getApi = () => window.boosterflow || window.winpulse;

  const runBenchmark = async () => {
    setIsRunning(true);
    try {
      const res = await getApi()?.getBenchmarkMetrics();
      if (res) {
        setMetrics(res);
        setHistory((prev) => [res, ...prev.slice(0, 4)]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsRunning(false);
    }
  };

  useEffect(() => {
    runBenchmark();
  }, []);

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto overflow-y-auto max-h-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Benchmark & Diagnóstico de Desempenho</h2>
          <p className="text-xs text-slate-400">
            Teste computacional multi-thread reproduzível, resolução de temporizador do sistema e latência de agendador.
          </p>
        </div>

        <button
          onClick={runBenchmark}
          disabled={isRunning}
          className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-lg shadow-cyan-500/25 transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
          <span>{isRunning ? 'Executando Teste Computacional...' : 'Executar Benchmark Agora'}</span>
        </button>
      </div>

      {/* Main Metric Highlight Grid */}
      {metrics && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* CPU Compute Score */}
          <div className="glass-panel p-5 rounded-2xl space-y-3 border-l-4 border-l-cyan-400">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">Cálculo de CPU</span>
              <Cpu className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <span className="text-3xl font-extrabold text-white font-mono">{metrics.cpuScoreMs}</span>
              <span className="text-xs text-slate-400 ml-1">ms (Menor é melhor)</span>
            </div>
            <div className="text-[11px] text-slate-400 flex items-center justify-between border-t border-white/5 pt-2">
              <span>Throughput:</span>
              <span className="text-cyan-300 font-mono font-bold">
                {(metrics.cpuOpsPerSec / 1000000).toFixed(2)} Milhões Ops/s
              </span>
            </div>
          </div>

          {/* System Latency & Responsiveness */}
          <div className="glass-panel p-5 rounded-2xl space-y-3 border-l-4 border-l-emerald-400">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">Reserva de Segundo Plano</span>
              <Zap className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <span className="text-3xl font-extrabold text-white font-mono">{metrics.systemResponsivenessValue}%</span>
              <span className="text-xs text-slate-400 ml-1">SystemResponsiveness</span>
            </div>
            <div className="text-[11px] text-slate-400 flex items-center justify-between border-t border-white/5 pt-2">
              <span>Limitação de Rede:</span>
              <span className="text-emerald-300 font-mono font-bold">
                {metrics.networkThrottlingDisabled ? 'Desativada (Otimizada)' : 'Ativa (Padrão 20%)'}
              </span>
            </div>
          </div>

          {/* RAM & Commit Charge */}
          <div className="glass-panel p-5 rounded-2xl space-y-3 border-l-4 border-l-purple-400">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">Memória Física & Commit</span>
              <Activity className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <span className="text-3xl font-extrabold text-white font-mono">{metrics.ramUsedGB}</span>
              <span className="text-xs text-slate-400 ml-1">GB de {metrics.ramTotalGB} GB ({metrics.ramPercent}%)</span>
            </div>
            <div className="text-[11px] text-slate-400 flex items-center justify-between border-t border-white/5 pt-2">
              <span>Commit Charge Total:</span>
              <span className="text-purple-300 font-mono font-bold">{metrics.commitTotalGB} GB</span>
            </div>
          </div>
        </div>
      )}

      {/* Hardware Conditions Summary */}
      {metrics && (
        <div className="glass-panel p-5 rounded-2xl space-y-3">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">
            Condições Atuais do Sistema no Teste
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
              <span className="text-slate-400 block mb-1">Plano de Energia:</span>
              <span className="font-bold text-white truncate block">{metrics.powerPlanName}</span>
            </div>
            <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
              <span className="text-slate-400 block mb-1">Gravação GameDVR:</span>
              <span className="font-bold text-white">{metrics.gameDvrEnabled ? 'Ativa (Consome GPU)' : 'Desativada'}</span>
            </div>
            <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
              <span className="text-slate-400 block mb-1">Processos Ativos:</span>
              <span className="font-bold text-white">{metrics.activeProcessCount} processos</span>
            </div>
            <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
              <span className="text-slate-400 block mb-1">Espaço Livre em C:</span>
              <span className="font-bold text-white">{metrics.diskFreeSpaceGB} GB livres</span>
            </div>
          </div>
        </div>
      )}

      {/* Benchmark History */}
      {history.length > 1 && (
        <div className="glass-panel p-5 rounded-2xl space-y-3">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">
            Histórico das Últimas Execuções de Benchmark
          </h3>
          <div className="divide-y divide-white/5">
            {history.map((h, i) => (
              <div key={i} className="py-2.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <span className="text-slate-500 font-mono">#{history.length - i}</span>
                  <span className="text-slate-300 font-medium">
                    {new Date(h.timestamp).toLocaleTimeString('pt-BR')}
                  </span>
                  <span className="text-slate-500 font-mono text-[11px]">Plano: {h.powerPlanName}</span>
                </div>
                <div className="flex items-center gap-6 font-mono">
                  <span className="text-cyan-400 font-bold">{h.cpuScoreMs} ms</span>
                  <span className="text-slate-400">{h.ramUsedGB} GB RAM</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

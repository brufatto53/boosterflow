import React, { useState, useEffect } from 'react';
import { Activity, Cpu, RefreshCw, Zap, CheckCircle2 } from 'lucide-react';

export const MonitorView: React.FC = () => {
  const [metrics, setMetrics] = useState<any>({
    cpuUsagePercent: 8,
    ramUsedGB: 9.5,
    ramTotalGB: 32,
    ramUsagePercent: 30,
    topProcesses: []
  });
  const [isTrimming, setIsTrimming] = useState(false);
  const [trimFeedback, setTrimFeedback] = useState<string | null>(null);

  const getApi = () => window.boosterflow || window.winpulse;

  const fetchMetrics = async () => {
    try {
      const res = await getApi()?.getRealtimeMetrics();
      if (res) {
        setMetrics(res);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchMetrics();
    const interval = setInterval(fetchMetrics, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleTrimMemory = async () => {
    setIsTrimming(true);
    setTrimFeedback(null);
    try {
      const res = await getApi()?.trimMemory();
      if (res) {
        setTrimFeedback(`Foram liberados ${res.freedMB} MB de memória ociosa de ${res.processesTrimmed} processos em segundo plano.`);
        fetchMetrics();
      }
    } catch (err: any) {
      setTrimFeedback(`Erro: ${err?.message}`);
    } finally {
      setIsTrimming(false);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto overflow-y-auto max-h-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Monitor de Recursos em Tempo Real</h2>
          <p className="text-xs text-slate-400">
            Acompanhe o consumo instantâneo de processador, memória RAM e os processos ativos com maior demanda.
          </p>
        </div>

        <button
          onClick={handleTrimMemory}
          disabled={isTrimming}
          className="flex items-center gap-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 font-semibold text-xs px-4 py-2 rounded-xl transition-all"
        >
          <Zap className="w-3.5 h-3.5 fill-emerald-300" />
          <span>{isTrimming ? 'Otimizando Working Sets...' : 'Liberar RAM Ociosa (Win32)'}</span>
        </button>
      </div>

      {/* Trim feedback alert */}
      {trimFeedback && (
        <div className="p-3.5 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs rounded-xl flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{trimFeedback}</span>
        </div>
      )}

      {/* Big Gauges Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* CPU Box */}
        <div className="glass-panel p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="w-5 h-5 text-cyan-400" />
              <span className="text-xs font-bold text-white">Utilização Global da CPU</span>
            </div>
            <span className="text-2xl font-extrabold text-white font-mono">{metrics.cpuUsagePercent}%</span>
          </div>

          <div className="w-full bg-white/10 rounded-full h-3 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                metrics.cpuUsagePercent > 80 ? 'bg-rose-500' : 'bg-cyan-400'
              }`}
              style={{ width: `${Math.min(100, metrics.cpuUsagePercent)}%` }}
            />
          </div>

          <p className="text-[11px] text-slate-400">
            Monitorando frequência de ciclos ativos e interrupções em todos os núcleos da CPU.
          </p>
        </div>

        {/* RAM Box */}
        <div className="glass-panel p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-400" />
              <span className="text-xs font-bold text-white">Memória RAM em Uso</span>
            </div>
            <span className="text-2xl font-extrabold text-white font-mono">
              {metrics.ramUsedGB} <span className="text-xs text-slate-400 font-normal">/ {metrics.ramTotalGB} GB ({metrics.ramUsagePercent}%)</span>
            </span>
          </div>

          <div className="w-full bg-white/10 rounded-full h-3 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                metrics.ramUsagePercent > 85 ? 'bg-rose-500' : 'bg-emerald-400'
              }`}
              style={{ width: `${Math.min(100, metrics.ramUsagePercent)}%` }}
            />
          </div>

          <p className="text-[11px] text-slate-400">
            Memória física alocada para sistema operacional, buffers de arquivos e aplicativos ativos.
          </p>
        </div>
      </div>

      {/* Top Processes Table */}
      <div className="glass-panel rounded-2xl overflow-hidden p-5 space-y-3">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider">
          Processos com Maior Consumo de Memória (Working Set)
        </h3>

        <div className="divide-y divide-white/5">
          {metrics.topProcesses.map((proc: any, i: number) => (
            <div key={i} className="py-2.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200 font-mono">{proc.name}</span>
              <div className="flex items-center gap-6">
                <span className="text-slate-400 font-mono text-[11px]">CPU: {proc.cpu}%</span>
                <span className="text-cyan-400 font-mono font-bold text-xs">{proc.memMB} MB RAM</span>
              </div>
            </div>
          ))}

          {metrics.topProcesses.length === 0 && (
            <div className="py-6 text-center text-slate-500 text-xs">Carregando processos em execução...</div>
          )}
        </div>
      </div>
    </div>
  );
};

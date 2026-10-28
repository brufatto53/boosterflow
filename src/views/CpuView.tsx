import React, { useState, useEffect } from 'react';
import { DeepCpuMetrics } from '../types';
import { Cpu, Zap, Activity, AlertTriangle, ShieldCheck, RefreshCw } from 'lucide-react';

export const CpuView: React.FC = () => {
  const [cpuData, setCpuData] = useState<DeepCpuMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchCpuData = async () => {
    setLoading(true);
    try {
      if (window.boosterflow?.getDeepCpuMetrics) {
        const data = await window.boosterflow.getDeepCpuMetrics();
        setCpuData(data);
      }
    } catch (err) {
      console.error('Erro ao carregar métricas de CPU:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCpuData();
    const interval = setInterval(fetchCpuData, 5000);
    return () => clearInterval(interval);
  }, []);

  if (loading && !cpuData) {
    return (
      <div className="p-8 text-center text-slate-400 flex items-center justify-center gap-2">
        <RefreshCw className="w-5 h-5 animate-spin text-cyan-400" />
        <span>Inspecionando registradores e contadores de CPU...</span>
      </div>
    );
  }

  const {
    name = 'Processador AMD/Intel',
    manufacturer = 'Fabricante',
    cores = 8,
    threads = 16,
    currentClockMhz = 3400,
    maxClockMhz = 3400,
    loadPercent = 0,
    throttlingDetected = false,
    topCpuProcesses = []
  } = cpuData || {};

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto overflow-y-auto max-h-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Cpu className="w-6 h-6 text-cyan-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Diagnóstico Profundo da CPU</h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Métricas de frequência de clock, topologia de núcleos, carga de threads e detecção de throttling.
          </p>
        </div>

        <button
          onClick={fetchCpuData}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-1.5 bg-winDark-800 hover:bg-white/5 border border-white/10 rounded-lg text-xs text-slate-300 font-medium transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
          <span>Atualizar Agora</span>
        </button>
      </div>

      {/* Top Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Model & Vendor */}
        <div className="glass-panel p-4 rounded-xl space-y-2 border-l-4 border-l-cyan-500">
          <span className="text-[10px] uppercase font-bold text-slate-400">Modelo Detectado</span>
          <p className="text-sm font-bold text-white truncate" title={name}>{name}</p>
          <span className="text-[11px] text-slate-500 font-mono">{manufacturer}</span>
        </div>

        {/* Cores & Threads */}
        <div className="glass-panel p-4 rounded-xl space-y-2 border-l-4 border-l-blue-500">
          <span className="text-[10px] uppercase font-bold text-slate-400">Topologia de Núcleos</span>
          <p className="text-lg font-bold text-white">{cores} Cores / {threads} Threads</p>
          <span className="text-[11px] text-slate-500">Multiprocessamento Simétrico Ativo</span>
        </div>

        {/* Clocks */}
        <div className="glass-panel p-4 rounded-xl space-y-2 border-l-4 border-l-emerald-500">
          <span className="text-[10px] uppercase font-bold text-slate-400">Frequência de Clock</span>
          <p className="text-lg font-bold text-white">{currentClockMhz} MHz</p>
          <span className="text-[11px] text-slate-500">Base / Boost Máx: {maxClockMhz} MHz</span>
        </div>

        {/* Load Percentage */}
        <div className="glass-panel p-4 rounded-xl space-y-2 border-l-4 border-l-purple-500">
          <span className="text-[10px] uppercase font-bold text-slate-400">Utilização Global</span>
          <p className="text-lg font-bold text-white">{loadPercent}%</p>
          <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                loadPercent > 80 ? 'bg-rose-500' : loadPercent > 50 ? 'bg-amber-500' : 'bg-cyan-500'
              }`}
              style={{ width: `${Math.min(100, loadPercent)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Throttling Alert if present */}
      {throttlingDetected ? (
        <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-amber-300">Sinal de Limitação Térmica ou Energética (Throttling)</h4>
            <p className="text-xs text-slate-300 mt-1">
              O clock da CPU está operando significativamente abaixo do limite com alta demanda de carga.
              Verifique a ventilação do gabinete ou o plano de energia selecionado.
            </p>
          </div>
        </div>
      ) : (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2.5 text-xs text-emerald-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Frequência nominal estabilizada sem evidência de thermal ou power throttling.</span>
        </div>
      )}

      {/* Process Table with CPU Consumption */}
      <div className="glass-panel rounded-xl overflow-hidden">
        <div className="p-4 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <Activity className="w-4 h-4 text-cyan-400" />
            <span>Processos com Maior Consumo de CPU</span>
          </div>
          <span className="text-[11px] text-slate-500">Amostragem em tempo real</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white/[0.02] text-slate-400 border-b border-white/5">
              <tr>
                <th className="py-2.5 px-4 font-semibold">PID</th>
                <th className="py-2.5 px-4 font-semibold">Nome do Processo</th>
                <th className="py-2.5 px-4 font-semibold">Tempo de CPU (s)</th>
                <th className="py-2.5 px-4 font-semibold">Classificação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-300">
              {topCpuProcesses.map((p) => (
                <tr key={p.pid} className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-2 px-4 font-mono text-slate-400">{p.pid}</td>
                  <td className="py-2 px-4 font-medium text-white">{p.name}</td>
                  <td className="py-2 px-4 font-mono text-cyan-400 font-semibold">{p.cpuPercent}s</td>
                  <td className="py-2 px-4">
                    {p.isWindowsCore ? (
                      <span className="px-2 py-0.5 bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded text-[10px]">
                        Núcleo Windows (Protegido)
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 bg-slate-500/20 text-slate-300 rounded text-[10px]">
                        Aplicativo do Usuário
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

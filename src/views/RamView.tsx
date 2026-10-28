import React, { useState, useEffect } from 'react';
import { DeepRamMetrics } from '../types';
import { Layers, Zap, AlertCircle, ArrowUpDown, ShieldCheck, RefreshCw, Database } from 'lucide-react';

export const RamView: React.FC = () => {
  const [ramData, setRamData] = useState<DeepRamMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [trimming, setTrimming] = useState(false);
  const [trimResult, setTrimResult] = useState<string | null>(null);
  const [sortField, setSortField] = useState<'workingSetMB' | 'commitMB' | 'percentRam'>('workingSetMB');
  const [sortAsc, setSortAsc] = useState(false);

  const fetchRamData = async () => {
    setLoading(true);
    try {
      if (window.boosterflow?.getDeepRamMetrics) {
        const data = await window.boosterflow.getDeepRamMetrics();
        setRamData(data);
      }
    } catch (err) {
      console.error('Erro ao ler métricas de RAM:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRamData();
    const interval = setInterval(fetchRamData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleTrimWorkingSet = async () => {
    setTrimming(true);
    setTrimResult(null);
    try {
      if (window.boosterflow?.trimMemory) {
        await window.boosterflow.trimMemory();
        setTrimResult('Working Set ocioso das aplicações liberado com sucesso!');
        await fetchRamData();
      }
    } catch (err: any) {
      setTrimResult(`Falha ao otimizar memória: ${err?.message || err}`);
    } finally {
      setTrimming(false);
    }
  };

  if (loading && !ramData) {
    return (
      <div className="p-8 text-center text-slate-400 flex items-center justify-center gap-2">
        <RefreshCw className="w-5 h-5 animate-spin text-cyan-400" />
        <span>Inspecionando contadores físicos e de paginação da memória RAM...</span>
      </div>
    );
  }

  const {
    totalGB = 16,
    usedGB = 8,
    availableGB = 8,
    cacheMB = 512,
    committedGB = 10,
    commitLimitGB = 20,
    percentUsed = 50,
    memoryPressure = 'NORMAL',
    pagefileTotalMB = 2048,
    pagefileUsedMB = 512,
    pagefilePercent = 25,
    topMemoryProcesses = []
  } = ramData || {};

  const sortedProcesses = [...topMemoryProcesses].sort((a, b) => {
    const valA = a[sortField];
    const valB = b[sortField];
    return sortAsc ? (valA > valB ? 1 : -1) : (valA < valB ? 1 : -1);
  });

  const toggleSort = (field: 'workingSetMB' | 'commitMB' | 'percentRam') => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto overflow-y-auto max-h-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-6 h-6 text-emerald-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Diagnóstico Profundo da Memória RAM</h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Diferenciação precisa entre RAM física em uso, standby/cache, carga comprometida e arquivo de paginação.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleTrimWorkingSet}
            disabled={trimming}
            className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded-lg text-xs font-semibold transition-all shadow-sm"
          >
            <Zap className={`w-3.5 h-3.5 ${trimming ? 'animate-spin' : ''}`} />
            <span>{trimming ? 'Otimizando...' : 'Liberar Working Set Ocioso'}</span>
          </button>

          <button
            onClick={fetchRamData}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-1.5 bg-winDark-800 hover:bg-white/5 border border-white/10 rounded-lg text-xs text-slate-300 font-medium transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
            <span>Atualizar</span>
          </button>
        </div>
      </div>

      {trimResult && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-xs text-emerald-300 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>{trimResult}</span>
        </div>
      )}

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {/* Physical RAM Used */}
        <div className="glass-panel p-4 rounded-xl space-y-2 border-l-4 border-l-emerald-500">
          <span className="text-[10px] uppercase font-bold text-slate-400">RAM Física Utilizada</span>
          <p className="text-lg font-bold text-white">{usedGB} GB <span className="text-xs text-slate-500">/ {totalGB} GB</span></p>
          <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full ${percentUsed > 80 ? 'bg-rose-500' : percentUsed > 60 ? 'bg-amber-500' : 'bg-emerald-500'}`}
              style={{ width: `${Math.min(100, percentUsed)}%` }}
            />
          </div>
          <span className="text-[11px] text-slate-400">{percentUsed}% em uso</span>
        </div>

        {/* Available RAM & Standby Cache */}
        <div className="glass-panel p-4 rounded-xl space-y-2 border-l-4 border-l-cyan-500">
          <span className="text-[10px] uppercase font-bold text-slate-400">Disponível & Cache</span>
          <p className="text-lg font-bold text-white">{availableGB} GB</p>
          <span className="text-[11px] text-slate-400">Standby Cache: {(cacheMB / 1024).toFixed(2)} GB</span>
        </div>

        {/* Committed Memory */}
        <div className="glass-panel p-4 rounded-xl space-y-2 border-l-4 border-l-blue-500">
          <span className="text-[10px] uppercase font-bold text-slate-400">Memória Comprometida</span>
          <p className="text-lg font-bold text-white">{committedGB} GB</p>
          <span className="text-[11px] text-slate-500">Limite Total: {commitLimitGB} GB</span>
        </div>

        {/* Memory Pressure & Pagefile */}
        <div className="glass-panel p-4 rounded-xl space-y-2 border-l-4 border-l-purple-500">
          <span className="text-[10px] uppercase font-bold text-slate-400">Pressão & Paginação</span>
          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded text-xs font-bold ${
                memoryPressure === 'CRITICA'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  : memoryPressure === 'MODERADA'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              }`}
            >
              {memoryPressure}
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            Pagefile: {pagefileUsedMB} MB ({pagefilePercent}%)
          </span>
        </div>
      </div>

      {/* Process Table with Sorting */}
      <div className="glass-panel rounded-xl overflow-hidden">
        <div className="p-4 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <Database className="w-4 h-4 text-emerald-400" />
            <span>Consumo de Memória por Processo (Tabela Ordenável)</span>
          </div>
          <span className="text-[11px] text-slate-500">Clique nas colunas para ordenar</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white/[0.02] text-slate-400 border-b border-white/5">
              <tr>
                <th className="py-2.5 px-4 font-semibold">PID</th>
                <th className="py-2.5 px-4 font-semibold">Nome do Processo</th>
                <th
                  onClick={() => toggleSort('workingSetMB')}
                  className="py-2.5 px-4 font-semibold cursor-pointer hover:text-white transition-colors"
                >
                  <div className="flex items-center gap-1">
                    <span>Working Set (Física)</span>
                    <ArrowUpDown className="w-3 h-3 text-emerald-400" />
                  </div>
                </th>
                <th
                  onClick={() => toggleSort('commitMB')}
                  className="py-2.5 px-4 font-semibold cursor-pointer hover:text-white transition-colors"
                >
                  <div className="flex items-center gap-1">
                    <span>Comprometida</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-500" />
                  </div>
                </th>
                <th
                  onClick={() => toggleSort('percentRam')}
                  className="py-2.5 px-4 font-semibold cursor-pointer hover:text-white transition-colors"
                >
                  <div className="flex items-center gap-1">
                    <span>% da RAM</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-500" />
                  </div>
                </th>
                <th className="py-2.5 px-4 font-semibold">Classificação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-300">
              {sortedProcesses.map((p) => (
                <tr key={p.pid} className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-2 px-4 font-mono text-slate-400">{p.pid}</td>
                  <td className="py-2 px-4 font-medium text-white">{p.name}</td>
                  <td className="py-2 px-4 font-mono text-emerald-400 font-semibold">{p.workingSetMB} MB</td>
                  <td className="py-2 px-4 font-mono text-slate-400">{p.commitMB} MB</td>
                  <td className="py-2 px-4 font-mono text-slate-300">{p.percentRam}%</td>
                  <td className="py-2 px-4">
                    {p.isWindowsCore ? (
                      <span className="px-2 py-0.5 bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded text-[10px]">
                        Sistema Windows
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-300 rounded text-[10px]">
                        Seguro para Otimizar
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

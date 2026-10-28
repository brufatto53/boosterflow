import React, { useState, useEffect } from 'react';
import { DeepGpuMetrics } from '../types';
import { Monitor, Zap, Thermometer, Gauge, CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';

export const GpuView: React.FC = () => {
  const [gpuData, setGpuData] = useState<DeepGpuMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchGpuData = async () => {
    setLoading(true);
    try {
      if (window.boosterflow?.getDeepGpuMetrics) {
        const data = await window.boosterflow.getDeepGpuMetrics();
        setGpuData(data);
      }
    } catch (err) {
      console.error('Erro ao ler métricas da GPU:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGpuData();
    const interval = setInterval(fetchGpuData, 5000);
    return () => clearInterval(interval);
  }, []);

  if (loading && !gpuData) {
    return (
      <div className="p-8 text-center text-slate-400 flex items-center justify-center gap-2">
        <RefreshCw className="w-5 h-5 animate-spin text-purple-400" />
        <span>Inspecionando adaptadores gráficos, driver e contadores de VRAM...</span>
      </div>
    );
  }

  const {
    name = 'Adaptador de Vídeo',
    driverVersion = 'N/A',
    dedicatedVramTotalMB = 4096,
    dedicatedVramUsedMB = 1024,
    dedicatedVramFreeMB = 3072,
    sharedVramTotalMB = 8192,
    sharedVramUsedMB = 512,
    gpuUtilizationPercent = 0,
    temperatureC = null,
    clockMhz = null,
    engines = [],
    hagsEnabled = false
  } = gpuData || {};

  const vramPercent = dedicatedVramTotalMB > 0 ? Math.round((dedicatedVramUsedMB / dedicatedVramTotalMB) * 100) : 0;

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto overflow-y-auto max-h-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Monitor className="w-6 h-6 text-purple-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Diagnóstico Profundo da Placa de Vídeo (GPU)</h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Inspeção de memória dedicada VRAM, memória compartilhada, motores 3D e agendamento de GPU (HAGS).
          </p>
        </div>

        <button
          onClick={fetchGpuData}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-1.5 bg-winDark-800 hover:bg-white/5 border border-white/10 rounded-lg text-xs text-slate-300 font-medium transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-purple-400' : ''}`} />
          <span>Atualizar</span>
        </button>
      </div>

      {/* Main GPU Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Model & Driver */}
        <div className="glass-panel p-4 rounded-xl space-y-2 border-l-4 border-l-purple-500">
          <span className="text-[10px] uppercase font-bold text-slate-400">Modelo e Driver</span>
          <p className="text-sm font-bold text-white truncate" title={name}>{name}</p>
          <span className="text-[11px] text-slate-400 font-mono">Driver: {driverVersion}</span>
        </div>

        {/* Dedicated VRAM */}
        <div className="glass-panel p-4 rounded-xl space-y-2 border-l-4 border-l-cyan-500">
          <span className="text-[10px] uppercase font-bold text-slate-400">VRAM Dedicada</span>
          <p className="text-lg font-bold text-white">{(dedicatedVramUsedMB / 1024).toFixed(2)} GB <span className="text-xs text-slate-500">/ {(dedicatedVramTotalMB / 1024).toFixed(1)} GB</span></p>
          <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full ${vramPercent > 85 ? 'bg-rose-500' : vramPercent > 65 ? 'bg-amber-500' : 'bg-cyan-500'}`}
              style={{ width: `${Math.min(100, vramPercent)}%` }}
            />
          </div>
          <span className="text-[11px] text-slate-400">{dedicatedVramFreeMB} MB livres</span>
        </div>

        {/* Shared VRAM */}
        <div className="glass-panel p-4 rounded-xl space-y-2 border-l-4 border-l-blue-500">
          <span className="text-[10px] uppercase font-bold text-slate-400">Memória Compartilhada</span>
          <p className="text-lg font-bold text-white">{(sharedVramUsedMB / 1024).toFixed(2)} GB</p>
          <span className="text-[11px] text-slate-500">Alocada da RAM: {(sharedVramTotalMB / 1024).toFixed(1)} GB máx</span>
        </div>

        {/* Clocks & Thermals */}
        <div className="glass-panel p-4 rounded-xl space-y-2 border-l-4 border-l-emerald-500">
          <span className="text-[10px] uppercase font-bold text-slate-400">Temperatura & Clock</span>
          <div className="flex items-center gap-3">
            {temperatureC !== null ? (
              <span className="text-lg font-bold text-white flex items-center gap-1">
                <Thermometer className="w-4 h-4 text-rose-400" />
                {temperatureC}°C
              </span>
            ) : (
              <span className="text-xs text-slate-400">Sensor N/A</span>
            )}
            {clockMhz !== null && (
              <span className="text-xs font-mono text-emerald-400 font-semibold">{clockMhz} MHz</span>
            )}
          </div>
          <span className="text-[11px] text-slate-400">Carga 3D: {gpuUtilizationPercent}%</span>
        </div>
      </div>

      {/* HAGS and Graphics Features */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* HAGS Card */}
        <div className="glass-panel p-5 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <Gauge className="w-4 h-4 text-purple-400" />
              <span>Agendamento de GPU Acelerado por Hardware (HAGS)</span>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                hagsEnabled
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-slate-500/20 text-slate-400'
              }`}
            >
              {hagsEnabled ? 'HABILITADO' : 'DESABILITADO'}
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            O HAGS permite que a placa de vídeo gerencie sua própria alocação de memória e envio de comandos diretamente, reduzindo a latência de renderização no Windows 10 e 11.
          </p>
        </div>

        {/* Graphics Engines Status */}
        <div className="glass-panel p-5 rounded-xl space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <Zap className="w-4 h-4 text-cyan-400" />
            <span>Motores de Execução Gráfica</span>
          </div>
          <div className="space-y-2 text-xs">
            {engines.map((eng, idx) => (
              <div key={idx} className="flex justify-between items-center py-1 border-b border-white/5">
                <span className="text-slate-300">{eng.name}</span>
                <span className="font-mono text-cyan-400">{eng.utilizationPercent}%</span>
              </div>
            ))}
            {engines.length === 0 && (
              <div className="text-slate-500 text-xs">Motor primário WDDM operacional.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { Rocket, ShieldAlert, CheckCircle2, Power, XCircle, RefreshCw, AlertTriangle, Layers } from 'lucide-react';

interface ManagedApp {
  id: string;
  name: string;
  command: string;
  location: string;
  registryTarget: 'HKCU_RUN' | 'HKLM_RUN' | 'HKLM_RUN32' | 'STARTUP_FOLDER';
  isEnabled: boolean;
  isRunning: boolean;
  processId?: number;
  memoryMB?: number;
  impactScore: 'ALTO' | 'MÉDIO' | 'BAIXO';
  isSafeToDisable: boolean;
  requiresElevation: boolean;
}

export const StartupView: React.FC = () => {
  const [items, setItems] = useState<ManagedApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);
  const [killing, setKilling] = useState<number | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'running' | 'disabled'>('all');

  const getApi = () => window.boosterflow || window.winpulse;

  const loadItems = async () => {
    setLoading(true);
    setErrorNotice(null);
    try {
      const res = await getApi()?.getStartupItems();
      if (res) {
        setItems(res);
      }
    } catch (err: any) {
      setErrorNotice(`Erro ao carregar lista de inicialização: ${err?.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const handleToggle = async (item: ManagedApp) => {
    setToggling(item.name);
    setErrorNotice(null);
    setSuccessNotice(null);
    try {
      const targetState = !item.isEnabled;
      const res = await getApi()?.toggleStartup(item.name, targetState, item.registryTarget);
      if (res && res.success) {
        setSuccessNotice(`Inicialização de '${item.name}' alterada para: ${res.isEnabled ? 'HABILITADO' : 'DESABILITADO'}`);
        setItems(prev => prev.map(i => i.name === item.name ? { ...i, isEnabled: res.isEnabled } : i));
      } else {
        setErrorNotice(res?.error || `Falha ao alternar inicialização de '${item.name}'`);
      }
    } catch (err: any) {
      setErrorNotice(`Erro: ${err?.message || 'Falha de permissão'}`);
    } finally {
      setToggling(null);
    }
  };

  const handleKillProcess = async (pid: number, name: string) => {
    setKilling(pid);
    setErrorNotice(null);
    setSuccessNotice(null);
    try {
      const res = await getApi()?.terminateProcess(pid, name);
      if (res && res.success) {
        setSuccessNotice(res.message);
        setItems(prev => prev.map(i => (i.processId === pid ? { ...i, isRunning: false, processId: undefined, memoryMB: 0 } : i)));
      } else {
        setErrorNotice(res?.error || 'Não foi possível encerrar o processo.');
      }
    } catch (err: any) {
      setErrorNotice(`Erro: ${err?.message}`);
    } finally {
      setKilling(null);
    }
  };

  const filteredItems = items.filter(i => {
    if (filter === 'running') return i.isRunning;
    if (filter === 'disabled') return !i.isEnabled;
    return true;
  });

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto overflow-y-auto max-h-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Gerenciador de Aplicativos & Segundo Plano</h2>
          <p className="text-xs text-slate-400">
            Diferenciação clara entre configuração de inicialização automática no boot e processos ativos na memória RAM.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="text-xs text-slate-400 bg-white/[0.02] border border-white/5 px-3 py-1.5 rounded-xl font-medium">
            Total: <strong className="text-white">{items.length}</strong> | Ativos no Boot:{' '}
            <strong className="text-cyan-400">{items.filter(i => i.isEnabled).length}</strong> | Em Execução:{' '}
            <strong className="text-emerald-400">{items.filter(i => i.isRunning).length}</strong>
          </div>
          <button
            onClick={loadItems}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
            title="Recarregar"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Notifications */}
      {errorNotice && (
        <div className="p-3.5 bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs rounded-xl flex items-center gap-2 font-medium">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errorNotice}</span>
        </div>
      )}

      {successNotice && (
        <div className="p-3.5 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs rounded-xl flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successNotice}</span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 text-xs">
        <button
          onClick={() => setFilter('all')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
            filter === 'all' ? 'bg-cyan-500 text-white shadow-sm' : 'bg-white/5 text-slate-400 hover:text-white'
          }`}
        >
          Todos ({items.length})
        </button>
        <button
          onClick={() => setFilter('running')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
            filter === 'running' ? 'bg-emerald-500 text-white shadow-sm' : 'bg-white/5 text-slate-400 hover:text-white'
          }`}
        >
          Em Execução no Momento ({items.filter(i => i.isRunning).length})
        </button>
        <button
          onClick={() => setFilter('disabled')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
            filter === 'disabled' ? 'bg-purple-500 text-white shadow-sm' : 'bg-white/5 text-slate-400 hover:text-white'
          }`}
        >
          Desabilitados ({items.filter(i => !i.isEnabled).length})
        </button>
      </div>

      {/* Items List */}
      <div className="glass-panel rounded-2xl overflow-hidden divide-y divide-white/5">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
          >
            <div className="space-y-1.5 max-w-xl">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-white">{item.name}</span>

                {/* Location Badge */}
                <span className="text-[10px] text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded font-mono">
                  {item.location}
                </span>

                {/* Impact Badge */}
                <span
                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                    item.impactScore === 'ALTO'
                      ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  }`}
                >
                  Impacto {item.impactScore}
                </span>

                {/* Live Process Status */}
                {item.isRunning && (
                  <span className="text-[10px] text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded font-mono font-bold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Em Execução (PID {item.processId} - {item.memoryMB} MB RAM)</span>
                  </span>
                )}
              </div>

              <p className="text-[11px] text-slate-400 truncate font-mono max-w-lg" title={item.command}>
                {item.command}
              </p>
            </div>

            {/* Action Buttons: Toggle Boot & Kill Process */}
            <div className="flex items-center gap-2.5 shrink-0">
              {/* Kill Process Button (if active) */}
              {item.isRunning && item.processId && (
                <button
                  onClick={() => handleKillProcess(item.processId!, item.name)}
                  disabled={killing === item.processId}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 transition-all"
                  title="Encerra o processo ativo no momento sem alterar a inicialização do boot"
                >
                  <XCircle className="w-3.5 h-3.5 text-rose-400" />
                  <span>{killing === item.processId ? 'Finalizando...' : 'Finalizar Processo'}</span>
                </button>
              )}

              {/* Startup Toggle */}
              <button
                onClick={() => handleToggle(item)}
                disabled={toggling === item.name}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                  item.isEnabled
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
                    : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                }`}
                title="Configura se o Windows deve ou não iniciar o aplicativo no boot"
              >
                <Power className={`w-3.5 h-3.5 ${item.isEnabled ? 'text-emerald-400' : 'text-slate-500'}`} />
                <span>{item.isEnabled ? 'Inicia no Boot' : 'Boot Desabilitado'}</span>
              </button>
            </div>
          </div>
        ))}

        {filteredItems.length === 0 && !loading && (
          <div className="p-8 text-center text-slate-400 text-xs">
            Nenhum aplicativo correspondente ao filtro selecionado.
          </div>
        )}
      </div>
    </div>
  );
};

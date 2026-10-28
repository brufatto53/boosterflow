import React, { useState, useEffect } from 'react';
import { RotateCcw, ShieldCheck, CheckCircle2, History, AlertTriangle, Shield } from 'lucide-react';
import { SystemSnapshot } from '../types';

export const RestorationView: React.FC = () => {
  const [snapshots, setSnapshots] = useState<SystemSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [reverting, setReverting] = useState<string | null>(null);
  const [creatingRp, setCreatingRp] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const getApi = () => window.boosterflow || window.winpulse;

  const loadSnapshots = async () => {
    setLoading(true);
    try {
      const list = await getApi()?.listSnapshots();
      if (list) setSnapshots(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSnapshots();
  }, []);

  const handleRollback = async (id: string) => {
    setReverting(id);
    setStatusMessage(null);
    try {
      const res = await getApi()?.rollbackSnapshot(id);
      if (res && res.success) {
        setStatusMessage(`Snapshot revertido com sucesso! ${res.revertedCount} configurações foram restauradas ao estado original.`);
        loadSnapshots();
      } else {
        setStatusMessage(`Falha na reversão: ${res?.errors?.join(', ')}`);
      }
    } catch (err: any) {
      setStatusMessage(`Erro: ${err?.message}`);
    } finally {
      setReverting(null);
    }
  };

  const handleCreateRestorePoint = async () => {
    setCreatingRp(true);
    setStatusMessage(null);
    try {
      const res = await getApi()?.createRestorePoint('Ponto Manual Booster Flow');
      if (res && res.success) {
        setStatusMessage('Ponto de Restauração nativo do Windows criado com sucesso na unidade C:!');
      } else {
        setStatusMessage(`Aviso do Windows: ${res?.message}`);
      }
    } catch (err: any) {
      setStatusMessage(`Erro ao criar ponto de restauração: ${err?.message}`);
    } finally {
      setCreatingRp(false);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto overflow-y-auto max-h-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Centro de Restauração & Rollback</h2>
          <p className="text-xs text-slate-400">
            Gerencie snapshots de configuração e reverta qualquer otimização aplicada ao estado de fábrica do Windows.
          </p>
        </div>

        <button
          onClick={handleCreateRestorePoint}
          disabled={creatingRp}
          className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 text-xs font-semibold px-4 py-2 rounded-xl transition-all"
        >
          <Shield className="w-4 h-4 text-cyan-400" />
          <span>{creatingRp ? 'Criando no Windows...' : 'Criar Ponto de Restauração Agora'}</span>
        </button>
      </div>

      {/* Auto-revert protection card */}
      <div className="glass-panel p-5 rounded-2xl border-l-4 border-l-cyan-500 flex items-start gap-4">
        <ShieldCheck className="w-6 h-6 text-cyan-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="text-xs font-bold text-white">Mecanismo de Reversão Automática Ativo</h4>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Caso o período de teste de 7 dias se encerre sem uma ativação de licença comercial, o sistema aciona
            automaticamente este mecanismo e devolve todas as chaves de registro, serviços e planos de energia aos valores originais.
          </p>
        </div>
      </div>

      {/* Status Feedback */}
      {statusMessage && (
        <div className="p-4 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Snapshots History */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">
            Histórico de Snapshots de Otimização ({snapshots.length})
          </h3>
        </div>

        <div className="space-y-3">
          {snapshots.map((snap) => (
            <div
              key={snap.id}
              className="glass-panel p-5 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 border border-white/5"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">{snap.description}</span>
                  {snap.profileApplied && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded uppercase bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-mono">
                      Perfil {snap.profileApplied}
                    </span>
                  )}
                  {snap.restorePointCreated && (
                    <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded font-mono">
                      Ponto Windows OK
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400 flex items-center gap-4">
                  <span>Criado em: {new Date(snap.createdAt).toLocaleString('pt-BR')}</span>
                  <span>Ajustes registrados: {snap.tweaks?.length || 0}</span>
                </div>
              </div>

              <button
                onClick={() => handleRollback(snap.id)}
                disabled={reverting === snap.id}
                className="flex items-center justify-center gap-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold px-4 py-2 rounded-xl transition-all shrink-0"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${reverting === snap.id ? 'animate-spin' : ''}`} />
                <span>{reverting === snap.id ? 'Revertendo...' : 'Reverter Este Snapshot'}</span>
              </button>
            </div>
          ))}

          {snapshots.length === 0 && !loading && (
            <div className="p-8 text-center text-slate-500 text-xs glass-panel rounded-xl">
              Nenhum snapshot registrado ainda. Ao aplicar um perfil no Motor de Otimização, um snapshot será gravado aqui.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

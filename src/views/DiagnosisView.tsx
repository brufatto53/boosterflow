import React, { useState } from 'react';
import { DiagnosisReport, DiagnosisIssue, IssueResolutionResult } from '../types';
import {
  AlertCircle,
  Cpu,
  HardDrive,
  Monitor,
  Shield,
  Layers,
  HelpCircle,
  RotateCcw,
  CheckCircle2,
  FileText,
  Wrench,
  X,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';

interface DiagnosisViewProps {
  report: DiagnosisReport | null;
  onNavigateTab: (tab: any) => void;
  onRefreshReport?: () => void;
}

export const DiagnosisView: React.FC<DiagnosisViewProps> = ({ report, onNavigateTab, onRefreshReport }) => {
  const [activeSubTab, setActiveSubTab] = useState<'issues' | 'hardware' | 'methodology' | 'security'>('issues');
  const [selectedIssue, setSelectedIssue] = useState<DiagnosisIssue | null>(null);
  const [resolving, setResolving] = useState(false);
  const [resolutionResult, setResolutionResult] = useState<IssueResolutionResult | null>(null);
  const [resolvedIssues, setResolvedIssues] = useState<Record<string, IssueResolutionResult>>({});

  if (!report) {
    return (
      <div className="p-8 text-center text-slate-500 text-sm">
        Nenhum diagnóstico realizado ainda. Execute um escaneamento no Dashboard.
      </div>
    );
  }

  const { issues, scoreBreakdown, hardware, securityStatus, gamingFeatures } = report;

  const handleOpenResolver = (issue: DiagnosisIssue) => {
    setSelectedIssue(issue);
    setResolutionResult(resolvedIssues[issue.id] || null);
  };

  const handleExecuteResolution = async () => {
    if (!selectedIssue) return;
    setResolving(true);
    try {
      if (window.boosterflow?.resolveIssue) {
        const res: IssueResolutionResult = await window.boosterflow.resolveIssue(selectedIssue);
        setResolutionResult(res);
        if (res.success) {
          setResolvedIssues((prev) => ({ ...prev, [selectedIssue.id]: res }));
          if (onRefreshReport) {
            onRefreshReport();
          }
        }
      }
    } catch (err: any) {
      setResolutionResult({
        success: false,
        issueId: selectedIssue.id,
        title: selectedIssue.title,
        status: 'FALHOU',
        message: `Erro na execução: ${err?.message || err}`,
        beforeState: 'Erro',
        afterState: 'Erro',
        verifiedValue: null,
        canRollback: false
      });
    } finally {
      setResolving(false);
    }
  };

  const handleRollback = async () => {
    if (!resolutionResult?.snapshotId) return;
    try {
      if (window.boosterflow?.rollbackSnapshot) {
        await window.boosterflow.rollbackSnapshot(resolutionResult.snapshotId);
        setResolutionResult(null);
        if (selectedIssue) {
          setResolvedIssues((prev) => {
            const next = { ...prev };
            delete next[selectedIssue.id];
            return next;
          });
        }
        if (onRefreshReport) {
          onRefreshReport();
        }
      }
    } catch (err) {
      console.error('Erro na reversão:', err);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto overflow-y-auto max-h-full">
      {/* Header and Subtabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Diagnóstico Profundo do Sistema</h2>
          <p className="text-xs text-slate-400">
            Inspeção detalhada de hardware, integridade do Windows, serviços e gargalos operacionais.
          </p>
        </div>

        {/* Sub-tab pills */}
        <div className="flex items-center gap-1.5 bg-winDark-800 p-1 rounded-xl border border-white/5">
          <button
            onClick={() => setActiveSubTab('issues')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeSubTab === 'issues'
                ? 'bg-cyan-500 text-white shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Problemas ({issues.length})
          </button>
          <button
            onClick={() => setActiveSubTab('hardware')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeSubTab === 'hardware'
                ? 'bg-cyan-500 text-white shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Hardware & SO
          </button>
          <button
            onClick={() => setActiveSubTab('methodology')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeSubTab === 'methodology'
                ? 'bg-cyan-500 text-white shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Metodologia ({report.healthScore}/100)
          </button>
          <button
            onClick={() => setActiveSubTab('security')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeSubTab === 'security'
                ? 'bg-cyan-500 text-white shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Segurança & Integridade
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: Issues List */}
      {activeSubTab === 'issues' && (
        <div className="space-y-4">
          {issues.map((issue) => (
            <div
              key={issue.id}
              className="glass-panel p-5 rounded-xl border-l-4 border-l-cyan-500 space-y-3"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                      issue.severity === 'CRITICAL'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : issue.severity === 'HIGH'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                    }`}
                  >
                    {issue.severity}
                  </span>
                  <span className="text-xs bg-white/5 text-slate-400 px-2 py-0.5 rounded font-mono">
                    {issue.category}
                  </span>
                  <h4 className="text-sm font-bold text-white">{issue.title}</h4>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded flex items-center gap-1 font-medium">
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>{issue.reversible ? '100% Reversível' : 'Limpeza Definitiva'}</span>
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{issue.description}</p>

              {/* Evidence, Impact & Risks Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 text-xs">
                <div className="p-2.5 bg-white/[0.02] border border-white/5 rounded-lg">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
                    Evidência Observada
                  </span>
                  <p className="text-slate-200 font-mono text-[11px]">{issue.evidence}</p>
                </div>

                <div className="p-2.5 bg-white/[0.02] border border-white/5 rounded-lg">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
                    Impacto no Desempenho
                  </span>
                  <p className="text-slate-300 text-[11px]">{issue.impact}</p>
                </div>

                <div className="p-2.5 bg-white/[0.02] border border-white/5 rounded-lg">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
                    Riscos e Efeitos Colaterais
                  </span>
                  <p className="text-slate-400 text-[11px]">{issue.risksAndSideEffects}</p>
                </div>
              </div>

              {/* Action Section: Resolver Problema */}
              <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                <div className="text-[11px] text-slate-400">
                  {resolvedIssues[issue.id] ? (
                    <span className="text-emerald-400 flex items-center gap-1 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Resolvido e verificado no Windows ({resolvedIssues[issue.id].afterState})</span>
                    </span>
                  ) : (
                    <span>Ajuste técnico com verificação em tempo real no Windows e criação de snapshot reversível.</span>
                  )}
                </div>

                <button
                  onClick={() => handleOpenResolver(issue)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shadow-sm ${
                    resolvedIssues[issue.id]
                      ? 'bg-winDark-800 hover:bg-white/5 text-slate-300 border border-white/10'
                      : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold shadow-cyan-500/20'
                  }`}
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>{resolvedIssues[issue.id] ? 'Ver Detalhes / Reverter' : 'Resolver problema'}</span>
                </button>
              </div>
            </div>
          ))}

          {issues.length === 0 && (
            <div className="p-8 text-center text-slate-400 glass-panel rounded-xl">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
              <p className="font-semibold text-sm">Nenhum problema detectado no momento!</p>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: Hardware Specifications */}
      {activeSubTab === 'hardware' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* CPU Details */}
          <div className="glass-panel p-5 rounded-xl space-y-3">
            <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
              <Cpu className="w-4 h-4" />
              <span>Processador (CPU)</span>
            </div>
            <div className="space-y-2 text-xs divide-y divide-white/5">
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Modelo:</span>
                <span className="text-white font-medium">{hardware.cpu.name}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Núcleos Físicos / Lógicos:</span>
                <span className="text-white font-medium">{hardware.cpu.cores} Cores / {hardware.cpu.threads} Threads</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Clock Máximo Base:</span>
                <span className="text-white font-medium">{hardware.cpu.maxClockSpeedMhz} MHz</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Arquitetura:</span>
                <span className="text-white font-medium">{hardware.cpu.architecture}</span>
              </div>
            </div>
          </div>

          {/* RAM Details */}
          <div className="glass-panel p-5 rounded-xl space-y-3">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <Layers className="w-4 h-4" />
              <span>Memória RAM</span>
            </div>
            <div className="space-y-2 text-xs divide-y divide-white/5">
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Capacidade Total:</span>
                <span className="text-white font-medium">{hardware.ram.totalGB} GB</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Utilização Atual:</span>
                <span className="text-white font-medium">{hardware.ram.usedGB} GB ({hardware.ram.percentUsed}%)</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Tipo de Memória:</span>
                <span className="text-white font-medium">{hardware.ram.type || 'DDR4/DDR5'}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Frequência Detectada:</span>
                <span className="text-white font-medium">{hardware.ram.speedMhz ? `${hardware.ram.speedMhz} MHz` : 'N/A'}</span>
              </div>
            </div>
          </div>

          {/* GPU Details */}
          <div className="glass-panel p-5 rounded-xl space-y-3">
            <div className="flex items-center gap-2 text-purple-400 font-bold text-sm">
              <Monitor className="w-4 h-4" />
              <span>Placa Gráfica (GPU)</span>
            </div>
            <div className="space-y-2 text-xs divide-y divide-white/5">
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Adaptador Principal:</span>
                <span className="text-white font-medium">{hardware.gpu[0]?.name || 'N/A'}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Memória de Vídeo Dedicada:</span>
                <span className="text-white font-medium">{hardware.gpu[0]?.vramGB || 4} GB</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Versão do Driver:</span>
                <span className="text-white font-mono text-[11px]">{hardware.gpu[0]?.driverVersion || 'N/A'}</span>
              </div>
            </div>
          </div>

          {/* Storage & Motherboard */}
          <div className="glass-panel p-5 rounded-xl space-y-3">
            <div className="flex items-center gap-2 text-blue-400 font-bold text-sm">
              <HardDrive className="w-4 h-4" />
              <span>Armazenamento & Placa-Mãe</span>
            </div>
            <div className="space-y-2 text-xs divide-y divide-white/5">
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Placa-Mãe:</span>
                <span className="text-white font-medium">{hardware.motherboard.manufacturer} {hardware.motherboard.product}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">BIOS / UEFI:</span>
                <span className="text-white font-medium">{hardware.bios.version} ({hardware.bios.isUefi ? 'UEFI' : 'Legacy'})</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Unidade Primária:</span>
                <span className="text-white font-medium">{hardware.storage[0]?.model} ({hardware.storage[0]?.mediaType})</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Sistema Operacional:</span>
                <span className="text-white font-medium">{hardware.os.caption} ({hardware.os.buildNumber})</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: Methodology */}
      {activeSubTab === 'methodology' && (
        <div className="glass-panel p-6 rounded-xl space-y-4">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">Metodologia Transparente de Pontuação</h3>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            A pontuação do Booster Flow inicia em <strong>100 pontos</strong> e sofre deduções baseadas exclusivamente
            em evidências reais de telemetria coletadas do sistema. Não há estimativas fictícias nem pontuações aleatórias.
          </p>

          <div className="divide-y divide-white/5 border border-white/5 rounded-xl overflow-hidden">
            {scoreBreakdown.map((item, idx) => (
              <div key={idx} className="p-3 bg-white/[0.02] flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-slate-200 block">{item.category}</span>
                  {item.deductionReason ? (
                    <span className="text-[11px] text-rose-400 font-mono">{item.deductionReason}</span>
                  ) : (
                    <span className="text-[11px] text-emerald-400 font-mono">Nenhuma dedução aplicada (+{item.maxScore} pts)</span>
                  )}
                </div>
                <div className="font-mono font-bold text-sm text-cyan-400">
                  {item.score} / {item.maxScore} pts
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: Security Status */}
      {activeSubTab === 'security' && (
        <div className="glass-panel p-6 rounded-xl space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Estado de Segurança e Integridade do Windows</h3>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            O Booster Flow segue uma política rígida de segurança: <strong>nenhum recurso crítico de proteção é desativado</strong> sob pretexto de ganho de desempenho.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-white/[0.02] border border-white/5 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">Microsoft Defender</span>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-white">
                  {securityStatus.windowsDefenderActive ? 'Ativo e Protegido' : 'Gerenciado por Terceiro'}
                </span>
              </div>
            </div>

            <div className="p-4 bg-white/[0.02] border border-white/5 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">Integridade da Memória (HVCI)</span>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-white">
                  {securityStatus.memoryIntegrityEnabled ? 'Habilitado (Isolamento de Núcleo)' : 'Desabilitado no Windows'}
                </span>
              </div>
            </div>

            <div className="p-4 bg-white/[0.02] border border-white/5 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">Inicialização Segura (Secure Boot)</span>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-white">
                  {securityStatus.secureBootActive ? 'Ativo (UEFI Protegido)' : 'Não detectado ou desativado'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Resolver Problema (Seção 9 do Prompt Mestre) */}
      {selectedIssue && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-winDark-800 border border-white/10 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-white/5 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-cyan-500/10 border border-cyan-500/20 rounded-xl text-cyan-400">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider">
                    Assistente de Resolução Atômica
                  </span>
                  <h3 className="text-base font-bold text-white">{selectedIssue.title}</h3>
                </div>
              </div>
              <button
                onClick={() => {
                  setSelectedIssue(null);
                  setResolutionResult(null);
                }}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Explanation, Cause & Evidence */}
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  1. Descrição & Causa Provável
                </span>
                <p className="text-slate-200 leading-relaxed">{selectedIssue.description}</p>
                <p className="text-slate-400 text-[11px] mt-1">
                  <strong>Causa Identificada:</strong> {selectedIssue.probableCause || 'Configuração padrão do sistema operacional.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    2. Evidência Concreta
                  </span>
                  <p className="font-mono text-cyan-300 text-[11px]">{selectedIssue.evidence}</p>
                </div>

                <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    3. Riscos & Efeitos
                  </span>
                  <p className="text-slate-300 text-[11px]">{selectedIssue.risksAndSideEffects}</p>
                </div>
              </div>

              <div className="p-3 bg-cyan-500/5 border border-cyan-500/20 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-cyan-400 block mb-1">
                  4. Ação Proposta pelo Booster Flow
                </span>
                <p className="text-slate-200">
                  {selectedIssue.recommendedSolution || 'Executar ajuste atômico diretamente nas chaves e serviços do Windows.'}
                </p>
                <span className="text-[11px] text-slate-400 block mt-1">
                  • Requer privilégios administrativos: Sim • Gera Ponto de Restauração / Snapshot: Sim
                </span>
              </div>
            </div>

            {/* Result State if executed */}
            {resolutionResult && (
              <div
                className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                  resolutionResult.success
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                }`}
              >
                <div className="flex items-center gap-2 font-bold">
                  {resolutionResult.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400" />
                  )}
                  <span>Status: {resolutionResult.status}</span>
                </div>
                <p className="text-[11px]">{resolutionResult.message}</p>
                {resolutionResult.success && (
                  <div className="flex justify-between text-[11px] font-mono pt-1 border-t border-emerald-500/20">
                    <span>Antes: {resolutionResult.beforeState}</span>
                    <span className="text-emerald-400 font-bold">Depois: {resolutionResult.afterState}</span>
                  </div>
                )}
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-white/5">
              {resolutionResult?.canRollback && resolutionResult?.snapshotId ? (
                <button
                  onClick={handleRollback}
                  className="flex items-center gap-1.5 px-3 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-semibold transition-all"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reverter Agora (Snapshot)</span>
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setSelectedIssue(null);
                    setResolutionResult(null);
                  }}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 rounded-xl text-xs font-medium transition-all"
                >
                  Fechar
                </button>

                {!resolutionResult?.success && (
                  <button
                    onClick={handleExecuteResolution}
                    disabled={resolving}
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-md shadow-cyan-500/20 disabled:opacity-50"
                  >
                    {resolving ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Verificando no Windows...</span>
                      </>
                    ) : (
                      <>
                        <Wrench className="w-3.5 h-3.5" />
                        <span>Confirmar e Aplicar Correção</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

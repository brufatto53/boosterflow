import React, { useState, useEffect } from 'react';
import { DiagnosisReport, LicenseState, OptimizationExecutionResult } from '../types';
import {
  Zap,
  Gamepad2,
  Scale,
  Clock,
  ShieldCheck,
  Check,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  XCircle,
  FileSpreadsheet,
  BatteryCharging,
  Flame,
  RefreshCw
} from 'lucide-react';

interface OptimizerViewProps {
  report: DiagnosisReport | null;
  license: LicenseState | null;
  onRefreshDiagnosis: () => void;
  onOpenLicenseModal: () => void;
}

interface PowerPlanItem {
  guid: string;
  name: string;
  isActive: boolean;
  category: string;
}

export const OptimizerView: React.FC<OptimizerViewProps> = ({
  report,
  license,
  onRefreshDiagnosis,
  onOpenLicenseModal,
}) => {
  const [selectedProfile, setSelectedProfile] = useState<'competitivo' | 'equilibrado' | 'diario' | 'padrao'>('competitivo');
  const [isApplying, setIsApplying] = useState(false);
  const [executionResult, setExecutionResult] = useState<OptimizationExecutionResult | null>(null);

  // Power Plan Direct Switcher State
  const [powerPlans, setPowerPlans] = useState<PowerPlanItem[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [powerNotice, setPowerNotice] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [switchingPower, setSwitchingPower] = useState(false);

  const getApi = () => window.boosterflow || window.winpulse;
  const isExpired = license?.status === 'expired';

  const loadPowerPlans = async () => {
    setLoadingPlans(true);
    try {
      const plans = await getApi()?.getPowerPlans();
      if (plans) setPowerPlans(plans);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingPlans(false);
    }
  };

  useEffect(() => {
    loadPowerPlans();
  }, []);

  const handleActivateGamingPower = async () => {
    setSwitchingPower(true);
    setPowerNotice(null);
    try {
      const res = await getApi()?.activateGamingPowerPlan();
      if (res && res.success) {
        setPowerNotice({ type: 'success', msg: res.message });
        await loadPowerPlans();
        onRefreshDiagnosis();
      } else {
        setPowerNotice({ type: 'error', msg: res?.error || 'Falha ao ativar plano de alto desempenho' });
      }
    } catch (err: any) {
      setPowerNotice({ type: 'error', msg: `Erro: ${err?.message}` });
    } finally {
      setSwitchingPower(false);
    }
  };

  const handleSetPowerPlan = async (guid: string) => {
    setSwitchingPower(true);
    setPowerNotice(null);
    try {
      const res = await getApi()?.setActivePowerPlan(guid);
      if (res && res.success) {
        setPowerNotice({ type: 'success', msg: `Plano '${res.activePlan?.name}' ativado e verificado no Windows!` });
        await loadPowerPlans();
        onRefreshDiagnosis();
      } else {
        setPowerNotice({ type: 'error', msg: res?.error || 'Falha ao mudar plano de energia' });
      }
    } catch (err: any) {
      setPowerNotice({ type: 'error', msg: `Erro: ${err?.message}` });
    } finally {
      setSwitchingPower(false);
    }
  };

  const profiles = [
    {
      id: 'competitivo' as const,
      name: 'Competitivo',
      icon: Gamepad2,
      tag: 'Jogos & Baixa Latência',
      description: 'Prioriza máxima responsividade e redução de latência do sistema. Ativa plano de Alto Desempenho, zera SystemResponsiveness e remove telemetria em segundo plano.',
      color: 'from-amber-500/20 to-rose-500/10 border-amber-500/40 text-amber-400',
      tweaks: [
        'Plano de Alto Desempenho / Desempenho Máximo',
        'Desativa gravação em segundo plano do GameDVR',
        'Reserva 100% de ciclos de CPU para jogos (SystemResponsiveness = 0)',
        'Desativa limitação de pacotes de rede multimídia (NetworkThrottlingIndex)',
        'Prioridade Alta de GPU no Agendador Multimídia',
        'Desativação segura de telemetria DiagTrack',
        'Limpeza seletiva de arquivos temporários e crash dumps'
      ]
    },
    {
      id: 'equilibrado' as const,
      name: 'Equilibrado',
      icon: Scale,
      tag: 'Desempenho & Eficiência',
      description: 'Equilíbrio ótimo entre velocidade e economia. Elimina sobrecargas desnecessárias de telemetria sem elevar desnecessariamente a temperatura ou consumo.',
      color: 'from-cyan-500/20 to-blue-500/10 border-cyan-500/40 text-cyan-400',
      tweaks: [
        'Desativação segura de serviços de telemetria (DiagTrack)',
        'Desativação de limitação de rede multimídia',
        'Limpeza seletiva de arquivos temporários de usuário e sistema',
        'Preserva configurações padrão de energia para menor ruído',
        'Otimização da pilha TCP/IP (Auto-Tuning Level Normal)'
      ]
    },
    {
      id: 'diario' as const,
      name: 'Uso Diário',
      icon: Clock,
      tag: 'Estabilidade Máxima',
      description: 'Foco exclusivo em fluidez operacional, estabilidade rigorosa para trabalho, rotinas de escritório e manutenção preventiva de espaço em disco.',
      color: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/40 text-emerald-400',
      tweaks: [
        'Manutenção e limpeza de arquivos temporários do usuário',
        'Preserva todos os serviços e planos de energia do Windows',
        'Garantia de zero interferência em softwares corporativos ou de trabalho',
        'Otimização básica da fila de inicialização'
      ]
    },
    {
      id: 'padrao' as const,
      name: 'Padrão do Windows',
      icon: RotateCcw,
      tag: 'Restauração de Origem',
      description: 'Restaura as configurações originais registradas pelo Windows: plano equilibrado, reserva padrão de CPU (20%), limitação de rede e telemetria.',
      color: 'from-slate-500/20 to-slate-500/10 border-slate-500/40 text-slate-300',
      tweaks: [
        'Restaura plano de energia Equilibrado (Padrão)',
        'Restaura SystemResponsiveness para 20%',
        'Restaura NetworkThrottlingIndex para 10',
        'Restaura gravação em segundo plano do GameDVR',
        'Restaura inicialização de serviços do sistema'
      ]
    }
  ];

  const handleApply = async () => {
    if (isExpired) {
      onOpenLicenseModal();
      return;
    }

    setIsApplying(true);
    setExecutionResult(null);

    try {
      const res = await getApi()?.applyProfile(selectedProfile);
      if (res) {
        setExecutionResult(res);
        onRefreshDiagnosis();
        loadPowerPlans();
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto overflow-y-auto max-h-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Motor Booster Flow com Comprovação Real</h2>
          <p className="text-xs text-slate-400">
            Executa modificações no Windows, valida o estado final de cada chave/serviço e afere medições antes/depois.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-xl text-emerald-400 text-xs font-medium">
          <ShieldCheck className="w-4 h-4" />
          <span>Verificação Atômica e Ponto de Restauração</span>
        </div>
      </div>

      {/* Trial Expired Alert */}
      {isExpired && (
        <div className="p-4 bg-rose-500/20 border border-rose-500/40 rounded-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
            <div>
              <h4 className="text-xs font-bold text-white">Período de Avaliação de 7 Dias Expirado</h4>
              <p className="text-[11px] text-rose-200">
                Todas as otimizações foram revertidas automaticamente pelo Booster Flow. Ative uma chave comercial para desbloquear permanentemente.
              </p>
            </div>
          </div>
          <button
            onClick={onOpenLicenseModal}
            className="shrink-0 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors shadow-lg shadow-rose-600/30"
          >
            Ativar Licença
          </button>
        </div>
      )}

      {/* DEDICATED REAL-TIME POWER PLAN SWITCHER */}
      <div className="glass-panel p-5 rounded-2xl space-y-4 border border-cyan-500/20 bg-gradient-to-br from-winDark-800 to-winDark-900">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <BatteryCharging className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Gerenciamento Direto de Planos de Energia do Windows
              </h3>
              <p className="text-[11px] text-slate-400">
                Selecione ou ative instantaneamente planos de alto desempenho com verificação em tempo real via powercfg.
              </p>
            </div>
          </div>

          <button
            onClick={handleActivateGamingPower}
            disabled={switchingPower}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-400 hover:to-rose-500 text-white shadow-lg shadow-amber-500/20 transition-all shrink-0"
          >
            <Flame className="w-3.5 h-3.5 fill-white" />
            <span>{switchingPower ? 'Ativando...' : 'Ativar Plano para Jogos (Desempenho Máximo)'}</span>
          </button>
        </div>

        {/* Notice */}
        {powerNotice && (
          <div
            className={`p-3 rounded-xl text-xs font-medium border flex items-center gap-2 ${
              powerNotice.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/20 text-rose-300'
            }`}
          >
            {powerNotice.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            <span>{powerNotice.msg}</span>
          </div>
        )}

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          {powerPlans.map((plan) => (
            <div
              key={plan.guid}
              onClick={() => handleSetPowerPlan(plan.guid)}
              className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                plan.isActive
                  ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 shadow-md ring-1 ring-cyan-500/30'
                  : 'bg-white/[0.02] border-white/5 hover:border-white/15 text-slate-300'
              }`}
            >
              <div className="truncate pr-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold truncate">{plan.name}</span>
                  {plan.isActive && (
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-cyan-500 text-winDark-900 uppercase">
                      Ativo
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-slate-500 font-mono truncate block mt-0.5">
                  {plan.guid}
                </span>
              </div>

              <div
                className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                  plan.isActive ? 'bg-cyan-400 border-cyan-400 text-winDark-900' : 'border-white/20'
                }`}
              >
                {plan.isActive && <Check className="w-2.5 h-2.5 stroke-[3]" />}
              </div>
            </div>
          ))}

          {powerPlans.length === 0 && !loadingPlans && (
            <div className="col-span-3 text-center text-slate-500 text-xs py-3">
              Nenhum plano retornado pelo powercfg.
            </div>
          )}
        </div>
      </div>

      {/* Profile Selection Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {profiles.map((p) => {
          const Icon = p.icon;
          const isSelected = selectedProfile === p.id;
          return (
            <div
              key={p.id}
              onClick={() => setSelectedProfile(p.id)}
              className={`glass-panel p-5 rounded-2xl cursor-pointer transition-all border flex flex-col justify-between ${
                isSelected
                  ? `border-cyan-400 ring-2 ring-cyan-500/20 bg-winDark-800 shadow-xl`
                  : 'hover:border-white/20 hover:bg-white/[0.03]'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className={`p-2.5 rounded-xl border ${p.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/5 text-slate-400 border border-white/10 uppercase">
                    {p.tag}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-white">{p.name}</h3>
                  <p className="text-[11px] text-slate-400 leading-relaxed mt-1">{p.description}</p>
                </div>

                {/* Tweaks List */}
                <div className="space-y-1.5 pt-2 border-t border-white/5">
                  <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">
                    Ações Verificáveis:
                  </span>
                  {p.tweaks.map((tw, i) => (
                    <div key={i} className="flex items-start gap-1.5 text-[11px] text-slate-300">
                      <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                      <span className="leading-tight">{tw}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-white/5 flex items-center justify-between">
                <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-medium">
                  <RotateCcw className="w-3 h-3" />
                  <span>100% Reversível</span>
                </span>
                <div
                  className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                    isSelected ? 'bg-cyan-500 border-cyan-400 text-white' : 'border-white/20'
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3" />}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Action Execution Button */}
      <div className="glass-panel p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="space-y-1 text-center md:text-left">
          <h4 className="text-sm font-bold text-white">
            Pronto para aplicar e medir o Perfil {selectedProfile.toUpperCase()}?
          </h4>
          <p className="text-xs text-slate-400">
            O Booster Flow fará um benchmark inicial, criará um ponto de restauração, aplicará as mudanças, verificará o SO e aferirá o resultado final.
          </p>
        </div>

        <button
          onClick={handleApply}
          disabled={isApplying || isExpired}
          className="w-full md:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 text-white font-bold text-xs px-8 py-3.5 rounded-xl shadow-lg shadow-cyan-500/25 transition-all"
        >
          <Zap className={`w-4 h-4 fill-white ${isApplying ? 'animate-bounce' : ''}`} />
          <span>{isApplying ? 'Otimizando & Aferindo Medições...' : `Aplicar Perfil ${selectedProfile.toUpperCase()} & Medir`}</span>
        </button>
      </div>

      {/* BEFORE / AFTER COMPARISON REPORT */}
      {executionResult && (
        <div className="space-y-6 pt-4 border-t border-white/10 animate-fade-in">
          {/* Result Banner */}
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 rounded-xl text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{executionResult.message}</span>
          </div>

          {/* Verification Table: Every Tweak State Confirmed */}
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Auditoria de Verificação Atômica no Windows ({executionResult.verifiedTweaks.length} Ações)
              </h3>
            </div>

            <div className="divide-y divide-white/5 border border-white/5 rounded-xl overflow-hidden text-xs">
              <div className="bg-white/[0.03] p-3 grid grid-cols-12 font-bold text-slate-400 text-[11px]">
                <div className="col-span-5">Ação Executada</div>
                <div className="col-span-2">Tipo</div>
                <div className="col-span-2">Valor Anterior</div>
                <div className="col-span-3 text-right">Resultado Verificado no SO</div>
              </div>

              {executionResult.verifiedTweaks.map((tw) => (
                <div key={tw.tweakId} className="p-3 grid grid-cols-12 items-center hover:bg-white/[0.02]">
                  <div className="col-span-5 font-semibold text-slate-200 flex items-center gap-2">
                    {tw.verified ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    )}
                    <span>{tw.name}</span>
                  </div>
                  <div className="col-span-2 text-slate-400 font-mono text-[11px]">{tw.targetType}</div>
                  <div className="col-span-2 text-slate-400 font-mono text-[11px] truncate">
                    {String(tw.previousValue)}
                  </div>
                  <div className="col-span-3 text-right">
                    <span
                      className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
                        tw.verified
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {tw.verified ? 'VERIFICADO NO WINDOWS' : 'FALHA NA VERIFICAÇÃO'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* MEASURED BEFORE / AFTER BENCHMARK COMPARISON TABLE */}
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Painel de Medição de Desempenho (Antes vs. Depois)
              </h3>
            </div>

            <div className="divide-y divide-white/5 border border-white/5 rounded-xl overflow-hidden text-xs">
              <div className="bg-white/[0.03] p-3 grid grid-cols-12 font-bold text-slate-400 text-[11px]">
                <div className="col-span-4">Métrica Real</div>
                <div className="col-span-2 text-center">Antes</div>
                <div className="col-span-2 text-center">Depois</div>
                <div className="col-span-2 text-center">Variação Real</div>
                <div className="col-span-2 text-right">Condição</div>
              </div>

              {executionResult.comparison.map((item, idx) => (
                <div key={idx} className="p-3 grid grid-cols-12 items-center hover:bg-white/[0.02]">
                  <div className="col-span-4 space-y-0.5">
                    <span className="font-semibold text-slate-200 block">{item.metricName}</span>
                    <span className="text-[10px] text-slate-500">{item.explanation}</span>
                  </div>

                  <div className="col-span-2 text-center font-mono text-slate-300">{item.before}</div>
                  <div className="col-span-2 text-center font-mono font-bold text-white">{item.after}</div>

                  <div className="col-span-2 text-center font-mono font-bold">
                    <span
                      className={
                        item.status === 'MELHOROU'
                          ? 'text-emerald-400'
                          : item.status === 'REGREDIU'
                          ? 'text-rose-400'
                          : 'text-slate-400'
                      }
                    >
                      {item.diff} {item.diffPercent ? `(${item.diffPercent})` : ''}
                    </span>
                  </div>

                  <div className="col-span-2 text-right">
                    <span
                      className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase ${
                        item.status === 'MELHOROU'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : item.status === 'REGREDIU'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : 'bg-white/5 text-slate-400'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

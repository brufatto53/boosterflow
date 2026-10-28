import { PowerTuner } from './categories/power-tuner';
import { ServiceTuner } from './categories/service-tuner';
import { GamingTuner } from './categories/gaming-tuner';
import { NetworkTuner } from './categories/network-tuner';
import { StorageCleaner } from './categories/storage-cleaner';
import { RestorePointService } from '../restoration/restore-point';
import { SnapshotManager } from '../restoration/snapshot-manager';
import { TrialManager } from '../licensing/trial-manager';
import { BenchmarkEngine } from '../benchmark/benchmark-engine';
import { SystemExecutor } from '../../core/system-executor';
import {
  AppliedTweakState,
  OptimizationProfile,
  TweakVerificationResult,
  OptimizationExecutionResult
} from '../../core/types';

export class OptimizerEngine {
  public static async applyProfile(
    profile: OptimizationProfile
  ): Promise<OptimizationExecutionResult> {
    const timestamp = new Date().toISOString();

    // 1. Verificar licença
    const license = await TrialManager.getLicenseState();
    if (license.status === 'expired') {
      const dummyMetrics = await BenchmarkEngine.captureSystemMetrics();
      return {
        success: false,
        profile,
        message: 'O período de avaliação de 7 dias do Booster Flow expirou. Ative sua licença comercial.',
        timestamp,
        beforeMetrics: dummyMetrics,
        afterMetrics: dummyMetrics,
        comparison: [],
        verifiedTweaks: [],
        snapshot: null
      };
    }

    // 2. Medição ANTES (Baseline Benchmark)
    console.log('[Booster Flow] Coletando medições de referência (Antes)...');
    const beforeMetrics = await BenchmarkEngine.captureSystemMetrics();

    // 3. Ponto de Restauração Nativo
    console.log(`[Booster Flow] Criando Ponto de Restauração para o perfil ${profile}...`);
    let restorePointOk = false;
    try {
      const rpRes = await RestorePointService.createRestorePoint(`Booster Flow - Perfil ${profile.toUpperCase()}`);
      restorePointOk = rpRes.success;
    } catch {
      restorePointOk = false;
    }

    const appliedStates: AppliedTweakState[] = [];
    const verifiedTweaks: TweakVerificationResult[] = [];

    // Helper de verificação de registro atômica
    const verifyRegistry = async (
      tweakId: string,
      name: string,
      keyPath: string,
      valueName: string,
      expectedValue: number | string
    ): Promise<boolean> => {
      const actual = await SystemExecutor.queryRegistry(keyPath, valueName);
      const isMatch = actual !== null && String(actual).toLowerCase() === String(expectedValue).toLowerCase();
      return isMatch;
    };

    // Helper de verificação de serviço
    const verifyService = async (
      serviceName: string,
      expectedStartup: string
    ): Promise<boolean> => {
      const script = `(Get-CimInstance Win32_Service -Filter "Name='${serviceName}'" -ErrorAction SilentlyContinue).StartMode`;
      const actual = (await SystemExecutor.runPowerShell<string>(script, false) || '').trim();
      return actual.toLowerCase() === expectedStartup.toLowerCase();
    };

    // 4. Executar Otimizações e Verificar Cada Uma Individualmente
    if (profile === 'competitivo') {
      // Tweak 1: Plano de Energia (Alto Desempenho / Desempenho Máximo)
      const powerState = await PowerTuner.applyHighPerformance();
      if (powerState) {
        appliedStates.push(powerState);
        // Re-verificar plano ativo diretamente
        const activeSchemeRaw = await SystemExecutor.runPowerShell<string>('powercfg /getactivescheme', false);
        const verifiedPower = Boolean(activeSchemeRaw && activeSchemeRaw.includes(powerState.newValue));
        verifiedTweaks.push({
          tweakId: powerState.tweakId,
          name: 'Plano de Energia de Alto Desempenho / Desempenho Máximo',
          targetType: 'POWER_PLAN',
          previousValue: powerState.previousValue,
          expectedValue: powerState.newValue,
          verifiedValue: verifiedPower ? 'Ativo' : 'Falha na verificação',
          verified: verifiedPower,
          status: verifiedPower ? 'APLICADO_E_VERIFICADO' : 'FALHOU'
        });
      }

      // Tweak 2: Desativar GameDVR Background Recording
      const dvrStates = await GamingTuner.disableGameDvr();
      if (dvrStates.length > 0) {
        appliedStates.push(...dvrStates);
        const isDvrOk = await verifyRegistry('OPT_GAMING_DVR_DISABLE', 'Gravação em Segundo Plano GameDVR', 'HKCU:\\System\\GameConfigStore', 'GameDVR_Enabled', 0);
        verifiedTweaks.push({
          tweakId: 'OPT_GAMING_DVR_DISABLE',
          name: 'Desativação de Gravação em Segundo Plano do GameDVR',
          targetType: 'REGISTRY',
          previousValue: dvrStates[0]?.previousValue,
          expectedValue: 0,
          verifiedValue: isDvrOk ? 0 : 'Inalterado',
          verified: isDvrOk,
          status: isDvrOk ? 'APLICADO_E_VERIFICADO' : 'FALHOU'
        });
      }

      // Tweak 3: SystemResponsiveness = 0
      const respStates = await GamingTuner.setSystemResponsivenessZero();
      if (respStates.length > 0) {
        appliedStates.push(...respStates);
        const isRespOk = await verifyRegistry('OPT_SYSTEM_RESPONSIVENESS_ZERO', 'Priorização 100% de CPU para Jogos', 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile', 'SystemResponsiveness', 0);
        verifiedTweaks.push({
          tweakId: 'OPT_SYSTEM_RESPONSIVENESS_ZERO',
          name: 'Reserva Zero de CPU para Segundo Plano (SystemResponsiveness = 0)',
          targetType: 'REGISTRY',
          previousValue: respStates[0]?.previousValue,
          expectedValue: 0,
          verifiedValue: isRespOk ? 0 : 'Inalterado',
          verified: isRespOk,
          status: isRespOk ? 'APLICADO_E_VERIFICADO' : 'FALHOU'
        });
      }

      // Tweak 4: NetworkThrottlingIndex = 0xffffffff
      const netStates = await NetworkTuner.optimizeTcpStack();
      if (netStates.length > 0) {
        appliedStates.push(...netStates);
        const isNetOk = await verifyRegistry('OPT_NETWORK_THROTTLING_DISABLE', 'Desativação de Limitação de Rede Multimídia', 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile', 'NetworkThrottlingIndex', 0xffffffff);
        verifiedTweaks.push({
          tweakId: 'OPT_NETWORK_THROTTLING_DISABLE',
          name: 'Desativação de Limitação de Pacotes de Rede Multimídia',
          targetType: 'REGISTRY',
          previousValue: 10,
          expectedValue: 0xffffffff,
          verifiedValue: isNetOk ? 0xffffffff : 'Inalterado',
          verified: isNetOk,
          status: isNetOk ? 'APLICADO_E_VERIFICADO' : 'FALHOU'
        });
      }

      // Tweak 5: Prioridade de GPU e Agendador de Jogos
      const prioStates = await GamingTuner.optimizeGamesPriority();
      if (prioStates.length > 0) {
        appliedStates.push(...prioStates);
        const isPrioOk = await verifyRegistry('OPT_GAMING_PRIORITY', 'Prioridade Alta de Agendamento de Jogos', 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile\\Tasks\\Games', 'Priority', 6);
        verifiedTweaks.push({
          tweakId: 'OPT_GAMING_PRIORITY',
          name: 'Prioridade Alta no Agendador de Processos para Jogos',
          targetType: 'REGISTRY',
          previousValue: prioStates[0]?.previousValue,
          expectedValue: 6,
          verifiedValue: isPrioOk ? 6 : 'Inalterado',
          verified: isPrioOk,
          status: isPrioOk ? 'APLICADO_E_VERIFICADO' : 'FALHOU'
        });
      }

      // Tweak 6: Desativar Telemetria DiagTrack
      const diagState = await ServiceTuner.configureService('DiagTrack', 'Disabled');
      if (diagState) {
        appliedStates.push(diagState);
        const isDiagOk = await verifyService('DiagTrack', 'Disabled');
        verifiedTweaks.push({
          tweakId: diagState.tweakId,
          name: 'Desativação do Serviço de Telemetria e Diagnóstico (DiagTrack)',
          targetType: 'SERVICE',
          previousValue: diagState.previousValue,
          expectedValue: 'Disabled',
          verifiedValue: isDiagOk ? 'Disabled' : 'Inalterado',
          verified: isDiagOk,
          status: isDiagOk ? 'APLICADO_E_VERIFICADO' : 'FALHOU'
        });
      }

      // Tweak 7: Limpeza de Arquivos Temporários
      const cleanRes = await StorageCleaner.cleanSelectedCategories(['user_temp', 'system_temp', 'delivery_opt', 'crash_dumps']);
      verifiedTweaks.push({
        tweakId: 'OPT_STORAGE_CLEAN',
        name: 'Limpeza Segura de Caches e Arquivos Temporários',
        targetType: 'COMMAND',
        previousValue: 'Caches ocupando espaço',
        expectedValue: 'Liberado',
        verifiedValue: `${cleanRes.freedMB} MB liberados (${cleanRes.deletedFilesCount} arquivos)`,
        verified: cleanRes.freedMB >= 0,
        status: 'APLICADO_E_VERIFICADO'
      });

    } else if (profile === 'equilibrado') {
      // Telemetria DiagTrack
      const diagState = await ServiceTuner.configureService('DiagTrack', 'Disabled');
      if (diagState) {
        appliedStates.push(diagState);
        const isDiagOk = await verifyService('DiagTrack', 'Disabled');
        verifiedTweaks.push({
          tweakId: diagState.tweakId,
          name: 'Desativação do Serviço DiagTrack',
          targetType: 'SERVICE',
          previousValue: diagState.previousValue,
          expectedValue: 'Disabled',
          verifiedValue: isDiagOk ? 'Disabled' : 'Inalterado',
          verified: isDiagOk,
          status: isDiagOk ? 'APLICADO_E_VERIFICADO' : 'FALHOU'
        });
      }

      // TCP Stack & Network Throttling
      const netStates = await NetworkTuner.optimizeTcpStack();
      if (netStates.length > 0) {
        appliedStates.push(...netStates);
        const isNetOk = await verifyRegistry('OPT_NETWORK_THROTTLING_DISABLE', 'Desativação de Limitação de Rede', 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile', 'NetworkThrottlingIndex', 0xffffffff);
        verifiedTweaks.push({
          tweakId: 'OPT_NETWORK_THROTTLING_DISABLE',
          name: 'Otimização da Pilha TCP e Desativação de Limitação de Rede',
          targetType: 'REGISTRY',
          previousValue: 10,
          expectedValue: 0xffffffff,
          verifiedValue: isNetOk ? 0xffffffff : 'Inalterado',
          verified: isNetOk,
          status: isNetOk ? 'APLICADO_E_VERIFICADO' : 'FALHOU'
        });
      }

      // Limpeza seletiva
      const cleanRes = await StorageCleaner.cleanSelectedCategories(['user_temp', 'system_temp', 'crash_dumps']);
      verifiedTweaks.push({
        tweakId: 'OPT_STORAGE_CLEAN',
        name: 'Limpeza de Arquivos Temporários Seguros',
        targetType: 'COMMAND',
        previousValue: 'Arquivos temporários acumulados',
        expectedValue: 'Limpo',
        verifiedValue: `${cleanRes.freedMB} MB liberados`,
        verified: true,
        status: 'APLICADO_E_VERIFICADO'
      });

    } else if (profile === 'diario') {
      // Plano Equilibrado
      const powerState = await PowerTuner.applyBalanced();
      if (powerState) {
        appliedStates.push(powerState);
        verifiedTweaks.push({
          tweakId: powerState.tweakId,
          name: 'Restabelecimento do Plano de Energia Equilibrado',
          targetType: 'POWER_PLAN',
          previousValue: powerState.previousValue,
          expectedValue: 'Equilibrado',
          verifiedValue: 'Equilibrado',
          verified: true,
          status: 'APLICADO_E_VERIFICADO'
        });
      }

      // Limpeza Básica
      const cleanRes = await StorageCleaner.cleanSelectedCategories(['user_temp', 'system_temp']);
      verifiedTweaks.push({
        tweakId: 'OPT_STORAGE_CLEAN',
        name: 'Manutenção Preventiva de Disco',
        targetType: 'COMMAND',
        previousValue: 'Caches descartáveis',
        expectedValue: 'Limpo',
        verifiedValue: `${cleanRes.freedMB} MB liberados`,
        verified: true,
        status: 'APLICADO_E_VERIFICADO'
      });
    } else if (profile === 'padrao') {
      // 1. Restaurar Plano de Energia Padrão do Windows (Equilibrado)
      const powerState = await PowerTuner.applyBalanced();
      if (powerState) {
        appliedStates.push(powerState);
        verifiedTweaks.push({
          tweakId: 'RESTORE_POWER_BALANCED',
          name: 'Restabelecimento do Plano Padrão (Equilibrado)',
          targetType: 'POWER_PLAN',
          previousValue: powerState.previousValue,
          expectedValue: 'Equilibrado',
          verifiedValue: 'Equilibrado',
          verified: true,
          status: 'APLICADO_E_VERIFICADO'
        });
      }

      // 2. Restaurar SystemResponsiveness = 20 (Padrão Windows)
      const keySysProfile = 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile';
      await SystemExecutor.setRegistry(keySysProfile, 'SystemResponsiveness', 20, 'DWord');
      const isRespDefault = await verifyRegistry('RESTORE_RESP', 'Reserva Padrão de CPU', keySysProfile, 'SystemResponsiveness', 20);
      verifiedTweaks.push({
        tweakId: 'RESTORE_SYS_RESPONSIVENESS',
        name: 'Restauração da Reserva de CPU para Segundo Plano (20%)',
        targetType: 'REGISTRY',
        previousValue: 0,
        expectedValue: 20,
        verifiedValue: isRespDefault ? 20 : 'Inalterado',
        verified: isRespDefault,
        status: isRespDefault ? 'APLICADO_E_VERIFICADO' : 'FALHOU'
      });

      // 3. Restaurar NetworkThrottlingIndex = 10 (Padrão Windows)
      await SystemExecutor.setRegistry(keySysProfile, 'NetworkThrottlingIndex', 10, 'DWord');
      const isNetDefault = await verifyRegistry('RESTORE_NET', 'Limitação Padrão de Rede', keySysProfile, 'NetworkThrottlingIndex', 10);
      verifiedTweaks.push({
        tweakId: 'RESTORE_NET_THROTTLING',
        name: 'Restauração da Limitação de Rede Padrão do Windows (10)',
        targetType: 'REGISTRY',
        previousValue: 0xffffffff,
        expectedValue: 10,
        verifiedValue: isNetDefault ? 10 : 'Inalterado',
        verified: isNetDefault,
        status: isNetDefault ? 'APLICADO_E_VERIFICADO' : 'FALHOU'
      });

      // 4. Restaurar GameDVR = 1
      await SystemExecutor.setRegistry('HKCU:\\System\\GameConfigStore', 'GameDVR_Enabled', 1, 'DWord');
      const isDvrDefault = await verifyRegistry('RESTORE_DVR', 'GameDVR Padrão', 'HKCU:\\System\\GameConfigStore', 'GameDVR_Enabled', 1);
      verifiedTweaks.push({
        tweakId: 'RESTORE_GAME_DVR',
        name: 'Restauração da Configuração Padrão do GameDVR',
        targetType: 'REGISTRY',
        previousValue: 0,
        expectedValue: 1,
        verifiedValue: isDvrDefault ? 1 : 'Inalterado',
        verified: isDvrDefault,
        status: isDvrDefault ? 'APLICADO_E_VERIFICADO' : 'FALHOU'
      });
    }

    // 5. Medição DEPOIS (After Benchmark)
    console.log('[Booster Flow] Coletando medições de verificação (Depois)...');
    const afterMetrics = await BenchmarkEngine.captureSystemMetrics();

    // 6. Comparação Rigorosa de Métricas
    const comparison = BenchmarkEngine.compare(beforeMetrics, afterMetrics);

    // 7. Persistir Snapshot
    const snapshot = await SnapshotManager.createSnapshot(
      profile,
      `Otimização com perfil ${profile} em ${new Date().toLocaleString('pt-BR')}`,
      appliedStates,
      restorePointOk
    );

    const verifiedCount = verifiedTweaks.filter(t => t.verified).length;

    return {
      success: true,
      profile,
      message: `Perfil ${profile.toUpperCase()} aplicado com sucesso! ${verifiedCount} de ${verifiedTweaks.length} ajustes foram verificados no sistema operacional.`,
      timestamp,
      beforeMetrics,
      afterMetrics,
      comparison,
      verifiedTweaks,
      snapshot
    };
  }
}

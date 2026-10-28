import { WindowsBridge, PowerPlanInfo } from '../../../core/windows-bridge';
import { AppliedTweakState } from '../../../core/types';

export class PowerTuner {
  public static async applyHighPerformance(): Promise<AppliedTweakState | null> {
    const activeBefore = await WindowsBridge.getActivePowerPlan();
    const prevGuid = activeBefore?.guid || '381b4222-f694-41f0-9685-ff5bb260df2e';

    const res = await WindowsBridge.activateGamingPowerPlan();
    if (res.success && res.activePlan) {
      return {
        tweakId: 'OPT_POWER_HIGH_PERFORMANCE',
        appliedAt: new Date().toISOString(),
        previousValue: prevGuid,
        newValue: res.activePlan.guid,
        targetType: 'POWER_PLAN',
        details: JSON.stringify({
          planName: res.activePlan.name,
          description: `Plano '${res.activePlan.name}' ativado e verificado no Windows`
        })
      };
    }

    console.error('[PowerTuner] Falha ao ativar plano de alto desempenho:', res.error);
    return null;
  }

  public static async applyBalanced(): Promise<AppliedTweakState | null> {
    const activeBefore = await WindowsBridge.getActivePowerPlan();
    const prevGuid = activeBefore?.guid || '';

    // Standard Windows Balanced GUID
    const balancedGuid = '381b4222-f694-41f0-9685-ff5bb260df2e';
    const res = await WindowsBridge.setActivePowerPlan(balancedGuid);

    if (res.success && res.activePlan) {
      return {
        tweakId: 'OPT_POWER_BALANCED',
        appliedAt: new Date().toISOString(),
        previousValue: prevGuid,
        newValue: balancedGuid,
        targetType: 'POWER_PLAN',
        details: JSON.stringify({
          planName: res.activePlan.name,
          description: `Plano '${res.activePlan.name}' restabelecido com sucesso`
        })
      };
    }

    return null;
  }
}

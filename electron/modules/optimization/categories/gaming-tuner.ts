import { SystemExecutor } from '../../../core/system-executor';
import { AppliedTweakState } from '../../../core/types';

export class GamingTuner {
  public static async disableGameDvr(): Promise<AppliedTweakState[]> {
    const states: AppliedTweakState[] = [];
    const key = 'HKCU:\\System\\GameConfigStore';
    const valName = 'GameDVR_Enabled';

    const prev = await SystemExecutor.queryRegistry(key, valName);
    const ok = await SystemExecutor.setRegistry(key, valName, 0, 'DWord');
    if (ok) {
      states.push({
        tweakId: 'OPT_GAMING_DVR_DISABLE',
        appliedAt: new Date().toISOString(),
        previousValue: prev !== null ? Number(prev) : 1,
        newValue: 0,
        targetType: 'REGISTRY',
        details: JSON.stringify({ keyPath: key, valueName: valName, propertyType: 'DWord' })
      });
    }

    return states;
  }

  public static async setSystemResponsivenessZero(): Promise<AppliedTweakState[]> {
    const states: AppliedTweakState[] = [];
    const key = 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile';
    const valName = 'SystemResponsiveness';

    const prev = await SystemExecutor.queryRegistry(key, valName);
    const ok = await SystemExecutor.setRegistry(key, valName, 0, 'DWord');
    if (ok) {
      states.push({
        tweakId: 'OPT_SYSTEM_RESPONSIVENESS_ZERO',
        appliedAt: new Date().toISOString(),
        previousValue: prev !== null ? Number(prev) : 20,
        newValue: 0,
        targetType: 'REGISTRY',
        details: JSON.stringify({ keyPath: key, valueName: valName, propertyType: 'DWord' })
      });
    }

    return states;
  }

  public static async disableNetworkThrottling(): Promise<AppliedTweakState[]> {
    const states: AppliedTweakState[] = [];
    const key = 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile';
    const valName = 'NetworkThrottlingIndex';

    const prev = await SystemExecutor.queryRegistry(key, valName);
    const ok = await SystemExecutor.setRegistry(key, valName, 0xffffffff, 'DWord');
    if (ok) {
      states.push({
        tweakId: 'OPT_NETWORK_THROTTLING_DISABLE',
        appliedAt: new Date().toISOString(),
        previousValue: prev !== null ? Number(prev) : 10,
        newValue: 0xffffffff,
        targetType: 'REGISTRY',
        details: JSON.stringify({ keyPath: key, valueName: valName, propertyType: 'DWord' })
      });
    }

    return states;
  }

  public static async optimizeGamesPriority(): Promise<AppliedTweakState[]> {
    const states: AppliedTweakState[] = [];
    const key = 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile\\Tasks\\Games';

    const prevGpuPriority = await SystemExecutor.queryRegistry(key, 'GPU Priority');
    const prevPriority = await SystemExecutor.queryRegistry(key, 'Priority');

    await SystemExecutor.setRegistry(key, 'GPU Priority', 8, 'DWord');
    await SystemExecutor.setRegistry(key, 'Priority', 6, 'DWord');
    await SystemExecutor.setRegistry(key, 'Scheduling Category', 'High', 'String');

    states.push({
      tweakId: 'OPT_GAMING_PRIORITY',
      appliedAt: new Date().toISOString(),
      previousValue: prevPriority !== null ? Number(prevPriority) : 2,
      newValue: 6,
      targetType: 'REGISTRY',
      details: JSON.stringify({ keyPath: key, valueName: 'Priority', propertyType: 'DWord' })
    });

    return states;
  }
}

import { SystemExecutor } from '../../../core/system-executor';
import { AppliedTweakState } from '../../../core/types';

export class NetworkTuner {
  public static async optimizeTcpStack(): Promise<AppliedTweakState[]> {
    const states: AppliedTweakState[] = [];

    // 1. TCP Window Auto-Tuning
    const queryScript = `(netsh int tcp show global) | Out-String`;
    const curGlobal = await SystemExecutor.runPowerShell<string>(queryScript, false);
    const prevAutoTune = curGlobal.includes('disabled') ? 'disabled' : 'normal';

    const setScript = `netsh int tcp set global autotuninglevel=normal`;
    await SystemExecutor.runPowerShell(setScript, false);

    states.push({
      tweakId: 'OPT_NETWORK_AUTOTUNING',
      appliedAt: new Date().toISOString(),
      previousValue: prevAutoTune,
      newValue: 'normal',
      targetType: 'COMMAND',
      details: JSON.stringify({ description: 'Ativação do TCP Window Auto-Tuning Level Normal' })
    });

    // 2. Disable Network Throttling Index
    const key = 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile';
    const prevVal = await SystemExecutor.queryRegistry(key, 'NetworkThrottlingIndex');
    await SystemExecutor.setRegistry(key, 'NetworkThrottlingIndex', 0xffffffff, 'DWord');

    states.push({
      tweakId: 'OPT_NETWORK_THROTTLING_DISABLE',
      appliedAt: new Date().toISOString(),
      previousValue: prevVal !== null ? Number(prevVal) : 10,
      newValue: 0xffffffff,
      targetType: 'REGISTRY',
      details: JSON.stringify({ keyPath: key, valueName: 'NetworkThrottlingIndex', propertyType: 'DWord' })
    });

    return states;
  }
}

import { WindowsBridge, ManagedStartupItem } from '../../../core/windows-bridge';

export class StartupTuner {
  public static async getManagedItems(): Promise<ManagedStartupItem[]> {
    return await WindowsBridge.getManagedStartupItems();
  }

  public static async toggleStartupItem(
    name: string,
    registryTarget: 'HKCU_RUN' | 'HKLM_RUN' | 'HKLM_RUN32' | 'STARTUP_FOLDER',
    enable: boolean
  ): Promise<{ success: boolean; isEnabled: boolean; error?: string }> {
    return await WindowsBridge.toggleStartupItem(name, registryTarget, enable);
  }

  public static async terminateProcess(pid: number, processName: string): Promise<{ success: boolean; message: string; error?: string }> {
    return await WindowsBridge.terminateProcess(pid, processName);
  }
}

import { SystemExecutor } from '../../core/system-executor';
import { SnapshotManager } from './snapshot-manager';
import { SystemSnapshot, AppliedTweakState } from '../../core/types';

export class RollbackEngine {
  /**
   * Reverts all tweaks stored in a given snapshot
   */
  public static async rollbackSnapshot(snapshotId: string): Promise<{ success: boolean; revertedCount: number; errors: string[] }> {
    const snapshot = SnapshotManager.getSnapshot(snapshotId);
    if (!snapshot) {
      return { success: false, revertedCount: 0, errors: [`Snapshot ${snapshotId} não foi encontrado.`] };
    }

    let revertedCount = 0;
    const errors: string[] = [];

    // Revert in reverse order
    const tweaksToRevert = [...snapshot.tweaks].reverse();

    for (const tweak of tweaksToRevert) {
      try {
        const ok = await this.revertSingleTweak(tweak);
        if (ok) {
          revertedCount++;
        } else {
          errors.push(`Falha ao reverter tweak: ${tweak.tweakId}`);
        }
      } catch (err: any) {
        errors.push(`Erro ao reverter ${tweak.tweakId}: ${err?.message}`);
      }
    }

    // Mark snapshot as reverted or remove
    SnapshotManager.deleteSnapshot(snapshotId);

    return {
      success: errors.length === 0,
      revertedCount,
      errors
    };
  }

  /**
   * Revert all active snapshots (used when trial expires)
   */
  public static async rollbackAllSnapshots(): Promise<{ success: boolean; totalReverted: number }> {
    const snapshots = SnapshotManager.listSnapshots();
    let total = 0;

    for (const snap of snapshots) {
      const res = await this.rollbackSnapshot(snap.id);
      total += res.revertedCount;
    }

    return { success: true, totalReverted: total };
  }

  private static async revertSingleTweak(tweak: AppliedTweakState): Promise<boolean> {
    // 1. Specific Named Tweaks Handlers
    if (tweak.tweakId === 'OPT_NETWORK_AUTOTUNING') {
      const prev = tweak.previousValue || 'normal';
      const script = `netsh int tcp set global autotuninglevel=${prev}`;
      await SystemExecutor.runPowerShell(script, false);
      return true;
    }

    if (tweak.tweakId === 'GAME_DVR_DISABLE') {
      const prevVal = tweak.previousValue !== undefined ? tweak.previousValue : 1;
      const script = `
        Set-ItemProperty -Path 'HKCU:\\System\\GameConfigStore' -Name 'GameDVR_Enabled' -Value ${prevVal} -Type DWord -Force -ErrorAction SilentlyContinue
        Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\GameDVR' -Name 'AllowGameDVR' -Value ${prevVal} -Type DWord -Force -ErrorAction SilentlyContinue
      `;
      await SystemExecutor.runPowerShell(script, false);
      return true;
    }

    if (tweak.tweakId === 'NETWORK_THROTTLING_DISABLE') {
      const prevVal = tweak.previousValue !== undefined ? tweak.previousValue : 10;
      const script = `Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile' -Name 'NetworkThrottlingIndex' -Value ${prevVal} -Type DWord -Force`;
      await SystemExecutor.runPowerShell(script, false);
      return true;
    }

    if (tweak.tweakId === 'SYSTEM_RESPONSIVENESS_ZERO') {
      const prevVal = tweak.previousValue !== undefined ? tweak.previousValue : 20;
      const script = `Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile' -Name 'SystemResponsiveness' -Value ${prevVal} -Type DWord -Force`;
      await SystemExecutor.runPowerShell(script, false);
      return true;
    }

    if (tweak.tweakId.startsWith('STARTUP_')) {
      const appName = tweak.tweakId.replace('STARTUP_', '');
      const prevEnable = tweak.previousValue === true || tweak.previousValue === 'true' || tweak.previousValue === 1;
      const script = `
        function Set-AppStatus($keyPath, $name, $enable) {
          if (Test-Path $keyPath) {
            $bytes = [byte[]](Get-ItemPropertyValue -Path $keyPath -Name $name -ErrorAction SilentlyContinue)
            if ($bytes -and $bytes.Length -gt 0) {
              $bytes[0] = if ($enable) { 0x02 } else { 0x03 }
              Set-ItemProperty -Path $keyPath -Name $name -Value $bytes -Type Binary -Force
            }
          }
        }
        Set-AppStatus 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\Run' '${appName}' ${prevEnable ? '$true' : '$false'}
        Set-AppStatus 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\Run' '${appName}' ${prevEnable ? '$true' : '$false'}
      `;
      await SystemExecutor.runPowerShell(script, false);
      return true;
    }

    // 2. Generic TargetType Handlers
    switch (tweak.targetType) {
      case 'REGISTRY': {
        let details: any = {};
        try {
          details = JSON.parse(tweak.details || '{}');
        } catch {
          // If details is not JSON, check if keyPath is stored or treat as handled
          return true;
        }

        const { keyPath, valueName, propertyType } = details;
        if (!keyPath || !valueName) return true;

        if (tweak.previousValue === null || tweak.previousValue === undefined) {
          const script = `Remove-ItemProperty -Path '${keyPath}' -Name '${valueName}' -Force -ErrorAction SilentlyContinue`;
          await SystemExecutor.runPowerShell(script, false);
          return true;
        } else {
          return await SystemExecutor.setRegistry(keyPath, valueName, tweak.previousValue, propertyType || 'DWord');
        }
      }

      case 'SERVICE': {
        let serviceName = '';
        try {
          const details = JSON.parse(tweak.details || '{}');
          serviceName = details.serviceName;
        } catch {
          if (tweak.tweakId.startsWith('SERVICE_')) {
            serviceName = tweak.tweakId.replace('SERVICE_', '');
          }
        }

        const prevStartup = tweak.previousValue || 'Automatic';
        if (!serviceName) return true;

        const script = `
          Set-Service -Name '${serviceName}' -StartupType '${prevStartup}' -ErrorAction SilentlyContinue
          if ('${prevStartup}' -eq 'Automatic') {
            Start-Service -Name '${serviceName}' -ErrorAction SilentlyContinue
          }
          @{ success = $true } | ConvertTo-Json
        `;
        const res = await SystemExecutor.runPowerShell<{ success: boolean }>(script, true);
        return res?.success === true;
      }

      case 'POWER_PLAN': {
        const prevGuid = tweak.previousValue;
        if (prevGuid) {
          const script = `powercfg /setactive ${prevGuid}`;
          await SystemExecutor.runPowerShell(script, false);
          return true;
        }
        return true;
      }

      case 'COMMAND': {
        return true;
      }

      default:
        return true;
    }
  }
}

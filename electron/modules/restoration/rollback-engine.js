"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RollbackEngine = void 0;
const system_executor_1 = require("../../core/system-executor");
const snapshot_manager_1 = require("./snapshot-manager");
class RollbackEngine {
    /**
     * Reverts all tweaks stored in a given snapshot
     */
    static async rollbackSnapshot(snapshotId) {
        const snapshot = snapshot_manager_1.SnapshotManager.getSnapshot(snapshotId);
        if (!snapshot) {
            return { success: false, revertedCount: 0, errors: [`Snapshot ${snapshotId} não foi encontrado.`] };
        }
        let revertedCount = 0;
        const errors = [];
        // Revert in reverse order
        const tweaksToRevert = [...snapshot.tweaks].reverse();
        for (const tweak of tweaksToRevert) {
            try {
                const ok = await this.revertSingleTweak(tweak);
                if (ok) {
                    revertedCount++;
                }
                else {
                    errors.push(`Falha ao reverter tweak: ${tweak.tweakId}`);
                }
            }
            catch (err) {
                errors.push(`Erro ao reverter ${tweak.tweakId}: ${err?.message}`);
            }
        }
        // Mark snapshot as reverted or remove
        snapshot_manager_1.SnapshotManager.deleteSnapshot(snapshotId);
        return {
            success: errors.length === 0,
            revertedCount,
            errors
        };
    }
    /**
     * Revert all active snapshots (used when trial expires)
     */
    static async rollbackAllSnapshots() {
        const snapshots = snapshot_manager_1.SnapshotManager.listSnapshots();
        let total = 0;
        for (const snap of snapshots) {
            const res = await this.rollbackSnapshot(snap.id);
            total += res.revertedCount;
        }
        return { success: true, totalReverted: total };
    }
    static async revertSingleTweak(tweak) {
        // 1. Specific Named Tweaks Handlers
        if (tweak.tweakId === 'OPT_NETWORK_AUTOTUNING') {
            const prev = tweak.previousValue || 'normal';
            const script = `netsh int tcp set global autotuninglevel=${prev}`;
            await system_executor_1.SystemExecutor.runPowerShell(script, false);
            return true;
        }
        if (tweak.tweakId === 'GAME_DVR_DISABLE') {
            const prevVal = tweak.previousValue !== undefined ? tweak.previousValue : 1;
            const script = `
        Set-ItemProperty -Path 'HKCU:\\System\\GameConfigStore' -Name 'GameDVR_Enabled' -Value ${prevVal} -Type DWord -Force -ErrorAction SilentlyContinue
        Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\GameDVR' -Name 'AllowGameDVR' -Value ${prevVal} -Type DWord -Force -ErrorAction SilentlyContinue
      `;
            await system_executor_1.SystemExecutor.runPowerShell(script, false);
            return true;
        }
        if (tweak.tweakId === 'NETWORK_THROTTLING_DISABLE') {
            const prevVal = tweak.previousValue !== undefined ? tweak.previousValue : 10;
            const script = `Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile' -Name 'NetworkThrottlingIndex' -Value ${prevVal} -Type DWord -Force`;
            await system_executor_1.SystemExecutor.runPowerShell(script, false);
            return true;
        }
        if (tweak.tweakId === 'SYSTEM_RESPONSIVENESS_ZERO') {
            const prevVal = tweak.previousValue !== undefined ? tweak.previousValue : 20;
            const script = `Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile' -Name 'SystemResponsiveness' -Value ${prevVal} -Type DWord -Force`;
            await system_executor_1.SystemExecutor.runPowerShell(script, false);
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
            await system_executor_1.SystemExecutor.runPowerShell(script, false);
            return true;
        }
        // 2. Generic TargetType Handlers
        switch (tweak.targetType) {
            case 'REGISTRY': {
                let details = {};
                try {
                    details = JSON.parse(tweak.details || '{}');
                }
                catch {
                    // If details is not JSON, check if keyPath is stored or treat as handled
                    return true;
                }
                const { keyPath, valueName, propertyType } = details;
                if (!keyPath || !valueName)
                    return true;
                if (tweak.previousValue === null || tweak.previousValue === undefined) {
                    const script = `Remove-ItemProperty -Path '${keyPath}' -Name '${valueName}' -Force -ErrorAction SilentlyContinue`;
                    await system_executor_1.SystemExecutor.runPowerShell(script, false);
                    return true;
                }
                else {
                    return await system_executor_1.SystemExecutor.setRegistry(keyPath, valueName, tweak.previousValue, propertyType || 'DWord');
                }
            }
            case 'SERVICE': {
                let serviceName = '';
                try {
                    const details = JSON.parse(tweak.details || '{}');
                    serviceName = details.serviceName;
                }
                catch {
                    if (tweak.tweakId.startsWith('SERVICE_')) {
                        serviceName = tweak.tweakId.replace('SERVICE_', '');
                    }
                }
                const prevStartup = tweak.previousValue || 'Automatic';
                if (!serviceName)
                    return true;
                const script = `
          Set-Service -Name '${serviceName}' -StartupType '${prevStartup}' -ErrorAction SilentlyContinue
          if ('${prevStartup}' -eq 'Automatic') {
            Start-Service -Name '${serviceName}' -ErrorAction SilentlyContinue
          }
          @{ success = $true } | ConvertTo-Json
        `;
                const res = await system_executor_1.SystemExecutor.runPowerShell(script, true);
                return res?.success === true;
            }
            case 'POWER_PLAN': {
                const prevGuid = tweak.previousValue;
                if (prevGuid) {
                    const script = `powercfg /setactive ${prevGuid}`;
                    await system_executor_1.SystemExecutor.runPowerShell(script, false);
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
exports.RollbackEngine = RollbackEngine;

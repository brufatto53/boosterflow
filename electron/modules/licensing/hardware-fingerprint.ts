import * as crypto from 'crypto';
import { SystemExecutor } from '../../core/system-executor';

export class HardwareFingerprint {
  private static cachedHwid: string | null = null;

  public static async getHardwareId(): Promise<string> {
    if (this.cachedHwid) return this.cachedHwid;

    const script = `
      $uuid = (Get-CimInstance Win32_ComputerSystemProduct -ErrorAction SilentlyContinue).UUID
      $cpuId = (Get-CimInstance Win32_Processor -ErrorAction SilentlyContinue | Select-Object -First 1).ProcessorId
      $guid = (Get-ItemProperty -Path 'HKLM:\\SOFTWARE\\Microsoft\\Cryptography' -Name 'MachineGuid' -ErrorAction SilentlyContinue).MachineGuid
      
      "$uuid|$cpuId|$guid"
    `;

    try {
      const raw = await SystemExecutor.runPowerShell<string>(script, false, 10000);
      const cleanRaw = (raw || 'BOOSTERFLOW_GENERIC_FALLBACK_HWID').trim();
      const hash = crypto.createHash('sha256').update(cleanRaw).digest('hex').toUpperCase();
      
      // Format as BFLOW-XXXX-XXXX-XXXX-XXXX
      const formatted = `BFLOW-${hash.substring(0, 4)}-${hash.substring(4, 8)}-${hash.substring(8, 12)}-${hash.substring(12, 16)}`;
      this.cachedHwid = formatted;
      return formatted;
    } catch {
      return 'BFLOW-7F2A-99B4-11C0-88DE';
    }
  }
}

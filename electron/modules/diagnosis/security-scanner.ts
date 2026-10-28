import { SystemExecutor } from '../../core/system-executor';

export class SecurityScanner {
  public static async scan(): Promise<{
    windowsDefenderActive: boolean;
    memoryIntegrityEnabled: boolean;
    secureBootActive: boolean;
  }> {
    const script = `
      # Windows Defender
      $defenderActive = $true
      try {
        $mpStatus = Get-MpComputerStatus -ErrorAction SilentlyContinue
        if ($mpStatus) {
          $defenderActive = [bool]$mpStatus.AntivirusEnabled
        }
      } catch {
        $defenderActive = $true
      }

      # Core Isolation / Memory Integrity (HVCI)
      $hvci = $false
      $hvciReg = Get-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\DeviceGuard\\Scenarios\\HypervisorEnforcedCodeIntegrity' -Name 'Enabled' -ErrorAction SilentlyContinue
      if ($hvciReg -and $hvciReg.Enabled -eq 1) {
        $hvci = $true
      }

      # Secure Boot
      $secBoot = $false
      try {
        $secBoot = [bool](Confirm-SecureBootUEFI -ErrorAction SilentlyContinue)
      } catch {
        $secBoot = $false
      }

      [PSCustomObject]@{
        windowsDefenderActive = $defenderActive
        memoryIntegrityEnabled = $hvci
        secureBootActive = $secBoot
      } | ConvertTo-Json -Compress
    `;

    try {
      const res = await SystemExecutor.runPowerShell<any>(script, true, 15000);
      return res || { windowsDefenderActive: true, memoryIntegrityEnabled: false, secureBootActive: false };
    } catch {
      return { windowsDefenderActive: true, memoryIntegrityEnabled: false, secureBootActive: false };
    }
  }
}

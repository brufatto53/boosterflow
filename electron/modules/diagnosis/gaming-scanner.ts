import { SystemExecutor } from '../../core/system-executor';

export class GamingScanner {
  public static async scan(): Promise<{
    gameModeEnabled: boolean;
    hagsEnabled: boolean;
    gameDvrBackgroundRecording: boolean;
    networkThrottlingDisabled: boolean;
    systemResponsivenessValue: number;
  }> {
    const script = `
      # Game Mode
      $gameMode = $true
      $gmReg = Get-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\GameBar' -Name 'AutoGameModeEnabled' -ErrorAction SilentlyContinue
      if ($gmReg -and $gmReg.AutoGameModeEnabled -eq 0) { $gameMode = $false }

      # HAGS (Hardware Accelerated GPU Scheduling)
      $hags = $false
      $hagsReg = Get-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\GraphicsDrivers' -Name 'HwSchMode' -ErrorAction SilentlyContinue
      if ($hagsReg -and $hagsReg.HwSchMode -eq 2) { $hags = $true }

      # GameDVR
      $dvr = $false
      $dvrReg = Get-ItemProperty -Path 'HKCU:\\System\\GameConfigStore' -Name 'GameDVR_Enabled' -ErrorAction SilentlyContinue
      if ($dvrReg -and $dvrReg.GameDVR_Enabled -eq 1) { $dvr = $true }

      # Multimedia System Responsiveness
      $sysRespVal = 20
      $sysResp = Get-ItemProperty -Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile' -Name 'SystemResponsiveness' -ErrorAction SilentlyContinue
      if ($sysResp -and $sysResp.SystemResponsiveness -ne $null) { $sysRespVal = [int]$sysResp.SystemResponsiveness }

      # Network Throttling Index
      $netThrottlingDisabled = $false
      $netThrott = Get-ItemProperty -Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile' -Name 'NetworkThrottlingIndex' -ErrorAction SilentlyContinue
      if ($netThrott -and ($netThrott.NetworkThrottlingIndex -eq -1 -or $netThrott.NetworkThrottlingIndex -eq 0xffffffff)) {
        $netThrottlingDisabled = $true
      }

      [PSCustomObject]@{
        gameModeEnabled = $gameMode
        hagsEnabled = $hags
        gameDvrBackgroundRecording = $dvr
        networkThrottlingDisabled = $netThrottlingDisabled
        systemResponsivenessValue = $sysRespVal
      } | ConvertTo-Json -Compress
    `;

    try {
      const res = await SystemExecutor.runPowerShell<any>(script, true, 15000);
      return res || {
        gameModeEnabled: true,
        hagsEnabled: false,
        gameDvrBackgroundRecording: false,
        networkThrottlingDisabled: false,
        systemResponsivenessValue: 20
      };
    } catch {
      return {
        gameModeEnabled: true,
        hagsEnabled: false,
        gameDvrBackgroundRecording: false,
        networkThrottlingDisabled: false,
        systemResponsivenessValue: 20
      };
    }
  }
}

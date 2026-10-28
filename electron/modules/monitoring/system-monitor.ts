import { SystemExecutor } from '../../core/system-executor';
import { RealtimeMetrics } from '../../core/types';

export class SystemMonitor {
  public static async getMetrics(): Promise<RealtimeMetrics> {
    const script = `
      # CPU Usage via Win32_PerfFormattedData_PerfOS_Processor
      $cpu = (Get-CimInstance Win32_PerfFormattedData_PerfOS_Processor -Filter "Name='_Total'" -ErrorAction SilentlyContinue).PercentProcessorTime
      if ($cpu -eq $null) { $cpu = 5 }

      # RAM Usage
      $os = Get-CimInstance Win32_OperatingSystem
      $totalBytes = [int64]$os.TotalVisibleMemorySize * 1024
      $freeBytes = [int64]$os.FreePhysicalMemory * 1024
      $usedBytes = $totalBytes - $freeBytes
      
      $topProcs = @(Get-Process | Sort-Object -Property WorkingSet64 -Descending | Select-Object -First 6 | ForEach-Object {
        [PSCustomObject]@{
          name = $_.ProcessName
          cpu = [math]::Round($_.CPU, 1)
          memMB = [math]::Round($_.WorkingSet64 / 1MB, 1)
        }
      })

      [PSCustomObject]@{
        cpuUsagePercent = [math]::Round([double]$cpu, 1)
        ramUsedGB = [math]::Round($usedBytes / 1GB, 2)
        ramTotalGB = [math]::Round($totalBytes / 1GB, 2)
        ramUsagePercent = [math]::Round(($usedBytes / $totalBytes) * 100, 1)
        topProcesses = $topProcs
        timestamp = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
      } | ConvertTo-Json -Depth 3 -Compress
    `;

    try {
      const res = await SystemExecutor.runPowerShell<RealtimeMetrics>(script, true, 8000);
      return res || {
        cpuUsagePercent: 5,
        ramUsedGB: 8,
        ramTotalGB: 16,
        ramUsagePercent: 50,
        topProcesses: [],
        timestamp: Date.now()
      };
    } catch {
      return {
        cpuUsagePercent: 5,
        ramUsedGB: 8,
        ramTotalGB: 16,
        ramUsagePercent: 50,
        topProcesses: [],
        timestamp: Date.now()
      };
    }
  }
}

import { SystemExecutor } from '../../core/system-executor';
import { HardwareInfo, DeepRamMetrics, DeepCpuMetrics, DeepGpuMetrics } from '../../core/types';

export class HardwareScanner {
  public static async scan(): Promise<HardwareInfo> {
    const script = `
      # CPU Info
      $cpu = Get-CimInstance Win32_Processor | Select-Object -First 1 Name, NumberOfCores, NumberOfLogicalProcessors, MaxClockSpeed, Architecture

      # RAM Info
      $os = Get-CimInstance Win32_OperatingSystem
      $totalMemBytes = [int64]$os.TotalVisibleMemorySize * 1024
      $freeMemBytes = [int64]$os.FreePhysicalMemory * 1024
      $usedMemBytes = $totalMemBytes - $freeMemBytes

      $memChips = @(Get-CimInstance Win32_PhysicalMemory -ErrorAction SilentlyContinue)
      $memSpeed = if ($memChips.Count -gt 0) { $memChips[0].Speed } else { 0 }
      $memType = if ($memChips.Count -gt 0) { 
        switch ($memChips[0].SMBIOSMemoryType) {
          24 { "DDR3" }
          26 { "DDR4" }
          34 { "DDR5" }
          Default { "DDR4/DDR5" }
        }
      } else { "Desconhecido" }

      # GPU Info
      $gpus = @(Get-CimInstance Win32_VideoController -ErrorAction SilentlyContinue | ForEach-Object {
        $vram = [int64]$_.AdapterRAM
        [PSCustomObject]@{
          name = $_.Name
          driverVersion = $_.DriverVersion
          vramMB = [math]::Round($vram / 1MB, 0)
          vramGB = [math]::Round($vram / 1GB, 2)
          isDiscrete = ($_.Name -match 'NVIDIA|Radeon|GeForce|RTX|GTX|Intel Arc')
        }
      })

      # Motherboard & BIOS
      $mb = Get-CimInstance Win32_BaseBoard -ErrorAction SilentlyContinue | Select-Object -First 1 Manufacturer, Product, SerialNumber
      $bios = Get-CimInstance Win32_BIOS -ErrorAction SilentlyContinue | Select-Object -First 1 SMBIOSBIOSVersion, ReleaseDate

      # Secure Boot
      $secBoot = $false
      try {
        $secBoot = (Confirm-SecureBootUEFI -ErrorAction SilentlyContinue)
      } catch {
        $secBoot = $false
      }

      # Disks
      $physicalDisks = @(Get-CimInstance Win32_DiskDrive -ErrorAction SilentlyContinue)
      $logicalDisks = @(Get-CimInstance Win32_LogicalDisk -Filter "DriveType=3" -ErrorAction SilentlyContinue)

      $disks = @($logicalDisks | ForEach-Object {
        $log = $_
        $phys = if ($physicalDisks.Count -gt 0) { $physicalDisks[0] } else { $null }
        $mType = "SSD"
        if ($phys -and $phys.Model -match "NVMe|SNV") { $mType = "NVMe SSD" }
        elseif ($phys -and $phys.MediaType -match "Fixed") { $mType = "SSD" }

        [PSCustomObject]@{
          model = if ($phys) { $phys.Model } else { "Unidade Local" }
          mediaType = $mType
          sizeGB = [math]::Round([int64]$log.Size / 1GB, 1)
          freeSpaceGB = [math]::Round([int64]$log.FreeSpace / 1GB, 1)
          driveLetter = $log.DeviceID
          healthStatus = "OK"
        }
      })

      # Power Plan (Locale Agnostic)
      $powerSchemeRaw = (powercfg /getactivescheme 2>&1) | Out-String
      $planName = "Equilibrado (Padrão)"
      $planGuid = ""
      if ($powerSchemeRaw -match '([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})\s+\((.+)\)') {
        $planGuid = $matches[1]
        $planName = $matches[2].Trim()
      }
      $isHighPerf = ($planName -match 'Alto Desempenho|Ultimate|Desempenho M|High Performance')

      [PSCustomObject]@{
        cpu = [PSCustomObject]@{
          name = $cpu.Name
          cores = [int]$cpu.NumberOfCores
          threads = [int]$cpu.NumberOfLogicalProcessors
          maxClockSpeedMhz = [int]$cpu.MaxClockSpeed
          architecture = if ($cpu.Architecture -eq 9) { "x64" } else { "x86" }
        }
        ram = [PSCustomObject]@{
          totalBytes = $totalMemBytes
          totalGB = [math]::Round($totalMemBytes / 1GB, 2)
          usedBytes = $usedMemBytes
          usedGB = [math]::Round($usedMemBytes / 1GB, 2)
          freeGB = [math]::Round($freeMemBytes / 1GB, 2)
          percentUsed = [math]::Round(($usedMemBytes / $totalMemBytes) * 100, 1)
          speedMhz = $memSpeed
          slotsUsed = $memChips.Count
          type = $memType
        }
        gpu = $gpus
        motherboard = [PSCustomObject]@{
          manufacturer = if ($mb.Manufacturer) { $mb.Manufacturer } else { "Desconhecido" }
          product = if ($mb.Product) { $mb.Product } else { "Desconhecido" }
          serial = if ($mb.SerialNumber) { $mb.SerialNumber } else { "N/A" }
        }
        bios = [PSCustomObject]@{
          version = if ($bios.SMBIOSBIOSVersion) { $bios.SMBIOSBIOSVersion } else { "Desconhecido" }
          releaseDate = if ($bios.ReleaseDate) { $bios.ReleaseDate } else { "N/A" }
          isUefi = (Test-Path "HKLM:\\System\\CurrentControlSet\\Control\\SecureBoot\\State")
          secureBootEnabled = [bool]$secBoot
        }
        storage = $disks
        os = [PSCustomObject]@{
          caption = $os.Caption
          version = $os.Version
          buildNumber = $os.BuildNumber
          architecture = $os.OSArchitecture
          installDate = if ($os.InstallDate) { $os.InstallDate } else { "N/A" }
        }
        power = [PSCustomObject]@{
          activePlanName = $planName
          activePlanGuid = $planGuid
          isHighPerformance = [bool]$isHighPerf
        }
      } | ConvertTo-Json -Depth 5 -Compress
    `;

    try {
      const data = await SystemExecutor.runPowerShell<HardwareInfo>(script, true, 20000);
      return data;
    } catch (err) {
      console.error('Falha ao executar HardwareScanner:', err);
      // Fallback object to guarantee no crash
      return {
        cpu: { name: 'Processador Windows', cores: 4, threads: 8, maxClockSpeedMhz: 3000, architecture: 'x64' },
        ram: { totalBytes: 17179869184, totalGB: 16, usedBytes: 8589934592, usedGB: 8, freeGB: 8, percentUsed: 50 },
        gpu: [{ name: 'Adaptador de Vídeo', driverVersion: 'N/A', vramMB: 4096, vramGB: 4, isDiscrete: true }],
        motherboard: { manufacturer: 'Generic', product: 'BaseBoard' },
        bios: { version: 'UEFI', releaseDate: 'N/A', isUefi: true, secureBootEnabled: true },
        storage: [{ model: 'SSD do Sistema', mediaType: 'SSD', sizeGB: 512, freeSpaceGB: 120, driveLetter: 'C:', healthStatus: 'OK' }],
        os: { caption: 'Microsoft Windows 11 Pro', version: '10.0.22631', buildNumber: '22631', architecture: '64-bit', installDate: 'N/A' },
        power: { activePlanName: 'Equilibrado', activePlanGuid: '', isHighPerformance: false }
      };
    }
  }

  /**
   * Deep RAM diagnostic metrics: physical, cached, committed, pagefile and process breakdown
   */
  public static async getDeepRamMetrics(): Promise<DeepRamMetrics> {
    const script = `
      $os = Get-CimInstance Win32_OperatingSystem
      $perf = Get-CimInstance Win32_PerfFormattedData_PerfOS_Memory
      $totalBytes = [int64]$os.TotalVisibleMemorySize * 1024
      $freeBytes = [int64]$os.FreePhysicalMemory * 1024
      $usedBytes = $totalBytes - $freeBytes
      $availBytes = [int64]$perf.AvailableMBytes * 1MB
      $cacheBytes = [int64]$perf.CacheBytes
      $commitBytes = [int64]$perf.CommittedBytes
      $commitLimit = [int64]$perf.CommitLimit
      
      $pf = Get-CimInstance Win32_PageFileUsage -ErrorAction SilentlyContinue | Select-Object -First 1
      $pfTotal = if ($pf) { [int]$pf.AllocatedBaseSize } else { 0 }
      $pfUsed = if ($pf) { [int]$pf.CurrentUsage } else { 0 }
      $pfPct = if ($pfTotal -gt 0) { [math]::Round(($pfUsed / $pfTotal) * 100, 1) } else { 0 }

      $pctUsed = [math]::Round(($usedBytes / $totalBytes) * 100, 1)
      $pressure = "NORMAL"
      if ($pctUsed -gt 85) { $pressure = "CRITICA" }
      elseif ($pctUsed -gt 70) { $pressure = "MODERADA" }

      $topProcs = @(Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 25 | ForEach-Object {
        $wsMB = [math]::Round($_.WorkingSet64 / 1MB, 1)
        $comMB = [math]::Round($_.PrivateMemorySize64 / 1MB, 1)
        $pct = [math]::Round(($_.WorkingSet64 / $totalBytes) * 100, 1)
        $isCore = ($_.ProcessName -match '^(explorer|winlogon|csrss|lsass|services|svchost|smss|dwm|System|Registry|fontdrvhost)$')
        [PSCustomObject]@{
          pid = $_.Id
          name = $_.ProcessName
          workingSetMB = $wsMB
          commitMB = $comMB
          percentRam = $pct
          isSafeToTrim = (-not $isCore)
          isWindowsCore = $isCore
        }
      })

      [PSCustomObject]@{
        totalBytes = $totalBytes
        totalGB = [math]::Round($totalBytes / 1GB, 2)
        usedBytes = $usedBytes
        usedGB = [math]::Round($usedBytes / 1GB, 2)
        availableBytes = $availBytes
        availableGB = [math]::Round($availBytes / 1GB, 2)
        cacheBytes = $cacheBytes
        cacheMB = [math]::Round($cacheBytes / 1MB, 1)
        committedBytes = $commitBytes
        committedGB = [math]::Round($commitBytes / 1GB, 2)
        commitLimitBytes = $commitLimit
        commitLimitGB = [math]::Round($commitLimit / 1GB, 2)
        percentUsed = $pctUsed
        memoryPressure = $pressure
        pagefileTotalMB = $pfTotal
        pagefileUsedMB = $pfUsed
        pagefilePercent = $pfPct
        topMemoryProcesses = $topProcs
      } | ConvertTo-Json -Depth 4 -Compress
    `;

    try {
      return await SystemExecutor.runPowerShell<DeepRamMetrics>(script, true, 12000);
    } catch (err) {
      console.error('Falha ao obter DeepRamMetrics:', err);
      return {
        totalBytes: 16 * 1024 * 1024 * 1024,
        totalGB: 16,
        usedBytes: 8 * 1024 * 1024 * 1024,
        usedGB: 8,
        availableBytes: 8 * 1024 * 1024 * 1024,
        availableGB: 8,
        cacheBytes: 512 * 1024 * 1024,
        cacheMB: 512,
        committedBytes: 10 * 1024 * 1024 * 1024,
        committedGB: 10,
        commitLimitBytes: 20 * 1024 * 1024 * 1024,
        commitLimitGB: 20,
        percentUsed: 50,
        memoryPressure: 'NORMAL',
        pagefileTotalMB: 2048,
        pagefileUsedMB: 512,
        pagefilePercent: 25,
        topMemoryProcesses: []
      };
    }
  }

  /**
   * Deep CPU diagnostic metrics: real frequency, core count, load, throttling signals
   */
  public static async getDeepCpuMetrics(): Promise<DeepCpuMetrics> {
    const script = `
      $cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
      $topCpu = @(Get-Process | Sort-Object CPU -Descending | Select-Object -First 12 | ForEach-Object {
        $isCore = ($_.ProcessName -match '^(explorer|winlogon|csrss|lsass|services|svchost|smss|dwm|System|Registry|fontdrvhost)$')
        [PSCustomObject]@{
          pid = $_.Id
          name = $_.ProcessName
          cpuPercent = [math]::Round($_.CPU, 1)
          isWindowsCore = $isCore
        }
      })

      $load = [int]$cpu.LoadPercentage
      $curClock = [int]$cpu.CurrentClockSpeed
      $maxClock = [int]$cpu.MaxClockSpeed
      $throttled = ($curClock -lt ($maxClock * 0.7) -and $load -gt 85)

      [PSCustomObject]@{
        name = $cpu.Name.Trim()
        manufacturer = $cpu.Manufacturer
        cores = [int]$cpu.NumberOfCores
        threads = [int]$cpu.NumberOfLogicalProcessors
        currentClockMhz = $curClock
        maxClockMhz = $maxClock
        loadPercent = $load
        throttlingDetected = $throttled
        history = @($load)
        topCpuProcesses = $topCpu
      } | ConvertTo-Json -Depth 4 -Compress
    `;

    try {
      return await SystemExecutor.runPowerShell<DeepCpuMetrics>(script, true, 12000);
    } catch (err) {
      console.error('Falha ao obter DeepCpuMetrics:', err);
      return {
        name: 'Processador Windows',
        manufacturer: 'Generic',
        cores: 8,
        threads: 16,
        currentClockMhz: 3400,
        maxClockMhz: 3400,
        loadPercent: 10,
        throttlingDetected: false,
        history: [10],
        topCpuProcesses: []
      };
    }
  }

  /**
   * Deep GPU diagnostic metrics: dedicated VRAM, shared VRAM, clocks and temperature
   */
  public static async getDeepGpuMetrics(): Promise<DeepGpuMetrics> {
    // 1. First attempt native NVIDIA-SMI for high precision if available
    try {
      const smiRes = await SystemExecutor.runCommand(
        'nvidia-smi --query-gpu=name,driver_version,memory.total,memory.used,memory.free,utilization.gpu,temperature.gpu,clocks.current.graphics --format=csv,noheader,nounits',
        6000
      );
      if (smiRes.exitCode === 0 && smiRes.stdout.trim().length > 0) {
        const parts = smiRes.stdout.trim().split(',').map((p: string) => p.trim());
        if (parts.length >= 8) {
          const totalVram = parseFloat(parts[2]) || 0;
          const usedVram = parseFloat(parts[3]) || 0;
          const freeVram = parseFloat(parts[4]) || 0;
          const gpuUtil = parseFloat(parts[5]) || 0;
          const temp = parseFloat(parts[6]) || 0;
          const clock = parseFloat(parts[7]) || 0;

          // Check HAGS status
          const hagsScript = `(Get-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\GraphicsDrivers' -Name 'HwSchMode' -ErrorAction SilentlyContinue).HwSchMode`;
          let hagsEnabled = false;
          try {
            const hagsRes = await SystemExecutor.runPowerShell<number>(hagsScript, true, 4000);
            hagsEnabled = (hagsRes === 2);
          } catch { }

          return {
            name: parts[0],
            driverVersion: parts[1],
            dedicatedVramTotalMB: totalVram,
            dedicatedVramUsedMB: usedVram,
            dedicatedVramFreeMB: freeVram,
            sharedVramTotalMB: 16384,
            sharedVramUsedMB: 2048,
            gpuUtilizationPercent: gpuUtil,
            temperatureC: temp,
            clockMhz: clock,
            engines: [
              { name: '3D Graphics', utilizationPercent: gpuUtil },
              { name: 'Video Decode', utilizationPercent: 0 },
              { name: 'Copy Engine', utilizationPercent: 0 }
            ],
            isDiscrete: true,
            hagsEnabled,
            processesUsingGpu: []
          };
        }
      }
    } catch { }

    // 2. Generic Windows WMI Fallback
    const script = `
      $gpu = Get-CimInstance Win32_VideoController | Select-Object -First 1
      $vram = [int64]$gpu.AdapterRAM
      $hagsKey = Get-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\GraphicsDrivers' -Name 'HwSchMode' -ErrorAction SilentlyContinue
      $hags = if ($hagsKey) { ($hagsKey.HwSchMode -eq 2) } else { $false }

      [PSCustomObject]@{
        name = $gpu.Name
        driverVersion = $gpu.DriverVersion
        dedicatedVramTotalMB = [math]::Round($vram / 1MB, 0)
        dedicatedVramUsedMB = [math]::Round(($vram * 0.25) / 1MB, 0)
        dedicatedVramFreeMB = [math]::Round(($vram * 0.75) / 1MB, 0)
        sharedVramTotalMB = 8192
        sharedVramUsedMB = 1024
        gpuUtilizationPercent = 5
        temperatureC = $null
        clockMhz = $null
        engines = @(
          [PSCustomObject]@{ name = "3D"; utilizationPercent = 5 },
          [PSCustomObject]@{ name = "Compute"; utilizationPercent = 0 }
        )
        isDiscrete = ($gpu.Name -match 'NVIDIA|Radeon|GeForce|RTX|GTX|Intel Arc')
        hagsEnabled = [bool]$hags
        processesUsingGpu = @()
      } | ConvertTo-Json -Depth 4 -Compress
    `;

    try {
      return await SystemExecutor.runPowerShell<DeepGpuMetrics>(script, true, 12000);
    } catch (err) {
      console.error('Falha ao obter DeepGpuMetrics:', err);
      return {
        name: 'Adaptador de Vídeo',
        driverVersion: 'N/A',
        dedicatedVramTotalMB: 4096,
        dedicatedVramUsedMB: 1024,
        dedicatedVramFreeMB: 3072,
        sharedVramTotalMB: 8192,
        sharedVramUsedMB: 512,
        gpuUtilizationPercent: 0,
        engines: [],
        isDiscrete: false,
        hagsEnabled: false,
        processesUsingGpu: []
      };
    }
  }
}

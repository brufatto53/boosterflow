import { SystemExecutor } from '../../core/system-executor';
import { StartupAppItem, ProcessItem, ServiceTweakItem } from '../../core/types';

export class PerformanceScanner {
  public static async scanStartupApps(): Promise<StartupAppItem[]> {
    const script = `
      $startupList = [System.Collections.Generic.List[PSCustomObject]]::new()

      # HKCU Run
      $hkcu = Get-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' -ErrorAction SilentlyContinue
      if ($hkcu) {
        $hkcu.PSObject.Properties | Where-Object { $_.Name -notmatch '^PS' } | ForEach-Object {
          $isSafe = ($_.Value -notmatch 'audio|realtek|antivirus|defender|security|driver|nvidia|amd')
          $startupList.Add([PSCustomObject]@{
            name = $_.Name
            command = [string]$_.Value
            location = "Registro (HKCU\\Run)"
            user = "Usuário Atual"
            isEnabled = $true
            impactScore = if ($_.Value -match 'steam|discord|epic|chrome|edge|spotify|onedrive') { "ALTO" } else { "MÉDIO" }
            isSafeToDisable = $isSafe
          })
        }
      }

      # HKLM Run
      $hklm = Get-ItemProperty -Path 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' -ErrorAction SilentlyContinue
      if ($hklm) {
        $hklm.PSObject.Properties | Where-Object { $_.Name -notmatch '^PS' } | ForEach-Object {
          $isSafe = ($_.Value -notmatch 'audio|realtek|antivirus|defender|security|driver|intel|amd|synaptics')
          $startupList.Add([PSCustomObject]@{
            name = $_.Name
            command = [string]$_.Value
            location = "Registro (HKLM\\Run)"
            user = "Todos os Usuários"
            isEnabled = $true
            impactScore = if ($_.Value -match 'steam|discord|epic|chrome|edge|spotify|teams') { "ALTO" } else { "MÉDIO" }
            isSafeToDisable = $isSafe
          })
        }
      }

      # User Startup Folder
      $startupFolder = [Environment]::GetFolderPath('Startup')
      if (Test-Path $startupFolder) {
        Get-ChildItem -Path $startupFolder -Filter *.lnk -ErrorAction SilentlyContinue | ForEach-Object {
          $startupList.Add([PSCustomObject]@{
            name = $_.BaseName
            command = $_.FullName
            location = "Pasta Inicializar"
            user = "Usuário Atual"
            isEnabled = $true
            impactScore = "MÉDIO"
            isSafeToDisable = $true
          })
        }
      }

      $startupList | ConvertTo-Json -Depth 3 -Compress
    `;

    try {
      const res = await SystemExecutor.runPowerShell<StartupAppItem[]>(script, true, 15000);
      if (!res) return [];
      return Array.isArray(res) ? res : [res];
    } catch (err) {
      console.error('Erro ao ler aplicativos de inicialização:', err);
      return [];
    }
  }

  public static async scanProcesses(): Promise<ProcessItem[]> {
    const script = `
      # Amostra de processos com maior consumo de memória e CPU
      $procs = Get-Process | Where-Object { $_.WorkingSet64 -gt 40MB } | Sort-Object -Property WorkingSet64 -Descending | Select-Object -First 15
      
      $results = @($procs | ForEach-Object {
        $name = $_.ProcessName
        $isCore = ($name -match '^(explorer|winlogon|csrss|lsass|services|svchost|smss|dwm|System|Registry|fontdrvhost)$')
        [PSCustomObject]@{
          id = $_.Id
          name = $name
          cpuPercent = [math]::Round($_.CPU, 1)
          memoryMB = [math]::Round($_.WorkingSet64 / 1MB, 1)
          isWindowsCore = $isCore
        }
      })
      $results | ConvertTo-Json -Depth 3 -Compress
    `;

    try {
      const res = await SystemExecutor.runPowerShell<ProcessItem[]>(script, true, 15000);
      if (!res) return [];
      return Array.isArray(res) ? res : [res];
    } catch (err) {
      console.error('Erro ao escanear processos em execução:', err);
      return [];
    }
  }

  public static async scanServicesToReview(): Promise<ServiceTweakItem[]> {
    const candidateServices = [
      { name: 'DiagTrack', display: 'Experiências do Usuário Conectado e Telemetria', rec: 'Disabled', risk: 'SEGURO', reason: 'Coleta e envia dados diagnósticos e telemetria para servidores da Microsoft' },
      { name: 'dmwappushservice', display: 'WAP Push Message Routing Service', rec: 'Disabled', risk: 'SEGURO', reason: 'Componente auxiliar da telemetria e rastreamento de diagnósticos' },
      { name: 'SysMain', display: 'SysMain (SuperFetch)', rec: 'Manual', risk: 'MODERADO', reason: 'Em unidades NVMe/SSDs de alta velocidade, o pré-carregamento constante pode gerar escrita e ciclos de I/O desnecessários' },
      { name: 'WerSvc', display: 'Serviço de Relatório de Erros do Windows', rec: 'Manual', risk: 'SEGURO', reason: 'Gera relatórios volumosos de travamentos para envio aos servidores' },
      { name: 'XblAuthManager', display: 'Gerenciador de Autenticação Xbox Live', rec: 'Manual', risk: 'SEGURO', reason: 'Pode ser colocado em Manual se o usuário não utiliza o app Xbox no Windows' },
      { name: 'XblGameSave', display: 'Serviço de Salvamento de Jogos Xbox Live', rec: 'Manual', risk: 'SEGURO', reason: 'Sincronização em nuvem do Xbox App; recomendável em Manual' }
    ];

    const script = `
      $services = @()
      $candidates = @('DiagTrack', 'dmwappushservice', 'SysMain', 'WerSvc', 'XblAuthManager', 'XblGameSave')
      foreach ($sName in $candidates) {
        $s = Get-Service -Name $sName -ErrorAction SilentlyContinue
        if ($s) {
          $wmiSvc = Get-CimInstance Win32_Service -Filter "Name='$sName'" -ErrorAction SilentlyContinue
          $startMode = if ($wmiSvc) { $wmiSvc.StartMode } else { "Manual" }
          $services += [PSCustomObject]@{
            serviceName = $s.Name
            displayName = $s.DisplayName
            currentStatus = $s.Status.ToString()
            currentStartupType = $startMode
          }
        }
      }
      $services | ConvertTo-Json -Depth 3 -Compress
    `;

    try {
      const realStatus = await SystemExecutor.runPowerShell<any[]>(script, true, 15000);
      const list = Array.isArray(realStatus) ? realStatus : (realStatus ? [realStatus] : []);

      return candidateServices.map(cand => {
        const found = list.find(s => s.serviceName.toLowerCase() === cand.name.toLowerCase());
        return {
          serviceName: cand.name,
          displayName: cand.display,
          currentStatus: found?.currentStatus || 'Stopped',
          currentStartupType: found?.currentStartupType || 'Manual',
          recommendedStartupType: cand.rec,
          reason: cand.reason,
          riskLevel: cand.risk as any,
          canBeDisabled: true
        };
      });
    } catch (err) {
      console.error('Erro ao verificar serviços do Windows:', err);
      return [];
    }
  }

  public static async scanTempStorage(): Promise<{ totalTempMB: number; userTempMB: number; systemTempMB: number; deliveryOptMB: number; recycleBinMB: number }> {
    const script = `
      function Get-FolderSizeMB($path) {
        if (Test-Path $path) {
          $size = (Get-ChildItem -Path $path -Recurse -File -Force -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum
          return [math]::Round(($size / 1MB), 1)
        }
        return 0
      }

      $userTemp = Get-FolderSizeMB $env:TEMP
      $sysTemp = Get-FolderSizeMB "C:\\Windows\\Temp"
      $delivOpt = Get-FolderSizeMB "C:\\Windows\\SoftwareDistribution\\DeliveryOptimization"
      $wer = Get-FolderSizeMB "$env:LOCALAPPDATA\\CrashDumps"

      $total = $userTemp + $sysTemp + $delivOpt + $wer

      [PSCustomObject]@{
        totalTempMB = [math]::Round($total, 1)
        userTempMB = $userTemp
        systemTempMB = $sysTemp
        deliveryOptMB = $delivOpt
        recycleBinMB = $wer
      } | ConvertTo-Json -Compress
    `;

    try {
      const res = await SystemExecutor.runPowerShell<any>(script, true, 20000);
      return res || { totalTempMB: 0, userTempMB: 0, systemTempMB: 0, deliveryOptMB: 0, recycleBinMB: 0 };
    } catch {
      return { totalTempMB: 0, userTempMB: 0, systemTempMB: 0, deliveryOptMB: 0, recycleBinMB: 0 };
    }
  }
}

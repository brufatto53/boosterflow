import { SystemExecutor } from './system-executor';

export interface PowerPlanInfo {
  guid: string;
  name: string;
  isActive: boolean;
  category: 'BALANCED' | 'HIGH_PERFORMANCE' | 'ULTIMATE' | 'POWER_SAVER' | 'CUSTOM';
}

export interface ManagedStartupItem {
  id: string;
  name: string;
  command: string;
  location: string;
  registryTarget: 'HKCU_RUN' | 'HKLM_RUN' | 'HKLM_RUN32' | 'STARTUP_FOLDER';
  isEnabled: boolean;
  isRunning: boolean;
  processId?: number;
  memoryMB?: number;
  impactScore: 'ALTO' | 'MÉDIO' | 'BAIXO';
  isSafeToDisable: boolean;
  requiresElevation: boolean;
}

export class WindowsBridge {
  /**
   * List all power schemes in any Windows locale (pt-BR, en-US, etc.)
   */
  public static async getPowerPlans(): Promise<PowerPlanInfo[]> {
    const script = `
      $plans = @()
      $output = powercfg /list 2>&1
      
      foreach ($line in $output) {
        # Match GUID and description in any language
        if ($line -match '([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})\\s+\\((.+)\\)') {
          $guid = $matches[1]
          $name = $matches[2].Replace('*','').Trim()
          $isActive = $line.Contains('*')

          $cat = "CUSTOM"
          if ($name -match 'Ultimate|Desempenho M') { $cat = "ULTIMATE" }
          elseif ($name -match 'Alto Desempenho|High Performance') { $cat = "HIGH_PERFORMANCE" }
          elseif ($name -match 'Equilibrado|Balanced') { $cat = "BALANCED" }
          elseif ($name -match 'Economia|Power Saver') { $cat = "POWER_SAVER" }

          $plans += [PSCustomObject]@{
            guid = $guid
            name = $name
            isActive = $isActive
            category = $cat
          }
        }
      }
      $plans | ConvertTo-Json -Depth 3 -Compress
    `;

    try {
      const res = await SystemExecutor.runPowerShell<PowerPlanInfo[]>(script, true, 12000);
      if (!res) return [];
      return Array.isArray(res) ? res : [res];
    } catch (err) {
      console.error('[WindowsBridge] Erro ao listar planos de energia:', err);
      return [];
    }
  }

  /**
   * Get currently active power plan reliably
   */
  public static async getActivePowerPlan(): Promise<PowerPlanInfo | null> {
    const plans = await this.getPowerPlans();
    return plans.find(p => p.isActive) || null;
  }

  /**
   * Set active power plan by GUID and verify it immediately on the OS
   */
  public static async setActivePowerPlan(guid: string): Promise<{ success: boolean; activePlan?: PowerPlanInfo; error?: string }> {
    if (!guid || !guid.match(/^[a-f0-9\-]{36}$/i)) {
      return { success: false, error: 'GUID do plano de energia inválido.' };
    }

    const script = `
      powercfg /setactive ${guid}
      if ($LASTEXITCODE -ne 0) {
        throw "powercfg /setactive falhou com código $LASTEXITCODE"
      }
      @{ success = $true } | ConvertTo-Json
    `;

    try {
      await SystemExecutor.runPowerShell(script, true, 10000);
      
      // Re-verificar no SO diretamente
      const plans = await this.getPowerPlans();
      const newActive = plans.find(p => p.guid.toLowerCase() === guid.toLowerCase() && p.isActive);
      
      if (newActive) {
        return { success: true, activePlan: newActive };
      } else {
        return { success: false, error: 'O Windows não confirmou a ativação do plano solicitado.' };
      }
    } catch (err: any) {
      return { success: false, error: err?.message || 'Falha ao executar powercfg' };
    }
  }

  /**
   * Activate or create a genuine Gaming / High Performance power plan
   */
  public static async activateGamingPowerPlan(): Promise<{ success: boolean; activePlan?: PowerPlanInfo; message: string; error?: string }> {
    const plans = await this.getPowerPlans();

    // 1. Procurar Ultimate Performance existente
    const ultimate = plans.find(p => p.category === 'ULTIMATE');
    if (ultimate) {
      const res = await this.setActivePowerPlan(ultimate.guid);
      if (res.success) {
        return { success: true, activePlan: res.activePlan, message: `Plano '${ultimate.name}' ativado com sucesso!` };
      }
    }

    // 2. Tentar duplicar Ultimate Performance caso não exista
    const duplicateScript = `
      powercfg -duplicatescheme e9a42b02-d5df-448d-aa00-03f14749eb61 2>&1
    `;
    try {
      await SystemExecutor.runPowerShell(duplicateScript, false, 8000);
    } catch { }

    // Re-checar planos após tentativa de duplicação
    const refreshedPlans = await this.getPowerPlans();
    const newUltimate = refreshedPlans.find(p => p.category === 'ULTIMATE');
    if (newUltimate) {
      const res = await this.setActivePowerPlan(newUltimate.guid);
      if (res.success) {
        return { success: true, activePlan: res.activePlan, message: `Plano '${newUltimate.name}' criado e ativado com sucesso!` };
      }
    }

    // 3. Procurar High Performance (Alto Desempenho)
    const highPerf = refreshedPlans.find(p => p.category === 'HIGH_PERFORMANCE');
    if (highPerf) {
      const res = await this.setActivePowerPlan(highPerf.guid);
      if (res.success) {
        return { success: true, activePlan: res.activePlan, message: `Plano '${highPerf.name}' ativado com sucesso!` };
      }
    }

    // 4. Se não existir High Performance, ativar GUID padrão do Windows (8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c)
    const defaultHighPerfGuid = '8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c';
    const fallbackRes = await this.setActivePowerPlan(defaultHighPerfGuid);
    if (fallbackRes.success) {
      return { success: true, activePlan: fallbackRes.activePlan, message: 'Plano de Alto Desempenho ativado com sucesso!' };
    }

    return {
      success: false,
      message: 'Falha ao ativar plano de alto desempenho',
      error: fallbackRes.error || 'Nenhum plano de alto desempenho pôde ser ativado neste hardware (possível restrição do fabricante ou Modern Standby ativo).'
    };
  }

  /**
   * Deep scan of startup apps with real state inspection from StartupApproved
   */
  public static async getManagedStartupItems(): Promise<ManagedStartupItem[]> {
    const script = `
      $items = [System.Collections.Generic.List[PSCustomObject]]::new()
      $runningProcs = Get-Process -ErrorAction SilentlyContinue

      function Test-IsAppEnabled($keyPath, $name) {
        $val = Get-ItemProperty -Path $keyPath -Name $name -ErrorAction SilentlyContinue
        if ($val -and $val.$name) {
          $bytes = [byte[]]$val.$name
          if ($bytes.Length -gt 0) {
            # 0x02 e 0x00 = Habilitado | 0x03 = Desabilitado
            return ($bytes[0] -ne 3)
          }
        }
        return $true
      }

      # 1. HKCU Run
      $hkcuApproved = "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\Run"
      $hkcu = Get-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' -ErrorAction SilentlyContinue
      if ($hkcu) {
        $hkcu.PSObject.Properties | Where-Object { $_.Name -notmatch '^PS' } | ForEach-Object {
          $n = $_.Name
          $cmd = [string]$_.Value
          $enabled = Test-IsAppEnabled $hkcuApproved $n
          
          # Verificar se processo está ativo em memória
          $activeProc = $runningProcs | Where-Object { $cmd -match [regex]::Escape($_.ProcessName) } | Select-Object -First 1
          $isSafe = ($cmd -notmatch 'audio|realtek|antivirus|defender|security|driver')

          $items.Add([PSCustomObject]@{
            id = "HKCU_" + $n
            name = $n
            command = $cmd
            location = "Registro de Usuário (HKCU\\Run)"
            registryTarget = "HKCU_RUN"
            isEnabled = $enabled
            isRunning = ($activeProc -ne $null)
            processId = if ($activeProc) { $activeProc.Id } else { $null }
            memoryMB = if ($activeProc) { [math]::Round($activeProc.WorkingSet64 / 1MB, 1) } else { 0 }
            impactScore = if ($cmd -match 'steam|discord|epic|chrome|edge|spotify|onedrive') { "ALTO" } else { "MÉDIO" }
            isSafeToDisable = $isSafe
            requiresElevation = $false
          })
        }
      }

      # 2. HKLM Run
      $hklmApproved = "HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\Run"
      $hklm = Get-ItemProperty -Path 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' -ErrorAction SilentlyContinue
      if ($hklm) {
        $hklm.PSObject.Properties | Where-Object { $_.Name -notmatch '^PS' } | ForEach-Object {
          $n = $_.Name
          $cmd = [string]$_.Value
          $enabled = Test-IsAppEnabled $hklmApproved $n
          $activeProc = $runningProcs | Where-Object { $cmd -match [regex]::Escape($_.ProcessName) } | Select-Object -First 1
          $isSafe = ($cmd -notmatch 'audio|realtek|antivirus|defender|security|driver')

          $items.Add([PSCustomObject]@{
            id = "HKLM_" + $n
            name = $n
            command = $cmd
            location = "Registro do Sistema (HKLM\\Run)"
            registryTarget = "HKLM_RUN"
            isEnabled = $enabled
            isRunning = ($activeProc -ne $null)
            processId = if ($activeProc) { $activeProc.Id } else { $null }
            memoryMB = if ($activeProc) { [math]::Round($activeProc.WorkingSet64 / 1MB, 1) } else { 0 }
            impactScore = "MÉDIO"
            isSafeToDisable = $isSafe
            requiresElevation = $true
          })
        }
      }

      # 3. HKLM WOW6432Node Run (32-bit apps)
      $hklm32Approved = "HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\Run32"
      $hklm32 = Get-ItemProperty -Path 'HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Run' -ErrorAction SilentlyContinue
      if ($hklm32) {
        $hklm32.PSObject.Properties | Where-Object { $_.Name -notmatch '^PS' } | ForEach-Object {
          $n = $_.Name
          $cmd = [string]$_.Value
          $enabled = Test-IsAppEnabled $hklm32Approved $n
          $activeProc = $runningProcs | Where-Object { $cmd -match [regex]::Escape($_.ProcessName) } | Select-Object -First 1
          $isSafe = ($cmd -notmatch 'audio|realtek|antivirus|defender|security|driver')

          $items.Add([PSCustomObject]@{
            id = "HKLM32_" + $n
            name = $n
            command = $cmd
            location = "Registro do Sistema (32-bit Run)"
            registryTarget = "HKLM_RUN32"
            isEnabled = $enabled
            isRunning = ($activeProc -ne $null)
            processId = if ($activeProc) { $activeProc.Id } else { $null }
            memoryMB = if ($activeProc) { [math]::Round($activeProc.WorkingSet64 / 1MB, 1) } else { 0 }
            impactScore = "MÉDIO"
            isSafeToDisable = $isSafe
            requiresElevation = $true
          })
        }
      }

      # 4. User Startup Folder
      $startupFolder = [Environment]::GetFolderPath('Startup')
      $folderApproved = "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\StartupFolder"
      if (Test-Path $startupFolder) {
        Get-ChildItem -Path $startupFolder -Filter *.lnk -ErrorAction SilentlyContinue | ForEach-Object {
          $n = $_.BaseName
          $enabled = Test-IsAppEnabled $folderApproved $n
          $activeProc = $runningProcs | Where-Object { $_.FullName -match [regex]::Escape($_.ProcessName) } | Select-Object -First 1

          $items.Add([PSCustomObject]@{
            id = "FOLDER_" + $n
            name = $n
            command = $_.FullName
            location = "Pasta Inicializar do Usuário"
            registryTarget = "STARTUP_FOLDER"
            isEnabled = $enabled
            isRunning = ($activeProc -ne $null)
            processId = if ($activeProc) { $activeProc.Id } else { $null }
            memoryMB = if ($activeProc) { [math]::Round($activeProc.WorkingSet64 / 1MB, 1) } else { 0 }
            impactScore = "MÉDIO"
            isSafeToDisable = $true
            requiresElevation = $false
          })
        }
      }

      $items | ConvertTo-Json -Depth 3 -Compress
    `;

    try {
      const res = await SystemExecutor.runPowerShell<ManagedStartupItem[]>(script, true, 15000);
      if (!res) return [];
      return Array.isArray(res) ? res : [res];
    } catch (err) {
      console.error('[WindowsBridge] Erro ao listar itens de inicialização:', err);
      return [];
    }
  }

  /**
   * Toggle startup item in the exact corresponding StartupApproved key with elevation check
   */
  public static async toggleStartupItem(
    name: string,
    registryTarget: 'HKCU_RUN' | 'HKLM_RUN' | 'HKLM_RUN32' | 'STARTUP_FOLDER',
    enable: boolean
  ): Promise<{ success: boolean; isEnabled: boolean; error?: string }> {
    const isAdmin = await SystemExecutor.isAdmin();

    // Determina a chave exata de destino
    let targetKey = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\Run';
    if (registryTarget === 'HKLM_RUN') {
      targetKey = 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\Run';
      if (!isAdmin) {
        return { success: false, isEnabled: !enable, error: 'Esta alteração requer privilégios de Administrador pois o aplicativo reside no Registro Global do Windows (HKLM).' };
      }
    } else if (registryTarget === 'HKLM_RUN32') {
      targetKey = 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\Run32';
      if (!isAdmin) {
        return { success: false, isEnabled: !enable, error: 'Esta alteração requer privilégios de Administrador (Registro WOW6432Node).' };
      }
    } else if (registryTarget === 'STARTUP_FOLDER') {
      targetKey = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\StartupFolder';
    }

    const boolVal = enable ? '$true' : '$false';

    const script = `
      $keyPath = "${targetKey}"
      $name = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String("${Buffer.from(name, 'utf8').toString('base64')}"))
      
      if (!(Test-Path $keyPath)) {
        New-Item -Path $keyPath -Force | Out-Null
      }

      # 0x02 = Habilitado, 0x03 = Desabilitado
      [byte[]]$bytes = if (${boolVal}) {
        @([byte]0x02, [byte]0x00, [byte]0x00, [byte]0x00, [byte]0x00, [byte]0x00, [byte]0x00, [byte]0x00, [byte]0x00, [byte]0x00, [byte]0x00, [byte]0x00)
      } else {
        @([byte]0x03, [byte]0x00, [byte]0x00, [byte]0x00, [byte]0x00, [byte]0x00, [byte]0x00, [byte]0x00, [byte]0x00, [byte]0x00, [byte]0x00, [byte]0x00)
      }

      Set-ItemProperty -Path $keyPath -Name $name -Value $bytes -Type Binary -Force -ErrorAction Stop

      # Re-verificar leitura no registro
      $check = Get-ItemProperty -Path $keyPath -Name $name -ErrorAction SilentlyContinue
      $checkBytes = [byte[]]$check.$name
      $isNowEnabled = if ($checkBytes -and $checkBytes.Length -gt 0) { ($checkBytes[0] -ne 3) } else { $true }

      [PSCustomObject]@{
        success = ($isNowEnabled -eq ${boolVal})
        isEnabled = $isNowEnabled
      } | ConvertTo-Json -Compress
    `;

    try {
      const res = await SystemExecutor.runPowerShell<{ success: boolean; isEnabled: boolean }>(script, true, 10000);
      if (res && res.success) {
        return { success: true, isEnabled: res.isEnabled };
      } else {
        return { success: false, isEnabled: !enable, error: 'O Windows não confirmou a alteração na chave de registro.' };
      }
    } catch (err: any) {
      return { success: false, isEnabled: !enable, error: err?.message || 'Falha de permissão ao gravar no registro do Windows.' };
    }
  }

  /**
   * Safely terminate an active background process by PID
   */
  public static async terminateProcess(pid: number, processName: string): Promise<{ success: boolean; message: string; error?: string }> {
    const critical = new Set([
      'system', 'registry', 'smss', 'csrss', 'wininit', 'services', 'lsass',
      'winlogon', 'dwm', 'fontdrvhost', 'explorer', 'taskhostw', 'sihost'
    ]);

    if (critical.has(processName.toLowerCase())) {
      return { success: false, message: 'Operação bloqueada', error: `O processo '${processName}' é um componente crítico do Windows e não pode ser encerrado.` };
    }

    const script = `
      $proc = Get-Process -Id ${pid} -ErrorAction SilentlyContinue
      if ($proc) {
        Stop-Process -Id ${pid} -Force -ErrorAction Stop
        @{ success = $true; message = "Processo ${processName} (PID ${pid}) encerrado com sucesso." } | ConvertTo-Json
      } else {
        @{ success = $false; error = "Processo não encontrado em execução." } | ConvertTo-Json
      }
    `;

    try {
      const res = await SystemExecutor.runPowerShell<{ success: boolean; message: string; error?: string }>(script, true, 8000);
      return res || { success: false, message: 'Falha ao encerrar processo', error: 'Sem retorno do Windows' };
    } catch (err: any) {
      return { success: false, message: 'Erro de permissão', error: err?.message || 'Não foi possível finalizar o processo.' };
    }
  }
}

import { SystemExecutor } from '../../core/system-executor';

export class RestorePointService {
  /**
   * Creates a native Windows System Restore Point using Checkpoint-Computer
   */
  public static async createRestorePoint(description = 'Booster Flow Snapshot'): Promise<{ success: boolean; message: string }> {
    const script = `
      try {
        # Permite criação de pontos com frequência menor que 24h
        $regPath = "HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\SystemRestore"
        if (Test-Path $regPath) {
          Set-ItemProperty -Path $regPath -Name "SystemRestorePointCreationFrequency" -Value 0 -Type DWord -Force -ErrorAction SilentlyContinue
        }

        # Garante que a proteção do sistema esteja habilitada na unidade C:
        Enable-ComputerRestore -Drive "C:\\" -ErrorAction SilentlyContinue

        Checkpoint-Computer -Description "${description}" -RestorePointType "MODIFY_SETTINGS" -ErrorAction Stop
        @{ success = $true; message = "Ponto de restauração do Windows criado com sucesso." } | ConvertTo-Json
      } catch {
        @{ success = $false; message = $_.Exception.Message } | ConvertTo-Json
      }
    `;

    try {
      const res = await SystemExecutor.runPowerShell<{ success: boolean; message: string }>(script, true, 30000);
      return res || { success: false, message: 'Falha desconhecida ao criar ponto de restauração' };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro de execução no PowerShell' };
    }
  }

  /**
   * List available System Restore Points on the machine
   */
  public static async listRestorePoints(): Promise<{ sequenceNumber: number; description: string; creationTime: string }[]> {
    const script = `
      $points = @(Get-ComputerRestorePoint -ErrorAction SilentlyContinue)
      $points | Select-Object SequenceNumber, Description, CreationTime | ConvertTo-Json -Compress
    `;

    try {
      const res = await SystemExecutor.runPowerShell<any>(script, true, 15000);
      if (!res) return [];
      return Array.isArray(res) ? res : [res];
    } catch {
      return [];
    }
  }
}

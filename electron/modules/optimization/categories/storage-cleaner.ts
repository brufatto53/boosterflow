import { SystemExecutor } from '../../../core/system-executor';

export interface StorageCategoryPreview {
  id: string;
  name: string;
  path: string;
  sizeMB: number;
  itemCount: number;
  description: string;
  isSafe: boolean;
}

export class StorageCleaner {
  public static async getStoragePreview(): Promise<StorageCategoryPreview[]> {
    const script = `
      function Get-CategoryStats($catId, $catName, $catPath, $catDesc) {
        $sizeBytes = 0
        $count = 0
        if (Test-Path $catPath) {
          $files = Get-ChildItem -Path $catPath -Recurse -File -Force -ErrorAction SilentlyContinue
          $meas = $files | Measure-Object -Property Length -Sum
          $sizeBytes = if ($meas.Sum) { $meas.Sum } else { 0 }
          $count = $files.Count
        }
        [PSCustomObject]@{
          id = $catId
          name = $catName
          path = $catPath
          sizeMB = [math]::Round(($sizeBytes / 1MB), 1)
          itemCount = $count
          description = $catDesc
          isSafe = $true
        }
      }

      $categories = @()
      $categories += Get-CategoryStats "user_temp" "Arquivos Temporários do Usuário" $env:TEMP "Arquivos de sessão e instaladores antigos criados na pasta de perfil do usuário."
      $categories += Get-CategoryStats "system_temp" "Arquivos Temporários do Windows" "C:\\Windows\\Temp" "Logs temporários e caches de processos e serviços do sistema operacional."
      $categories += Get-CategoryStats "delivery_opt" "Cache de Otimização de Entrega" "C:\\Windows\\SoftwareDistribution\\DeliveryOptimization" "Partes de atualizações do Windows compartilhadas na rede local já processadas."
      $categories += Get-CategoryStats "crash_dumps" "Relatórios de Travamento e Crash Dumps" "$env:LOCALAPPDATA\\CrashDumps" "Arquivos .dmp gerados após travamentos passados de aplicativos."
      $categories += Get-CategoryStats "wer_reports" "Fila de Erros do Windows (WER)" "$env:LOCALAPPDATA\\Microsoft\\Windows\\WER" "Relatórios acumulados de diagnóstico pendentes de envio."

      $categories | ConvertTo-Json -Depth 3 -Compress
    `;

    try {
      const res = await SystemExecutor.runPowerShell<StorageCategoryPreview[]>(script, true, 20000);
      if (!res) return [];
      return Array.isArray(res) ? res : [res];
    } catch {
      return [];
    }
  }

  public static async cleanSelectedCategories(categoryIds: string[]): Promise<{ freedMB: number; deletedFilesCount: number; errors: string[] }> {
    const idsJson = JSON.stringify(categoryIds);
    const script = `
      $selectedIds = ConvertFrom-Json '${idsJson}'
      $freedBytes = 0
      $deletedCount = 0
      $errors = @()

      $map = @{
        "user_temp" = $env:TEMP
        "system_temp" = "C:\\Windows\\Temp"
        "delivery_opt" = "C:\\Windows\\SoftwareDistribution\\DeliveryOptimization"
        "crash_dumps" = "$env:LOCALAPPDATA\\CrashDumps"
        "wer_reports" = "$env:LOCALAPPDATA\\Microsoft\\Windows\\WER"
      }

      foreach ($id in $selectedIds) {
        if ($map.ContainsKey($id)) {
          $targetPath = $map[$id]
          if (Test-Path $targetPath) {
            Get-ChildItem -Path $targetPath -Recurse -Force -ErrorAction SilentlyContinue | ForEach-Object {
              try {
                if (-not $_.PSIsContainer) {
                  $len = $_.Length
                  Remove-Item -LiteralPath $_.FullName -Force -ErrorAction Stop
                  $freedBytes += $len
                  $deletedCount++
                }
              } catch {
                # Arquivo em uso ou protegido - ignorar silenciosamente e prosseguir
              }
            }
          }
        }
      }

      [PSCustomObject]@{
        freedMB = [math]::Round(($freedBytes / 1MB), 1)
        deletedFilesCount = $deletedCount
        errors = $errors
      } | ConvertTo-Json -Compress
    `;

    try {
      const res = await SystemExecutor.runPowerShell<{ freedMB: number; deletedFilesCount: number; errors: string[] }>(script, true, 30000);
      return res || { freedMB: 0, deletedFilesCount: 0, errors: [] };
    } catch (err: any) {
      return { freedMB: 0, deletedFilesCount: 0, errors: [err?.message || 'Erro na limpeza'] };
    }
  }
}

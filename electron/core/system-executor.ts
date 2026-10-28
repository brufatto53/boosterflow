import { exec, spawn } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';

const execAsync = promisify(exec);

export class SystemExecutor {
  /**
   * Executes a PowerShell script safely with UTF-8 encoding and returns parsed JSON or string.
   */
  public static async runPowerShell<T = any>(script: string, asJson = true, timeoutMs = 25000): Promise<T> {
    const wrappedScript = `
      [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
      $ProgressPreference = 'SilentlyContinue'
      $ErrorActionPreference = 'Stop'
      try {
        ${script}
      } catch {
        Write-Error $_.Exception.Message
        exit 1
      }
    `;

    // Encode to Base64 UTF-16LE for -EncodedCommand to avoid quotation/escaping bugs on Windows
    const buffer = Buffer.from(wrappedScript, 'utf16le');
    const encodedCommand = buffer.toString('base64');

    return new Promise((resolve, reject) => {
      const child = spawn('powershell.exe', [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy', 'Bypass',
        '-EncodedCommand', encodedCommand
      ], {
        windowsHide: true
      });

      let stdout = '';
      let stderr = '';

      const timer = setTimeout(() => {
        child.kill();
        reject(new Error(`Comando PowerShell excedeu o limite de tempo (${timeoutMs}ms)`));
      }, timeoutMs);

      child.stdout.on('data', (data) => {
        stdout += data.toString('utf8');
      });

      child.stderr.on('data', (data) => {
        stderr += data.toString('utf8');
      });

      child.on('close', (code) => {
        clearTimeout(timer);
        if (code !== 0 && !stdout.trim()) {
          reject(new Error(stderr.trim() || `PowerShell falhou com código de saída ${code}`));
          return;
        }

        const trimmed = stdout.trim();
        if (!asJson) {
          resolve(trimmed as unknown as T);
          return;
        }

        if (!trimmed) {
          resolve(null as unknown as T);
          return;
        }

        try {
          const parsed = JSON.parse(trimmed);
          resolve(parsed as T);
        } catch (err) {
          // In case output wasn't pure JSON, return raw or error
          resolve(trimmed as unknown as T);
        }
      });

      child.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
    });
  }

  /**
   * Query a registry value
   */
  public static async queryRegistry(pathKey: string, valueName: string): Promise<string | null> {
    const script = `
      $val = Get-ItemProperty -Path '${pathKey}' -Name '${valueName}' -ErrorAction SilentlyContinue
      if ($val) {
        ($val.'${valueName}') | ConvertTo-Json -Compress
      } else {
        $null
      }
    `;
    try {
      return await this.runPowerShell<string>(script, true);
    } catch {
      return null;
    }
  }

  /**
   * Set a registry DWORD or String value safely
   */
  public static async setRegistry(pathKey: string, valueName: string, value: any, propertyType = 'DWord'): Promise<boolean> {
    const script = `
      if (!(Test-Path '${pathKey}')) {
        New-Item -Path '${pathKey}' -Force | Out-Null
      }
      Set-ItemProperty -Path '${pathKey}' -Name '${valueName}' -Value ${value} -Type ${propertyType} -Force
      @{ success = $true } | ConvertTo-Json -Compress
    `;
    try {
      const res = await this.runPowerShell<{ success: boolean }>(script, true);
      return res?.success === true;
    } catch (err) {
      console.error(`Falha ao gravar no registro [${pathKey}\\${valueName}]:`, err);
      return false;
    }
  }

  /**
   * Check if current process is running with administrative privileges
   */
  public static async isAdmin(): Promise<boolean> {
    const script = `
      ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator) | ConvertTo-Json
    `;
    try {
      const result = await this.runPowerShell<boolean>(script, true);
      return Boolean(result);
    } catch {
      return false;
    }
  }

  /**
   * Run a native CLI command directly
   */
  public static async runCommand(command: string, timeoutMs = 10000): Promise<{ stdout: string; stderr: string; exitCode: number }> {
    try {
      const { stdout, stderr } = await execAsync(command, { timeout: timeoutMs, windowsHide: true });
      return { stdout: stdout.trim(), stderr: stderr.trim(), exitCode: 0 };
    } catch (err: any) {
      return {
        stdout: (err.stdout || '').toString().trim(),
        stderr: (err.stderr || err.message || '').toString().trim(),
        exitCode: err.code || 1
      };
    }
  }

  /**
   * Query WMI / CIM instance safely
   */
  public static async getCimInstance<T = any>(className: string, properties: string[] = []): Promise<T[]> {
    const propSelect = properties.length > 0 ? `| Select-Object ${properties.join(', ')}` : '';
    const script = `
      $res = @(Get-CimInstance -ClassName '${className}' -ErrorAction SilentlyContinue ${propSelect})
      $res | ConvertTo-Json -Compress -Depth 3
    `;
    try {
      const data = await this.runPowerShell<any>(script, true);
      if (!data) return [];
      return Array.isArray(data) ? data : [data];
    } catch (err) {
      console.error(`Erro ao consultar CIM ${className}:`, err);
      return [];
    }
  }
}

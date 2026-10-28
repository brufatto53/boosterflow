import { SystemExecutor } from '../../../core/system-executor';
import { AppliedTweakState } from '../../../core/types';

export class ServiceTuner {
  private static readonly CRITICAL_SERVICES = new Set([
    'rpcss', 'dcomlaunch', 'samss', 'windefend', 'eventlog', 'plugplay',
    'bfe', 'mpssvc', 'dhcp', 'dnscache', 'lanmanserver', 'lanmanworkstation',
    'securityhealthservice', 'wuauserv', 'cryptsvc', 'brokerinfrastructure'
  ]);

  public static async configureService(serviceName: string, targetStartup: 'Disabled' | 'Manual'): Promise<AppliedTweakState | null> {
    const sLower = serviceName.toLowerCase();
    if (this.CRITICAL_SERVICES.has(sLower)) {
      throw new Error(`Tentativa bloqueada de alterar serviço crítico de segurança do Windows: ${serviceName}`);
    }

    // 1. Get current startup type
    const queryScript = `
      $svc = Get-CimInstance Win32_Service -Filter "Name='${serviceName}'" -ErrorAction SilentlyContinue
      if ($svc) {
        $svc.StartMode
      } else {
        "NotFound"
      }
    `;

    const prevMode = (await SystemExecutor.runPowerShell<string>(queryScript, false) || '').trim();
    if (prevMode === 'NotFound' || !prevMode) return null;

    // 2. Set new startup mode
    const applyScript = `
      Set-Service -Name '${serviceName}' -StartupType '${targetStartup}' -ErrorAction Stop
      if ('${targetStartup}' -eq 'Disabled') {
        Stop-Service -Name '${serviceName}' -Force -ErrorAction SilentlyContinue
      }
      @{ success = $true } | ConvertTo-Json
    `;

    try {
      const res = await SystemExecutor.runPowerShell<{ success: boolean }>(applyScript, true);
      if (res?.success) {
        return {
          tweakId: `OPT_SERVICE_${serviceName.toUpperCase()}`,
          appliedAt: new Date().toISOString(),
          previousValue: prevMode,
          newValue: targetStartup,
          targetType: 'SERVICE',
          details: JSON.stringify({ serviceName, description: `Serviço ${serviceName} configurado para ${targetStartup}` })
        };
      }
      return null;
    } catch (err) {
      console.error(`Erro ao configurar serviço ${serviceName}:`, err);
      return null;
    }
  }
}

export class UpdaterService {
  private static readonly CURRENT_VERSION = '1.0.0';

  public static async checkForUpdates(): Promise<{
    currentVersion: string;
    latestVersion: string;
    hasUpdate: boolean;
    releaseNotes: string;
    downloadUrl?: string;
  }> {
    return {
      currentVersion: this.CURRENT_VERSION,
      latestVersion: this.CURRENT_VERSION,
      hasUpdate: false,
      releaseNotes: 'Você está utilizando a versão estável mais recente do WinPulse Pro.'
    };
  }
}

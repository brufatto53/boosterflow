import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

export class Logger {
  private static getLogPath(): string {
    const dir = path.join(process.env.APPDATA || os.homedir(), 'BoosterFlow', 'logs');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return path.join(dir, 'boosterflow_audit.log');
  }

  public static log(level: 'INFO' | 'WARN' | 'ERROR', message: string, meta?: any) {
    const entry = `[${new Date().toISOString()}] [${level}] ${message} ${meta ? JSON.stringify(meta) : ''}\n`;
    try {
      fs.appendFileSync(this.getLogPath(), entry, 'utf-8');
      console.log(`[${level}] ${message}`);
    } catch { }
  }

  public static getRecentLogs(lines = 100): string[] {
    const filePath = this.getLogPath();
    if (!fs.existsSync(filePath)) return [];
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      return content.trim().split('\n').slice(-lines);
    } catch {
      return [];
    }
  }
}

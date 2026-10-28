import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import * as crypto from 'crypto';
import { SystemSnapshot, AppliedTweakState, OptimizationProfile } from '../../core/types';

export class SnapshotManager {
  private static getStorageDir(): string {
    const baseDir = process.env.APPDATA || os.homedir();
    const newDir = path.join(baseDir, 'BoosterFlow', 'snapshots');
    const legacyDir = path.join(baseDir, 'WinPulsePro', 'snapshots');

    if (!fs.existsSync(newDir)) {
      fs.mkdirSync(newDir, { recursive: true });
      // Migrate legacy snapshots if available
      if (fs.existsSync(legacyDir)) {
        try {
          const legacyFiles = fs.readdirSync(legacyDir);
          for (const f of legacyFiles) {
            fs.copyFileSync(path.join(legacyDir, f), path.join(newDir, f));
          }
        } catch (err) {
          console.error('Erro na migração de snapshots legado:', err);
        }
      }
    }
    return newDir;
  }

  public static async createSnapshot(
    profile: OptimizationProfile,
    description: string,
    tweaks: AppliedTweakState[],
    restorePointCreated: boolean,
    restorePointId?: string
  ): Promise<SystemSnapshot> {
    const id = `snap_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const snapshot: SystemSnapshot = {
      id,
      createdAt: new Date().toISOString(),
      profileApplied: profile,
      description,
      tweaks,
      restorePointCreated,
      restorePointId
    };

    const filePath = path.join(this.getStorageDir(), `${id}.json`);
    fs.writeFileSync(filePath, JSON.stringify(snapshot, null, 2), 'utf-8');
    return snapshot;
  }

  public static listSnapshots(): SystemSnapshot[] {
    const dir = this.getStorageDir();
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'));
    const snapshots: SystemSnapshot[] = [];

    for (const f of files) {
      try {
        const raw = fs.readFileSync(path.join(dir, f), 'utf-8');
        snapshots.push(JSON.parse(raw));
      } catch (err) {
        console.error(`Falha ao ler snapshot ${f}:`, err);
      }
    }

    return snapshots.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public static getSnapshot(id: string): SystemSnapshot | null {
    const filePath = path.join(this.getStorageDir(), `${id}.json`);
    if (!fs.existsSync(filePath)) return null;
    try {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    } catch {
      return null;
    }
  }

  public static deleteSnapshot(id: string): boolean {
    const filePath = path.join(this.getStorageDir(), `${id}.json`);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return true;
    }
    return false;
  }
}

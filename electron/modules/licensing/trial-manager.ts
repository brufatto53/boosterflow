import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import * as crypto from 'crypto';
import { HardwareFingerprint } from './hardware-fingerprint';
import { KeyValidator } from './key-validator';
import { RollbackEngine } from '../restoration/rollback-engine';
import { LicenseState } from '../../core/types';

interface StoredLicenseData {
  startedAt: number;
  lastCheckedAt: number;
  registeredKey?: string;
  registeredUser?: string;
  hardwareId: string;
  reverted: boolean;
  tamperDetected?: boolean;
}

export class TrialManager {
  private static readonly TRIAL_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
  private static readonly CIPHER_KEY = crypto.scryptSync('BoosterFlowMasterLicenseSecretKey', 'salt99x', 32);

  private static getStoragePath(): string {
    const baseDir = process.env.APPDATA || os.homedir();
    const newDir = path.join(baseDir, 'BoosterFlow');
    const legacyDir = path.join(baseDir, 'WinPulsePro');

    if (!fs.existsSync(newDir)) {
      fs.mkdirSync(newDir, { recursive: true });
      // Migrate legacy file if present
      const legacyFile = path.join(legacyDir, 'license_state.bin');
      if (fs.existsSync(legacyFile)) {
        try {
          fs.copyFileSync(legacyFile, path.join(newDir, 'license_state.bin'));
        } catch { }
      }
    }
    return path.join(newDir, 'license_state.bin');
  }

  private static encrypt(data: StoredLicenseData): Buffer {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', this.CIPHER_KEY, iv);
    const json = JSON.stringify(data);
    const encrypted = Buffer.concat([cipher.update(json, 'utf8'), cipher.final()]);
    return Buffer.concat([iv, encrypted]);
  }

  private static decrypt(buffer: Buffer): StoredLicenseData | null {
    try {
      const iv = buffer.subarray(0, 16);
      const encrypted = buffer.subarray(16);
      const decipher = crypto.createDecipheriv('aes-256-cbc', this.CIPHER_KEY, iv);
      const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
      return JSON.parse(decrypted.toString('utf8'));
    } catch {
      return null;
    }
  }

  public static async getLicenseState(): Promise<LicenseState> {
    const hwid = await HardwareFingerprint.getHardwareId();
    const filePath = this.getStoragePath();
    const now = Date.now();

    let data: StoredLicenseData;

    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath);
      const parsed = this.decrypt(raw);
      if (parsed) {
        data = parsed;
      } else {
        data = {
          startedAt: now,
          lastCheckedAt: now,
          hardwareId: hwid,
          reverted: false
        };
      }
    } else {
      data = {
        startedAt: now,
        lastCheckedAt: now,
        hardwareId: hwid,
        reverted: false
      };
      fs.writeFileSync(filePath, this.encrypt(data));
    }

    if (now < data.lastCheckedAt - (1000 * 60 * 60 * 2)) {
      data.tamperDetected = true;
    }
    data.lastCheckedAt = Math.max(data.lastCheckedAt, now);

    if (data.registeredKey && data.registeredUser) {
      const isValid = KeyValidator.validateKey(data.registeredKey, data.registeredUser, hwid);
      if (isValid) {
        fs.writeFileSync(filePath, this.encrypt(data));
        return {
          status: 'active',
          trialDaysRemaining: 7,
          trialExpiresAt: 'N/A (Licença Ativada)',
          trialStartedAt: new Date(data.startedAt).toISOString(),
          hardwareFingerprint: hwid,
          isRegistered: true,
          licenseKey: data.registeredKey,
          registeredTo: data.registeredUser,
          autoRevertArmed: false
        };
      }
    }

    const elapsed = now - data.startedAt;
    const remainingMs = this.TRIAL_DURATION_MS - elapsed;
    const remainingDays = Math.max(0, Math.ceil(remainingMs / (1000 * 60 * 60 * 24)));
    const expiresAt = new Date(data.startedAt + this.TRIAL_DURATION_MS).toISOString();

    const isExpired = remainingMs <= 0 || data.tamperDetected;

    if (isExpired) {
      if (!data.reverted) {
        console.warn('Booster Flow: Período de teste expirado! Executando reversão automática...');
        try {
          await RollbackEngine.rollbackAllSnapshots();
          data.reverted = true;
        } catch (err) {
          console.error('Erro na reversão automática:', err);
        }
      }

      fs.writeFileSync(filePath, this.encrypt(data));

      return {
        status: 'expired',
        trialDaysRemaining: 0,
        trialExpiresAt: expiresAt,
        trialStartedAt: new Date(data.startedAt).toISOString(),
        hardwareFingerprint: hwid,
        isRegistered: false,
        autoRevertArmed: true
      };
    }

    fs.writeFileSync(filePath, this.encrypt(data));

    return {
      status: 'trial',
      trialDaysRemaining: remainingDays,
      trialExpiresAt: expiresAt,
      trialStartedAt: new Date(data.startedAt).toISOString(),
      hardwareFingerprint: hwid,
      isRegistered: false,
      autoRevertArmed: true
    };
  }

  public static async activateLicense(licenseKey: string, licenseeName: string): Promise<{ success: boolean; message: string }> {
    const hwid = await HardwareFingerprint.getHardwareId();
    const isValid = KeyValidator.validateKey(licenseKey, licenseeName, hwid);

    if (!isValid) {
      return { success: false, message: 'Chave de licença inválida para este computador ou nome de usuário.' };
    }

    const filePath = this.getStoragePath();
    const now = Date.now();
    let data: StoredLicenseData = {
      startedAt: now,
      lastCheckedAt: now,
      hardwareId: hwid,
      reverted: false,
      registeredKey: licenseKey.trim().toUpperCase(),
      registeredUser: licenseeName.trim()
    };

    if (fs.existsSync(filePath)) {
      const parsed = this.decrypt(fs.readFileSync(filePath));
      if (parsed) {
        data = {
          ...parsed,
          registeredKey: licenseKey.trim().toUpperCase(),
          registeredUser: licenseeName.trim(),
          reverted: false
        };
      }
    }

    fs.writeFileSync(filePath, this.encrypt(data));
    return { success: true, message: 'Licença Booster Flow Pro ativada com sucesso!' };
  }

  public static async revokeLicense(): Promise<void> {
    const filePath = this.getStoragePath();
    if (fs.existsSync(filePath)) {
      const parsed = this.decrypt(fs.readFileSync(filePath));
      if (parsed) {
        parsed.registeredKey = undefined;
        parsed.registeredUser = undefined;
        fs.writeFileSync(filePath, this.encrypt(parsed));
      }
    }
  }
}

"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.TrialManager = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const os = __importStar(require("os"));
const crypto = __importStar(require("crypto"));
const hardware_fingerprint_1 = require("./hardware-fingerprint");
const key_validator_1 = require("./key-validator");
const rollback_engine_1 = require("../restoration/rollback-engine");
class TrialManager {
    static TRIAL_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
    static CIPHER_KEY = crypto.scryptSync('BoosterFlowMasterLicenseSecretKey', 'salt99x', 32);
    static getStoragePath() {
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
                }
                catch { }
            }
        }
        return path.join(newDir, 'license_state.bin');
    }
    static encrypt(data) {
        const iv = crypto.randomBytes(16);
        const cipher = crypto.createCipheriv('aes-256-cbc', this.CIPHER_KEY, iv);
        const json = JSON.stringify(data);
        const encrypted = Buffer.concat([cipher.update(json, 'utf8'), cipher.final()]);
        return Buffer.concat([iv, encrypted]);
    }
    static decrypt(buffer) {
        try {
            const iv = buffer.subarray(0, 16);
            const encrypted = buffer.subarray(16);
            const decipher = crypto.createDecipheriv('aes-256-cbc', this.CIPHER_KEY, iv);
            const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
            return JSON.parse(decrypted.toString('utf8'));
        }
        catch {
            return null;
        }
    }
    static async getLicenseState() {
        const hwid = await hardware_fingerprint_1.HardwareFingerprint.getHardwareId();
        const filePath = this.getStoragePath();
        const now = Date.now();
        let data;
        if (fs.existsSync(filePath)) {
            const raw = fs.readFileSync(filePath);
            const parsed = this.decrypt(raw);
            if (parsed) {
                data = parsed;
            }
            else {
                data = {
                    startedAt: now,
                    lastCheckedAt: now,
                    hardwareId: hwid,
                    reverted: false
                };
            }
        }
        else {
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
            const isValid = key_validator_1.KeyValidator.validateKey(data.registeredKey, data.registeredUser, hwid);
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
                    await rollback_engine_1.RollbackEngine.rollbackAllSnapshots();
                    data.reverted = true;
                }
                catch (err) {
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
    static async activateLicense(licenseKey, licenseeName) {
        const hwid = await hardware_fingerprint_1.HardwareFingerprint.getHardwareId();
        const isValid = key_validator_1.KeyValidator.validateKey(licenseKey, licenseeName, hwid);
        if (!isValid) {
            return { success: false, message: 'Chave de licença inválida para este computador ou nome de usuário.' };
        }
        const filePath = this.getStoragePath();
        const now = Date.now();
        let data = {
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
}
exports.TrialManager = TrialManager;

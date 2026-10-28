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
exports.SnapshotManager = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const os = __importStar(require("os"));
const crypto = __importStar(require("crypto"));
class SnapshotManager {
    static getStorageDir() {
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
                }
                catch (err) {
                    console.error('Erro na migração de snapshots legado:', err);
                }
            }
        }
        return newDir;
    }
    static async createSnapshot(profile, description, tweaks, restorePointCreated, restorePointId) {
        const id = `snap_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
        const snapshot = {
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
    static listSnapshots() {
        const dir = this.getStorageDir();
        const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'));
        const snapshots = [];
        for (const f of files) {
            try {
                const raw = fs.readFileSync(path.join(dir, f), 'utf-8');
                snapshots.push(JSON.parse(raw));
            }
            catch (err) {
                console.error(`Falha ao ler snapshot ${f}:`, err);
            }
        }
        return snapshots.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    static getSnapshot(id) {
        const filePath = path.join(this.getStorageDir(), `${id}.json`);
        if (!fs.existsSync(filePath))
            return null;
        try {
            return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        }
        catch {
            return null;
        }
    }
    static deleteSnapshot(id) {
        const filePath = path.join(this.getStorageDir(), `${id}.json`);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            return true;
        }
        return false;
    }
}
exports.SnapshotManager = SnapshotManager;

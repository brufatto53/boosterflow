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
exports.HardwareFingerprint = void 0;
const crypto = __importStar(require("crypto"));
const system_executor_1 = require("../../core/system-executor");
class HardwareFingerprint {
    static cachedHwid = null;
    static async getHardwareId() {
        if (this.cachedHwid)
            return this.cachedHwid;
        const script = `
      $uuid = (Get-CimInstance Win32_ComputerSystemProduct -ErrorAction SilentlyContinue).UUID
      $cpuId = (Get-CimInstance Win32_Processor -ErrorAction SilentlyContinue | Select-Object -First 1).ProcessorId
      $guid = (Get-ItemProperty -Path 'HKLM:\\SOFTWARE\\Microsoft\\Cryptography' -Name 'MachineGuid' -ErrorAction SilentlyContinue).MachineGuid
      
      "$uuid|$cpuId|$guid"
    `;
        try {
            const raw = await system_executor_1.SystemExecutor.runPowerShell(script, false, 10000);
            const cleanRaw = (raw || 'BOOSTERFLOW_GENERIC_FALLBACK_HWID').trim();
            const hash = crypto.createHash('sha256').update(cleanRaw).digest('hex').toUpperCase();
            // Format as BFLOW-XXXX-XXXX-XXXX-XXXX
            const formatted = `BFLOW-${hash.substring(0, 4)}-${hash.substring(4, 8)}-${hash.substring(8, 12)}-${hash.substring(12, 16)}`;
            this.cachedHwid = formatted;
            return formatted;
        }
        catch {
            return 'BFLOW-7F2A-99B4-11C0-88DE';
        }
    }
}
exports.HardwareFingerprint = HardwareFingerprint;

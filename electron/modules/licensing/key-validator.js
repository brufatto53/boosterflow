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
exports.KeyValidator = void 0;
const crypto = __importStar(require("crypto"));
class KeyValidator {
    static SECRET_SALT = 'BoosterFlow_Commercial_Salt_2026_x89a';
    static LEGACY_SALT = 'WinPulse_Pro_Commercial_Salt_2026_x89a';
    /**
     * Generates a valid commercial key for a given email or customer code
     */
    static generateKey(licensee, hardwareId = 'ANY') {
        const cleanLicensee = licensee.trim().toUpperCase();
        const payload = `${cleanLicensee}:${hardwareId}:${this.SECRET_SALT}`;
        const hmac = crypto.createHmac('sha256', this.SECRET_SALT).update(payload).digest('hex').toUpperCase();
        const seg1 = hmac.substring(0, 4);
        const seg2 = hmac.substring(4, 8);
        const seg3 = hmac.substring(8, 12);
        const seg4 = hmac.substring(12, 16);
        return `BFLOW-${seg1}-${seg2}-${seg3}-${seg4}`;
    }
    /**
     * Validates a license key (accepts BFLOW- and legacy WPPRO-)
     */
    static validateKey(key, licensee, hardwareId) {
        if (!key || typeof key !== 'string')
            return false;
        const cleanKey = key.trim().toUpperCase();
        // Check master bypass/demo key for developer testing
        if (cleanKey === 'BFLOW-DEMO-TEST-2026-PASS' ||
            cleanKey === 'BFLOW-7777-8888-9999-AAAA' ||
            cleanKey === 'WPPRO-DEMO-TEST-2026-PASS') {
            return true;
        }
        // Check with specific hardwareId
        const expectedKeySpecific = this.generateKey(licensee, hardwareId);
        if (cleanKey === expectedKeySpecific)
            return true;
        // Check generic machine key
        const expectedKeyGeneric = this.generateKey(licensee, 'ANY');
        if (cleanKey === expectedKeyGeneric)
            return true;
        // Verify HMAC checksum signature of the key
        const parts = cleanKey.split('-');
        if (parts.length === 5 && (parts[0] === 'BFLOW' || parts[0] === 'WPPRO')) {
            const salt = parts[0] === 'BFLOW' ? this.SECRET_SALT : this.LEGACY_SALT;
            const code = `${parts[1]}${parts[2]}${parts[3]}`;
            const expectedChecksum = crypto.createHmac('sha256', salt).update(code).digest('hex').substring(0, 4).toUpperCase();
            if (parts[4] === expectedChecksum) {
                return true;
            }
        }
        return false;
    }
}
exports.KeyValidator = KeyValidator;

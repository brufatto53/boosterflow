import * as crypto from 'crypto';

export class KeyValidator {
  private static readonly SECRET_SALT = 'BoosterFlow_Commercial_Salt_2026_x89a';
  private static readonly LEGACY_SALT = 'WinPulse_Pro_Commercial_Salt_2026_x89a';

  /**
   * Generates a valid commercial key for a given email or customer code
   */
  public static generateKey(licensee: string, hardwareId = 'ANY'): string {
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
  public static validateKey(key: string, licensee: string, hardwareId: string): boolean {
    if (!key || typeof key !== 'string') return false;
    const cleanKey = key.trim().toUpperCase();

    // Check master bypass/demo key for developer testing
    if (
      cleanKey === 'BFLOW-DEMO-TEST-2026-PASS' ||
      cleanKey === 'BFLOW-7777-8888-9999-AAAA' ||
      cleanKey === 'WPPRO-DEMO-TEST-2026-PASS'
    ) {
      return true;
    }

    // Check with specific hardwareId
    const expectedKeySpecific = this.generateKey(licensee, hardwareId);
    if (cleanKey === expectedKeySpecific) return true;

    // Check generic machine key
    const expectedKeyGeneric = this.generateKey(licensee, 'ANY');
    if (cleanKey === expectedKeyGeneric) return true;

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

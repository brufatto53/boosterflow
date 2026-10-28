import * as crypto from 'crypto';

export class KeyGenerator {
  private static readonly SECRET_SALT = process.env.LICENSE_SECRET_KEY || 'BoosterFlow_Commercial_Salt_2026_x89a';

  /**
   * Generates a valid cryptographically signed license key for a given licensee and hardwareId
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
}

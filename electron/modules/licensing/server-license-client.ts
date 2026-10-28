import { HardwareFingerprint } from './hardware-fingerprint';
import { TrialManager } from './trial-manager';
import { KeyValidator } from './key-validator';
import { AsaasPaymentService } from './asaas-payment';
import {
  SubscriptionPlan,
  AsaasCheckoutRequest,
  AsaasCheckoutResponse
} from '../../core/types';

export interface RemoteLicenseCheckResult {
  isPro: boolean;
  status: 'active' | 'trial' | 'expired' | 'revoked';
  licenseKey?: string;
  licenseeName?: string;
  expiresAt?: string;
  source: 'server' | 'offline_cache';
}

export class ServerLicenseClient {
  private static getServerUrl(): string {
    return process.env.BOOSTERFLOW_SERVER_URL || 'http://localhost:3001';
  }

  /**
   * Get available subscription plans from remote server with local offline fallback
   */
  public static async getPlans(): Promise<SubscriptionPlan[]> {
    try {
      const url = `${this.getServerUrl()}/api/plans`;
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (res.ok) {
        const data = await res.json() as any;
        if (data?.plans && Array.isArray(data.plans) && data.plans.length > 0) {
          return data.plans;
        }
      }
    } catch {
      // Falha de rede: usar planos nativos do app
    }
    return AsaasPaymentService.getPlans();
  }

  /**
   * Create checkout on the backend server (so server creates Asaas payment)
   * Falls back to local Asaas payment service if server is offline during dev/sandbox
   */
  public static async createCheckout(req: AsaasCheckoutRequest): Promise<AsaasCheckoutResponse> {
    const hwid = await HardwareFingerprint.getHardwareId();
    try {
      const url = `${this.getServerUrl()}/api/checkout/create`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...req, hardwareId: hwid }),
        signal: AbortSignal.timeout(6000)
      });

      if (res.ok) {
        const data = await res.json() as any;
        if (data.success) {
          return {
            success: true,
            paymentId: data.paymentId,
            status: data.status,
            checkoutUrl: data.checkoutUrl,
            pixQrCode: data.pixQrCode,
            pixCopyPaste: data.pixCopyPaste,
            invoiceUrl: data.invoiceUrl,
            message: data.message
          };
        }
      }
    } catch (err: any) {
      console.warn('[ServerLicenseClient] Servidor remoto indisponível para checkout, utilizando fallback local:', err.message);
    }

    return await AsaasPaymentService.createCheckout(req);
  }

  /**
   * Check remote license status and automatically activate Pro if approved on server
   * Keeps offline cache in sync without blocking the user when offline
   */
  public static async syncLicenseWithServer(): Promise<RemoteLicenseCheckResult> {
    const hwid = await HardwareFingerprint.getHardwareId();

    try {
      const url = `${this.getServerUrl()}/api/license/check?hwid=${encodeURIComponent(hwid)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });

      if (res.ok) {
        const data = await res.json() as any;

        // Se o servidor confirmou licença Pro ativa
        if (data.isPro && data.licenseKey && data.licenseeName) {
          // Validar a assinatura criptográfica antes de persistir
          const isValid = KeyValidator.validateKey(data.licenseKey, data.licenseeName, hwid);
          if (isValid) {
            // Ativa no arquivo encriptado local para garantir funcionamento 100% offline
            await TrialManager.activateLicense(data.licenseKey, data.licenseeName);
            return {
              isPro: true,
              status: 'active',
              licenseKey: data.licenseKey,
              licenseeName: data.licenseeName,
              expiresAt: data.expiresAt,
              source: 'server'
            };
          }
        }

        // Se a licença foi revogada no servidor (ex: estorno / chargeback)
        if (data.status === 'revoked') {
          await TrialManager.revokeLicense();
          return {
            isPro: false,
            status: 'revoked',
            source: 'server'
          };
        }
      }
    } catch {
      // Servidor inalcançável (modo offline ou queda de conexão temporária)
    }

    // Modo offline resiliente: ler estado do armazenamento criptografado local
    const local = await TrialManager.getLicenseState();
    return {
      isPro: local.status === 'active',
      status: local.status,
      licenseKey: local.licenseKey,
      licenseeName: local.registeredTo,
      source: 'offline_cache'
    };
  }

  /**
   * Poll order status during checkout
   */
  public static async pollOrderStatus(paymentId: string): Promise<{ isConfirmed: boolean; status: string; licenseKey?: string }> {
    try {
      const url = `${this.getServerUrl()}/api/license/order-status?paymentId=${encodeURIComponent(paymentId)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (res.ok) {
        const data = await res.json() as any;
        if (data.isConfirmed && data.licenseKey && data.licenseeName) {
          const hwid = await HardwareFingerprint.getHardwareId();
          await TrialManager.activateLicense(data.licenseKey, data.licenseeName);
        }
        return {
          isConfirmed: Boolean(data.isConfirmed),
          status: data.status || 'PENDING',
          licenseKey: data.licenseKey
        };
      }
    } catch { }

    return { isConfirmed: false, status: 'PENDING' };
  }
}

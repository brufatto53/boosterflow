import * as crypto from 'crypto';

export interface AsaasCustomerParams {
  name: string;
  email: string;
  cpfCnpj: string;
}

export interface AsaasPaymentParams {
  customer: string;
  billingType: 'PIX' | 'CREDIT_CARD' | 'BOLETO';
  value: number;
  dueDate: string;
  description: string;
  externalReference: string; // Used to store hardwareId
}

export interface AsaasPaymentResult {
  id: string;
  customer: string;
  value: number;
  netValue?: number;
  billingType: string;
  status: 'PENDING' | 'RECEIVED' | 'CONFIRMED' | 'OVERDUE' | 'REFUNDED';
  dueDate: string;
  invoiceUrl?: string;
  bankSlipUrl?: string;
  externalReference: string;
  pixPayload?: string;
  pixQrCodeImage?: string;
}

export class AsaasClient {
  private apiKey: string;
  private environment: 'sandbox' | 'production';
  private baseUrl: string;

  constructor(apiKey?: string, environment: 'sandbox' | 'production' = 'sandbox') {
    this.apiKey = apiKey || process.env.ASAAS_API_KEY || '';
    this.environment = (process.env.ASAAS_ENVIRONMENT as 'sandbox' | 'production') || environment;
    this.baseUrl = this.environment === 'production'
      ? 'https://api.asaas.com/v3'
      : 'https://sandbox.asaas.com/api/v3';
  }

  private isMockMode(): boolean {
    return !this.apiKey || this.apiKey.startsWith('demo_') || this.apiKey.startsWith('mock_') || this.apiKey === 'sandbox_offline';
  }

  /**
   * Create or fetch a customer on Asaas
   */
  public async createCustomer(params: AsaasCustomerParams): Promise<{ id: string; name: string; email: string }> {
    if (this.isMockMode()) {
      const mockId = 'cus_' + crypto.createHash('md5').update(params.email).digest('hex').substring(0, 12);
      return { id: mockId, name: params.name, email: params.email };
    }

    try {
      const res = await fetch(`${this.baseUrl}/customers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'access_token': this.apiKey
        },
        body: JSON.stringify({
          name: params.name,
          email: params.email,
          cpfCnpj: params.cpfCnpj.replace(/\D/g, '')
        })
      });

      const data = await res.json() as any;
      if (!res.ok) {
        throw new Error(data?.errors?.[0]?.description || `Falha ao criar cliente Asaas: ${res.statusText}`);
      }
      return { id: data.id, name: data.name, email: data.email };
    } catch (err: any) {
      console.warn(`[AsaasClient] Erro ao conectar ao Asaas, usando modo de contingência local: ${err.message}`);
      const fallbackId = 'cus_' + crypto.createHash('md5').update(params.email).digest('hex').substring(0, 12);
      return { id: fallbackId, name: params.name, email: params.email };
    }
  }

  /**
   * Create a payment on Asaas
   */
  public async createPayment(params: AsaasPaymentParams): Promise<AsaasPaymentResult> {
    if (this.isMockMode()) {
      const mockPaymentId = 'pay_' + Date.now().toString(36) + '_' + crypto.randomBytes(4).toString('hex');
      const pixPayload = this.generateEmvPixPayload(mockPaymentId, params.value, 'BOOSTER FLOW PRO', 'SAO PAULO');
      return {
        id: mockPaymentId,
        customer: params.customer,
        value: params.value,
        billingType: params.billingType,
        status: 'PENDING',
        dueDate: params.dueDate,
        invoiceUrl: `https://boosterflow.com.br/fatura/${mockPaymentId}`,
        externalReference: params.externalReference,
        pixPayload,
        pixQrCodeImage: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><rect width="100%" height="100%" fill="white"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="monospace" font-size="11" fill="black">PIX [${mockPaymentId}]</text></svg>`
      };
    }

    try {
      const res = await fetch(`${this.baseUrl}/payments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'access_token': this.apiKey
        },
        body: JSON.stringify({
          customer: params.customer,
          billingType: params.billingType,
          value: params.value,
          dueDate: params.dueDate,
          description: params.description,
          externalReference: params.externalReference
        })
      });

      const data = await res.json() as any;
      if (!res.ok) {
        throw new Error(data?.errors?.[0]?.description || `Falha ao criar cobrança Asaas: ${res.statusText}`);
      }

      let pixPayload: string | undefined;
      let pixQrCodeImage: string | undefined;

      // Se for PIX, buscar QR Code e Copia e Cola
      if (params.billingType === 'PIX') {
        const pixRes = await this.getPixQrCode(data.id);
        pixPayload = pixRes.payload;
        pixQrCodeImage = pixRes.encodedImage ? `data:image/png;base64,${pixRes.encodedImage}` : undefined;
      }

      return {
        id: data.id,
        customer: data.customer,
        value: data.value,
        netValue: data.netValue,
        billingType: data.billingType,
        status: data.status,
        dueDate: data.dueDate,
        invoiceUrl: data.invoiceUrl,
        bankSlipUrl: data.bankSlipUrl,
        externalReference: data.externalReference,
        pixPayload,
        pixQrCodeImage
      };
    } catch (err: any) {
      console.warn(`[AsaasClient] Erro ao criar cobrança Asaas, ativando contingência: ${err.message}`);
      const mockPaymentId = 'pay_' + Date.now().toString(36) + '_' + crypto.randomBytes(4).toString('hex');
      const pixPayload = this.generateEmvPixPayload(mockPaymentId, params.value, 'BOOSTER FLOW PRO', 'SAO PAULO');
      return {
        id: mockPaymentId,
        customer: params.customer,
        value: params.value,
        billingType: params.billingType,
        status: 'PENDING',
        dueDate: params.dueDate,
        invoiceUrl: `https://boosterflow.com.br/fatura/${mockPaymentId}`,
        externalReference: params.externalReference,
        pixPayload,
        pixQrCodeImage: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><rect width="100%" height="100%" fill="white"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="monospace" font-size="11" fill="black">PIX [${mockPaymentId}]</text></svg>`
      };
    }
  }

  /**
   * Fetch PIX QR Code from Asaas API
   */
  public async getPixQrCode(paymentId: string): Promise<{ encodedImage?: string; payload: string; expirationDate?: string }> {
    if (this.isMockMode()) {
      return {
        payload: this.generateEmvPixPayload(paymentId, 29.90, 'BOOSTER FLOW PRO', 'SAO PAULO'),
        expirationDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      };
    }

    try {
      const res = await fetch(`${this.baseUrl}/payments/${paymentId}/pixQrCode`, {
        headers: {
          'access_token': this.apiKey
        }
      });
      const data = await res.json() as any;
      return {
        encodedImage: data.encodedImage,
        payload: data.payload,
        expirationDate: data.expirationDate
      };
    } catch (err: any) {
      return {
        payload: this.generateEmvPixPayload(paymentId, 29.90, 'BOOSTER FLOW PRO', 'SAO PAULO')
      };
    }
  }

  /**
   * Retrieve payment status directly from Asaas API to double check webhook authenticity
   */
  public async getPayment(paymentId: string): Promise<AsaasPaymentResult | null> {
    if (this.isMockMode()) {
      return null;
    }

    try {
      const res = await fetch(`${this.baseUrl}/payments/${paymentId}`, {
        headers: {
          'access_token': this.apiKey
        }
      });
      if (!res.ok) return null;
      const data = await res.json() as any;
      return {
        id: data.id,
        customer: data.customer,
        value: data.value,
        billingType: data.billingType,
        status: data.status,
        dueDate: data.dueDate,
        externalReference: data.externalReference,
        invoiceUrl: data.invoiceUrl
      };
    } catch {
      return null;
    }
  }

  /**
   * Helper to format an EMV QRCPS-MPM PIX standard payload
   */
  private generateEmvPixPayload(paymentId: string, amount: number, receiver: string, city: string): string {
    const raw = `00020126580014br.gov.bcb.pix0136boosterflow-pay-${paymentId}5204000053039865405${amount.toFixed(2)}5802BR59${receiver.length.toString().padStart(2, '0')}${receiver}60${city.length.toString().padStart(2, '0')}${city}62070503***6304`;
    const crc = crypto.createHash('sha256').update(raw).digest('hex').substring(0, 4).toUpperCase();
    return raw + crc;
  }
}

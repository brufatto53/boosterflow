import * as fs from 'fs';
import * as path from 'path';

export interface PlanRecord {
  id: string;
  name: string;
  periodicity: 'MENSAL' | 'TRIMESTRAL' | 'ANUAL';
  price: number;
  formattedPrice: string;
  features: string[];
  discountBadge?: string;
  recommended?: boolean;
  active: boolean;
  durationDays: number;
}

export interface CustomerRecord {
  id: string;
  name: string;
  email: string;
  cpfCnpj: string;
  asaasCustomerId?: string;
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  asaasPaymentId: string;
  hardwareId: string;
  customerEmail: string;
  customerName: string;
  customerCpfCnpj: string;
  planId: string;
  billingType: string;
  amount: number;
  status: 'PENDING' | 'CONFIRMED' | 'RECEIVED' | 'OVERDUE' | 'REFUNDED' | 'CANCELLED';
  pixCopyPaste?: string;
  pixQrCode?: string;
  invoiceUrl?: string;
  checkoutUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LicenseRecord {
  id: string;
  hardwareId: string;
  customerEmail: string;
  licenseeName: string;
  planId: string;
  status: 'active' | 'expired' | 'revoked';
  licenseKey: string;
  startsAt: string;
  expiresAt: string;
  updatedAt: string;
}

export interface WebhookEventRecord {
  id: string;
  event: string;
  paymentId: string;
  processedAt: string;
  success: boolean;
}

interface DatabaseSchema {
  plans: PlanRecord[];
  customers: CustomerRecord[];
  orders: OrderRecord[];
  licenses: LicenseRecord[];
  webhookEvents: WebhookEventRecord[];
}

export class Database {
  private static instance: Database;
  private filePath: string;
  private data: DatabaseSchema;

  private constructor() {
    this.filePath = this.resolveStoragePath();
    this.data = this.load();
  }

  private resolveStoragePath(): string {
    if (process.env.DATABASE_PATH) {
      const customDir = path.dirname(process.env.DATABASE_PATH);
      if (!fs.existsSync(customDir)) fs.mkdirSync(customDir, { recursive: true });
      return process.env.DATABASE_PATH;
    }

    const baseDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
    if (!fs.existsSync(baseDir)) {
      fs.mkdirSync(baseDir, { recursive: true });
    }

    const targetFile = path.join(baseDir, 'boosterflow_billing.json');

    // Migração de compatibilidade caso já exista arquivo de dados antigo
    if (!fs.existsSync(targetFile)) {
      const candidates = [
        path.join(process.cwd(), 'dist-server', 'server', 'data', 'boosterflow_billing.json'),
        path.join(process.cwd(), 'server', 'data', 'boosterflow_billing.json'),
        path.join(__dirname, '..', 'data', 'boosterflow_billing.json')
      ];
      for (const candidate of candidates) {
        if (fs.existsSync(candidate)) {
          try {
            fs.copyFileSync(candidate, targetFile);
            console.log(`[Database] Dados migrados com sucesso de ${candidate} para ${targetFile}`);
            break;
          } catch {}
        }
      }
    }

    return targetFile;
  }

  public static getInstance(): Database {
    if (!Database.instance) {
      Database.instance = new Database();
    }
    return Database.instance;
  }

  private getDefaultData(): DatabaseSchema {
    return {
      plans: [
        {
          id: 'plan_monthly',
          name: 'Booster Flow Mensal',
          periodicity: 'MENSAL',
          price: 29.90,
          formattedPrice: 'R$ 29,90 / mês',
          durationDays: 30,
          active: true,
          features: [
            'Diagnóstico profundo do hardware e SO',
            'Otimizações inteligentes com validação real',
            'Plano de energia para jogos e baixa latência',
            'Gerenciador de inicialização e processos',
            'Pontos de restauração e reversão em 1 clique',
            'Suporte prioritário via WhatsApp'
          ]
        },
        {
          id: 'plan_quarterly',
          name: 'Booster Flow Trimestral',
          periodicity: 'TRIMESTRAL',
          price: 69.90,
          formattedPrice: 'R$ 69,90 / trimestre',
          durationDays: 90,
          active: true,
          discountBadge: 'Economize 22%',
          features: [
            'Todas as funcionalidades do plano mensal',
            'Economia de R$ 19,80 a cada 3 meses',
            'Benchmark antes e depois ilimitado',
            'Acesso antecipado a novos perfis de jogos'
          ]
        },
        {
          id: 'plan_annual',
          name: 'Booster Flow Anual',
          periodicity: 'ANUAL',
          price: 199.90,
          formattedPrice: 'R$ 199,90 / ano',
          durationDays: 365,
          active: true,
          recommended: true,
          discountBadge: 'Economize 44%',
          features: [
            'Melhor custo-benefício (apenas R$ 16,65/mês)',
            'Todas as funcionalidades Pro inclusas',
            'Licença válida por 12 meses completos',
            'Atualizações de desempenho automáticas',
            'Garantia incondicional de 7 dias'
          ]
        }
      ],
      customers: [],
      orders: [],
      licenses: [],
      webhookEvents: []
    };
  }

  private load(): DatabaseSchema {
    if (!fs.existsSync(this.filePath)) {
      const initial = this.getDefaultData();
      fs.writeFileSync(this.filePath, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    try {
      const content = fs.readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(content);
      return {
        plans: parsed.plans || this.getDefaultData().plans,
        customers: parsed.customers || [],
        orders: parsed.orders || [],
        licenses: parsed.licenses || [],
        webhookEvents: parsed.webhookEvents || []
      };
    } catch (err) {
      console.warn(`[Database] Arquivo corrompido em ${this.filePath}, tentando backup .bak...`);
      const bakPath = `${this.filePath}.bak`;
      if (fs.existsSync(bakPath)) {
        try {
          const bakContent = fs.readFileSync(bakPath, 'utf8');
          const parsed = JSON.parse(bakContent);
          return {
            plans: parsed.plans || this.getDefaultData().plans,
            customers: parsed.customers || [],
            orders: parsed.orders || [],
            licenses: parsed.licenses || [],
            webhookEvents: parsed.webhookEvents || []
          };
        } catch {}
      }
      return this.getDefaultData();
    }
  }

  private save(): void {
    const tmpPath = `${this.filePath}.tmp`;
    const bakPath = `${this.filePath}.bak`;

    // Manter backup da versão anterior
    if (fs.existsSync(this.filePath)) {
      try {
        fs.copyFileSync(this.filePath, bakPath);
      } catch {}
    }

    fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.filePath);
  }

  // Plans
  public getPlans(): PlanRecord[] {
    return this.data.plans.filter(p => p.active);
  }

  public getPlanById(id: string): PlanRecord | undefined {
    return this.data.plans.find(p => p.id === id);
  }

  // Customers
  public getCustomerByEmail(email: string): CustomerRecord | undefined {
    return this.data.customers.find(c => c.email.toLowerCase() === email.toLowerCase());
  }

  public upsertCustomer(customer: Omit<CustomerRecord, 'createdAt'>): CustomerRecord {
    const existingIndex = this.data.customers.findIndex(c => c.email.toLowerCase() === customer.email.toLowerCase());
    if (existingIndex >= 0) {
      this.data.customers[existingIndex] = {
        ...this.data.customers[existingIndex],
        ...customer
      };
      this.save();
      return this.data.customers[existingIndex];
    } else {
      const newCustomer: CustomerRecord = {
        ...customer,
        createdAt: new Date().toISOString()
      };
      this.data.customers.push(newCustomer);
      this.save();
      return newCustomer;
    }
  }

  // Orders
  public createOrder(order: OrderRecord): OrderRecord {
    const existingIndex = this.data.orders.findIndex(o => o.id === order.id || o.asaasPaymentId === order.asaasPaymentId);
    if (existingIndex >= 0) {
      this.data.orders[existingIndex] = order;
    } else {
      this.data.orders.push(order);
    }
    this.save();
    return order;
  }

  public getOrderById(id: string): OrderRecord | undefined {
    return this.data.orders.find(o => o.id === id || o.asaasPaymentId === id);
  }

  public getOrderByPaymentId(paymentId: string): OrderRecord | undefined {
    return this.data.orders.find(o => o.asaasPaymentId === paymentId);
  }

  public updateOrderStatus(paymentId: string, status: OrderRecord['status']): OrderRecord | undefined {
    const order = this.data.orders.find(o => o.asaasPaymentId === paymentId || o.id === paymentId);
    if (order) {
      order.status = status;
      order.updatedAt = new Date().toISOString();
      this.save();
    }
    return order;
  }

  // Licenses
  public getLicenseByHardwareId(hwid: string): LicenseRecord | undefined {
    return this.data.licenses.find(l => l.hardwareId.toUpperCase() === hwid.toUpperCase());
  }

  public getLicenses(): LicenseRecord[] {
    return this.data.licenses;
  }

  public getOrders(): OrderRecord[] {
    return this.data.orders;
  }

  public getLicenseCount(): number {
    return this.data.licenses.length;
  }

  public getOrderCount(): number {
    return this.data.orders.length;
  }

  public upsertLicense(license: Omit<LicenseRecord, 'id' | 'updatedAt'>): LicenseRecord {
    const existingIndex = this.data.licenses.findIndex(l => l.hardwareId.toUpperCase() === license.hardwareId.toUpperCase());
    const now = new Date().toISOString();
    if (existingIndex >= 0) {
      this.data.licenses[existingIndex] = {
        ...this.data.licenses[existingIndex],
        ...license,
        updatedAt: now
      };
      this.save();
      return this.data.licenses[existingIndex];
    } else {
      const newLicense: LicenseRecord = {
        id: 'lic_' + Date.now().toString(36),
        ...license,
        updatedAt: now
      };
      this.data.licenses.push(newLicense);
      this.save();
      return newLicense;
    }
  }

  public revokeLicense(hardwareId: string): boolean {
    const license = this.getLicenseByHardwareId(hardwareId);
    if (license) {
      license.status = 'revoked';
      license.updatedAt = new Date().toISOString();
      this.save();
      return true;
    }
    return false;
  }

  // Webhook Events (Idempotency)
  public hasProcessedEvent(eventId: string): boolean {
    return this.data.webhookEvents.some(e => e.id === eventId && e.success);
  }

  public recordWebhookEvent(event: WebhookEventRecord): void {
    if (!this.data.webhookEvents.some(e => e.id === event.id)) {
      this.data.webhookEvents.push(event);
      this.save();
    }
  }
}

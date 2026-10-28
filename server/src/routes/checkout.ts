import { Router, Request, Response } from 'express';
import { Database, OrderRecord } from '../db';
import { AsaasClient } from '../asaas-client';

export const checkoutRouter = Router();
const db = Database.getInstance();
const asaasClient = new AsaasClient();

checkoutRouter.post('/create', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      customerName,
      customerEmail,
      customerCpfCnpj,
      planId,
      billingType = 'PIX',
      hardwareId
    } = req.body;

    if (!customerEmail || !hardwareId) {
      res.status(400).json({
        success: false,
        message: 'customerEmail e hardwareId são obrigatórios.'
      });
      return;
    }

    const cleanHwid = String(hardwareId).trim().toUpperCase();
    const cleanEmail = String(customerEmail).trim().toLowerCase();
    const cleanName = String(customerName || 'Cliente Booster Flow').trim();
    const cleanCpf = String(customerCpfCnpj || '000.000.000-00').trim();

    // Buscar plano
    const plan = db.getPlanById(planId) || db.getPlans()[0];
    if (!plan) {
      res.status(404).json({ success: false, message: 'Plano não encontrado.' });
      return;
    }

    // Upsert cliente
    const localCustomer = db.upsertCustomer({
      id: 'cus_local_' + Date.now().toString(36),
      name: cleanName,
      email: cleanEmail,
      cpfCnpj: cleanCpf
    });

    // Criar cliente no Asaas
    const asaasCustomer = await asaasClient.createCustomer({
      name: cleanName,
      email: cleanEmail,
      cpfCnpj: cleanCpf
    });

    // Criar pagamento no Asaas com vencimento em 3 dias
    const dueDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const payment = await asaasClient.createPayment({
      customer: asaasCustomer.id,
      billingType: billingType as any,
      value: plan.price,
      dueDate,
      description: `Assinatura ${plan.name} - Booster Flow Pro`,
      externalReference: cleanHwid
    });

    // Salvar pedido no banco de dados local
    const now = new Date().toISOString();
    const order: OrderRecord = {
      id: 'ord_' + Date.now().toString(36),
      asaasPaymentId: payment.id,
      hardwareId: cleanHwid,
      customerEmail: cleanEmail,
      customerName: cleanName,
      customerCpfCnpj: cleanCpf,
      planId: plan.id,
      billingType: payment.billingType,
      amount: plan.price,
      status: 'PENDING',
      pixCopyPaste: payment.pixPayload,
      pixQrCode: payment.pixQrCodeImage,
      invoiceUrl: payment.invoiceUrl,
      checkoutUrl: payment.invoiceUrl || `https://boosterflow.com.br/checkout/${payment.id}`,
      createdAt: now,
      updatedAt: now
    };

    db.createOrder(order);

    res.json({
      success: true,
      paymentId: payment.id,
      status: payment.status,
      checkoutUrl: order.checkoutUrl,
      pixCopyPaste: payment.pixPayload,
      pixQrCode: payment.pixQrCodeImage,
      invoiceUrl: payment.invoiceUrl,
      planName: plan.name,
      amount: plan.price,
      message: `Cobrança gerada para o plano ${plan.name} (${plan.formattedPrice}) via ${billingType}.`
    });
  } catch (err: any) {
    console.error('[Checkout Error]', err);
    res.status(500).json({
      success: false,
      message: 'Erro interno ao processar checkout: ' + (err?.message || err)
    });
  }
});

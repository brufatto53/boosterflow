import { Router, Request, Response } from 'express';
import { Database } from '../db';
import { AsaasClient } from '../asaas-client';
import { KeyGenerator } from '../key-generator';

export const webhookRouter = Router();
const db = Database.getInstance();
const asaasClient = new AsaasClient();

webhookRouter.post('/asaas', async (req: Request, res: Response): Promise<void> => {
  try {
    const secret = process.env.ASAAS_WEBHOOK_SECRET || 'BoosterFlowWebhookSecretKey99x';
    const receivedToken = (req.headers['asaas-access-token'] as string) || (req.headers['authorization'] as string);

    // 1. Validação estrita do token de autenticação
    if (!receivedToken || receivedToken !== secret) {
      console.warn('[Webhook Unauthorized] Tentativa de acesso com token inválido ou ausente:', receivedToken);
      res.status(401).json({
        success: false,
        error: 'Token de autenticação do webhook inválido ou ausente.'
      });
      return;
    }

    const payload = req.body;
    if (!payload || !payload.id || !payload.event) {
      res.status(400).json({ success: false, error: 'Payload de webhook inválido.' });
      return;
    }

    const eventId = String(payload.id);
    const eventName = String(payload.event);
    const payment = payload.payment || {};
    const paymentId = payment.id || 'pay_unknown';

    // 2. Processamento estritamente Idempotente
    if (db.hasProcessedEvent(eventId)) {
      console.log(`[Webhook Idempotent] Evento ${eventId} já processado anteriormente. Ignorando com sucesso.`);
      res.status(200).json({
        success: true,
        message: 'Evento já processado anteriormente (idempotente).'
      });
      return;
    }

    // 3. Localizar pedido e cliente associados
    let order = db.getOrderByPaymentId(paymentId);
    let hwid = payment.externalReference || (order ? order.hardwareId : '');
    let customerEmail = payment.customerEmail || (order ? order.customerEmail : 'cliente@boosterflow.com.br');
    let customerName = payment.customerName || (order ? order.customerName : 'Assinante Booster Flow');
    let planId = order ? order.planId : 'plan_annual';

    if (!hwid && order) {
      hwid = order.hardwareId;
    }

    console.log(`[Webhook Asaas] Recebido evento: ${eventName} para pagamento: ${paymentId} (HWID: ${hwid})`);

    // 4. Confirmação e Ativação Automática de Licença
    if (eventName === 'PAYMENT_CONFIRMED' || eventName === 'PAYMENT_RECEIVED') {
      db.updateOrderStatus(paymentId, 'CONFIRMED');

      const plan = db.getPlanById(planId) || db.getPlans()[0];
      const durationDays = plan ? plan.durationDays : 30;
      const startsAt = new Date().toISOString();
      const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();

      // Gerar chave legítima com assinatura criptográfica HMAC
      const licenseKey = KeyGenerator.generateKey(customerName, hwid || 'ANY');

      if (hwid) {
        db.upsertLicense({
          hardwareId: hwid,
          customerEmail,
          licenseeName: customerName,
          planId: plan.id,
          status: 'active',
          licenseKey,
          startsAt,
          expiresAt
        });
        console.log(`[License Activated] Licença Pro ativada automaticamente para HWID: ${hwid} (Chave: ${licenseKey})`);
      }

      db.recordWebhookEvent({
        id: eventId,
        event: eventName,
        paymentId,
        processedAt: new Date().toISOString(),
        success: true
      });

      res.status(200).json({
        success: true,
        message: 'Pagamento confirmado e licença Booster Flow Pro liberada com sucesso!',
        licenseKey
      });
      return;
    }

    // 5. Inadimplência / Vencimento
    if (eventName === 'PAYMENT_OVERDUE') {
      db.updateOrderStatus(paymentId, 'OVERDUE');
      if (hwid) {
        const lic = db.getLicenseByHardwareId(hwid);
        if (lic) {
          lic.status = 'expired';
          lic.updatedAt = new Date().toISOString();
        }
      }

      db.recordWebhookEvent({
        id: eventId,
        event: eventName,
        paymentId,
        processedAt: new Date().toISOString(),
        success: true
      });

      res.status(200).json({ success: true, message: 'Pagamento vencido registrado.' });
      return;
    }

    // 6. Reembolso, Chargeback ou Cancelamento
    if (
      eventName === 'PAYMENT_REFUNDED' ||
      eventName === 'PAYMENT_CHARGEBACK_REQUESTED' ||
      eventName === 'PAYMENT_DELETED'
    ) {
      db.updateOrderStatus(paymentId, 'REFUNDED');
      if (hwid) {
        db.revokeLicense(hwid);
        console.log(`[License Revoked] Licença revogada para HWID: ${hwid} devido a ${eventName}`);
      }

      db.recordWebhookEvent({
        id: eventId,
        event: eventName,
        paymentId,
        processedAt: new Date().toISOString(),
        success: true
      });

      res.status(200).json({ success: true, message: `Evento ${eventName} processado e licença revogada.` });
      return;
    }

    // 7. Pagamento Recusado (Cartão recusado pela operadora ou análise de risco)
    if (
      eventName === 'PAYMENT_CREDIT_CARD_CAPTURE_REFUSED' ||
      eventName === 'PAYMENT_REPROVED_BY_RISK_ANALYSIS' ||
      eventName === 'PAYMENT_FAILED'
    ) {
      db.updateOrderStatus(paymentId, 'CANCELLED');
      if (hwid) {
        // Garantir que nenhuma licença foi deixada ativa
        const lic = db.getLicenseByHardwareId(hwid);
        if (lic && lic.status === 'active') {
          db.revokeLicense(hwid);
        }
      }

      db.recordWebhookEvent({
        id: eventId,
        event: eventName,
        paymentId,
        processedAt: new Date().toISOString(),
        success: true
      });

      res.status(200).json({
        success: true,
        message: `Pagamento recusado (${eventName}). Plano premium mantido bloqueado.`
      });
      return;
    }

    // Outros eventos (ex: PAYMENT_CREATED, PAYMENT_UPDATED)
    db.recordWebhookEvent({
      id: eventId,
      event: eventName,
      paymentId,
      processedAt: new Date().toISOString(),
      success: true
    });

    res.status(200).json({ success: true, message: `Evento ${eventName} registrado.` });
  } catch (err: any) {
    console.error('[Webhook Processing Error]', err);
    res.status(500).json({ success: false, error: err?.message || 'Erro interno no processamento do webhook.' });
  }
});

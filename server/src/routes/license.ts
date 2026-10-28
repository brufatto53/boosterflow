import { Router, Request, Response } from 'express';
import { Database } from '../db';
import { KeyGenerator } from '../key-generator';

export const licenseRouter = Router();
const db = Database.getInstance();

/**
 * Check license status for a given hardware ID
 * Queried periodically by desktop client to unlock Pro features automatically
 */
licenseRouter.get('/check', (req: Request, res: Response): void => {
  try {
    const hwid = String(req.query.hwid || '').trim().toUpperCase();
    if (!hwid) {
      res.status(400).json({ success: false, message: 'Parâmetro hwid é obrigatório.' });
      return;
    }

    const license = db.getLicenseByHardwareId(hwid);

    if (!license) {
      res.json({
        success: true,
        status: 'trial',
        isPro: false,
        hardwareId: hwid,
        message: 'Nenhuma licença comercial encontrada para esta máquina.'
      });
      return;
    }

    // Verificar se expirou
    if (license.status === 'active') {
      const now = Date.now();
      const expires = new Date(license.expiresAt).getTime();
      if (now > expires) {
        license.status = 'expired';
        license.updatedAt = new Date().toISOString();
        res.json({
          success: true,
          status: 'expired',
          isPro: false,
          hardwareId: hwid,
          expiresAt: license.expiresAt,
          message: 'A assinatura expirou.'
        });
        return;
      }
    }

    if (license.status === 'revoked') {
      res.json({
        success: true,
        status: 'revoked',
        isPro: false,
        hardwareId: hwid,
        message: 'A licença foi revogada por reembolso ou cancelamento.'
      });
      return;
    }

    res.json({
      success: true,
      status: 'active',
      isPro: true,
      hardwareId: hwid,
      licenseKey: license.licenseKey,
      licenseeName: license.licenseeName,
      customerEmail: license.customerEmail,
      planId: license.planId,
      startsAt: license.startsAt,
      expiresAt: license.expiresAt,
      message: 'Licença Booster Flow Pro ativa e válida.'
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err?.message || 'Erro ao consultar licença.' });
  }
});

/**
 * Check payment status for polling during checkout modal
 */
licenseRouter.get('/order-status', (req: Request, res: Response): void => {
  const paymentId = String(req.query.paymentId || '').trim();
  if (!paymentId) {
    res.status(400).json({ success: false, message: 'paymentId é obrigatório.' });
    return;
  }

  const order = db.getOrderByPaymentId(paymentId);
  if (!order) {
    res.status(404).json({ success: false, message: 'Pedido não encontrado.' });
    return;
  }

  const license = db.getLicenseByHardwareId(order.hardwareId);

  res.json({
    success: true,
    paymentId: order.asaasPaymentId,
    status: order.status,
    isConfirmed: order.status === 'CONFIRMED' || order.status === 'RECEIVED',
    hardwareId: order.hardwareId,
    licenseKey: license?.licenseKey,
    licenseeName: license?.licenseeName
  });
});

import { Router, Request, Response } from 'express';
import { Database } from '../db';

export const plansRouter = Router();
const db = Database.getInstance();

plansRouter.get('/', (_req: Request, res: Response): void => {
  try {
    const plans = db.getPlans();
    res.json({ success: true, plans });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err?.message || 'Erro ao listar planos.' });
  }
});

import express from 'express';
import cors from 'cors';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';
import { Database } from './db';
import { checkoutRouter } from './routes/checkout';
import { webhookRouter } from './routes/webhook';
import { licenseRouter } from './routes/license';
import { plansRouter } from './routes/plans';

// Carregar variáveis de ambiente de forma segura e resiliente
const envCandidates = [
  process.env.ENV_FILE,
  path.join(process.cwd(), 'server', '.env'),
  path.join(process.cwd(), '.env'),
  path.join(__dirname, '..', '.env'),
  path.join(__dirname, '..', '..', 'server', '.env')
].filter(Boolean) as string[];

for (const envPath of envCandidates) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    break;
  }
}

const app = express();
const PORT = process.env.PORT || 3001;
const db = Database.getInstance();

// Validações de segurança em inicialização
const webhookSecret = process.env.ASAAS_WEBHOOK_SECRET;
if (!webhookSecret) {
  console.warn('⚠️ [AVISO DE SEGURANÇA] ASAAS_WEBHOOK_SECRET não foi definido. Utilizando token de contingência para desenvolvimento.');
}

// Configuração de Middlewares
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'asaas-access-token']
}));

app.use(express.json({ limit: '2mb' }));

// Health Check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'online',
    product: 'Booster Flow Server',
    environment: process.env.ASAAS_ENVIRONMENT || 'sandbox',
    activeLicenses: db.getLicenseCount(),
    totalOrders: db.getOrderCount(),
    time: new Date().toISOString()
  });
});

// Registrar Rotas
app.use('/api/checkout', checkoutRouter);
app.use('/api/webhooks', webhookRouter);
app.use('/api/license', licenseRouter);
app.use('/api/plans', plansRouter);

export { app };

if (require.main === module) {
  const server = app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`====================================================`);
    console.log(`  🚀 Booster Flow Licensing & Payment Server Online`);
    console.log(`  Host: 0.0.0.0`);
    console.log(`  Port: ${PORT}`);
    console.log(`  Environment: ${process.env.ASAAS_ENVIRONMENT || 'sandbox'}`);
    console.log(`  Active Licenses in DB: ${db.getLicenseCount()}`);
    console.log(`  Webhook Endpoint: /api/webhooks/asaas`);
    console.log(`====================================================`);
  });

  const shutdown = () => {
    console.log('\n[Server] Encerrando servidor com segurança...');
    server.close(() => {
      console.log('[Server] Conexões encerradas.');
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

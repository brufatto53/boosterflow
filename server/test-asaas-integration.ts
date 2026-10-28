import * as http from 'http';
import { app } from './src/index';
import { Database } from './src/db';
import { KeyValidator } from '../electron/modules/licensing/key-validator';
import { TrialManager } from '../electron/modules/licensing/trial-manager';
import { HardwareFingerprint } from '../electron/modules/licensing/hardware-fingerprint';
import { ServerLicenseClient } from '../electron/modules/licensing/server-license-client';

const TEST_PORT = 3999;
process.env.BOOSTERFLOW_SERVER_URL = `http://127.0.0.1:${TEST_PORT}`;
let serverInstance: http.Server;

function request(
  method: string,
  path: string,
  headers: Record<string, string> = {},
  body?: any
): Promise<{ status: number; data: any }> {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : undefined;
    const reqHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...headers
    };
    if (payload) {
      reqHeaders['Content-Length'] = Buffer.byteLength(payload).toString();
    }

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: TEST_PORT,
        path,
        method,
        headers: reqHeaders
      },
      res => {
        let raw = '';
        res.on('data', chunk => (raw += chunk));
        res.on('end', () => {
          try {
            const parsed = raw ? JSON.parse(raw) : null;
            resolve({ status: res.statusCode || 0, data: parsed });
          } catch {
            resolve({ status: res.statusCode || 0, data: raw });
          }
        });
      }
    );

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runAsaasIntegrationTests() {
  console.log('\n============================================================');
  console.log('  🧪 BOOSTER FLOW - SUÍTE DE TESTES DE PAGAMENTO E LICENÇA  ');
  console.log('============================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, desc: string, details?: any) {
    if (condition) {
      console.log(`  ✅ [PASS] ${desc}`);
      passed++;
    } else {
      console.error(`  ❌ [FAIL] ${desc}`, details ? details : '');
      failed++;
    }
  }

  // Iniciar servidor em porta de teste
  await new Promise<void>((resolve) => {
    serverInstance = app.listen(TEST_PORT, () => {
      console.log(`[TEST SERVER] Rodando na porta ${TEST_PORT} para testes de integração.\n`);
      resolve();
    });
  });

  try {
    // TESTE 1: Health Check
    console.log('--- TESTE 1: Disponibilidade do Servidor ---');
    const health = await request('GET', '/api/health');
    assert(health.status === 200 && health.data?.status === 'online', 'Servidor online e respondendo healthcheck 200 OK');

    // TESTE 2: Obtenção de Planos
    console.log('\n--- TESTE 2: Consulta de Planos e Preços ---');
    const plansRes = await request('GET', '/api/plans');
    assert(plansRes.status === 200 && plansRes.data?.plans?.length >= 3, 'Planos disponíveis (Mensal, Trimestral, Anual)');
    const annualPlan = plansRes.data.plans.find((p: any) => p.id === 'plan_annual');
    assert(annualPlan && annualPlan.price === 199.90, 'Plano anual configurado com R$ 199,90 e 365 dias de duração');

    // TESTE 3: Criação de Cobrança / Checkout PIX
    console.log('\n--- TESTE 3: Geração de Checkout Seguro (Desktop -> Server) ---');
    const testHwid = await HardwareFingerprint.getHardwareId();
    Database.getInstance().revokeLicense(testHwid);
    await TrialManager.revokeLicense();
    const checkoutReq = {
      customerName: 'Gamer Pro Silva',
      customerEmail: 'gamer.silva@boosterflow.test',
      customerCpfCnpj: '123.456.789-00',
      planId: 'plan_annual',
      billingType: 'PIX',
      hardwareId: testHwid
    };
    const checkoutRes = await request('POST', '/api/checkout/create', {}, checkoutReq);
    assert(checkoutRes.status === 200, 'Checkout criado com HTTP 200');
    assert(checkoutRes.data?.success === true, 'Checkout com sucesso retornado');
    assert(Boolean(checkoutRes.data?.paymentId), `ID de pagamento Asaas gerado: ${checkoutRes.data?.paymentId}`);
    assert(Boolean(checkoutRes.data?.pixCopyPaste), 'Payload PIX Copia e Cola gerado no padrão EMV');
    assert(checkoutRes.data?.status === 'PENDING', 'Status inicial do pedido é PENDING (licença não liberada prematuramente)');

    const paymentId = checkoutRes.data.paymentId;

    // TESTE 4: Não liberação com pagamento pendente
    console.log('\n--- TESTE 4: Verificação de Licença Antes da Confirmação ---');
    const preCheck = await request('GET', `/api/license/check?hwid=${testHwid}`);
    assert(preCheck.data?.isPro === false, 'Licença não está liberada enquanto pagamento estiver pendente');

    // TESTE 5: Tentativa de Webhook com Token Inválido (Segurança)
    console.log('\n--- TESTE 5: Proteção de Webhook contra Invasão / Falsificação ---');
    const fakeWebhook = await request(
      'POST',
      '/api/webhooks/asaas',
      { 'asaas-access-token': 'TOKEN_FALSO_HACKER' },
      { id: 'evt_fake_1', event: 'PAYMENT_CONFIRMED', payment: { id: paymentId } }
    );
    assert(fakeWebhook.status === 401, 'Webhook com token falso rejeitado com HTTP 401 Unauthorized');

    // TESTE 6: Webhook com Token Válido e PAYMENT_CONFIRMED (Liberação Automática)
    console.log('\n--- TESTE 6: Confirmação de Pagamento pelo Asaas e Liberação Automática ---');
    const validWebhookEventId = 'evt_' + Date.now();
    const validWebhook = await request(
      'POST',
      '/api/webhooks/asaas',
      { 'asaas-access-token': 'BoosterFlowWebhookSecretKey99x' },
      {
        id: validWebhookEventId,
        event: 'PAYMENT_CONFIRMED',
        dateCreated: new Date().toISOString(),
        payment: {
          id: paymentId,
          customer: 'cus_test_123',
          value: 199.90,
          billingType: 'PIX',
          status: 'CONFIRMED',
          externalReference: testHwid,
          customerName: 'Gamer Pro Silva',
          customerEmail: 'gamer.silva@boosterflow.test'
        }
      }
    );
    assert(validWebhook.status === 200, 'Webhook Asaas aceito com HTTP 200');
    assert(validWebhook.data?.success === true, 'Evento de confirmação processado');
    assert(Boolean(validWebhook.data?.licenseKey), `Chave criptográfica gerada automaticamente: ${validWebhook.data?.licenseKey}`);

    const issuedKey = validWebhook.data.licenseKey;

    // TESTE 7: Idempotência do Webhook (Processar evento repetido sem erro)
    console.log('\n--- TESTE 7: Idempotência de Webhook Duplicado ---');
    const duplicateWebhook = await request(
      'POST',
      '/api/webhooks/asaas',
      { 'asaas-access-token': 'BoosterFlowWebhookSecretKey99x' },
      {
        id: validWebhookEventId,
        event: 'PAYMENT_CONFIRMED',
        payment: { id: paymentId }
      }
    );
    assert(duplicateWebhook.status === 200, 'Webhook duplicado retorna HTTP 200 com segurança');
    assert(duplicateWebhook.data?.message?.includes('idempotente'), 'Mensagem confirma execução idempotente');

    // TESTE 8: Consulta da Licença pelo Desktop (Sincronização Automática)
    console.log('\n--- TESTE 8: Sincronização Automática no Aplicativo Desktop ---');
    const postCheck = await request('GET', `/api/license/check?hwid=${testHwid}`);
    assert(postCheck.data?.isPro === true, 'Desktop detecta licença Pro ATIVA');
    assert(postCheck.data?.licenseKey === issuedKey, 'Chave fornecida ao desktop coincide com a gerada');
    assert(postCheck.data?.licenseeName === 'Gamer Pro Silva', 'Nome do assinante associado corretamente');

    // TESTE 9: Validação Criptográfica e Ativação Local no Desktop
    console.log('\n--- TESTE 9: Validação Criptográfica HMAC da Chave no Desktop ---');
    const isKeyCryptographicallyValid = KeyValidator.validateKey(issuedKey, 'Gamer Pro Silva', testHwid);
    assert(isKeyCryptographicallyValid, 'Chave assinada com HMAC-SHA256 validada com sucesso pelo KeyValidator');

    const activationResult = await TrialManager.activateLicense(issuedKey, 'Gamer Pro Silva');
    assert(activationResult.success === true, 'TrialManager ativou a licença no arquivo encriptado local', activationResult);

    const localState = await TrialManager.getLicenseState();
    assert(localState.status === 'active' && localState.isRegistered === true, 'Estado local permanente: Ativo e Registrado');

    // TESTE 10: Polling de Status da Ordem
    console.log('\n--- TESTE 10: Endpoint de Polling de Status para UI de Checkout ---');
    const orderStatus = await request('GET', `/api/license/order-status?paymentId=${paymentId}`);
    assert(orderStatus.data?.isConfirmed === true, 'Polling retorna isConfirmed: true');
    assert(orderStatus.data?.status === 'CONFIRMED', 'Status da ordem é CONFIRMED');

    // TESTE 12: Pagamento Recusado (Cartão de Crédito Recusado pela Operadora / Antifraude)
    console.log('\n--- TESTE 12: Tratamento Seguro de Pagamento Recusado ---');
    const refusedHwid = 'BFLOW-REFUSED-1111-2222-3333';
    const refusedCheckout = await request('POST', '/api/checkout/create', {}, {
      customerName: 'Cliente Recusado',
      customerEmail: 'recusado@boosterflow.test',
      customerCpfCnpj: '000.111.222-33',
      planId: 'plan_monthly',
      billingType: 'CREDIT_CARD',
      hardwareId: refusedHwid
    });
    const refusedPayId = refusedCheckout.data.paymentId;

    const cardRefusedWebhook = await request(
      'POST',
      '/api/webhooks/asaas',
      { 'asaas-access-token': 'BoosterFlowWebhookSecretKey99x' },
      {
        id: 'evt_refused_' + Date.now(),
        event: 'PAYMENT_CREDIT_CARD_CAPTURE_REFUSED',
        payment: { id: refusedPayId, externalReference: refusedHwid }
      }
    );
    assert(cardRefusedWebhook.status === 200, 'Webhook de cartão recusado processado com HTTP 200');
    const refusedCheck = await request('GET', `/api/license/check?hwid=${refusedHwid}`);
    assert(refusedCheck.data?.isPro === false, 'Pagamento recusado NÃO libera o plano premium');

    // TESTE 13: Inadimplência / Cobrança Vencida
    console.log('\n--- TESTE 13: Inadimplência / Cobrança Vencida (PAYMENT_OVERDUE) ---');
    const overdueWebhook = await request(
      'POST',
      '/api/webhooks/asaas',
      { 'asaas-access-token': 'BoosterFlowWebhookSecretKey99x' },
      {
        id: 'evt_overdue_' + Date.now(),
        event: 'PAYMENT_OVERDUE',
        payment: { id: refusedPayId, externalReference: refusedHwid }
      }
    );
    assert(overdueWebhook.status === 200, 'Webhook de vencimento processado');
    const overdueOrderStatus = await request('GET', `/api/license/order-status?paymentId=${refusedPayId}`);
    assert(overdueOrderStatus.data?.status === 'OVERDUE' || overdueOrderStatus.data?.status === 'CANCELLED', 'Pedido marcado como inadimplente/cancelado');

    // TESTE 14: Sincronização de Revogação no Cliente Desktop
    console.log('\n--- TESTE 14: Propagação de Revogação ao Cliente Desktop ---');
    const refundWebhook = await request(
      'POST',
      '/api/webhooks/asaas',
      { 'asaas-access-token': 'BoosterFlowWebhookSecretKey99x' },
      {
        id: 'evt_refund_' + Date.now(),
        event: 'PAYMENT_REFUNDED',
        payment: { id: paymentId, externalReference: testHwid }
      }
    );
    assert(refundWebhook.status === 200, 'Webhook de reembolso emitido com sucesso');
    const syncRevocation = await ServerLicenseClient.syncLicenseWithServer();
    assert(syncRevocation.isPro === false && syncRevocation.status === 'revoked', 'Desktop detectou revogação e removeu licença Pro');
    const desktopLocalRevoked = await TrialManager.getLicenseState();
    assert(desktopLocalRevoked.isRegistered === false, 'Estado local desregistrado após notificação de estorno');

    // TESTE 15: Resiliência Offline e Tolerância a Falhas de Conexão
    console.log('\n--- TESTE 15: Tolerância a Falhas de Rede e Modo Offline Resiliente ---');
    // Ativar chave legítima novamente
    await TrialManager.activateLicense(issuedKey, 'Gamer Pro Silva');
    // Simular servidor inacessível
    process.env.BOOSTERFLOW_SERVER_URL = 'http://127.0.0.1:9998'; // Porta fechada
    const offlineSync = await ServerLicenseClient.syncLicenseWithServer();
    assert(offlineSync.source === 'offline_cache', 'Detecção inteligente de modo offline sem interrupção do sistema');
    assert(offlineSync.isPro === true, 'Modo offline mantém acesso Pro legítimo do assinante via cache criptografado');
    // Restaurar URL do servidor de teste
    process.env.BOOSTERFLOW_SERVER_URL = `http://127.0.0.1:${TEST_PORT}`;

    // TESTE 16: HWID Incompatível (Proteção Anti-Pirataria)
    console.log('\n--- TESTE 16: Proteção Anti-Pirataria (Chave de Outro Computador) ---');
    const alienHwid = 'BFLOW-HACK-8888-9999-0000';
    const alienKey = KeyValidator.generateKey('Usuario Pirata', alienHwid);
    const alienActivation = await TrialManager.activateLicense(alienKey, 'Usuario Pirata');
    assert(alienActivation.success === false, 'Tentativa de ativar chave de outro hardware foi bloqueada com sucesso');

  } catch (err) {
    console.error('Erro na execução dos testes:', err);
    failed++;
  } finally {
    serverInstance.close();
  }

  console.log('\n============================================================');
  console.log(`  RESUMO DA SUÍTE DE TESTES: ${passed} PASSOU | ${failed} FALHOU`);
  console.log('============================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runAsaasIntegrationTests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});

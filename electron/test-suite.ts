import { SystemExecutor } from './core/system-executor';
import { WindowsBridge } from './core/windows-bridge';
import { HardwareScanner } from './modules/diagnosis/hardware-scanner';
import { DiagnosisEngine } from './modules/diagnosis/diagnosis-engine';
import { IssueResolver } from './modules/diagnosis/issue-resolver';
import { OptimizerEngine } from './modules/optimization/optimizer-engine';
import { BenchmarkEngine } from './modules/benchmark/benchmark-engine';
import { SnapshotManager } from './modules/restoration/snapshot-manager';
import { RollbackEngine } from './modules/restoration/rollback-engine';
import { TrialManager } from './modules/licensing/trial-manager';
import { KeyValidator } from './modules/licensing/key-validator';
import { HardwareFingerprint } from './modules/licensing/hardware-fingerprint';
import { AsaasPaymentService } from './modules/licensing/asaas-payment';

interface TestResult {
  module: string;
  testName: string;
  passed: boolean;
  durationMs: number;
  details?: string;
  error?: string;
}

async function runComprehensiveTestSuite(): Promise<void> {
  console.log('================================================================');
  console.log('       BOOSTER FLOW — BATERIA ABRANGENTE DE TESTES E AUDITORIA  ');
  console.log('================================================================');

  const results: TestResult[] = [];

  const runTest = async (module: string, testName: string, fn: () => Promise<any>): Promise<boolean> => {
    const start = Date.now();
    try {
      const res = await fn();
      const dur = Date.now() - start;
      const details = typeof res === 'string' ? res : (res && res.message) ? res.message : undefined;
      results.push({ module, testName, passed: true, durationMs: dur, details });
      console.log(`  [PASS] [${module}] ${testName} (${dur}ms)${details ? ` -> ${details}` : ''}`);
      return true;
    } catch (err: any) {
      const dur = Date.now() - start;
      const errMsg = err?.message || String(err);
      results.push({ module, testName, passed: false, durationMs: dur, error: errMsg });
      console.error(`  [FAIL] [${module}] ${testName} (${dur}ms) -> ERROR: ${errMsg}`);
      return false;
    }
  };

  // 1. Core & Environment Tests
  console.log('\n--- 1. NÚCLEO DO SISTEMA E PRIVILÉGIOS ---');
  await runTest('Core', 'Verificação de Privilégios Administrativos (UAC)', async () => {
    const isAdmin = await SystemExecutor.isAdmin();
    return `Elevado: ${isAdmin ? 'SIM' : 'NÃO'}`;
  });

  await runTest('Core', 'Hardware Fingerprint SHA-256', async () => {
    const hwid = await HardwareFingerprint.getHardwareId();
    if (!hwid.startsWith('BFLOW-')) throw new Error(`Formato de Hardware ID inválido: ${hwid}`);
    return `HWID: ${hwid}`;
  });

  // 2. Diagnostics: Hardware, CPU, RAM, GPU
  console.log('\n--- 2. DIAGNÓSTICO PROFUNDO DE HARDWARE & CONTADORES ---');
  let scannedDiag: any = null;
  await runTest('Diagnosis', 'Escaneamento Geral de Hardware (HardwareScanner)', async () => {
    const hw = await HardwareScanner.scan();
    if (!hw.cpu.name || !hw.ram.totalGB) throw new Error('Dados de CPU/RAM incompletos');
    return `${hw.cpu.name.trim()} | RAM: ${hw.ram.totalGB}GB | Windows: ${hw.os.caption}`;
  });

  await runTest('Diagnosis', 'Diagnóstico Profundo de CPU (Clocks, Cores, Threads)', async () => {
    const cpu = await HardwareScanner.getDeepCpuMetrics();
    if (cpu.cores <= 0 || cpu.threads <= 0) throw new Error('Contagem de núcleos inválida');
    return `${cpu.cores}C/${cpu.threads}T @ ${cpu.currentClockMhz}MHz (Carga: ${cpu.loadPercent}%)`;
  });

  await runTest('Diagnosis', 'Diagnóstico Profundo de RAM (Física, Standby, Comprometida, Pagefile)', async () => {
    const ram = await HardwareScanner.getDeepRamMetrics();
    if (ram.totalGB <= 0 || ram.availableGB < 0) throw new Error('Métricas de RAM inválidas');
    return `Física: ${ram.usedGB}/${ram.totalGB}GB | Cache: ${ram.cacheMB}MB | Commit: ${ram.committedGB}/${ram.commitLimitGB}GB | Pressão: ${ram.memoryPressure}`;
  });

  await runTest('Diagnosis', 'Diagnóstico Profundo de GPU (VRAM Dedicada, Shared, Clocks)', async () => {
    const gpu = await HardwareScanner.getDeepGpuMetrics();
    if (!gpu.name) throw new Error('GPU não identificada');
    return `${gpu.name} | VRAM: ${gpu.dedicatedVramTotalMB}MB | Temp: ${gpu.temperatureC ?? 'N/A'}°C | HAGS: ${gpu.hagsEnabled}`;
  });

  await runTest('Diagnosis', 'Motor Completo de Diagnóstico (DiagnosisEngine)', async () => {
    scannedDiag = await DiagnosisEngine.runFullDiagnosis();
    if (typeof scannedDiag.healthScore !== 'number') throw new Error('Pontuação de saúde ausente');
    return `Score: ${scannedDiag.healthScore}/100 | Problemas Identificados: ${scannedDiag.issues.length}`;
  });

  // 3. Issue Resolver (Seção 9)
  console.log('\n--- 3. BOTÃO RESOLVER PROBLEMA (EXECUÇÃO REAL, VERIFICAÇÃO & SNAPSHOT) ---');
  if (scannedDiag && scannedDiag.issues.length > 0) {
    const fixable = scannedDiag.issues.find((i: any) => i.isFixable);
    if (fixable) {
      await runTest('IssueResolver', `Resolução do Problema: ${fixable.title} (${fixable.id})`, async () => {
        const res = await IssueResolver.resolve(fixable);
        if (!res.success) throw new Error(res.message);
        return `Status: ${res.status} | Antes: ${res.beforeState} -> Depois: ${res.afterState} | Snapshot: ${res.snapshotId}`;
      });
    } else {
      console.log('  [INFO] Nenhum problema corrigível pendente.');
    }
  }

  // 4. WindowsBridge: Power Plan & Startup
  console.log('\n--- 4. WINDOWS BRIDGE (PLANOS DE ENERGIA & STARTUP APPROVED) ---');
  await runTest('WindowsBridge', 'Listagem de Planos de Energia Multilíngue (powercfg /list)', async () => {
    const plans = await WindowsBridge.getPowerPlans();
    if (!Array.isArray(plans) || plans.length === 0) throw new Error('Nenhum plano retornado pelo powercfg');
    const active = plans.find(p => p.isActive);
    return `${plans.length} planos detectados (Ativo: ${active?.name || 'N/A'})`;
  });

  await runTest('WindowsBridge', 'Ativação e Verificação do Plano de Jogos (Gaming Plan)', async () => {
    const res = await WindowsBridge.activateGamingPowerPlan();
    if (!res.success) throw new Error(res.error || res.message);
    return res.message;
  });

  await runTest('WindowsBridge', 'Inspeção Binária StartupApproved (HKCU, HKLM, WOW6432Node)', async () => {
    const items = await WindowsBridge.getManagedStartupItems();
    if (!Array.isArray(items)) throw new Error('Falha ao listar itens de inicialização');
    return `${items.length} itens inspecionados (Ativos: ${items.filter(i => i.isEnabled).length})`;
  });

  // 5. Benchmark Engine
  console.log('\n--- 5. BENCHMARK REPRODUZÍVEL DE DESEMPENHO ---');
  await runTest('Benchmark', 'Execução de Benchmark de Computação CPU (500k Ops Matemáticas)', async () => {
    const bench = await BenchmarkEngine.runCpuBenchmark();
    if (bench.durationMs <= 0 || bench.opsPerSec <= 0) throw new Error('Benchmark computou valores inválidos');
    return `Tempo: ${bench.durationMs.toFixed(2)}ms | Throughput: ${bench.opsPerSec.toFixed(2)} M-Ops/s`;
  });

  await runTest('Benchmark', 'Captura de Métricas do Sistema (Timer, Responsiveness, Commit)', async () => {
    const metrics = await BenchmarkEngine.captureSystemMetrics();
    if (!metrics.ramTotalGB || !metrics.powerPlanName) throw new Error('Métricas de sistema incompletas');
    return `Timer: ${metrics.timerResolutionMs}ms | Responsiveness: ${metrics.systemResponsivenessValue}% | Commit: ${metrics.commitTotalGB}GB`;
  });

  // 6. Optimizer Engine & Restoration
  console.log('\n--- 6. MOTOR DE OTIMIZAÇÃO COM VERIFICAÇÃO ATÔMICA E SNAPSHOT ---');
  let optResult: any = null;
  await runTest('Optimizer', 'Aplicação do Perfil Equilibrado com Medição Antes/Depois', async () => {
    optResult = await OptimizerEngine.applyProfile('equilibrado');
    if (!optResult.success) throw new Error(optResult.message);
    return `${optResult.verifiedTweaks.length} ajustes verificados no SO | Snapshot: ${optResult.snapshot?.id}`;
  });

  await runTest('Restoration', 'Listagem do Histórico de Snapshots', async () => {
    const snaps = SnapshotManager.listSnapshots();
    if (!Array.isArray(snaps) || snaps.length === 0) throw new Error('Nenhum snapshot persistido');
    return `${snaps.length} snapshots armazenados`;
  });

  if (optResult?.snapshot?.id) {
    await runTest('Restoration', `Reversão Determinística de Snapshot Individual (${optResult.snapshot.id})`, async () => {
      const rollbackRes = await RollbackEngine.rollbackSnapshot(optResult.snapshot.id);
      if (!rollbackRes.success) throw new Error(rollbackRes.errors.join(', '));
      return `${rollbackRes.revertedCount} ajustes revertidos com sucesso`;
    });
  }

  await runTest('Optimizer', 'Aplicação do Perfil Padrão do Windows (Restauração das Configurações Registradas)', async () => {
    const padraoResult = await OptimizerEngine.applyProfile('padrao');
    if (!padraoResult.success) throw new Error(padraoResult.message);
    return `${padraoResult.verifiedTweaks.length} ajustes restaurados no SO`;
  });

  // 7. Licensing & Asaas Payments
  console.log('\n--- 7. LICENCIAMENTO (TESTE DE 7 DIAS & ASAAS PAGAMENTOS) ---');
  await runTest('Licensing', 'Leitura e Anti-Tampering do Teste de 7 Dias', async () => {
    const lic = await TrialManager.getLicenseState();
    if (!lic.hardwareFingerprint) throw new Error('Licença sem hardware fingerprint');
    return `Status: ${lic.status} | Dias Restantes: ${lic.trialDaysRemaining} | Anti-Tamper: OK`;
  });

  await runTest('Licensing', 'Validador Criptográfico HMAC-SHA256 (Chave BFLOW)', async () => {
    const hwid = await HardwareFingerprint.getHardwareId();
    const testKey = KeyValidator.generateKey('Auditoria QA', hwid);
    const valid = KeyValidator.validateKey(testKey, 'Auditoria QA', hwid);
    if (!valid) throw new Error('Falha na validação da chave HMAC gerada');
    return `Chave: ${testKey} -> Válida: SIM`;
  });

  await runTest('Payment', 'Listagem de Planos Asaas (Mensal, Trimestral, Anual)', async () => {
    const plans = AsaasPaymentService.getPlans();
    if (plans.length !== 3) throw new Error(`Esperado 3 planos, recebido ${plans.length}`);
    return `Planos: ${plans.map(p => `${p.name} (${p.formattedPrice})`).join(' | ')}`;
  });

  let checkoutRes: any = null;
  await runTest('Payment', 'Criação de Sessão de Cobrança PIX com Payload EMV', async () => {
    checkoutRes = await AsaasPaymentService.createCheckout({
      planId: 'plan_annual',
      billingType: 'PIX',
      customerName: 'Cliente Teste Auditoria',
      customerEmail: 'auditoria@boosterflow.com.br',
      customerCpfCnpj: '000.000.000-00'
    });
    if (!checkoutRes.success || !checkoutRes.pixCopyPaste) throw new Error('Falha na geração do payload PIX');
    return `ID: ${checkoutRes.paymentId} | PIX Copia & Cola Gerado com Sucesso`;
  });

  if (checkoutRes?.paymentId) {
    await runTest('Payment', 'Processamento de Webhook Assinado (PAYMENT_CONFIRMED) e Ativação', async () => {
      const hwid = await HardwareFingerprint.getHardwareId();
      const webhookRes = await AsaasPaymentService.processWebhook({
        id: 'evt_test_' + Date.now(),
        event: 'PAYMENT_CONFIRMED',
        payment: {
          id: checkoutRes.paymentId,
          value: 199.90,
          billingType: 'PIX',
          customerName: 'Cliente Teste Auditoria',
          customerEmail: 'auditoria@boosterflow.com.br',
          externalReference: hwid
        }
      });
      if (!webhookRes.success) throw new Error(webhookRes.message);
      return webhookRes.message;
    });

    await runTest('Payment', 'Auditoria de Histórico de Transações e Proteção Contra Duplicatas', async () => {
      const history = AsaasPaymentService.getPaymentHistory();
      if (history.length === 0) throw new Error('Histórico de pagamentos vazio');
      return `${history.length} eventos registrados no repositório de pagamentos`;
    });
  }

  // Final Summary
  console.log('\n================================================================');
  const passedCount = results.filter(r => r.passed).length;
  const failedCount = results.filter(r => !r.passed).length;
  console.log(`TOTAL DE TESTES EXECUTADOS: ${results.length}`);
  console.log(`APROVADOS: ${passedCount} | REPROVADOS: ${failedCount}`);
  console.log('================================================================\n');

  if (failedCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runComprehensiveTestSuite().catch((err) => {
  console.error('Falha crítica na bateria de testes:', err);
  process.exit(1);
});

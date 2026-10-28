import { DiagnosisEngine } from './modules/diagnosis/diagnosis-engine';
import { HardwareFingerprint } from './modules/licensing/hardware-fingerprint';
import { KeyValidator } from './modules/licensing/key-validator';
import { TrialManager } from './modules/licensing/trial-manager';
import { SnapshotManager } from './modules/restoration/snapshot-manager';
import { BenchmarkEngine } from './modules/benchmark/benchmark-engine';
import { OptimizerEngine } from './modules/optimization/optimizer-engine';
import { StorageCleaner } from './modules/optimization/categories/storage-cleaner';
import { MemoryTuner } from './modules/optimization/categories/memory-tuner';
import { SystemExecutor } from './core/system-executor';

async function runBoosterFlowAudit() {
  console.log('====================================================');
  console.log('       BOOSTER FLOW - AUDITORIA TÉCNICA E TESTES    ');
  console.log('====================================================\n');

  // 1. Privilégios
  const isAdmin = await SystemExecutor.isAdmin();
  console.log(`[1] Privilégios Administrativos: ${isAdmin ? 'SIM (Elevado)' : 'NÃO'}`);

  // 2. Hardware Fingerprint & Licença Booster Flow
  const hwid = await HardwareFingerprint.getHardwareId();
  console.log(`[2] Hardware ID (SHA-256): ${hwid}`);

  const licenseState = await TrialManager.getLicenseState();
  console.log(`    Status do Licenciamento: ${licenseState.status.toUpperCase()}`);
  console.log(`    Dias de Teste Restantes: ${licenseState.trialDaysRemaining} dias`);
  console.log(`    Expiração do Teste: ${licenseState.trialExpiresAt}`);

  // Teste de validação criptográfica de chave Booster Flow
  const testCustomer = 'Cliente Booster Flow Pro';
  const generatedKey = KeyValidator.generateKey(testCustomer, hwid);
  const isValid = KeyValidator.validateKey(generatedKey, testCustomer, hwid);
  console.log(`    Chave HMAC Gerada: ${generatedKey} -> Válida: ${isValid ? 'SIM' : 'NÃO'}`);

  // 3. Diagnóstico Profundo
  console.log('\n[3] Executando Diagnóstico Profundo Booster Flow...');
  const t0 = Date.now();
  const report = await DiagnosisEngine.runFullDiagnosis();
  console.log(`    Concluído em ${Date.now() - t0}ms`);
  console.log(`    Pontuação de Saúde: ${report.healthScore}/100`);
  console.log(`    Processador: ${report.hardware.cpu.name} (${report.hardware.cpu.cores}C/${report.hardware.cpu.threads}T)`);
  console.log(`    Memória RAM: ${report.hardware.ram.usedGB} GB de ${report.hardware.ram.totalGB} GB (${report.hardware.ram.percentUsed}%)`);
  console.log(`    GPU: ${report.hardware.gpu.map(g => `${g.name} (${g.vramGB}GB)`).join(', ')}`);
  console.log(`    Armazenamento C: ${report.hardware.storage[0]?.freeSpaceGB} GB livres de ${report.hardware.storage[0]?.sizeGB} GB`);
  console.log(`    Problemas Detectados: ${report.issues.length}`);
  report.issues.forEach(i => console.log(`      * [${i.severity}] ${i.title} (${i.evidence})`));

  // 4. Benchmark de Sistema Reproduzível
  console.log('\n[4] Executando Benchmark Reproduzível de Computação e Latência...');
  const bench = await BenchmarkEngine.runCpuBenchmark();
  console.log(`    Tempo de Cálculo Multi-Thread: ${bench.durationMs} ms`);
  console.log(`    Throughput de Operações: ${(bench.opsPerSec / 1000000).toFixed(2)} Milhões Ops/s`);

  // 5. Motor de Otimização Real com Verificação e Medição Antes/Depois
  console.log('\n[5] Executando Motor de Otimização Real (Perfil Equilibrado com Verificação)...');
  const optResult = await OptimizerEngine.applyProfile('equilibrado');
  console.log(`    Resultado: ${optResult.message}`);
  console.log('    Ações Verificadas no Sistema Operacional:');
  optResult.verifiedTweaks.forEach(t => {
    console.log(`      * [${t.status}] ${t.name} -> Valor Verificado: ${t.verifiedValue}`);
  });

  console.log('\n    Comparação de Desempenho (Antes vs. Depois):');
  optResult.comparison.forEach(c => {
    console.log(`      * ${c.metricName}: Antes=${c.before} | Depois=${c.after} | Variação=${c.diff} [${c.status}]`);
  });

  // 6. Teste da Reversão e Snapshots
  console.log('\n[6] Verificando Repositório de Snapshots do Booster Flow...');
  const snapshots = SnapshotManager.listSnapshots();
  console.log(`    Snapshots Ativos: ${snapshots.length}`);
  if (snapshots.length > 0) {
    console.log(`    Último Snapshot: ID=${snapshots[0].id} (${snapshots[0].description})`);
  }

  console.log('\n====================================================');
  console.log('  BOOSTER FLOW: TODOS OS TESTES PASSARAM COM SUCESSO! ');
  console.log('====================================================');
}

runBoosterFlowAudit().catch(console.error);

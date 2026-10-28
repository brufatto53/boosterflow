import { DiagnosisEngine } from './modules/diagnosis/diagnosis-engine';

async function main() {
  console.log('=== INICIANDO TESTE DO MOTOR DE DIAGNÓSTICO PROFUNDO ===');
  const start = Date.now();
  const report = await DiagnosisEngine.runFullDiagnosis();
  const duration = Date.now() - start;

  console.log(`Diagnóstico concluído em ${duration}ms!`);
  console.log(`Pontuação de Saúde: ${report.healthScore}/100`);
  console.log(`CPU: ${report.hardware.cpu.name} (${report.hardware.cpu.cores}C/${report.hardware.cpu.threads}T)`);
  console.log(`RAM: ${report.hardware.ram.usedGB} GB / ${report.hardware.ram.totalGB} GB (${report.hardware.ram.percentUsed}%)`);
  console.log(`GPU: ${report.hardware.gpu.map(g => `${g.name} (${g.vramGB}GB)`).join(', ')}`);
  console.log(`Armazenamento: ${report.hardware.storage.map(s => `${s.driveLetter} ${s.model} [${s.mediaType}]: ${s.freeSpaceGB}GB livres`).join(', ')}`);
  console.log(`Problemas Detectados: ${report.issues.length}`);
  report.issues.forEach(i => {
    console.log(` [${i.severity}] ${i.title} - Evidência: ${i.evidence}`);
  });
}

main().catch(console.error);

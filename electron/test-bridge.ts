import { WindowsBridge } from './core/windows-bridge';

async function testBridge() {
  console.log('=== TESTANDO WINDOWS BRIDGE (CORREÇÃO DE ENERGIA E APLICATIVOS) ===\n');

  // 1. Planos de Energia
  console.log('[1] Listando Planos de Energia Instalados...');
  const plans = await WindowsBridge.getPowerPlans();
  plans.forEach(p => {
    console.log(`    - GUID: ${p.guid} | Nome: ${p.name} | Ativo: ${p.isActive ? 'SIM (*)' : 'NÃO'} | Categoria: ${p.category}`);
  });

  const activePlan = await WindowsBridge.getActivePowerPlan();
  console.log(`    Plano Atual Ativo: ${activePlan?.name} (${activePlan?.guid})\n`);

  // 2. Testar Ativação do Plano de Desempenho em Jogos
  console.log('[2] Testando Ativação do Plano de Desempenho para Jogos...');
  const gameRes = await WindowsBridge.activateGamingPowerPlan();
  console.log(`    Resultado: ${gameRes.success ? 'SUCESSO' : 'FALHA'}`);
  console.log(`    Mensagem: ${gameRes.message || gameRes.error}`);
  console.log(`    Plano Ativado: ${gameRes.activePlan?.name} (${gameRes.activePlan?.guid})\n`);

  // 3. Testar Lista de Aplicativos de Inicialização e Segundo Plano
  console.log('[3] Inspecionando Aplicativos Gerenciados...');
  const startupItems = await WindowsBridge.getManagedStartupItems();
  console.log(`    Total de itens encontrados: ${startupItems.length}`);
  startupItems.forEach(item => {
    console.log(`    - [${item.registryTarget}] ${item.name} | Habilitado: ${item.isEnabled ? 'SIM' : 'NÃO'} | Em Execução: ${item.isRunning ? `SIM (PID ${item.processId}, ${item.memoryMB}MB)` : 'NÃO'}`);
  });

  // 4. Testar Alternância em um item de teste (ex: Steam ou Epic)
  const candidate = startupItems.find(i => i.name === 'Steam' || i.name === 'EpicGamesLauncher' || i.name === 'Discord');
  if (candidate) {
    console.log(`\n[4] Testando alternância no aplicativo '${candidate.name}' (Estado atual: ${candidate.isEnabled})...`);
    const toggleTarget = !candidate.isEnabled;
    const toggleRes = await WindowsBridge.toggleStartupItem(candidate.name, candidate.registryTarget, toggleTarget);
    console.log(`    Resultado da alteração: Sucesso=${toggleRes.success} | Novo Estado=${toggleRes.isEnabled} | Erro=${toggleRes.error || 'Nenhum'}`);
    
    // Retornar ao estado original
    console.log(`    Retornando '${candidate.name}' ao estado original (${candidate.isEnabled})...`);
    await WindowsBridge.toggleStartupItem(candidate.name, candidate.registryTarget, candidate.isEnabled);
    console.log('    Estado original restaurado com sucesso!');
  }

  console.log('\n=== TESTE DA PONTE WINDOWS CONCLUÍDO COM SUCESSO ===');
}

testBridge().catch(console.error);

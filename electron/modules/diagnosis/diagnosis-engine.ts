import { HardwareScanner } from './hardware-scanner';
import { PerformanceScanner } from './performance-scanner';
import { GamingScanner } from './gaming-scanner';
import { SecurityScanner } from './security-scanner';
import { DiagnosisReport, DiagnosisIssue, Severity } from '../../core/types';

export class DiagnosisEngine {
  public static async runFullDiagnosis(): Promise<DiagnosisReport> {
    const timestamp = new Date().toISOString();

    // Run parallel diagnostics for maximum speed and safety
    const [
      hardware,
      startupApps,
      topProcesses,
      servicesToReview,
      storageHealth,
      gamingFeatures,
      securityStatus
    ] = await Promise.all([
      HardwareScanner.scan(),
      PerformanceScanner.scanStartupApps(),
      PerformanceScanner.scanProcesses(),
      PerformanceScanner.scanServicesToReview(),
      PerformanceScanner.scanTempStorage(),
      GamingScanner.scan(),
      SecurityScanner.scan()
    ]);

    const issues: DiagnosisIssue[] = [];
    const scoreBreakdown: DiagnosisReport['scoreBreakdown'] = [];

    let totalScore = 100;

    // 1. Startup Apps Evaluation
    const enabledStartups = startupApps.filter(a => a.isEnabled);
    const highImpactStartups = enabledStartups.filter(a => a.impactScore === 'ALTO');

    let startupDeduction = 0;
    if (enabledStartups.length > 7) {
      startupDeduction = 12;
      issues.push({
        id: 'STARTUP_OVERLOAD',
        category: 'STARTUP',
        severity: 'HIGH',
        title: 'Muitos aplicativos iniciando com o Windows',
        description: `Foram detectados ${enabledStartups.length} aplicativos configurados para iniciar automaticamente, aumentando o tempo de boot e ocupando memória em segundo plano.`,
        evidence: `${enabledStartups.length} itens ativos (HKCU/HKLM/Startup)`,
        probableCause: 'Aplicativos instalados configuram inicialização automática sem aviso ao usuário.',
        impact: 'Aumento de 5 a 15 segundos no tempo de inicialização e consumo passivo de RAM.',
        recommendedSolution: 'Desabilitar inicialização automática de aplicativos não essenciais via StartupApproved do Windows.',
        recommendedTweakId: 'OPT_STARTUP_DISABLE_SAFE',
        risksAndSideEffects: 'Os aplicativos desativados só abrirão quando você clicar no ícone deles.',
        rebootRequired: false,
        isFixable: true,
        fixStatus: 'PENDENTE',
        reversible: true,
        fixActionType: 'DISABLE_STARTUP'
      });
    } else if (enabledStartups.length >= 4) {
      startupDeduction = 6;
      issues.push({
        id: 'STARTUP_MODERATE',
        category: 'STARTUP',
        severity: 'MEDIUM',
        title: 'Aplicativos secundários na inicialização',
        description: `Existem ${enabledStartups.length} aplicativos iniciando com o sistema. Alguns podem ser postergados para inicialização manual.`,
        evidence: `${enabledStartups.length} itens detectados`,
        probableCause: 'Programas em segundo plano que poderiam ser abertos sob demanda.',
        impact: 'Pequeno impacto na velocidade do boot.',
        recommendedSolution: 'Ajustar chave de inicialização para modo manual.',
        recommendedTweakId: 'OPT_STARTUP_DISABLE_SAFE',
        risksAndSideEffects: 'Nenhum efeito colateral no funcionamento do sistema operacional.',
        rebootRequired: false,
        isFixable: true,
        fixStatus: 'PENDENTE',
        reversible: true,
        fixActionType: 'DISABLE_STARTUP'
      });
    }
    scoreBreakdown.push({
      category: 'Inicialização & Boot',
      score: Math.max(0, 20 - startupDeduction),
      maxScore: 20,
      deductionReason: startupDeduction > 0 ? `${enabledStartups.length} itens de inicialização ativos (-${startupDeduction} pts)` : undefined
    });
    totalScore -= startupDeduction;

    // 2. Services Evaluation
    let serviceDeduction = 0;
    const diagTrack = servicesToReview.find(s => s.serviceName === 'DiagTrack');
    if (diagTrack && diagTrack.currentStatus === 'Running') {
      serviceDeduction += 8;
      issues.push({
        id: 'SERVICE_DIAGTRACK',
        category: 'SERVICES',
        severity: 'MEDIUM',
        title: 'Telemetria e Rastreamento de Diagnóstico Ativos',
        description: 'O serviço DiagTrack (Experiências de Usuário Conectado) está em execução, coletando logs do sistema e consumindo ciclos de CPU e rede.',
        evidence: 'Serviço DiagTrack: Status=Running, Startup=Automatic',
        probableCause: 'Serviço padrão do Windows ativado para telemetria da Microsoft.',
        impact: 'Uso intermitente de CPU e gravação constante em disco.',
        recommendedSolution: 'Desabilitar e parar o serviço DiagTrack com verificação no Windows Service Controller.',
        recommendedTweakId: 'OPT_SERVICE_DIAGTRACK_DISABLE',
        risksAndSideEffects: 'Não afeta atualizações do Windows nem o funcionamento de softwares ou jogos.',
        rebootRequired: false,
        isFixable: true,
        fixStatus: 'PENDENTE',
        reversible: true,
        fixActionType: 'DISABLE_SERVICE',
        fixActionPayload: { serviceName: 'DiagTrack' }
      });
    }

    const sysMain = servicesToReview.find(s => s.serviceName === 'SysMain');
    const isNvmeOrSsd = hardware.storage.some(d => d.mediaType.includes('SSD') || d.mediaType.includes('NVMe'));
    if (sysMain && sysMain.currentStatus === 'Running' && isNvmeOrSsd) {
      serviceDeduction += 4;
      issues.push({
        id: 'SERVICE_SYSMAIN_NVME',
        category: 'SERVICES',
        severity: 'LOW',
        title: 'SysMain em Unidade de Armazenamento Rápido (SSD/NVMe)',
        description: 'O serviço SysMain (SuperFetch) realiza pré-carregamento contínuo em RAM, o que é redundante para unidades NVMe de alto throughput.',
        evidence: `SysMain ativo com unidade ${hardware.storage[0]?.mediaType || 'SSD'} detectada`,
        probableCause: 'O Windows mantém SysMain ativo mesmo em unidades SSD modernas.',
        impact: 'Consumo residual de ciclos de escrita e cache de disco.',
        recommendedSolution: 'Configurar o serviço SysMain para inicialização Manual.',
        recommendedTweakId: 'OPT_SERVICE_SYSMAIN_MANUAL',
        risksAndSideEffects: 'Pode deixar a abertura inicial de programas pesados um pouco mais dependente da velocidade pura do SSD.',
        rebootRequired: false,
        isFixable: true,
        fixStatus: 'PENDENTE',
        reversible: true,
        fixActionType: 'DISABLE_SERVICE',
        fixActionPayload: { serviceName: 'SysMain', targetStartup: 'Manual' }
      });
    }

    scoreBreakdown.push({
      category: 'Serviços & Processos em Segundo Plano',
      score: Math.max(0, 20 - serviceDeduction),
      maxScore: 20,
      deductionReason: serviceDeduction > 0 ? `Serviços desnecessários ativos em segundo plano (-${serviceDeduction} pts)` : undefined
    });
    totalScore -= serviceDeduction;

    // 3. Power Plan Evaluation
    let powerDeduction = 0;
    if (!hardware.power.isHighPerformance) {
      powerDeduction = 7;
      issues.push({
        id: 'POWER_BALANCED_ACTIVE',
        category: 'POWER',
        severity: 'MEDIUM',
        title: 'Plano de Energia Padrão (Frequência Dinâmica Agressiva)',
        description: `O plano de energia atual está definido como "${hardware.power.activePlanName}". Ele permite economia de energia, mas pode atrasar a transição de clocks da CPU em tarefas exigentes e jogos.`,
        evidence: `Plano Ativo: ${hardware.power.activePlanName}`,
        probableCause: 'Configuração padrão do fabricante visando economia de energia.',
        impact: 'Micro-stutters ou ligeiro atraso na resposta de boost da CPU.',
        recommendedSolution: 'Ativar plano de Desempenho em Jogos (Ultimate Performance ou Alto Desempenho) com validação no Windows.',
        recommendedTweakId: 'OPT_POWER_HIGH_PERFORMANCE',
        risksAndSideEffects: 'Leve aumento no consumo de energia em repouso (1 a 4W).',
        rebootRequired: false,
        isFixable: true,
        fixStatus: 'PENDENTE',
        reversible: true,
        fixActionType: 'SWITCH_POWER_PLAN'
      });
    }
    scoreBreakdown.push({
      category: 'Gerenciamento de Energia & Clocks',
      score: Math.max(0, 15 - powerDeduction),
      maxScore: 15,
      deductionReason: powerDeduction > 0 ? `Plano não otimizado para latência (-${powerDeduction} pts)` : undefined
    });
    totalScore -= powerDeduction;

    // 4. Storage & Temp Files Evaluation
    let storageDeduction = 0;
    const cDrive = hardware.storage.find(d => d.driveLetter.toUpperCase().includes('C:'));
    if (cDrive && cDrive.freeSpaceGB < 25) {
      storageDeduction += 10;
      issues.push({
        id: 'STORAGE_LOW_SPACE',
        category: 'STORAGE',
        severity: 'CRITICAL',
        title: 'Espaço Crítico na Unidade C: do Windows',
        description: `A unidade de sistema possui apenas ${cDrive.freeSpaceGB} GB livres. O Windows necessita de pelo menos 25 GB para arquivos de paginação e atualizações estáveis.`,
        evidence: `Espaço Livre em C: = ${cDrive.freeSpaceGB} GB`,
        probableCause: 'Arquivos temporários acumulados, downloads ou pouca capacidade na partição C:.',
        impact: 'Queda drástica de desempenho, falhas de memória virtual e travamentos de sistema.',
        recommendedSolution: 'Executar limpeza de arquivos temporários do usuário e caches do sistema.',
        recommendedTweakId: 'OPT_CLEAN_TEMP_FILES',
        risksAndSideEffects: 'A limpeza remove apenas caches descartáveis.',
        rebootRequired: false,
        isFixable: true,
        fixStatus: 'PENDENTE',
        reversible: false,
        fixActionType: 'CLEAN_TEMP'
      });
    }

    if (storageHealth.totalTempMB > 3000) {
      storageDeduction += 5;
      issues.push({
        id: 'STORAGE_TEMP_OVERLOAD',
        category: 'STORAGE',
        severity: 'MEDIUM',
        title: 'Volume Elevado de Arquivos Temporários Descartáveis',
        description: `Foram identificados ${(storageHealth.totalTempMB / 1024).toFixed(1)} GB de caches antigos de atualização, logs e arquivos temporários do usuário.`,
        evidence: `Total de arquivos temporários: ${storageHealth.totalTempMB} MB`,
        probableCause: 'Acúmulo de instaladores residuais, caches de navegadores e logs de atualização.',
        impact: 'Desperdício de espaço e fragmentação do índice de arquivos.',
        recommendedSolution: 'Limpar caches temporários descartáveis de forma segura.',
        recommendedTweakId: 'OPT_CLEAN_TEMP_FILES',
        risksAndSideEffects: 'Nenhum. Arquivos em uso não serão apagados.',
        rebootRequired: false,
        isFixable: true,
        fixStatus: 'PENDENTE',
        reversible: false,
        fixActionType: 'CLEAN_TEMP'
      });
    }
    scoreBreakdown.push({
      category: 'Armazenamento & Integridade de Disco',
      score: Math.max(0, 15 - storageDeduction),
      maxScore: 15,
      deductionReason: storageDeduction > 0 ? `Arquivos temporários acumulados ou pouco espaço livre (-${storageDeduction} pts)` : undefined
    });
    totalScore -= storageDeduction;

    // 5. Gaming & Low-Latency Evaluation
    let gamingDeduction = 0;
    if (gamingFeatures.gameDvrBackgroundRecording) {
      gamingDeduction += 6;
      issues.push({
        id: 'GAMING_DVR_ACTIVE',
        category: 'GAMING',
        severity: 'HIGH',
        title: 'Gravação em Segundo Plano do GameDVR Ativa',
        description: 'O recurso GameDVR do Windows captura continuamente vídeo em segundo plano enquanto você joga, gerando overhead constante no codificador de vídeo da GPU e no disco.',
        evidence: 'Registro GameDVR_Enabled = 1',
        probableCause: 'Configuração do aplicativo Xbox/Windows habilitada por padrão.',
        impact: 'Oscilação de frametime e queda de estabilidade em jogos competitivos.',
        recommendedSolution: 'Desabilitar gravação em segundo plano nas chaves de registro do GameConfigStore.',
        recommendedTweakId: 'OPT_GAMING_DVR_DISABLE',
        risksAndSideEffects: 'Desativa o atalho nativo Win+Alt+G para clipar os últimos 30 segundos.',
        rebootRequired: false,
        isFixable: true,
        fixStatus: 'PENDENTE',
        reversible: true,
        fixActionType: 'DISABLE_GAME_DVR'
      });
    }

    if (!gamingFeatures.networkThrottlingDisabled) {
      gamingDeduction += 5;
      issues.push({
        id: 'GAMING_NET_THROTTLING',
        category: 'NETWORK',
        severity: 'MEDIUM',
        title: 'Limitação de Rede Multimídia do Windows Ativa',
        description: 'Por padrão, o Windows reserva até 20% da largura de banda e processamento de pacotes TCP/UDP quando um fluxo de áudio ou vídeo está aberto.',
        evidence: 'Registro NetworkThrottlingIndex != -1 (Padrão do Windows)',
        probableCause: 'Agendador de rede multimídia padrão do Windows (MMCSS).',
        impact: 'Pode introduzir micro-variações no processamento de pacotes UDP de rede em jogos e chamadas de voz.',
        recommendedSolution: 'Definir NetworkThrottlingIndex como desativado (0xFFFFFFFF) no registro.',
        recommendedTweakId: 'OPT_NETWORK_THROTTLING_DISABLE',
        risksAndSideEffects: 'Recomendado para jogos e streaming. Totalmente seguro.',
        rebootRequired: false,
        isFixable: true,
        fixStatus: 'PENDENTE',
        reversible: true,
        fixActionType: 'OPTIMIZE_NETWORK'
      });
    }

    if (gamingFeatures.systemResponsivenessValue > 0) {
      gamingDeduction += 4;
      issues.push({
        id: 'GAMING_SYS_RESPONSIVENESS',
        category: 'GAMING',
        severity: 'LOW',
        title: 'Reserva de CPU para Tarefas em Segundo Plano (SystemResponsiveness)',
        description: `O agendador multimídia do Windows reserva ${gamingFeatures.systemResponsivenessValue}% da CPU para serviços em segundo plano durante a execução de processos de mídia e jogos.`,
        evidence: `SystemResponsiveness = ${gamingFeatures.systemResponsivenessValue}%`,
        probableCause: 'Valor padrão de 20% no registro MMCSS.',
        impact: 'A priorização de ciclos pode não ser 100% dedicada ao jogo em primeiro plano.',
        recommendedSolution: 'Definir SystemResponsiveness como 0% para prioridade total ao processo ativo.',
        recommendedTweakId: 'OPT_SYSTEM_RESPONSIVENESS_ZERO',
        risksAndSideEffects: 'Tarefas de segundo plano como indexação terão prioridade ligeiramente menor enquanto joga.',
        rebootRequired: false,
        isFixable: true,
        fixStatus: 'PENDENTE',
        reversible: true,
        fixActionType: 'ZERO_RESPONSIVENESS'
      });
    }

    scoreBreakdown.push({
      category: 'Latência do Agendador & Perfil de Jogos',
      score: Math.max(0, 15 - gamingDeduction),
      maxScore: 15,
      deductionReason: gamingDeduction > 0 ? `Configurações de agendador e gravação em segundo plano (-${gamingDeduction} pts)` : undefined
    });
    totalScore -= gamingDeduction;

    // 6. Memory & Security Integrity
    let memDeduction = 0;
    if (hardware.ram.percentUsed > 80) {
      memDeduction += 8;
      issues.push({
        id: 'MEMORY_HIGH_PRESSURE',
        category: 'MEMORY',
        severity: 'HIGH',
        title: 'Pressão Elevada de Memória RAM',
        description: `A utilização atual da memória física está em ${hardware.ram.percentUsed}% (${hardware.ram.usedGB} GB de ${hardware.ram.totalGB} GB).`,
        evidence: `Uso de RAM: ${hardware.ram.percentUsed}%`,
        probableCause: 'Múltiplos aplicativos pesados ou navegadores com muitas abas abertas.',
        impact: 'Risco de paginação em disco (swap), reduzindo a velocidade geral de resposta.',
        recommendedSolution: 'Liberar memória de trabalho de processos ociosos (Working Set Trim).',
        recommendedTweakId: 'OPT_MEMORY_CLEAR_STANDBY',
        risksAndSideEffects: 'Fechamento de abas pesadas do navegador ou processos secundários.',
        rebootRequired: false,
        isFixable: true,
        fixStatus: 'PENDENTE',
        reversible: true,
        fixActionType: 'TRIM_MEMORY'
      });
    }
    scoreBreakdown.push({
      category: 'Uso de Memória RAM & Segurança',
      score: Math.max(0, 15 - memDeduction),
      maxScore: 15,
      deductionReason: memDeduction > 0 ? `Pressão elevada de memória RAM (-${memDeduction} pts)` : undefined
    });
    totalScore -= memDeduction;

    const finalScore = Math.max(10, Math.min(100, Math.round(totalScore)));

    return {
      timestamp,
      healthScore: finalScore,
      scoreBreakdown,
      hardware,
      issues,
      startupApps,
      topProcesses,
      servicesToReview,
      gamingFeatures,
      storageHealth,
      securityStatus
    };
  }
}

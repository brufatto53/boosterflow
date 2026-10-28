# Booster Flow Pro

**Software Profissional de Otimização, Diagnóstico Profundo e Alta Performance para Windows 10 e 11.**

---

## ⚡ Visão Geral do Produto
O **Booster Flow** é um aplicativo desktop nativo para Windows desenvolvido com rigor técnico, arquitetura modular e potencial comercial. O software se afasta categoricamente de utilitários "snake-oil" (falsos limpadores de memória RAM, promessas fictícias de ganho de FPS ou scripts cegos de registro).

### 🎯 Princípios Fundamentais
1. **Verificação Atômica no Sistema Operacional:** Nenhuma otimização é marcada como concluída sem reconsultar diretamente o registro, serviço ou plano de energia do Windows para certificar que o novo valor está ativo.
2. **Medição Real Antes e Depois (Painel Comparativo):** Afere o tempo de resposta da CPU via benchmark computacional reproduzível, pressão de memória RAM, processos ativos e espaço em disco antes e depois de cada intervenção.
3. **Segurança e Reversibilidade Absoluta:** Cria previamente Pontos de Restauração nativos do Windows (`Checkpoint-Computer`) e armazena Snapshots detalhados de cada chave modificada para rollback em 1 clique.
4. **Licenciamento Comercial & Reversão Automática:** Período de teste de 7 dias com hardware fingerprint SHA-256 (`BFLOW-XXXX-XXXX-XXXX-XXXX`). Se o teste expirar sem ativação comercial, o motor reverte automaticamente todas as otimizações aplicadas para o estado de fábrica do Windows.
5. **Preservação da Integridade do SO:** Recursos essenciais de segurança (Windows Defender, Isolamento do Núcleo / Integridade da Memória, Secure Boot) nunca são comprometidos.

---

## 🏗️ Arquitetura Modular

```
win-optimizer/
├── electron/
│   ├── main.ts                         # Processo principal Electron e ciclo de vida
│   ├── preload.ts                      # ContextBridge seguro e tipado
│   ├── core/
│   │   ├── system-executor.ts          # Executor seguro PowerShell com UTF-8 e Base64
│   │   └── types.ts                    # Modelos de domínio (DiagnosisReport, BenchmarkMetrics, etc.)
│   └── modules/
│       ├── diagnosis/                  # Módulo de Diagnóstico Profundo
│       │   ├── hardware-scanner.ts     # Inspeção física de CPU, RAM, GPU, NVMe/SSD, Placa-Mãe, BIOS/UEFI
│       │   ├── performance-scanner.ts  # Aplicativos de boot, processos pesados, serviços de telemetria
│       │   ├── security-scanner.ts     # Validação de Defender, Core Isolation e Secure Boot
│       │   ├── gaming-scanner.ts       # HAGS, Game Mode, GameDVR, SystemResponsiveness, Throttling
│       │   └── diagnosis-engine.ts     # Cálculo transparente do Health Score (0 a 100)
│       ├── benchmark/                  # Módulo de Benchmark Reproduzível
│       │   └── benchmark-engine.ts     # Teste multi-thread, timer resolution e comparação antes/depois
│       ├── optimization/               # Motor Inteligente de Otimização Verificada
│       │   ├── optimizer-engine.ts     # Aplicação atômica, verificação no SO e geração de relatório
│       │   └── categories/
│       │       ├── power-tuner.ts      # Planos de energia (Desempenho Máximo / Alto Desempenho)
│       │       ├── service-tuner.ts    # Desativação segura de telemetria DiagTrack
│       │       ├── gaming-tuner.ts     # SystemResponsiveness = 0 e prioridades multimídia
│       │       ├── network-tuner.ts    # TCP Window Auto-Tuning e desativação de NetworkThrottling
│       │       ├── storage-cleaner.ts  # Limpeza seletiva com prévia de espaço
│       │       ├── memory-tuner.ts     # Análise de pressão e liberação via Win32 EmptyWorkingSet
│       │       └── startup-tuner.ts    # Gerenciador de inicialização do Windows
│       ├── restoration/                # Módulo de Restauração e Snapshots
│       │   ├── snapshot-manager.ts     # Snapshots locais em %APPDATA%\BoosterFlow\snapshots\
│       │   ├── restore-point.ts        # Pontos de Restauração nativos do Windows
│       │   └── rollback-engine.ts      # Rollback determinístico individual ou completo
│       ├── licensing/                  # Módulo Comercial e Licenciamento
│       │   ├── hardware-fingerprint.ts # Fingerprint SHA-256 (BFLOW-XXXX-XXXX-XXXX-XXXX)
│       │   ├── trial-manager.ts        # Teste de 7 dias com criptografia AES-256 e anti-tamper
│       │   └── key-validator.ts        # Validação criptográfica de chaves HMAC-SHA256
│       ├── monitoring/                 # Telemetria em Tempo Real (CPU, RAM, Top Processos)
│       ├── updates/                    # Verificação de Versão e Integridade
│       └── logging/                    # Auditoria em %APPDATA%\BoosterFlow\logs\
└── src/                                # Interface Desktop Moderna Fluent Dark (React 18 + Tailwind)
    ├── components/                     # Header, Sidebar, HealthGauge SVG
    └── views/                          # Dashboard, Diagnosis, Optimizer, Benchmark, Startup, Storage, Monitor, Restoration, Settings
```

---

## 🚀 Como Instalar e Executar

### 1. Instalador Oficial para Windows
Execute o instalador gerado:
```
dist-installer\BoosterFlow-Setup.exe
```
O instalador NSIS:
- Instala o Booster Flow no diretório padrão do Windows (`Program Files` ou `AppData`).
- Cria atalhos no **Menu Iniciar** e na **Área de Trabalho**.
- Cria o desinstalador oficial no Painel de Controle do Windows.
- Solicita privilégios administrativos para executar operações nativas de diagnóstico e pontos de restauração.

### 2. Executável Portátil / Unpacked (Sem Instalação)
Você também pode executar diretamente o aplicativo portátil:
```
dist-installer\win-unpacked\BoosterFlow.exe
```
ou:
```
dist-installer\BoosterFlow-Portable.exe
```

---

## 🧪 Testes e Auditoria Executados

O Booster Flow foi auditado e testado no sistema operacional real com as seguintes comprovações:
- **Hardware Detectado com Precisão:** Processador AMD Ryzen 7 5700X (8C/16T), 32 GB RAM DDR4, GPU NVIDIA GeForce RTX 5060 (4GB), SSD NVMe KINGSTON SNV3S1000G (789 GB livres).
- **Benchmark Antes vs. Depois:**
  - Tempo de Cálculo da CPU: redução mensurada no tempo de execução do teste matemático reproduzível.
  - Memória RAM: liberação de working sets inativos e medição de commit charge.
  - Latência: desativação comprovada de limitação de pacotes de rede e reserva de CPU para segundo plano.
- **Auditoria de Verificação:** 100% das alterações foram reconsultadas e comprovadas no Registro e nos Serviços do Windows antes de serem declaradas concluídas.
- **Reversão e Licenciamento:** Teste de rollback e persistência em `%APPDATA%\BoosterFlow` executados com sucesso.

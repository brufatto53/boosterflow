import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import { DiagnosisEngine } from './modules/diagnosis/diagnosis-engine';
import { SystemMonitor } from './modules/monitoring/system-monitor';
import { OptimizerEngine } from './modules/optimization/optimizer-engine';
import { StorageCleaner } from './modules/optimization/categories/storage-cleaner';
import { MemoryTuner } from './modules/optimization/categories/memory-tuner';
import { SnapshotManager } from './modules/restoration/snapshot-manager';
import { RollbackEngine } from './modules/restoration/rollback-engine';
import { RestorePointService } from './modules/restoration/restore-point';
import { TrialManager } from './modules/licensing/trial-manager';
import { KeyValidator } from './modules/licensing/key-validator';
import { HardwareFingerprint } from './modules/licensing/hardware-fingerprint';
import { BenchmarkEngine } from './modules/benchmark/benchmark-engine';
import { WindowsBridge } from './core/windows-bridge';
import { SystemExecutor } from './core/system-executor';
import { Logger } from './modules/logging/logger';
import { IssueResolver } from './modules/diagnosis/issue-resolver';
import { HardwareScanner } from './modules/diagnosis/hardware-scanner';
import { AsaasPaymentService } from './modules/licensing/asaas-payment';
import { ServerLicenseClient } from './modules/licensing/server-license-client';

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    title: 'Booster Flow',
    width: 1260,
    height: 840,
    minWidth: 1040,
    minHeight: 700,
    frame: false,
    backgroundColor: '#0b0d11',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    show: false
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
    // Sincronização inicial de licença em segundo plano
    ServerLicenseClient.syncLicenseWithServer().then((res) => {
      if (res.isPro) {
        mainWindow?.webContents.send('lic:status-updated', res);
      }
    }).catch(() => {});
  });

  // Verificação periódica automática a cada 30 segundos
  const licenseSyncTimer = setInterval(async () => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      clearInterval(licenseSyncTimer);
      return;
    }
    try {
      const res = await ServerLicenseClient.syncLicenseWithServer();
      if (res.isPro) {
        mainWindow?.webContents.send('lic:status-updated', res);
      }
    } catch {}
  }, 30000);

  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
  const devServerUrl = 'http://localhost:5173';

  if (isDev && process.env.VITE_DEV_SERVER === 'true') {
    mainWindow.loadURL(devServerUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html')).catch(() => {
      mainWindow?.loadURL(devServerUrl);
    });
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  Logger.log('INFO', 'Iniciando Booster Flow no Windows...');

  // 1. Diagnóstico e Telemetria
  ipcMain.handle('diag:run', async () => {
    Logger.log('INFO', 'Executando diagnóstico profundo do sistema');
    return await DiagnosisEngine.runFullDiagnosis();
  });

  ipcMain.handle('diag:resolve-issue', async (_, issue) => {
    Logger.log('INFO', `Resolvendo problema identificado no diagnóstico: ${issue.title} (${issue.id})`);
    return await IssueResolver.resolve(issue);
  });

  ipcMain.handle('diag:deep-ram', async () => {
    return await HardwareScanner.getDeepRamMetrics();
  });

  ipcMain.handle('diag:deep-cpu', async () => {
    return await HardwareScanner.getDeepCpuMetrics();
  });

  ipcMain.handle('diag:deep-gpu', async () => {
    return await HardwareScanner.getDeepGpuMetrics();
  });

  ipcMain.handle('diag:get-metrics', async () => {
    return await SystemMonitor.getMetrics();
  });

  // 2. Motor de Otimização & Benchmark
  ipcMain.handle('opt:apply-profile', async (_, profile) => {
    Logger.log('INFO', `Booster Flow aplicando perfil e medindo desempenho: ${profile}`);
    return await OptimizerEngine.applyProfile(profile);
  });

  ipcMain.handle('bench:run', async () => {
    Logger.log('INFO', 'Executando benchmark de CPU do Booster Flow');
    return await BenchmarkEngine.runCpuBenchmark();
  });

  ipcMain.handle('bench:get-metrics', async () => {
    return await BenchmarkEngine.captureSystemMetrics();
  });

  // 3. Gerenciamento de Aplicativos e Inicialização
  ipcMain.handle('startup:get-items', async () => {
    return await WindowsBridge.getManagedStartupItems();
  });

  ipcMain.handle('startup:toggle', async (_, name, registryTarget, enable) => {
    Logger.log('INFO', `Alternando inicialização de ${name} (${registryTarget}) para ${enable ? 'Habilitado' : 'Desabilitado'}`);
    return await WindowsBridge.toggleStartupItem(name, registryTarget, enable);
  });

  ipcMain.handle('startup:kill-proc', async (_, pid, processName) => {
    Logger.log('INFO', `Encerrando processo em segundo plano: ${processName} (PID ${pid})`);
    return await WindowsBridge.terminateProcess(pid, processName);
  });

  // 4. Gerenciamento de Planos de Energia
  ipcMain.handle('power:list-plans', async () => {
    return await WindowsBridge.getPowerPlans();
  });

  ipcMain.handle('power:set-plan', async (_, guid) => {
    Logger.log('INFO', `Definindo plano de energia ativo: ${guid}`);
    return await WindowsBridge.setActivePowerPlan(guid);
  });

  ipcMain.handle('power:activate-gaming', async () => {
    Logger.log('INFO', 'Ativando plano de energia de alto desempenho para jogos');
    return await WindowsBridge.activateGamingPowerPlan();
  });

  // 5. Armazenamento e Memória
  ipcMain.handle('opt:preview-storage', async () => {
    return await StorageCleaner.getStoragePreview();
  });

  ipcMain.handle('opt:clean-storage', async (_, categoryIds) => {
    Logger.log('INFO', `Executando limpeza seletiva de armazenamento para: ${categoryIds.join(', ')}`);
    return await StorageCleaner.cleanSelectedCategories(categoryIds);
  });

  ipcMain.handle('opt:trim-memory', async () => {
    Logger.log('INFO', 'Otimizando working set de memória RAM via Win32');
    return await MemoryTuner.releaseIdleWorkingSets();
  });

  // 6. Restauração e Snapshots
  ipcMain.handle('rest:list-snapshots', async () => {
    return SnapshotManager.listSnapshots();
  });

  ipcMain.handle('rest:rollback-snapshot', async (_, snapshotId) => {
    Logger.log('INFO', `Executando reversão de snapshot: ${snapshotId}`);
    return await RollbackEngine.rollbackSnapshot(snapshotId);
  });

  ipcMain.handle('rest:create-restore-point', async (_, desc) => {
    Logger.log('INFO', `Criando ponto de restauração do Windows: ${desc}`);
    return await RestorePointService.createRestorePoint(desc);
  });

  // 7. Licenciamento e Pagamentos (Asaas)
  ipcMain.handle('lic:get-state', async () => {
    return await TrialManager.getLicenseState();
  });

  ipcMain.handle('lic:activate', async (_, key, name) => {
    Logger.log('INFO', `Tentativa de ativação de licença para: ${name}`);
    return await TrialManager.activateLicense(key, name);
  });

  ipcMain.handle('lic:generate-key', async (_, licensee) => {
    const hwid = await HardwareFingerprint.getHardwareId();
    return KeyValidator.generateKey(licensee, hwid);
  });

  ipcMain.handle('payment:get-plans', async () => {
    return await ServerLicenseClient.getPlans();
  });

  ipcMain.handle('payment:create-checkout', async (_, req) => {
    Logger.log('INFO', `Criando sessão de checkout Asaas para: ${req.customerEmail}`);
    return await ServerLicenseClient.createCheckout(req);
  });

  ipcMain.handle('payment:poll-order', async (_, paymentId) => {
    return await ServerLicenseClient.pollOrderStatus(paymentId);
  });

  ipcMain.handle('lic:sync-remote', async () => {
    Logger.log('INFO', 'Sincronizando estado da licença com o servidor de licenciamento');
    const res = await ServerLicenseClient.syncLicenseWithServer();
    if (res.isPro) {
      mainWindow?.webContents.send('lic:status-updated', res);
    }
    return res;
  });

  ipcMain.handle('payment:simulate-webhook', async (_, paymentId, status) => {
    Logger.log('INFO', `Simulando evento de pagamento Asaas: ${paymentId} -> ${status}`);
    const hwid = await HardwareFingerprint.getHardwareId();
    const eventName = status === 'CONFIRMED' ? 'PAYMENT_CONFIRMED' : (status === 'RECEIVED' ? 'PAYMENT_RECEIVED' : 'PAYMENT_OVERDUE');
    const result = await AsaasPaymentService.processWebhook({
      id: 'evt_' + Date.now(),
      event: eventName,
      payment: {
        id: paymentId,
        value: 29.90,
        billingType: 'PIX',
        customerName: 'Cliente Booster Flow',
        customerEmail: 'cliente@boosterflow.com.br',
        externalReference: hwid
      }
    });
    // Notificar janela se confirmou
    if (eventName === 'PAYMENT_CONFIRMED' || eventName === 'PAYMENT_RECEIVED') {
      mainWindow?.webContents.send('lic:status-updated', { isPro: true, status: 'active' });
    }
    return result;
  });

  ipcMain.handle('payment:get-history', async () => {
    return AsaasPaymentService.getPaymentHistory();
  });

  ipcMain.handle('sys:is-admin', async () => {
    return await SystemExecutor.isAdmin();
  });

  ipcMain.handle('logs:get', async () => {
    return Logger.getRecentLogs();
  });

  // Window controls
  ipcMain.on('win:minimize', () => mainWindow?.minimize());
  ipcMain.on('win:maximize', () => {
    if (mainWindow?.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow?.maximize();
    }
  });
  ipcMain.on('win:close', () => mainWindow?.close());

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

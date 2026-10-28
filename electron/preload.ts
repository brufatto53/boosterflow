import { contextBridge, ipcRenderer } from 'electron';

export interface BoosterFlowAPI {
  // Diagnosis & Deep Hardware
  runDiagnosis: () => Promise<any>;
  resolveIssue: (issue: any) => Promise<any>;
  getDeepRamMetrics: () => Promise<any>;
  getDeepCpuMetrics: () => Promise<any>;
  getDeepGpuMetrics: () => Promise<any>;
  getRealtimeMetrics: () => Promise<any>;
  
  // Optimization & Verification
  applyProfile: (profile: string) => Promise<any>;
  previewStorage: () => Promise<any>;
  cleanStorage: (categoryIds: string[]) => Promise<any>;
  trimMemory: () => Promise<any>;

  // Startup & Background Apps Management (Enhanced)
  getStartupItems: () => Promise<any>;
  toggleStartup: (name: string, enable: boolean, registryTarget?: string) => Promise<any>;
  terminateProcess: (pid: number, processName: string) => Promise<any>;

  // Power Plan Management (Enhanced)
  getPowerPlans: () => Promise<any>;
  setActivePowerPlan: (guid: string) => Promise<any>;
  activateGamingPowerPlan: () => Promise<any>;

  // Benchmark
  runBenchmark: () => Promise<any>;
  getBenchmarkMetrics: () => Promise<any>;

  // Restoration
  listSnapshots: () => Promise<any>;
  rollbackSnapshot: (snapshotId: string) => Promise<any>;
  createRestorePoint: (desc: string) => Promise<any>;

  // Licensing & Payments
  getLicenseState: () => Promise<any>;
  activateLicense: (key: string, name: string) => Promise<any>;
  generateDevKey: (licensee: string) => Promise<string>;
  getSubscriptionPlans: () => Promise<any>;
  createCheckout: (req: any) => Promise<any>;
  pollOrderStatus: (paymentId: string) => Promise<any>;
  syncRemoteLicense: () => Promise<any>;
  simulatePaymentWebhook: (paymentId: string, status: string) => Promise<any>;
  getPaymentHistory: () => Promise<any>;
  onLicenseStatusUpdated?: (callback: (state: any) => void) => void;

  // System & Logs
  isAdmin: () => Promise<boolean>;
  getLogs: () => Promise<string[]>;
  minimizeWindow: () => void;
  maximizeWindow: () => void;
  closeWindow: () => void;
}

const api: BoosterFlowAPI = {
  runDiagnosis: () => ipcRenderer.invoke('diag:run'),
  resolveIssue: (issue) => ipcRenderer.invoke('diag:resolve-issue', issue),
  getDeepRamMetrics: () => ipcRenderer.invoke('diag:deep-ram'),
  getDeepCpuMetrics: () => ipcRenderer.invoke('diag:deep-cpu'),
  getDeepGpuMetrics: () => ipcRenderer.invoke('diag:deep-gpu'),
  getRealtimeMetrics: () => ipcRenderer.invoke('diag:get-metrics'),
  applyProfile: (profile) => ipcRenderer.invoke('opt:apply-profile', profile),
  previewStorage: () => ipcRenderer.invoke('opt:preview-storage'),
  cleanStorage: (categoryIds) => ipcRenderer.invoke('opt:clean-storage', categoryIds),
  trimMemory: () => ipcRenderer.invoke('opt:trim-memory'),
  getStartupItems: () => ipcRenderer.invoke('startup:get-items'),
  toggleStartup: (name, enable, registryTarget = 'HKCU_RUN') => ipcRenderer.invoke('startup:toggle', name, registryTarget, enable),
  terminateProcess: (pid, processName) => ipcRenderer.invoke('startup:kill-proc', pid, processName),
  getPowerPlans: () => ipcRenderer.invoke('power:list-plans'),
  setActivePowerPlan: (guid) => ipcRenderer.invoke('power:set-plan', guid),
  activateGamingPowerPlan: () => ipcRenderer.invoke('power:activate-gaming'),
  runBenchmark: () => ipcRenderer.invoke('bench:run'),
  getBenchmarkMetrics: () => ipcRenderer.invoke('bench:get-metrics'),
  listSnapshots: () => ipcRenderer.invoke('rest:list-snapshots'),
  rollbackSnapshot: (snapshotId) => ipcRenderer.invoke('rest:rollback-snapshot', snapshotId),
  createRestorePoint: (desc) => ipcRenderer.invoke('rest:create-restore-point', desc),
  getLicenseState: () => ipcRenderer.invoke('lic:get-state'),
  activateLicense: (key, name) => ipcRenderer.invoke('lic:activate', key, name),
  generateDevKey: (licensee) => ipcRenderer.invoke('lic:generate-key', licensee),
  getSubscriptionPlans: () => ipcRenderer.invoke('payment:get-plans'),
  createCheckout: (req) => ipcRenderer.invoke('payment:create-checkout', req),
  pollOrderStatus: (paymentId: string) => ipcRenderer.invoke('payment:poll-order', paymentId),
  syncRemoteLicense: () => ipcRenderer.invoke('lic:sync-remote'),
  simulatePaymentWebhook: (paymentId, status) => ipcRenderer.invoke('payment:simulate-webhook', paymentId, status),
  getPaymentHistory: () => ipcRenderer.invoke('payment:get-history'),
  onLicenseStatusUpdated: (callback) => {
    ipcRenderer.on('lic:status-updated', (_, state) => callback(state));
  },
  isAdmin: () => ipcRenderer.invoke('sys:is-admin'),
  getLogs: () => ipcRenderer.invoke('logs:get'),
  minimizeWindow: () => ipcRenderer.send('win:minimize'),
  maximizeWindow: () => ipcRenderer.send('win:maximize'),
  closeWindow: () => ipcRenderer.send('win:close')
};

contextBridge.exposeInMainWorld('boosterflow', api);
contextBridge.exposeInMainWorld('winpulse', api);

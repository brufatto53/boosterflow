export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';

export interface HardwareInfo {
  cpu: {
    name: string;
    cores: number;
    threads: number;
    maxClockSpeedMhz: number;
    architecture: string;
  };
  ram: {
    totalBytes: number;
    totalGB: number;
    usedBytes: number;
    usedGB: number;
    freeGB: number;
    percentUsed: number;
    speedMhz?: number;
    slotsUsed?: number;
    type?: string;
  };
  gpu: {
    name: string;
    driverVersion: string;
    vramMB: number;
    vramGB: number;
    isDiscrete: boolean;
  }[];
  motherboard: {
    manufacturer: string;
    product: string;
    serial?: string;
  };
  bios: {
    version: string;
    releaseDate: string;
    isUefi: boolean;
    secureBootEnabled: boolean;
  };
  storage: {
    model: string;
    mediaType: string;
    sizeGB: number;
    freeSpaceGB: number;
    driveLetter: string;
    healthStatus: string;
  }[];
  os: {
    caption: string;
    version: string;
    buildNumber: string;
    architecture: string;
    installDate: string;
  };
  power: {
    activePlanName: string;
    activePlanGuid: string;
    isHighPerformance: boolean;
  };
}

export interface DiagnosisIssue {
  id: string;
  category: 'STARTUP' | 'SERVICES' | 'POWER' | 'STORAGE' | 'MEMORY' | 'NETWORK' | 'GAMING' | 'SECURITY';
  severity: Severity;
  title: string;
  description: string;
  evidence: string;
  probableCause: string;
  impact: string;
  recommendedSolution: string;
  recommendedTweakId?: string;
  risksAndSideEffects: string;
  rebootRequired: boolean;
  isFixable: boolean;
  fixStatus: 'PENDENTE' | 'RESOLVIDO_E_VERIFICADO' | 'PARCIALMENTE_RESOLVIDO' | 'FALHOU' | 'NAO_SUPORTADO' | 'REQUER_REINICIO';
  reversible: boolean;
  fixActionType?: 'DISABLE_STARTUP' | 'SWITCH_POWER_PLAN' | 'CLEAN_TEMP' | 'OPTIMIZE_NETWORK' | 'DISABLE_SERVICE' | 'ZERO_RESPONSIVENESS' | 'TRIM_MEMORY' | 'DISABLE_GAME_DVR' | 'GUIDED_SOLUTION';
  fixActionPayload?: any;
}

export interface DiagnosisReport {
  timestamp: string;
  healthScore: number;
  scoreBreakdown: {
    category: string;
    score: number;
    maxScore: number;
    deductionReason?: string;
  }[];
  hardware: HardwareInfo;
  issues: DiagnosisIssue[];
  startupApps: {
    name: string;
    command: string;
    location: string;
    user: string;
    isEnabled: boolean;
    impactScore: 'ALTO' | 'MÉDIO' | 'BAIXO';
    isSafeToDisable: boolean;
  }[];
  topProcesses: {
    id: number;
    name: string;
    cpuPercent: number;
    memoryMB: number;
    isWindowsCore: boolean;
  }[];
  servicesToReview: {
    serviceName: string;
    displayName: string;
    currentStatus: string;
    currentStartupType: string;
    recommendedStartupType: string;
    reason: string;
    riskLevel: 'SEGURO' | 'MODERADO' | 'CRÍTICO';
    canBeDisabled: boolean;
  }[];
  gamingFeatures: {
    gameModeEnabled: boolean;
    hagsEnabled: boolean;
    gameDvrBackgroundRecording: boolean;
    networkThrottlingDisabled: boolean;
    systemResponsivenessValue: number;
  };
  storageHealth: {
    totalTempMB: number;
    userTempMB: number;
    systemTempMB: number;
    deliveryOptMB: number;
    recycleBinMB: number;
  };
  securityStatus: {
    windowsDefenderActive: boolean;
    memoryIntegrityEnabled: boolean;
    secureBootActive: boolean;
  };
}

export interface BenchmarkMetrics {
  timestamp: number;
  cpuScoreMs: number;
  cpuOpsPerSec: number;
  cpuIdlePercent: number;
  ramUsedGB: number;
  ramTotalGB: number;
  ramPercent: number;
  commitTotalGB: number;
  timerResolutionMs: number;
  startupAppsCount: number;
  systemResponsivenessValue: number;
  networkThrottlingDisabled: boolean;
  gameDvrEnabled: boolean;
  powerPlanName: string;
  diskFreeSpaceGB: number;
  activeProcessCount: number;
}

export interface MetricComparisonItem {
  metricName: string;
  unit: string;
  before: string | number;
  after: string | number;
  diff: string | number;
  diffPercent?: string;
  status: 'MELHOROU' | 'IGUAL' | 'REGREDIU' | 'INFORMATIVO';
  explanation: string;
}

export interface TweakVerificationResult {
  tweakId: string;
  name: string;
  targetType: 'REGISTRY' | 'SERVICE' | 'POWER_PLAN' | 'COMMAND';
  previousValue: any;
  expectedValue: any;
  verifiedValue: any;
  verified: boolean;
  status: 'APLICADO_E_VERIFICADO' | 'FALHOU' | 'REQUER_REINICIO';
  errorDetails?: string;
}

export interface OptimizationExecutionResult {
  success: boolean;
  profile: 'competitivo' | 'equilibrado' | 'diario';
  message: string;
  timestamp: string;
  beforeMetrics: BenchmarkMetrics;
  afterMetrics: BenchmarkMetrics;
  comparison: MetricComparisonItem[];
  verifiedTweaks: TweakVerificationResult[];
  snapshot: any;
}

export interface LicenseState {
  status: 'trial' | 'active' | 'expired';
  trialDaysRemaining: number;
  trialExpiresAt: string;
  trialStartedAt: string;
  hardwareFingerprint: string;
  isRegistered: boolean;
  licenseKey?: string;
  registeredTo?: string;
  autoRevertArmed: boolean;
}

export interface SystemSnapshot {
  id: string;
  createdAt: string;
  profileApplied?: 'competitivo' | 'equilibrado' | 'diario' | 'padrao';
  description: string;
  tweaks: any[];
  restorePointCreated: boolean;
}

export interface DeepRamMetrics {
  totalBytes: number;
  totalGB: number;
  usedBytes: number;
  usedGB: number;
  availableBytes: number;
  availableGB: number;
  cacheBytes: number;
  cacheMB: number;
  committedBytes: number;
  committedGB: number;
  commitLimitBytes: number;
  commitLimitGB: number;
  percentUsed: number;
  memoryPressure: 'NORMAL' | 'MODERADA' | 'CRITICA';
  pagefileTotalMB: number;
  pagefileUsedMB: number;
  pagefilePercent: number;
  topMemoryProcesses: {
    pid: number;
    name: string;
    workingSetMB: number;
    commitMB: number;
    percentRam: number;
    isSafeToTrim: boolean;
    isWindowsCore: boolean;
  }[];
}

export interface DeepCpuMetrics {
  name: string;
  manufacturer: string;
  cores: number;
  threads: number;
  currentClockMhz: number;
  maxClockMhz: number;
  loadPercent: number;
  temperatureC?: number;
  throttlingDetected: boolean;
  history: number[];
  topCpuProcesses: {
    pid: number;
    name: string;
    cpuPercent: number;
    isWindowsCore: boolean;
  }[];
}

export interface DeepGpuMetrics {
  name: string;
  driverVersion: string;
  dedicatedVramTotalMB: number;
  dedicatedVramUsedMB: number;
  dedicatedVramFreeMB: number;
  sharedVramTotalMB: number;
  sharedVramUsedMB: number;
  gpuUtilizationPercent: number;
  temperatureC?: number;
  clockMhz?: number;
  engines: { name: string; utilizationPercent: number }[];
  isDiscrete: boolean;
  hagsEnabled: boolean;
  processesUsingGpu: { name: string; dedicatedMb: number }[];
}

export interface IssueResolutionResult {
  success: boolean;
  issueId: string;
  title: string;
  status: 'RESOLVIDO_E_VERIFICADO' | 'PARCIALMENTE_RESOLVIDO' | 'FALHOU' | 'NAO_SUPORTADO' | 'REQUER_REINICIO';
  message: string;
  beforeState: string;
  afterState: string;
  verifiedValue: any;
  snapshotId?: string;
  canRollback: boolean;
}

export type AsaasBillingType = 'PIX' | 'CREDIT_CARD' | 'BOLETO';
export type AsaasPaymentStatus = 'PENDING' | 'RECEIVED' | 'CONFIRMED' | 'OVERDUE' | 'REFUNDED' | 'CANCELLED';

export interface SubscriptionPlan {
  id: string;
  name: string;
  periodicity: 'MENSAL' | 'TRIMESTRAL' | 'ANUAL';
  price: number;
  formattedPrice: string;
  features: string[];
  recommended?: boolean;
  discountBadge?: string;
}

export interface AsaasCheckoutRequest {
  planId: string;
  billingType: AsaasBillingType;
  customerName: string;
  customerEmail: string;
  customerCpfCnpj: string;
}

export interface AsaasCheckoutResponse {
  success: boolean;
  paymentId: string;
  status: AsaasPaymentStatus;
  checkoutUrl?: string;
  pixQrCode?: string;
  pixCopyPaste?: string;
  invoiceUrl?: string;
  message: string;
}

export interface PaymentEventRecord {
  id: string;
  event: string;
  paymentId: string;
  amount: number;
  billingType: string;
  status: AsaasPaymentStatus;
  timestamp: string;
  hardwareId: string;
  customerEmail: string;
}

export interface BoosterFlowAPI {
  runDiagnosis: () => Promise<DiagnosisReport>;
  resolveIssue: (issueId: string) => Promise<IssueResolutionResult>;
  rollbackIssue: (snapshotId: string) => Promise<any>;
  getDeepRamMetrics: () => Promise<DeepRamMetrics>;
  getDeepCpuMetrics: () => Promise<DeepCpuMetrics>;
  getDeepGpuMetrics: () => Promise<DeepGpuMetrics>;
  getRealtimeMetrics: () => Promise<any>;
  applyProfile: (profile: string) => Promise<OptimizationExecutionResult>;
  previewStorage: () => Promise<any>;
  cleanStorage: (categoryIds: string[]) => Promise<any>;
  getPowerPlans: () => Promise<any[]>;
  setActivePowerPlan: (guid: string) => Promise<any>;
  activateGamingPowerPlan: () => Promise<any>;
  getManagedStartup: () => Promise<any[]>;
  toggleStartupItem: (name: string, target: string, enable: boolean) => Promise<any>;
  terminateProcess: (pid: number, name: string) => Promise<any>;
  trimMemory: () => Promise<any>;
  runBenchmark: () => Promise<{ durationMs: number; opsPerSec: number }>;
  getBenchmarkMetrics: () => Promise<BenchmarkMetrics>;
  listSnapshots: () => Promise<SystemSnapshot[]>;
  rollbackSnapshot: (snapshotId: string) => Promise<any>;
  createRestorePoint: (desc: string) => Promise<any>;
  getLicenseState: () => Promise<LicenseState>;
  activateLicense: (key: string, name: string) => Promise<any>;
  generateDevKey: (licensee: string) => Promise<string>;
  getSubscriptionPlans: () => Promise<SubscriptionPlan[]>;
  createCheckout: (request: AsaasCheckoutRequest) => Promise<AsaasCheckoutResponse>;
  pollOrderStatus: (paymentId: string) => Promise<{ isConfirmed: boolean; status: string; licenseKey?: string }>;
  syncRemoteLicense: () => Promise<any>;
  simulatePaymentWebhook: (paymentId: string, status: AsaasPaymentStatus) => Promise<any>;
  getPaymentHistory: () => Promise<PaymentEventRecord[]>;
  onLicenseStatusUpdated?: (callback: (state: any) => void) => void;
  isAdmin: () => Promise<boolean>;
  getLogs: () => Promise<string[]>;
  minimizeWindow: () => void;
  maximizeWindow: () => void;
  closeWindow: () => void;
}

declare global {
  interface Window {
    boosterflow?: BoosterFlowAPI;
    winpulse?: BoosterFlowAPI;
  }
}

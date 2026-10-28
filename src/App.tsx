import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Sidebar, NavTab } from './components/Sidebar';
import { DashboardView } from './views/DashboardView';
import { DiagnosisView } from './views/DiagnosisView';
import { OptimizerView } from './views/OptimizerView';
import { BenchmarkView } from './views/BenchmarkView';
import { StartupView } from './views/StartupView';
import { StorageView } from './views/StorageView';
import { MonitorView } from './views/MonitorView';
import { RestorationView } from './views/RestorationView';
import { SettingsView } from './views/SettingsView';
import { CpuView } from './views/CpuView';
import { RamView } from './views/RamView';
import { GpuView } from './views/GpuView';
import { LicenseView } from './views/LicenseView';
import { DiagnosisReport, LicenseState } from './types';

export const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [report, setReport] = useState<DiagnosisReport | null>(null);
  const [license, setLicense] = useState<LicenseState | null>(null);
  const [isAdmin, setIsAdmin] = useState(true);
  const [isLoadingDiagnosis, setIsLoadingDiagnosis] = useState(false);

  const getApi = () => window.boosterflow || window.winpulse;

  useEffect(() => {
    checkAdmin();
    refreshLicense();
    runDiagnosis();
  }, []);

  const checkAdmin = async () => {
    try {
      const admin = await getApi()?.isAdmin();
      setIsAdmin(admin ?? true);
    } catch {
      setIsAdmin(true);
    }
  };

  const refreshLicense = async () => {
    try {
      const lic = await getApi()?.getLicenseState();
      if (lic) setLicense(lic);
    } catch (err) {
      console.error(err);
    }
  };

  const runDiagnosis = async () => {
    setIsLoadingDiagnosis(true);
    try {
      const rep = await getApi()?.runDiagnosis();
      if (rep) setReport(rep);
    } catch (err) {
      console.error('Erro no diagnóstico:', err);
    } finally {
      setIsLoadingDiagnosis(false);
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-winDark-900 text-slate-100 overflow-hidden font-sans">
      {/* Top Header & Titlebar */}
      <Header
        isAdmin={isAdmin}
        license={license}
        onOpenLicenseModal={() => setCurrentTab('license')}
      />

      {/* Main Container */}
      <div className="flex flex-1 overflow-hidden">
        {/* Navigation Sidebar */}
        <Sidebar
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          issuesCount={report?.issues.length ?? 0}
        />

        {/* View Content Area */}
        <main className="flex-1 overflow-hidden relative bg-gradient-to-b from-winDark-900 to-[#0c0e13]">
          {currentTab === 'dashboard' && (
            <DashboardView
              report={report}
              isLoading={isLoadingDiagnosis}
              onRunScan={runDiagnosis}
              onNavigateTab={setCurrentTab}
            />
          )}

          {currentTab === 'diagnosis' && (
            <DiagnosisView
              report={report}
              onNavigateTab={setCurrentTab}
              onRefreshReport={runDiagnosis}
            />
          )}

          {currentTab === 'cpu' && (
            <CpuView />
          )}

          {currentTab === 'ram' && (
            <RamView />
          )}

          {currentTab === 'gpu' && (
            <GpuView />
          )}

          {currentTab === 'optimizer' && (
            <OptimizerView
              report={report}
              license={license}
              onRefreshDiagnosis={runDiagnosis}
              onOpenLicenseModal={() => setCurrentTab('license')}
            />
          )}

          {currentTab === 'benchmark' && (
            <BenchmarkView />
          )}

          {currentTab === 'startup' && (
            <StartupView
              report={report}
              onRefresh={runDiagnosis}
            />
          )}

          {currentTab === 'storage' && (
            <StorageView />
          )}

          {currentTab === 'monitor' && (
            <MonitorView />
          )}

          {currentTab === 'restoration' && (
            <RestorationView />
          )}

          {currentTab === 'license' && (
            <LicenseView
              licenseState={license}
              onRefreshLicense={refreshLicense}
            />
          )}

          {currentTab === 'settings' && (
            <SettingsView
              license={license}
              onRefreshLicense={refreshLicense}
            />
          )}
        </main>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { Key, ShieldCheck, Terminal, Copy, Check, RefreshCw, Zap, AlertTriangle } from 'lucide-react';
import { LicenseState } from '../types';

interface SettingsViewProps {
  license: LicenseState | null;
  onRefreshLicense: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ license, onRefreshLicense }) => {
  const [licenseKeyInput, setLicenseKeyInput] = useState('');
  const [userNameInput, setUserNameInput] = useState('');
  const [activationMsg, setActivationMsg] = useState<{ success: boolean; text: string } | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [copiedHwid, setCopiedHwid] = useState(false);
  const [isActivating, setIsActivating] = useState(false);

  const getApi = () => window.boosterflow || window.winpulse;

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    try {
      const res = await getApi()?.getLogs();
      if (res) setLogs(res);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCopyHwid = () => {
    if (license?.hardwareFingerprint) {
      navigator.clipboard.writeText(license.hardwareFingerprint);
      setCopiedHwid(true);
      setTimeout(() => setCopiedHwid(false), 2000);
    }
  };

  const handleGenerateDevKey = async () => {
    const licensee = userNameInput.trim() || 'Cliente Booster Flow';
    try {
      const key = await getApi()?.generateDevKey(licensee);
      if (key) {
        setLicenseKeyInput(key);
        setUserNameInput(licensee);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseKeyInput.trim() || !userNameInput.trim()) return;

    setIsActivating(true);
    setActivationMsg(null);
    try {
      const res = await getApi()?.activateLicense(licenseKeyInput, userNameInput);
      if (res && res.success) {
        setActivationMsg({ success: true, text: res.message });
        onRefreshLicense();
      } else {
        setActivationMsg({ success: false, text: res?.message || 'Chave de licença inválida' });
      }
    } catch (err: any) {
      setActivationMsg({ success: false, text: `Erro: ${err?.message}` });
    } finally {
      setIsActivating(false);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto overflow-y-auto max-h-full">
      {/* Header */}
      <div className="border-b border-white/5 pb-4">
        <h2 className="text-xl font-bold text-white tracking-tight">Licenciamento Booster Flow & Auditoria</h2>
        <p className="text-xs text-slate-400">
          Gerencie o registro da aplicação, consulte o identificador de hardware único (HWID) e visualize os logs de auditoria.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left: License & Activation Card */}
        <div className="glass-panel p-6 rounded-2xl space-y-5">
          <div className="flex items-center gap-2">
            <Key className="w-5 h-5 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">Estado da Licença</h3>
          </div>

          {/* Status Box */}
          <div className="p-4 bg-white/[0.02] border border-white/5 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Status da Conta:</span>
              <span
                className={`font-bold px-2 py-0.5 rounded uppercase text-[10px] ${
                  license?.status === 'active'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : license?.status === 'expired'
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                }`}
              >
                {license?.status === 'active'
                  ? 'Licença Booster Flow Pro Ativa'
                  : license?.status === 'expired'
                  ? 'Período de Teste Expirado'
                  : `Avaliação (${license?.trialDaysRemaining} dias restantes)`}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Hardware ID (HWID SHA-256):</span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-cyan-400 text-[11px] font-bold">
                  {license?.hardwareFingerprint || 'Calculando...'}
                </span>
                <button
                  onClick={handleCopyHwid}
                  className="p-1 hover:bg-white/10 rounded text-slate-400 hover:text-white transition-colors"
                  title="Copiar Hardware ID"
                >
                  {copiedHwid ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
            </div>

            {license?.registeredTo && (
              <div className="flex items-center justify-between text-xs pt-1 border-t border-white/5">
                <span className="text-slate-400">Registrado Para:</span>
                <span className="font-bold text-white">{license.registeredTo}</span>
              </div>
            )}
          </div>

          {/* Activation Form */}
          <form onSubmit={handleActivate} className="space-y-3 pt-2">
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Nome do Usuário ou Empresa
              </label>
              <input
                type="text"
                placeholder="Ex: Seu Nome ou Empresa"
                value={userNameInput}
                onChange={(e) => setUserNameInput(e.target.value)}
                className="w-full bg-winDark-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Chave de Licença Pro (Formato BFLOW-XXXX-XXXX-XXXX-XXXX)
              </label>
              <input
                type="text"
                placeholder="BFLOW-XXXX-XXXX-XXXX-XXXX"
                value={licenseKeyInput}
                onChange={(e) => setLicenseKeyInput(e.target.value)}
                className="w-full bg-winDark-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono placeholder-slate-600 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={isActivating || !licenseKeyInput || !userNameInput}
                className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 text-white font-bold text-xs py-2.5 rounded-xl transition-all shadow-md shadow-cyan-500/20"
              >
                {isActivating ? 'Verificando Chave...' : 'Ativar Licença Booster Flow'}
              </button>

              <button
                type="button"
                onClick={handleGenerateDevKey}
                className="bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 text-xs font-medium px-3 py-2.5 rounded-xl transition-all"
                title="Gera uma chave válida para demonstrar o licenciamento no seu computador"
              >
                Gerar Chave de Teste
              </button>
            </div>
          </form>

          {activationMsg && (
            <div
              className={`p-3 rounded-xl text-xs font-medium border flex items-center gap-2 ${
                activationMsg.success
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/20 text-rose-300'
              }`}
            >
              {activationMsg.success ? <Check className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
              <span>{activationMsg.text}</span>
            </div>
          )}
        </div>

        {/* Right: Audit Logs Viewer */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="w-5 h-5 text-cyan-400" />
              <h3 className="text-sm font-bold text-white">Log de Auditoria e Operações</h3>
            </div>
            <button
              onClick={loadLogs}
              className="text-slate-400 hover:text-white p-1 rounded hover:bg-white/5 transition-colors"
              title="Atualizar Logs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-winDark-900 border border-white/10 rounded-xl p-3 font-mono text-[10px] text-slate-300 h-64 overflow-y-auto space-y-1 select-text">
            {logs.map((line, i) => (
              <div key={i} className="leading-tight text-slate-400 hover:text-slate-200">
                {line}
              </div>
            ))}
            {logs.length === 0 && <span className="text-slate-600">Nenhum log registrado ainda.</span>}
          </div>

          <div className="pt-2 text-[10px] text-slate-500 flex items-center justify-between border-t border-white/5">
            <span>Arquivo gravado em: %APPDATA%\BoosterFlow\logs\</span>
            <span>Booster Flow Pro 1.0.0 (x64)</span>
          </div>
        </div>
      </div>
    </div>
  );
};

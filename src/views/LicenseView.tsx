import React, { useState, useEffect } from 'react';
import {
  LicenseState,
  SubscriptionPlan,
  AsaasCheckoutRequest,
  AsaasCheckoutResponse,
  PaymentEventRecord
} from '../types';
import {
  ShieldCheck,
  Clock,
  Key,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  QrCode,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  Zap,
  Lock
} from 'lucide-react';

interface LicenseViewProps {
  licenseState: LicenseState | null;
  onRefreshLicense: () => void;
}

export const LicenseView: React.FC<LicenseViewProps> = ({ licenseState, onRefreshLicense }) => {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('plan_annual');
  const [billingType, setBillingType] = useState<'PIX' | 'CREDIT_CARD' | 'BOLETO'>('PIX');
  const [licenseKeyInput, setLicenseKeyInput] = useState('');
  const [licenseeNameInput, setLicenseeNameInput] = useState('');
  const [activationMessage, setActivationMessage] = useState<{ success: boolean; text: string } | null>(null);
  const [activating, setActivating] = useState(false);

  // Checkout states
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [customerName, setCustomerName] = useState('Cliente Booster Flow');
  const [customerEmail, setCustomerEmail] = useState('cliente@exemplo.com.br');
  const [customerCpf, setCustomerCpf] = useState('123.456.789-00');
  const [checkoutResponse, setCheckoutResponse] = useState<AsaasCheckoutResponse | null>(null);
  const [creatingCheckout, setCreatingCheckout] = useState(false);
  const [copiedPix, setCopiedPix] = useState(false);
  const [paymentHistory, setPaymentHistory] = useState<PaymentEventRecord[]>([]);
  const [confirmedAutomatically, setConfirmedAutomatically] = useState(false);

  useEffect(() => {
    fetchPlans();
    fetchHistory();

    // Sincronização inicial com o servidor remoto
    if (window.boosterflow?.syncRemoteLicense) {
      window.boosterflow.syncRemoteLicense().then((res) => {
        if (res.isPro) onRefreshLicense();
      }).catch(() => {});
    }

    // Ouvir atualizações automáticas disparadas por webhook ou background poll
    if (window.boosterflow?.onLicenseStatusUpdated) {
      window.boosterflow.onLicenseStatusUpdated((state) => {
        if (state.isPro) {
          setConfirmedAutomatically(true);
          onRefreshLicense();
          fetchHistory();
        }
      });
    }
  }, []);

  // Polling automático ativo enquanto modal de checkout estiver aberto
  useEffect(() => {
    if (!checkoutModalOpen || !checkoutResponse?.paymentId || confirmedAutomatically) {
      return;
    }

    const interval = setInterval(async () => {
      try {
        if (window.boosterflow?.pollOrderStatus) {
          const poll = await window.boosterflow.pollOrderStatus(checkoutResponse.paymentId);
          if (poll.isConfirmed) {
            setConfirmedAutomatically(true);
            onRefreshLicense();
            fetchHistory();
            clearInterval(interval);
            setTimeout(() => {
              setCheckoutModalOpen(false);
              setConfirmedAutomatically(false);
            }, 3000);
          }
        }
      } catch {}
    }, 2500);

    return () => clearInterval(interval);
  }, [checkoutModalOpen, checkoutResponse, confirmedAutomatically]);

  const fetchPlans = async () => {
    try {
      if (window.boosterflow?.getSubscriptionPlans) {
        const p = await window.boosterflow.getSubscriptionPlans();
        setPlans(p);
      }
    } catch { }
  };

  const fetchHistory = async () => {
    try {
      if (window.boosterflow?.getPaymentHistory) {
        const hist = await window.boosterflow.getPaymentHistory();
        setPaymentHistory(hist);
      }
    } catch { }
  };

  const handleActivateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseKeyInput.trim() || !licenseeNameInput.trim()) return;
    setActivating(true);
    setActivationMessage(null);
    try {
      if (window.boosterflow?.activateLicense) {
        const res = await window.boosterflow.activateLicense(licenseKeyInput.trim(), licenseeNameInput.trim());
        setActivationMessage({ success: res.success, text: res.message });
        if (res.success) {
          onRefreshLicense();
        }
      }
    } catch (err: any) {
      setActivationMessage({ success: false, text: err?.message || 'Falha na validação.' });
    } finally {
      setActivating(false);
    }
  };

  const handleOpenCheckout = () => {
    setCheckoutModalOpen(true);
    setCheckoutResponse(null);
  };

  const handleCreateCheckout = async () => {
    setCreatingCheckout(true);
    try {
      if (window.boosterflow?.createCheckout) {
        const req: AsaasCheckoutRequest = {
          planId: selectedPlanId,
          billingType,
          customerName,
          customerEmail,
          customerCpfCnpj: customerCpf
        };
        const res = await window.boosterflow.createCheckout(req);
        setCheckoutResponse(res);
        fetchHistory();
      }
    } catch (err) {
      console.error('Erro ao gerar checkout:', err);
    } finally {
      setCreatingCheckout(false);
    }
  };

  const handleSimulateWebhook = async (paymentId: string) => {
    try {
      if (window.boosterflow?.simulatePaymentWebhook) {
        const res = await window.boosterflow.simulatePaymentWebhook(paymentId, 'CONFIRMED');
        alert(res.message);
        onRefreshLicense();
        fetchHistory();
      }
    } catch (err: any) {
      alert(`Erro: ${err?.message || err}`);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 2500);
  };

  const isPro = licenseState?.status === 'active';
  const isTrial = licenseState?.status === 'trial';
  const isExpired = licenseState?.status === 'expired';

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto overflow-y-auto max-h-full">
      {/* Header */}
      <div className="border-b border-white/5 pb-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Key className="w-6 h-6 text-cyan-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Licenciamento & Assinatura Booster Flow</h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Gerenciamento do período de teste gratuito de 7 dias, checkout brasileiro via Asaas (PIX) e ativação definitiva.
          </p>
        </div>

        <button
          onClick={onRefreshLicense}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-winDark-800 hover:bg-white/5 border border-white/10 rounded-lg text-xs text-slate-300 font-medium transition-all"
        >
          <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
          <span>Atualizar Licença</span>
        </button>
      </div>

      {/* Trial Status Banner */}
      <div
        className={`p-5 rounded-2xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
          isPro
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
            : isTrial
            ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-200'
            : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
        }`}
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            {isPro ? (
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            ) : isTrial ? (
              <Clock className="w-5 h-5 text-cyan-400" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-400" />
            )}
            <h3 className="text-base font-bold text-white">
              {isPro
                ? 'Licença Booster Flow Pro Ativada'
                : isTrial
                ? `Período de Teste Gratuito Ativo (${licenseState?.trialDaysRemaining || 7} dias restantes)`
                : 'Período de Teste Gratuito Expirado'}
            </h3>
          </div>
          <p className="text-xs text-slate-300">
            {isPro
              ? `Registrado para: ${licenseState?.registeredTo || 'Cliente'} • Chave: ${licenseState?.licenseKey}`
              : isTrial
              ? `Acesso irrestrito a todos os motores de otimização até ${new Date(licenseState?.trialExpiresAt || '').toLocaleDateString('pt-BR')}.`
              : 'O período gratuito terminou. Novas otimizações foram revertidas automaticamente para manter a integridade do Windows.'}
          </p>
          <span className="text-[10px] font-mono text-slate-400 block">
            Hardware ID (SHA-256): {licenseState?.hardwareFingerprint || 'BFLOW-XXXX-XXXX-XXXX-XXXX'}
          </span>
        </div>

        {!isPro && (
          <button
            onClick={handleOpenCheckout}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-lg shadow-cyan-500/20 shrink-0"
          >
            <Zap className="w-4 h-4" />
            <span>Assinar Booster Flow Pro</span>
          </button>
        )}
      </div>

      {/* Subscription Plans Grid */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-white">Planos Disponíveis (Mercado Brasileiro - Asaas)</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.map((plan) => {
            const isSelected = selectedPlanId === plan.id;
            return (
              <div
                key={plan.id}
                onClick={() => setSelectedPlanId(plan.id)}
                className={`glass-panel p-5 rounded-2xl cursor-pointer transition-all relative flex flex-col justify-between ${
                  isSelected
                    ? 'border-cyan-500 bg-cyan-500/5 shadow-lg shadow-cyan-500/10'
                    : 'border-white/5 hover:border-white/20'
                }`}
              >
                {plan.discountBadge && (
                  <span className="absolute -top-2.5 right-4 px-2 py-0.5 bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-extrabold text-[10px] rounded-full uppercase tracking-wider">
                    {plan.discountBadge}
                  </span>
                )}

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-slate-300">{plan.name}</span>
                    <input
                      type="radio"
                      checked={isSelected}
                      onChange={() => setSelectedPlanId(plan.id)}
                      className="accent-cyan-500"
                    />
                  </div>

                  <p className="text-2xl font-extrabold text-white mb-3">{plan.formattedPrice}</p>

                  <ul className="space-y-2 text-xs text-slate-300">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 mt-4 border-t border-white/5">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPlanId(plan.id);
                      handleOpenCheckout();
                    }}
                    className={`w-full py-2 rounded-xl text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20'
                        : 'bg-white/5 hover:bg-white/10 text-white'
                    }`}
                  >
                    Escolher {plan.name}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Manual License Activation Form */}
      <div className="glass-panel p-6 rounded-2xl space-y-4">
        <div className="flex items-center gap-2">
          <Key className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-bold text-white">Já possui uma Chave de Ativação?</h3>
        </div>
        <p className="text-xs text-slate-400">
          Insira o nome do titular e a chave HMAC (`BFLOW-XXXX-XXXX-XXXX-XXXX`) recebida após o pagamento.
        </p>

        <form onSubmit={handleActivateManual} className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Nome do Licenciado (ex: João Silva)"
            value={licenseeNameInput}
            onChange={(e) => setLicenseeNameInput(e.target.value)}
            className="px-3.5 py-2 bg-winDark-800 border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
          />
          <input
            type="text"
            placeholder="Chave: BFLOW-XXXX-XXXX-XXXX-XXXX"
            value={licenseKeyInput}
            onChange={(e) => setLicenseKeyInput(e.target.value)}
            className="px-3.5 py-2 bg-winDark-800 border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 font-mono uppercase focus:outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            disabled={activating}
            className="py-2 px-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-md shadow-cyan-500/20 disabled:opacity-50"
          >
            {activating ? 'Validando...' : 'Ativar Licença Agora'}
          </button>
        </form>

        {activationMessage && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              activationMessage.success
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            {activationMessage.success ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{activationMessage.text}</span>
          </div>
        )}
      </div>

      {/* Payment Events History */}
      {paymentHistory.length > 0 && (
        <div className="glass-panel rounded-2xl overflow-hidden space-y-3 p-4">
          <h4 className="text-xs font-bold text-white uppercase tracking-wider">Histórico de Transações e Webhooks</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/[0.02] text-slate-400 border-b border-white/5">
                <tr>
                  <th className="py-2 px-3">ID Cobrança</th>
                  <th className="py-2 px-3">Método</th>
                  <th className="py-2 px-3">Valor</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Data</th>
                  <th className="py-2 px-3">Ação de Auditoria</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-300">
                {paymentHistory.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2 px-3 font-mono text-cyan-400">{h.paymentId}</td>
                    <td className="py-2 px-3">{h.billingType}</td>
                    <td className="py-2 px-3 font-semibold">R$ {h.amount?.toFixed(2)}</td>
                    <td className="py-2 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          h.status === 'CONFIRMED'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {h.status}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-slate-400 text-[11px]">
                      {new Date(h.timestamp).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="py-2 px-3">
                      {h.status !== 'CONFIRMED' && (
                        <button
                          onClick={() => handleSimulateWebhook(h.paymentId)}
                          className="px-2.5 py-1 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 rounded text-[10px] font-medium"
                        >
                          Simular Confirmação
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {checkoutModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-winDark-800 border border-white/10 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-white/5 pb-3">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold text-white">Checkout Seguro Asaas (Brasil)</h3>
              </div>
              <button
                onClick={() => setCheckoutModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {confirmedAutomatically ? (
              <div className="p-6 text-center space-y-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl animate-fade-in">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto animate-bounce" />
                <h4 className="text-base font-bold text-white">Pagamento Confirmado pelo Asaas!</h4>
                <p className="text-xs text-emerald-200">
                  Sua licença Booster Flow Pro foi liberada e ativada automaticamente com sucesso.
                </p>
                <div className="text-[11px] text-slate-400 pt-2">
                  Fechando esta janela em instantes...
                </div>
              </div>
            ) : !checkoutResponse ? (
              <div className="space-y-4 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">Forma de Pagamento:</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setBillingType('PIX')}
                      className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition-all ${
                        billingType === 'PIX'
                          ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500'
                          : 'bg-white/5 text-slate-400 border-transparent'
                      }`}
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>PIX (Instantâneo)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBillingType('CREDIT_CARD')}
                      className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition-all ${
                        billingType === 'CREDIT_CARD'
                          ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500'
                          : 'bg-white/5 text-slate-400 border-transparent'
                      }`}
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Cartão</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBillingType('BOLETO')}
                      className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition-all ${
                        billingType === 'BOLETO'
                          ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500'
                          : 'bg-white/5 text-slate-400 border-transparent'
                      }`}
                    >
                      <span>Boleto</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div>
                    <label className="text-slate-400 block mb-0.5">Nome Completo:</label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3 py-1.5 bg-winDark-900 border border-white/10 rounded-lg text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-0.5">E-mail para Envio da Licença:</label>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full px-3 py-1.5 bg-winDark-900 border border-white/10 rounded-lg text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-0.5">CPF / CNPJ:</label>
                    <input
                      type="text"
                      value={customerCpf}
                      onChange={(e) => setCustomerCpf(e.target.value)}
                      className="w-full px-3 py-1.5 bg-winDark-900 border border-white/10 rounded-lg text-white"
                    />
                  </div>
                </div>

                <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl flex justify-between items-center">
                  <span className="text-slate-300">Plano Selecionado:</span>
                  <span className="font-bold text-cyan-400">
                    {plans.find((p) => p.id === selectedPlanId)?.formattedPrice || 'R$ 199,90'}
                  </span>
                </div>

                <button
                  onClick={handleCreateCheckout}
                  disabled={creatingCheckout}
                  className="w-full py-2.5 bg-gradient-to-r from-cyan-500 to-blue-500 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-md shadow-cyan-500/20"
                >
                  {creatingCheckout ? 'Gerando Cobrança no Asaas...' : 'Gerar Chave & Link de Pagamento'}
                </button>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-cyan-200">
                  <p className="font-bold">Cobrança Gerada com Sucesso!</p>
                  <p className="text-[11px] text-slate-300 mt-1">{checkoutResponse.message}</p>
                </div>

                {/* Status de Sincronização em Tempo Real */}
                <div className="flex items-center gap-2.5 p-3 bg-cyan-950/40 border border-cyan-800/40 rounded-xl text-cyan-300">
                  <RefreshCw className="w-4 h-4 animate-spin shrink-0 text-cyan-400" />
                  <div className="text-[11px] leading-tight">
                    <span className="font-bold block">Aguardando confirmação do Asaas / Banco</span>
                    <span className="text-slate-400">Assim que você pagar via PIX ou Cartão, a licença Pro será ativada automaticamente sem precisar clicar em nada.</span>
                  </div>
                </div>

                {billingType === 'PIX' && checkoutResponse.pixCopyPaste && (
                  <div className="space-y-2">
                    <label className="text-slate-400 block font-bold">PIX Copia e Cola:</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={checkoutResponse.pixCopyPaste}
                        className="w-full px-3 py-1.5 bg-winDark-900 border border-white/10 rounded-lg font-mono text-[11px] text-slate-300 select-all"
                      />
                      <button
                        onClick={() => copyToClipboard(checkoutResponse.pixCopyPaste!)}
                        className="p-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg transition-colors shrink-0"
                        title="Copiar Código PIX"
                      >
                        {copiedPix ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl space-y-1">
                  <span className="text-slate-400 block text-[11px]">Simulação de Testes & Auditoria:</span>
                  <p className="text-[11px] text-slate-300">
                    Clique abaixo para simular a resposta do webhook oficial do Asaas (CONFIRMED) vinculada ao Hardware ID deste PC.
                  </p>
                  <button
                    onClick={() => handleSimulateWebhook(checkoutResponse.paymentId)}
                    className="mt-2 w-full py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded-xl font-bold transition-all"
                  >
                    Confirmar Pagamento e Ativar Licença Instantaneamente
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

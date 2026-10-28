import React, { useState, useEffect } from 'react';
import { HardDrive, Trash2, CheckCircle2, ShieldCheck, AlertCircle } from 'lucide-react';

interface StorageCategory {
  id: string;
  name: string;
  path: string;
  sizeMB: number;
  itemCount: number;
  description: string;
  isSafe: boolean;
}

export const StorageView: React.FC = () => {
  const [categories, setCategories] = useState<StorageCategory[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [cleaning, setCleaning] = useState(false);
  const [cleanResult, setCleanResult] = useState<{ freedMB: number; count: number } | null>(null);

  const getApi = () => window.boosterflow || window.winpulse;

  const loadPreview = async () => {
    setLoading(true);
    setCleanResult(null);
    try {
      const res = await getApi()?.previewStorage();
      if (res) {
        setCategories(res);
        // Default select all safe categories
        setSelectedIds(new Set(res.map((c: any) => c.id)));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPreview();
  }, []);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleClean = async () => {
    if (selectedIds.size === 0) return;
    setCleaning(true);
    try {
      const res = await getApi()?.cleanStorage(Array.from(selectedIds));
      if (res) {
        setCleanResult({ freedMB: res.freedMB, count: res.deletedFilesCount });
        loadPreview();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCleaning(false);
    }
  };

  const totalSelectedMB = categories
    .filter((c) => selectedIds.has(c.id))
    .reduce((acc, c) => acc + c.sizeMB, 0);

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto overflow-y-auto max-h-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Limpeza Segura de Armazenamento</h2>
          <p className="text-xs text-slate-400">
            Libere espaço em disco removendo seletivamente caches do sistema, logs temporários e relatórios descartáveis.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-xl text-emerald-400 text-xs font-medium">
          <ShieldCheck className="w-4 h-4" />
          <span>Nunca toca em Downloads, Documentos ou Saves</span>
        </div>
      </div>

      {/* Result Alert */}
      {cleanResult && (
        <div className="p-4 bg-emerald-500/15 border border-emerald-500/30 rounded-xl flex items-center gap-3 text-xs text-emerald-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>
            Limpeza concluída! Foram liberados <strong>{cleanResult.freedMB} MB</strong> de espaço e removidos{' '}
            <strong>{cleanResult.count}</strong> arquivos temporários descartáveis.
          </span>
        </div>
      )}

      {/* Categories Grid */}
      <div className="space-y-3">
        {loading ? (
          <div className="py-12 text-center text-slate-500 text-xs">Calculando tamanho dos arquivos temporários...</div>
        ) : (
          categories.map((cat) => {
            const isSelected = selectedIds.has(cat.id);
            return (
              <div
                key={cat.id}
                onClick={() => toggleSelect(cat.id)}
                className={`glass-panel p-4 rounded-xl cursor-pointer border transition-all flex items-center justify-between gap-4 ${
                  isSelected ? 'border-cyan-500/40 bg-winDark-800' : 'border-white/5 hover:border-white/10 opacity-70'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => {}}
                    className="w-4 h-4 rounded text-cyan-500 focus:ring-0 bg-winDark-900 border-white/20"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-white">{cat.name}</h4>
                      <span className="text-[10px] text-slate-500 font-mono">({cat.itemCount} arquivos)</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-tight mt-0.5">{cat.description}</p>
                    <span className="text-[10px] text-slate-500 font-mono mt-1 block truncate max-w-md">
                      Caminho: {cat.path}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-sm font-extrabold text-cyan-400 font-mono block">
                    {cat.sizeMB > 1024 ? `${(cat.sizeMB / 1024).toFixed(2)} GB` : `${cat.sizeMB} MB`}
                  </span>
                  <span className="text-[10px] text-slate-500">Espaço Ocupado</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Action Footer */}
      <div className="glass-panel p-5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <span className="text-xs text-slate-400">Total Selecionado para Liberação:</span>
          <p className="text-lg font-bold text-white font-mono">
            {totalSelectedMB > 1024 ? `${(totalSelectedMB / 1024).toFixed(2)} GB` : `${totalSelectedMB.toFixed(1)} MB`}
          </p>
        </div>

        <button
          onClick={handleClean}
          disabled={cleaning || selectedIds.size === 0}
          className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-lg shadow-cyan-500/25 transition-all"
        >
          <Trash2 className="w-4 h-4" />
          <span>{cleaning ? 'Limpando Arquivos...' : 'Limpar Arquivos Selecionados'}</span>
        </button>
      </div>
    </div>
  );
};

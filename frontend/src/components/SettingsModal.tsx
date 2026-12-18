import React, { useState } from 'react';
import { Cloud, Cpu, RotateCcw, Save, X } from 'lucide-react';
import type { RuntimeConfig } from '../types';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  config: RuntimeConfig | null;
  onSaveConfig: (payload: {
    hindsight_api_url?: string;
    hindsight_api_key?: string;
    hindsight_bank_id?: string;
    groq_api_key?: string;
    groq_model?: string;
  }) => Promise<void>;
  onResetDemo: () => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  config,
  onSaveConfig,
  onResetDemo,
}) => {
  const [hindsightUrl, setHindsightUrl] = useState(config?.hindsight_api_url || '');
  const [hindsightKey, setHindsightKey] = useState('');
  const [bankId, setBankId] = useState(config?.hindsight_bank_id || 'crossmind-velocepay-org');
  const [groqKey, setGroqKey] = useState('');
  const [groqModel, setGroqModel] = useState(config?.groq_model || 'openai/gpt-oss-120b');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveConfig({
        hindsight_api_url: hindsightUrl,
        ...(hindsightKey ? { hindsight_api_key: hindsightKey } : {}),
        hindsight_bank_id: bankId,
        ...(groqKey ? { groq_api_key: groqKey } : {}),
        groq_model: groqModel,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0D111A] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Cloud className="h-4 w-4 text-cyan-400" />
            Hindsight Cloud & Groq LLM Integration
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-400">
          CROSSMIND works out of the box using the local Hindsight Hybrid Engine (SQLite + Dependency Graph). Optionally connect your live <span className="text-slate-200">Hindsight Cloud</span> instance and <span className="text-slate-200">Groq API</span> key below.
        </p>

        <form onSubmit={handleSave} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-[11px] font-medium text-slate-300">Hindsight API URL</label>
            <input
              value={hindsightUrl}
              onChange={(e) => setHindsightUrl(e.target.value)}
              placeholder="https://api.hindsight.vectorize.io"
              className="mt-1 w-full rounded-lg border border-white/12 bg-[#07090E] px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-400"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-300">
                Hindsight API Key {config?.hindsight_configured ? '(Configured)' : '(Optional)'}
              </label>
              <input
                type="password"
                value={hindsightKey}
                onChange={(e) => setHindsightKey(e.target.value)}
                placeholder="hs_..."
                className="mt-1 w-full rounded-lg border border-white/12 bg-[#07090E] px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-300">Memory Bank ID</label>
              <input
                value={bankId}
                onChange={(e) => setBankId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/12 bg-[#07090E] px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-white/8 pt-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-300">
                Groq API Key {config?.groq_configured ? '(Configured)' : '(Optional)'}
              </label>
              <input
                type="password"
                value={groqKey}
                onChange={(e) => setGroqKey(e.target.value)}
                placeholder="gsk_..."
                className="mt-1 w-full rounded-lg border border-white/12 bg-[#07090E] px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-300">Groq Model</label>
              <select
                value={groqModel}
                onChange={(e) => setGroqModel(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/12 bg-[#07090E] px-3 py-2 text-xs text-slate-100"
              >
                <option value="openai/gpt-oss-120b">openai/gpt-oss-120b</option>
                <option value="qwen/qwen3-32b">qwen/qwen3-32b</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={async () => {
                await onResetDemo();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Seed Data
            </button>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
                <Cpu className="h-3 w-3 text-cyan-400" />
                {config?.memory_mode || 'Hybrid'}
              </span>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Save Configuration'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

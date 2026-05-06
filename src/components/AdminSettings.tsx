import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Settings, Save, AlertCircle, RefreshCw } from 'lucide-react';

export default function AdminSettings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState({
    dailyPostLimit: 5,
    dailyCommentLimit: 20,
    dailyLikeLimit: 50,
    monthlySaveLimit: 10,
    dailyAILimit: 3,
    generatorLimit: 15
  });

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const snap = await getDoc(doc(db, 'system', 'config'));
        if (snap.exists()) {
          setConfig(snap.data() as any);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'system', 'config'), {
        ...config,
        updatedAt: new Date().toISOString()
      });
      alert('Configurações globais atualizadas com sucesso!');
    } catch (err) {
      console.error(err);
      alert('Erro ao salvar configurações.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-20 text-center animate-pulse">Carregando Protocolos de Sistema...</div>;

  return (
    <div className="bg-[#161616] border border-white/5 rounded-3xl p-8 max-w-2xl mx-auto animate-in zoom-in-95 duration-300">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-500">
          <Settings size={24} />
        </div>
        <div>
          <h3 className="text-xl font-bold">Configurações Globais</h3>
          <p className="text-xs text-gray-500">Defina os limites de cota para todos os membros Fox.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          { label: 'Limite de Posts/Dia', key: 'dailyPostLimit' },
          { label: 'Limite de Comentários/Dia', key: 'dailyCommentLimit' },
          { label: 'Limite de Curtidas/Dia', key: 'dailyLikeLimit' },
          { label: 'Saves por Mês', key: 'monthlySaveLimit' },
          { label: 'Consultas IA/Dia', key: 'dailyAILimit' },
          { label: 'Usos do Gerador/Dia', key: 'generatorLimit' }
        ].map((field) => (
          <div key={field.key} className="space-y-2">
            <label className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">{field.label}</label>
            <input 
              type="number"
              value={config[field.key as keyof typeof config]}
              onChange={(e) => setConfig({ ...config, [field.key]: parseInt(e.target.value) || 0 })}
              className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 outline-none focus:border-blue-500 transition-all text-sm font-mono"
            />
          </div>
        ))}
      </div>

      <div className="mt-10 p-4 bg-yellow-600/10 border border-yellow-600/20 rounded-2xl flex items-start gap-3">
        <AlertCircle size={18} className="text-yellow-600 shrink-0 mt-0.5" />
        <p className="text-[10px] text-gray-500 leading-relaxed italic">
          Estes limites são aplicados instantaneamente para todos os usuários comuns. 
          Moderadores e Admins possuem cotas flexíveis ou ilimitadas dependendo do privilégio.
        </p>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full mt-8 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-xl shadow-blue-900/20"
      >
        {saving ? <RefreshCw className="animate-spin" size={18} /> : <Save size={18} />}
        Aplicar Novas Regras
      </button>
    </div>
  );
}

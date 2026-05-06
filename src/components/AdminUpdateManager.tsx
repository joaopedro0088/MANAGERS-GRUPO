import React, { useState } from 'react';
import { addSystemLog } from '../services/generatorService';
import { auth } from '../lib/firebase';
import { Send, Newspaper, Shield, Info } from 'lucide-react';
import { cn } from '../lib/utils';

export default function AdminUpdateManager() {
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'news' | 'system_fix'>('news');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || !auth.currentUser) return;

    setLoading(true);
    try {
      await addSystemLog(
        auth.currentUser.uid,
        auth.currentUser.displayName || 'Admin',
        type,
        description.trim()
      );
      setDescription('');
      alert('Atualização publicada no log global!');
    } catch (err) {
      console.error(err);
      alert('Erro ao publicar log.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#161616] border border-white/5 rounded-3xl p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-green-500/10 rounded-xl flex items-center justify-center text-green-500">
          <Newspaper size={20} />
        </div>
        <div>
          <h3 className="text-xl font-bold">Publicar Novidade/Correção</h3>
          <p className="text-xs text-gray-500">Isso aparecerá no Log de Atualizações para todos os usuários.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex gap-2">
          {[
            { id: 'news', label: 'Novidade', icon: Newspaper, color: 'text-green-400' },
            { id: 'system_fix', label: 'Correção', icon: Shield, color: 'text-red-400' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setType(t.id as any)}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border transition-all text-sm font-bold uppercase",
                type === t.id 
                  ? "bg-white/10 border-white/20 text-white" 
                  : "bg-white/5 border-transparent text-gray-500 hover:bg-white/8"
              )}
            >
              <t.icon size={16} className={t.color} />
              {t.label}
            </button>
          ))}
        </div>

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descreva a mudança ou novidade..."
          className="w-full bg-white/5 border border-white/5 rounded-2xl p-4 text-sm outline-none focus:border-purple-primary transition-all min-h-[100px]"
          maxLength={300}
        />

        <button
          type="submit"
          disabled={loading || !description.trim()}
          className="w-full bg-purple-primary py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-purple-600 transition-all disabled:opacity-50"
        >
          {loading ? <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : <Send size={18} />}
          Publicar Atualização
        </button>
      </form>
    </div>
  );
}

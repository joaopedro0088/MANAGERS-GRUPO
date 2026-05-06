import React, { useState, useEffect } from 'react';
import { syncGeneratorLists, updateGeneratorLists } from '../services/generatorService';
import { GeneratorLists } from '../types';
import { Plus, Trash2, Save, RefreshCw, List } from 'lucide-react';
import { auth } from '../lib/firebase';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

type Category = keyof Omit<GeneratorLists, 'updatedAt'>;

export default function AdminGenerator() {
  const [lists, setLists] = useState<GeneratorLists | null>(null);
  const [activeCategory, setActiveCategory] = useState<Category>('times');
  const [newItem, setNewItem] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    syncGeneratorLists().then(setLists);
  }, []);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.trim() || !lists) return;
    
    if (lists[activeCategory].includes(newItem.trim())) {
      alert('Item já existe nesta lista.');
      return;
    }

    const updated = {
      ...lists,
      [activeCategory]: [...lists[activeCategory], newItem.trim()]
    };
    setLists(updated);
    setNewItem('');
  };

  const handleRemoveItem = (index: number) => {
    if (!lists) return;
    const updated = {
      ...lists,
      [activeCategory]: lists[activeCategory].filter((_, i) => i !== index)
    };
    setLists(updated);
  };

  const handleSave = async () => {
    if (!lists || !auth.currentUser) return;
    setSaving(true);
    try {
      await updateGeneratorLists(lists, auth.currentUser.uid, auth.currentUser.displayName || 'Admin');
      alert('Listas atualizadas com sucesso!');
    } catch (err) {
      console.error(err);
      alert('Erro ao salvar no servidor.');
    } finally {
      setSaving(false);
    }
  };

  if (!lists) return null;

  const categories: { id: Category; label: string }[] = [
    { id: 'times', label: 'Times' },
    { id: 'objetivos', label: 'Objetivos' },
    { id: 'regras', label: 'Regras' },
    { id: 'estilos', label: 'Estilos' },
    { id: 'dificuldades', label: 'Dificuldades' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-primary/10 rounded-xl flex items-center justify-center text-purple-primary">
            <List size={20} />
          </div>
          <div>
            <h3 className="text-xl font-bold">Listas do Gerador</h3>
            <p className="text-xs text-gray-500">Gerencie os dados que alimentam o gerador offline.</p>
          </div>
        </div>
        <button 
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 bg-purple-primary px-6 py-2 rounded-xl font-bold text-sm hover:bg-purple-600 transition-all disabled:opacity-50"
        >
          {saving ? <RefreshCw className="animate-spin" size={16} /> : <Save size={16} />}
          Salvar no Banco
        </button>
      </div>

      <div className="grid md:grid-cols-4 gap-6">
        {/* Sidebar categories */}
        <div className="space-y-2">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={cn(
                "w-full text-left px-4 py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-between",
                activeCategory === cat.id ? "bg-purple-primary text-white" : "bg-white/5 text-gray-400 hover:bg-white/10"
              )}
            >
              {cat.label}
              <span className="text-[10px] opacity-60 bg-black/20 px-2 py-0.5 rounded-full">{lists[cat.id].length}</span>
            </button>
          ))}
        </div>

        {/* List items */}
        <div className="md:col-span-3 bg-[#161616] border border-white/5 rounded-3xl p-6">
          <form onSubmit={handleAddItem} className="flex gap-2 mb-6">
            <input 
              type="text" 
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              placeholder={`Adicionar novo ${activeCategory}...`}
              className="flex-1 bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-sm outline-none focus:border-purple-primary transition-all"
            />
            <button type="submit" className="bg-white/10 p-3 rounded-xl hover:bg-white/20 transition-all">
              <Plus size={20} />
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {lists[activeCategory].map((item, idx) => (
              <motion.div 
                layout
                key={item}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center justify-between bg-white/5 p-3 rounded-xl border border-white/5 group"
              >
                <span className="text-xs font-medium text-gray-300">{item}</span>
                <button 
                  onClick={() => handleRemoveItem(idx)}
                  className="text-gray-600 hover:text-red-500 transition-colors p-1"
                >
                  <Trash2 size={14} />
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

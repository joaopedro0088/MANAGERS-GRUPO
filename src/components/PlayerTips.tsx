import React, { useState } from 'react';
import { askFoxBot } from '../services/botService';
import { Search, MapPin, DollarSign, Target, UserPlus, Sparkles, Loader2, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import Markdown from 'react-markdown';

export default function PlayerTips() {
  const [query, setQuery] = useState('');
  const [tips, setTips] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const fetchTips = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!query.trim() && !loading) return;
    
    setLoading(true);
    try {
      const response = await askFoxBot(`Sugira jogadores com base nisso: ${query}`, 'players');
      setTips(response);
    } catch (err) {
      console.error(err);
      setTips("Erro ao buscar olheiros. Tente novamente!");
    } finally {
      setLoading(false);
    }
  };

  const quickSearches = [
    "Wonderkids Baratos",
    "Zagueiros Rápidos",
    "Atacantes FM24",
    "Goleiros Promissores",
    "Livre no mercado"
  ];

  return (
    <div className="max-w-2xl mx-auto pb-20">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-500">
          <Target size={24} />
        </div>
        <div>
          <h2 className="text-2xl font-display font-bold italic">Dicas de Craques</h2>
          <p className="text-xs text-gray-500">O olheiro definitivo para seu time.</p>
        </div>
      </div>

      {/* Input Area */}
      <div className="bg-[#161616] border border-white/5 rounded-3xl p-6 mb-8">
        <form onSubmit={fetchTips} className="relative mb-6">
          <input 
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ex: 'Atacante brasileiro até 5M' ou 'Lateral FM24'..."
            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-sm focus:border-blue-500 outline-none transition-all"
          />
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
          <button 
            type="submit"
            disabled={loading || !query.trim()}
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-blue-500 text-white p-2 rounded-xl disabled:opacity-50"
          >
            {loading ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={20} />}
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {quickSearches.map(s => (
            <button 
              key={s}
              onClick={() => { setQuery(s); }}
              className="px-3 py-1.5 rounded-full bg-white/5 border border-white/5 text-[10px] font-bold text-gray-400 hover:bg-blue-500/10 hover:text-blue-500 hover:border-blue-500/20 transition-all"
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="py-20 text-center"
          >
            <Loader2 className="animate-spin mx-auto mb-4 text-blue-500" size={40} />
            <p className="text-sm font-medium text-gray-500">O Fox Scout está analisando o mercado...</p>
          </motion.div>
        ) : tips ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="bg-[#161616] border border-white/5 rounded-3xl p-6 md:p-8 markdown-body">
              <Markdown>{tips}</Markdown>
            </div>
            
            <div className="flex items-center gap-3 p-4 bg-blue-500/5 border border-blue-500/10 rounded-2xl">
              <Info size={16} className="text-blue-500 shrink-0" />
              <p className="text-[10px] text-gray-400">
                Estas sugestões são baseadas em dados médios de jogos de manager. Os preços e a disponibilidade podem variar conforme a base de dados do seu jogo.
              </p>
            </div>
          </motion.div>
        ) : (
          <div className="py-20 text-center opacity-30">
            <UserPlus size={48} className="mx-auto mb-4" />
            <p className="text-sm">Pesquise por uma posição ou orçamento acima.</p>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

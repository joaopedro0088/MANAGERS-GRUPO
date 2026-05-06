import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { 
  collection, 
  query, 
  limit, 
  getDocs,
  orderBy
} from 'firebase/firestore';
import { GameSave } from '../types';
import { Search, Trophy, Filter, ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

export default function Explore() {
  const [saves, setSaves] = useState<GameSave[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSaves() {
      const q = query(collection(db, 'saves'), orderBy('createdAt', 'desc'), limit(30));
      const res = await getDocs(q);
      setSaves(res.docs.map(d => ({ id: d.id, ...d.data() })) as GameSave[]);
      setLoading(false);
    }
    fetchSaves();
  }, []);

  const filteredSaves = saves.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.team.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.game.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <h2 className="text-4xl font-display font-bold">Explorar</h2>
        <div className="relative flex-1 max-w-md">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
          <input 
            type="text"
            placeholder="Buscar times, jogos ou táticas..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#161616] border border-white/5 rounded-2xl py-4 pl-12 pr-4 outline-none focus:border-purple-primary transition-all"
          />
        </div>
      </header>

      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
        {['Todos', 'Football Manager', 'World Soccer Champs', 'Especial'].map(cat => (
          <button key={cat} className="px-6 py-2 bg-white/5 hover:bg-white/10 rounded-full text-sm font-bold whitespace-nowrap transition-colors">
            {cat}
          </button>
        ))}
        <button className="p-2 bg-purple-primary/10 text-purple-primary rounded-full ml-auto">
          <Filter size={18} />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          [1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="bg-[#161616] h-80 rounded-3xl animate-pulse" />
          ))
        ) : filteredSaves.map((save) => (
          <ExploreSaveCard key={save.id} save={save} />
        ))}
      </div>
    </div>
  );
}

const ExploreSaveCard: React.FC<{ save: GameSave }> = ({ save }) => {
  return (
    <motion.div 
      whileHover={{ y: -5 }}
      className="bg-[#161616] border border-white/5 rounded-3xl overflow-hidden group hover:border-purple-primary/50 transition-all cursor-pointer"
    >
      <div className="aspect-[4/5] relative">
        <img 
          src={save.prints[0] || `https://api.dicebear.com/7.x/identicon/svg?seed=${save.id}`} 
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover grayscale-[20%] group-hover:grayscale-0 transition-all duration-500" 
          alt={save.name}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black-dark via-transparent to-black/20"></div>
        
        <div className="absolute top-4 right-4">
          <div className="w-10 h-10 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center text-white border border-white/20">
             <ArrowUpRight size={20} />
          </div>
        </div>

        <div className="absolute bottom-6 left-6 right-6">
          <span className="text-[10px] font-black uppercase tracking-widest text-purple-primary bg-purple-primary/20 px-2 py-1 rounded mb-3 inline-block">
            {save.game}
          </span>
          <h3 className="text-xl font-bold mb-1 leading-tight">{save.name}</h3>
          <p className="text-xs text-gray-400 font-medium">{save.team} • Temp. {save.season}</p>
        </div>
      </div>
      <div className="p-4 bg-[#1F1F1F] flex items-center justify-between">
         <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-purple-primary/20" />
            <span className="text-[10px] font-bold text-gray-500">{save.authorName}</span>
         </div>
         <div className="flex items-center gap-1 text-[10px] font-bold">
            <Trophy size={12} className="text-yellow-500" />
             {save.likesCount}
         </div>
      </div>
    </motion.div>
  );
}

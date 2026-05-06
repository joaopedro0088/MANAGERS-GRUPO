import { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, orderBy, limit, onSnapshot, getDocs, where, Timestamp } from 'firebase/firestore';
import { Trophy, Heart, Flame, Medal, ChevronRight } from 'lucide-react';
import { Post, GameSave as Save } from '../types';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

export default function Ranking() {
  const [topSaves, setTopSaves] = useState<Save[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simplified Ranking: Get top liked from all time but label as "Elite Sagas"
    const savesQuery = query(
      collection(db, 'saves'),
      orderBy('likesCount', 'desc'),
      limit(3)
    );

    const unsubSaves = onSnapshot(savesQuery, (snap) => {
      setTopSaves(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Save)));
      setLoading(false);
    });

    return () => {
      unsubSaves();
    };
  }, []);

  if (loading) return null;

  return (
    <div className="space-y-8">
      {/* Top Saves Section */}
      <section>
        <div className="flex items-center justify-between mb-4 px-2">
          <div className="flex items-center gap-2">
            <Trophy size={16} className="text-yellow-500" />
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">Elite Sagas</h3>
          </div>
          <span className="text-[10px] bg-yellow-500/10 text-yellow-500 px-2 py-0.5 rounded-full font-bold">SEMANAL</span>
        </div>

        <div className="space-y-3">
          {topSaves.map((save, idx) => (
            <motion.div 
              key={save.id}
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: idx * 0.1 }}
              className="group p-3 bg-[#161616] border border-white/5 rounded-2xl flex items-center gap-3 hover:border-purple-primary/30 transition-all cursor-pointer"
            >
              <div className="relative">
                <div className="w-10 h-10 rounded-xl bg-purple-primary/10 flex items-center justify-center font-display font-bold text-lg text-purple-primary">
                  {idx === 0 ? <Medal size={20} className="text-yellow-500" /> : idx + 1}
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold truncate group-hover:text-purple-primary transition-colors">{save.name}</h4>
                <div className="flex items-center gap-2 text-[10px] text-gray-500 font-medium">
                  <span>{save.team}</span>
                  <span>•</span>
                  <span className="flex items-center gap-0.5">
                    <Heart size={10} className="fill-current" /> {save.likesCount}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
          {topSaves.length === 0 && (
             <p className="text-[10px] text-gray-600 text-center italic py-2">Nenhum save ranqueado ainda.</p>
          )}
        </div>
      </section>

      <div className="bg-gradient-to-br from-purple-primary/20 to-transparent p-4 rounded-3xl border border-purple-primary/10">
         <h4 className="text-xs font-bold text-white mb-1">Hall da Fama Fox</h4>
         <p className="text-[10px] text-gray-400 mb-3">Managers nível 10+ ganham destaque exclusivo no topo do ranking.</p>
         <button className="w-full h-8 flex items-center justify-center gap-1 text-[10px] font-bold bg-white/5 hover:bg-white/10 rounded-xl transition-all">
           Ver Ranking Global <ChevronRight size={12} />
         </button>
      </div>
    </div>
  );
}

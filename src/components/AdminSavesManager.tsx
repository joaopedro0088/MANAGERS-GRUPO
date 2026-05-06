import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, getDocs, query, orderBy, deleteDoc, doc, updateDoc, limit } from 'firebase/firestore';
import { Trophy, Trash2, Star, Eye, Filter, Search } from 'lucide-react';
import { cn } from '../lib/utils';

export default function AdminSavesManager() {
  const [saves, setSaves] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'popular' | 'recent'>('recent');

  useEffect(() => {
    fetchSaves();
  }, [filter]);

  const fetchSaves = async () => {
    setLoading(true);
    try {
      const q = query(
        collection(db, 'saves'), 
        orderBy(filter === 'popular' ? 'likesCount' : 'createdAt', 'desc'),
        limit(50)
      );
      const snap = await getDocs(q);
      setSaves(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Excluir este save permanentemente?')) return;
    try {
      await deleteDoc(doc(db, 'saves', id));
      setSaves(saves.filter(s => s.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleHighlight = async (id: string, current: boolean) => {
    try {
      await updateDoc(doc(db, 'saves', id), { isHighlighted: !current });
      setSaves(saves.map(s => s.id === id ? { ...s, isHighlighted: !current } : s));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#161616] p-6 rounded-3xl border border-white/5">
        <div>
          <h3 className="text-xl font-bold flex items-center gap-2">
            <Trophy className="text-yellow-600" size={24} />
            Gestão de Projetos (Saves)
          </h3>
          <p className="text-xs text-gray-500 mt-1 uppercase tracking-widest font-medium">Controle total sobre o patrimônio intelectual da Fox.</p>
        </div>
        
        <div className="flex bg-white/5 p-1 rounded-xl">
           {[
             { id: 'recent', label: 'Recentes' },
             { id: 'popular', label: 'Populares' }
           ].map(t => (
             <button
              key={t.id}
              onClick={() => setFilter(t.id as any)}
              className={cn(
                "px-4 py-2 rounded-lg text-[10px] font-bold uppercase transition-all",
                filter === t.id ? "bg-white/10 text-white" : "text-gray-500 hover:text-gray-300"
              )}
             >
               {t.label}
             </button>
           ))}
        </div>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-3 gap-4">
           {[1,2,3,4,5,6].map(i => <div key={i} className="h-40 bg-white/5 rounded-3xl animate-pulse" />)}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {saves.map(save => (
            <div key={save.id} className="bg-[#161616] border border-white/5 rounded-3xl p-5 group hover:border-yellow-600/30 transition-all">
               <div className="flex justify-between items-start mb-4">
                  <div>
                    <h4 className="font-bold text-sm text-white line-clamp-1">{save.teamName}</h4>
                    <p className="text-[10px] text-gray-500 font-mono">{save.leagueName}</p>
                  </div>
                  <div className="flex gap-1">
                     <button 
                      onClick={() => handleToggleHighlight(save.id, save.isHighlighted)}
                      className={cn(
                        "p-2 rounded-lg transition-all",
                        save.isHighlighted ? "bg-yellow-600/20 text-yellow-500" : "bg-white/5 text-gray-600 hover:text-yellow-500"
                      )}
                     >
                       <Star size={14} fill={save.isHighlighted ? "currentColor" : "none"} />
                     </button>
                     <button 
                      onClick={() => handleDelete(save.id)}
                      className="p-2 bg-white/5 text-gray-600 hover:text-red-500 rounded-lg transition-all"
                     >
                       <Trash2 size={14} />
                     </button>
                  </div>
               </div>

               <div className="flex items-center justify-between mt-auto pt-4 border-t border-white/5">
                  <div className="flex items-center gap-3">
                     <div className="flex items-center gap-1 text-[10px] text-gray-500">
                        <Eye size={12} />
                        {save.viewsCount || 0}
                     </div>
                     <div className="flex items-center gap-1 text-[10px] text-gray-500">
                        <Star size={12} className="text-yellow-600" />
                        {save.likesCount || 0}
                     </div>
                  </div>
                  <p className="text-[9px] text-gray-600 font-bold uppercase">{new Date(save.createdAt).toLocaleDateString()}</p>
               </div>
            </div>
          ))}
          {saves.length === 0 && (
            <div className="col-span-full py-20 text-center text-gray-600 text-sm">
               Nenhum save encontrado nos registros.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

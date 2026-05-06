import React, { useState, useEffect } from 'react';
import { db, auth } from '../lib/firebase';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  doc, 
  getDoc 
} from 'firebase/firestore';
import { Bookmark } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

export default function SavedContent() {
  const [activeTab, setActiveTab] = useState<'posts' | 'saves'>('posts');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSaved() {
      if (!auth.currentUser) return;
      setLoading(true);
      try {
        const q = query(
          collection(db, 'favorites'),
          where('userId', '==', auth.currentUser.uid),
          where('targetType', '==', activeTab === 'posts' ? 'post' : 'save')
        );
        const snapshot = await getDocs(q);
        const fetchedItems = await Promise.all(
          snapshot.docs.map(async (fDoc) => {
            const data = fDoc.data();
            const targetRef = doc(db, activeTab === 'posts' ? 'posts' : 'saves', data.targetId);
            const targetSnap = await getDoc(targetRef);
            return targetSnap.exists() ? { id: targetSnap.id, ...targetSnap.data() } : null;
          })
        );
        setItems(fetchedItems.filter(i => i !== null));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchSaved();
  }, [activeTab]);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-12 h-12 bg-purple-primary/10 text-purple-primary rounded-2xl flex items-center justify-center">
          <Bookmark size={24} />
        </div>
        <div>
          <h2 className="text-3xl font-display font-bold">Meus Salvos</h2>
          <p className="text-gray-500 uppercase text-[10px] font-bold tracking-[0.2em]">Biblioteca Pessoal</p>
        </div>
      </div>

      <div className="flex gap-2 mb-8 bg-[#161616] p-1.5 rounded-2xl w-fit border border-white/5">
        <button 
          onClick={() => setActiveTab('posts')}
          className={cn(
            "px-6 py-2.5 rounded-xl text-sm font-bold transition-all",
            activeTab === 'posts' ? "bg-purple-primary text-white shadow-lg shadow-purple-900/20" : "text-gray-500 hover:text-white"
          )}
        >
          Postagens
        </button>
        <button 
          onClick={() => setActiveTab('saves')}
          className={cn(
            "px-6 py-2.5 rounded-xl text-sm font-bold transition-all",
            activeTab === 'saves' ? "bg-purple-primary text-white shadow-lg shadow-purple-900/20" : "text-gray-500 hover:text-white"
          )}
        >
          Saves & Táticas
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map(i => (
             <div key={i} className="bg-[#161616] rounded-3xl h-64 animate-pulse border border-white/5" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-24 bg-[#161616] rounded-3xl border border-dashed border-white/10">
          <Bookmark size={48} className="mx-auto mb-4 text-gray-700" />
          <p className="text-gray-500">Você ainda não salvou nada aqui.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {items.map((item) => (
            <SavedItemCard key={item.id} item={item} type={activeTab} />
          ))}
        </div>
      )}
    </div>
  );
}

const SavedItemCard: React.FC<{ item: any; type: 'posts' | 'saves' }> = ({ item, type }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-[#161616] border border-white/5 rounded-3xl overflow-hidden hover:border-purple-primary/30 transition-all group"
    >
      {item.imageUrl || (item.prints && item.prints[0]) ? (
        <div className="aspect-video relative overflow-hidden bg-black-dark">
          <img 
            src={item.imageUrl || item.prints[0]} 
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
            alt="Preview"
          />
        </div>
      ) : (
        <div className="aspect-video bg-[#1F1F1F] flex items-center justify-center">
           <Bookmark size={32} className="text-gray-800" />
        </div>
      )}
      
      <div className="p-6">
        <div className="flex items-center gap-2 mb-3">
          <img 
            src={item.authorPhoto || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${item.authorId}`} 
            className="w-6 h-6 rounded-full bg-white/10"
            alt="Author"
          />
          <span className="text-xs text-gray-400 font-medium">{item.authorName}</span>
        </div>
        <h4 className="font-bold text-lg mb-2 line-clamp-2">{type === 'posts' ? item.text : item.name}</h4>
      </div>
    </motion.div>
  );
}

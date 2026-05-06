import React, { useState, useEffect } from 'react';
import { auth, db } from '../lib/firebase';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  orderBy,
  doc,
  getDoc
} from 'firebase/firestore';
import { useAuth } from '../hooks/useAuth';
import { Post as PostType, GameSave } from '../types';
import { Settings, Grid, Trophy, MessageSquare, Edit3, Star, Zap, Award } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';
import { getXpProgress } from '../lib/xp';

export default function Profile() {
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState<'posts' | 'saves'>('posts');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const xpProgress = profile ? getXpProgress(profile.xp || 0) : 0;

  useEffect(() => {
    async function fetchUserContent() {
      if (!user) return;
      setLoading(true);
      try {
        const collectionName = activeTab === 'posts' ? 'posts' : 'saves';
        const q = query(
          collection(db, collectionName),
          where('authorId', '==', user.uid),
          orderBy('createdAt', 'desc')
        );
        const snapshot = await getDocs(q);
        setItems(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchUserContent();
  }, [user, activeTab]);

  if (!profile) return null;

  return (
    <div className="max-w-4xl mx-auto pb-20">
      {/* Header Profile */}
      <section className="relative mb-12">
        <div className="h-48 w-full rounded-3xl bg-gradient-to-r from-purple-primary/20 via-[#161616] to-[#0A0A0A] border border-white/5 relative overflow-hidden">
           <div className="absolute top-4 right-4">
              <button className="p-2 bg-black/40 backdrop-blur-md rounded-xl border border-white/10 hover:bg-black/60 transition-colors">
                <Settings size={20} />
              </button>
           </div>
        </div>
        
        <div className="px-8 -mt-16 relative flex flex-col md:flex-row md:items-end gap-6 pb-8 border-b border-white/5">
          <div className="relative">
            <img 
              src={profile.photoURL} 
              className="w-32 h-32 rounded-3xl border-4 border-black-dark bg-black shadow-2xl" 
              alt={profile.displayName}
            />
            <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-purple-primary rounded-xl flex items-center justify-center border-4 border-black-dark">
                <span className="text-white font-black text-xs">{profile.level || 1}</span>
            </div>
          </div>
          
          <div className="flex-1">
            <div className="flex items-center gap-4 mb-2">
              <h2 className="text-3xl font-display font-bold">{profile.displayName}</h2>
              <button className="px-4 py-1.5 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold transition-all flex items-center gap-2">
                <Edit3 size={14} />
                Editar Perfil
              </button>
            </div>
            
            {/* Level & XP Bar */}
            <div className="max-w-xs mb-4">
              <div className="flex justify-between items-center mb-1">
                <span className="text-[10px] font-black text-purple-primary uppercase tracking-widest flex items-center gap-1">
                  <Zap size={10} fill="currentColor" /> Nível {profile.level || 1}
                </span>
                <span className="text-[10px] font-bold text-gray-500">{Math.round(xpProgress)}% XP</span>
              </div>
              <div className="h-2 bg-white/5 rounded-full overflow-hidden border border-white/5">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${xpProgress}%` }}
                  className="h-full bg-purple-primary shadow-[0_0_10px_rgba(168,85,247,0.5)]"
                />
              </div>
            </div>

            <p className="text-gray-400 text-sm mb-4 max-w-lg">{profile.bio || "Neste estádio, apenas táticas de elite são permitidas."}</p>
            
            <div className="flex gap-6 mb-6">
              <div className="text-center md:text-left">
                <p className="text-xl font-bold">{profile.followersCount || 0}</p>
                <p className="text-xs text-gray-500 uppercase font-black">Seguidores</p>
              </div>
              <div className="text-center md:text-left">
                <p className="text-xl font-bold">{profile.followingCount || 0}</p>
                <p className="text-xs text-gray-500 uppercase font-black">Seguindo</p>
              </div>
              <div className="text-center md:text-left">
                <p className="text-xl font-bold">{items.length}</p>
                <p className="text-xs text-gray-500 uppercase font-black">{activeTab === 'posts' ? 'Posts' : 'Saves'}</p>
              </div>
            </div>

            {/* Achievements Snippet */}
            <div className="flex gap-2">
              {profile.achievements?.slice(0, 5).map((ach) => (
                <div key={ach.id} title={ach.title} className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-lg hover:scale-110 transition-transform cursor-help">
                  {ach.icon}
                </div>
              ))}
              {(!profile.achievements || profile.achievements.length === 0) && (
                <div className="text-[10px] text-gray-600 flex items-center gap-1">
                  <Award size={12} /> Desbloqueie sua primeira conquista postando um save!
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Stats Quick View */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="p-4 rounded-2xl bg-[#161616] border border-white/5 text-center">
            <p className="text-gray-500 text-[10px] uppercase font-black mb-1">Caves Populares</p>
            <p className="text-xl font-bold text-yellow-500">{items.filter(i => i.likesCount > 5).length}</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#161616] border border-white/5 text-center">
            <p className="text-gray-500 text-[10px] uppercase font-black mb-1">XP Total</p>
            <p className="text-xl font-bold text-purple-primary">{profile.xp || 0}</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#161616] border border-white/5 text-center">
            <p className="text-gray-500 text-[10px] uppercase font-black mb-1">Dicas Dadas</p>
            <p className="text-xl font-bold text-blue-500">{items.filter(i => i.category === 'tip').length}</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#161616] border border-white/5 text-center">
            <p className="text-gray-500 text-[10px] uppercase font-black mb-1">Último Login</p>
            <p className="text-[10px] font-bold text-gray-400 mt-2">{profile.lastActivityDate || 'Hoje'}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 mb-8">
        <button 
          onClick={() => setActiveTab('posts')}
          className={cn(
            "flex items-center gap-2 px-6 py-2 rounded-xl text-sm font-bold transition-all",
            activeTab === 'posts' ? "bg-purple-primary text-white" : "text-gray-500 hover:text-white"
          )}
        >
          <Grid size={18} />
          Postagens
        </button>
        <button 
          onClick={() => setActiveTab('saves')}
          className={cn(
            "flex items-center gap-2 px-6 py-2 rounded-xl text-sm font-bold transition-all",
            activeTab === 'saves' ? "bg-purple-primary text-white" : "text-gray-500 hover:text-white"
          )}
        >
          <Trophy size={18} />
          Meus Saves
        </button>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {loading ? (
          [1, 2, 3, 4].map(i => (
            <div key={i} className="bg-[#161616] h-64 rounded-3xl animate-pulse" />
          ))
        ) : items.length === 0 ? (
          <div className="col-span-full py-20 text-center bg-[#161616] rounded-3xl border border-dashed border-white/10">
             <p className="text-gray-500">Ainda não há conteúdo por aqui.</p>
          </div>
        ) : (
          items.map((item) => (
            <ProfileItemCard key={item.id} item={item} type={activeTab} />
          ))
        )}
      </div>
    </div>
  );
}

const ProfileItemCard: React.FC<{ item: any; type: 'posts' | 'saves' }> = ({ item, type }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-[#161616] border border-white/5 rounded-3xl overflow-hidden group hover:border-purple-primary/30 transition-all"
    >
      <div className="aspect-video relative overflow-hidden bg-black-dark">
         {(item.imageUrl || (item.prints && item.prints[0])) ? (
           <img 
             src={item.imageUrl || item.prints[0]} 
             className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
             alt="Preview"
           />
         ) : (
           <div className="w-full h-full flex items-center justify-center p-8 bg-gradient-to-br from-purple-primary/10 to-transparent">
              <p className="text-sm text-center text-gray-500 line-clamp-3">{item.text || item.objective}</p>
           </div>
         )}
      </div>
      <div className="p-6">
        <h4 className="font-bold text-lg mb-2 line-clamp-1">{type === 'posts' ? (item.text || 'Postagem') : item.name}</h4>
        {type === 'saves' && (
          <div className="flex gap-2">
            <span className="text-[10px] font-black uppercase text-purple-primary bg-purple-primary/10 px-2 py-1 rounded">{item.team}</span>
            <span className="text-[10px] font-black uppercase text-gray-500 bg-white/5 px-2 py-1 rounded">{item.game}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

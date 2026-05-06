import React, { useState, useEffect } from 'react';
import { auth, db, storage } from '../lib/firebase';
import { doc, getDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { updateProfile } from 'firebase/auth';
import { 
  Settings as SettingsIcon, 
  User, 
  Camera, 
  Save, 
  CheckCircle, 
  Shield, 
  Bell, 
  Clock,
  Loader2,
  Trash2,
  MessageCircle
} from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { UserProfile } from '../types';
import { LIMITS } from '../lib/limits';

export default function Settings() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);
  
  const user = auth.currentUser;

  useEffect(() => {
    if (!user) return;
    
    const unsub = onSnapshot(doc(db, 'users', user.uid), (snap) => {
      if (snap.exists()) {
        const data = snap.data() as UserProfile;
        setProfile(data);
        setDisplayName(data.displayName || '');
      }
    });

    return () => unsub();
  }, [user]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || loading) return;

    setLoading(true);
    try {
      // Update Firebase Auth
      await updateProfile(user, { displayName });
      
      // Update Firestore
      await updateDoc(doc(db, 'users', user.uid), {
        displayName,
        updatedAt: new Date().toISOString()
      });

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error(err);
      alert('Erro ao atualizar perfil.');
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setUploading(true);
    try {
      const storageRef = ref(storage, `avatars/${user.uid}`);
      await uploadBytes(storageRef, file);
      const photoURL = await getDownloadURL(storageRef);

      await updateProfile(user, { photoURL });
      await updateDoc(doc(db, 'users', user.uid), { 
        photoURL,
        updatedAt: new Date().toISOString()
      });
      
    } catch (err) {
      console.error(err);
      alert('Erro ao carregar foto.');
    } finally {
      setUploading(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];
  const postUsage = profile?.lastActivityDate === today ? (profile?.dailyPostCount || 0) : 0;
  const iaUsage = profile?.lastActivityDate === today ? (profile?.dailyAICount || 0) : 0;

  return (
    <div className="max-w-4xl mx-auto pb-20">
      <div className="flex items-center gap-3 mb-10">
        <div className="w-12 h-12 bg-purple-primary/10 text-purple-primary rounded-2xl flex items-center justify-center">
          <SettingsIcon size={24} />
        </div>
        <div>
          <h2 className="text-4xl font-display font-bold">Configurações</h2>
          <p className="text-gray-500 text-sm">Gerencie sua conta e visualize suas estatísticas Fox.</p>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          {/* Profile Section */}
          <section className="bg-[#161616] border border-white/5 rounded-3xl p-8">
            <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
              <User size={18} className="text-purple-primary" />
              Perfil do Manager
            </h3>

            <div className="flex items-center gap-6 mb-8">
              <div className="relative group">
                <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-purple-primary/20">
                  <img 
                    src={user?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.uid}`} 
                    className="w-full h-full object-cover" 
                    alt="Avatar" 
                  />
                </div>
                <label className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer rounded-full">
                  <Camera size={20} className="text-white" />
                  <input type="file" className="hidden" accept="image/*" onChange={handlePhotoUpload} disabled={uploading} />
                </label>
                {uploading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full">
                    <Loader2 className="animate-spin text-purple-primary" />
                  </div>
                )}
              </div>
              <div>
                <p className="text-sm font-bold text-white">{user?.email}</p>
                <p className="text-xs text-gray-500 mt-1">Sua foto é visível em seus posts e dossiers.</p>
              </div>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest ml-2 mb-2 block">Nome de Manager</label>
                <input 
                  type="text" 
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full bg-[#1F1F1F] border border-white/5 p-4 rounded-xl outline-none focus:border-purple-primary transition-all text-sm font-bold"
                  placeholder="Seu nome no jogo"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-purple-primary hover:bg-purple-600 h-14 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-purple-900/20 disabled:opacity-50"
              >
                {loading ? <Loader2 className="animate-spin" /> : (success ? <CheckCircle size={20} /> : <Save size={20} />)}
                {success ? 'Perfil Atualizado!' : 'Salvar Alterações'}
              </button>
            </form>
          </section>

          {/* Account Security Info (Read Only for now) */}
          <section className="bg-[#161616] border border-white/5 rounded-3xl p-8">
            <h3 className="text-lg font-bold mb-6 flex items-center gap-2 text-red-400">
              <Shield size={18} />
              Segurança Fox
            </h3>
            <p className="text-sm text-gray-500 mb-6">Suas credenciais são protegidas pelo Firebase Auth de última geração.</p>
            <div className="flex items-center gap-4 p-4 bg-red-500/5 border border-red-500/10 rounded-2xl opacity-50 cursor-not-allowed">
              <Trash2 className="text-red-500" size={20} />
              <div className="flex-1">
                 <p className="text-sm font-bold">Solicitar Exclusão de Dados</p>
                 <p className="text-xs text-gray-500">Temporariamente indisponível via web.</p>
              </div>
            </div>
          </section>
        </div>

        {/* Support section removed as requested */}
        <div className="space-y-6">
          <section className="bg-[#161616] border border-white/5 rounded-3xl p-6">
            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-6 flex items-center gap-2">
              <Clock size={14} />
              Cotas de Uso Hoje
            </h4>
            
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                   <span className="text-gray-400">Postagens</span>
                   <span className="font-bold">{postUsage} / {LIMITS.POSTS_PER_DAY}</span>
                </div>
                <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                   <motion.div 
                     initial={{ width: 0 }}
                     animate={{ width: `${(postUsage / LIMITS.POSTS_PER_DAY) * 100}%` }}
                     className="h-full bg-purple-primary"
                   />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                   <span className="text-gray-400">Consultas IA</span>
                   <span className="font-bold">{iaUsage} / {LIMITS.IA_PER_DAY}</span>
                </div>
                <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                   <motion.div 
                     initial={{ width: 0 }}
                     animate={{ width: `${(iaUsage / LIMITS.IA_PER_DAY) * 100}%` }}
                     className="h-full bg-blue-500"
                   />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                   <span className="text-gray-400">Dossiers Totais</span>
                   <span className="font-bold">{profile?.totalSaveCount || 0} / {LIMITS.TOTAL_SAVES}</span>
                </div>
                <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                   <motion.div 
                     initial={{ width: 0 }}
                     animate={{ width: `${((profile?.totalSaveCount || 0) / LIMITS.TOTAL_SAVES) * 100}%` }}
                     className="h-full bg-green-500"
                   />
                </div>
              </div>
            </div>
            
            <div className="mt-8 pt-6 border-t border-white/5 flex items-center gap-3">
               <Bell size={16} className="text-purple-primary" />
               <p className="text-[10px] text-gray-500 font-medium">As cotas são resetadas automaticamente à meia-noite.</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

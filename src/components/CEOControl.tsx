import React, { useState, useEffect } from 'react';
import { db, auth } from '../lib/firebase';
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs, query, where, onSnapshot } from 'firebase/firestore';
import { Key, Shield, UserCheck, UserMinus, AlertTriangle, Trophy, Search, CheckCircle, XCircle, Users, Newspaper, List, Settings, BarChart3, History, Ban, Lock as LockIcon } from 'lucide-react';
import { cn } from '../lib/utils';
import { UserProfile } from '../types';
import AdminGenerator from './AdminGenerator';
import AdminUpdateManager from './AdminUpdateManager';
import AdminSettings from './AdminSettings';
import AdminSavesManager from './AdminSavesManager';
import AdminPermissions from './AdminPermissions';

type CEOTab = 'dashboard' | 'users' | 'content' | 'saves' | 'generator' | 'settings' | 'featured' | 'logs' | 'permissions';

export default function CEOControl() {
  const [currentRole, setCurrentRole] = useState<'ceo' | 'admin' | 'moderator' | 'user'>('user');
  const [isAdminRole, setIsAdminRole] = useState(false);
  const [activeTab, setActiveTab] = useState<CEOTab>('dashboard');
  const [isAuth, setIsAuth] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  
  const [searchEmail, setSearchEmail] = useState('');
  const [targetUser, setTargetUser] = useState<UserProfile & { uid: string } | null>(null);
  const [adminList, setAdminList] = useState<{ uid: string; email: string; role: string }[]>([]);
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeToday: 0,
    totalPosts: 0,
    totalSaves: 0,
    totalReports: 0
  });
  const [loading, setLoading] = useState(false);

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 1024;

  useEffect(() => {
    const fetchCurrentRole = async () => {
      const user = auth.currentUser;
      if (!user) return;
      
      const adminEmail = 'andreiaalvesbarbosa06@gmail.com';
      if (user.email === adminEmail) {
        setCurrentRole('ceo');
        setIsAdminRole(true);
      } else {
        const snap = await getDoc(doc(db, 'admins', user.uid));
        if (snap.exists()) {
          const role = snap.data().role;
          setCurrentRole(role);
          setIsAdminRole(role === 'admin' || role === 'ceo');
        }
      }
    };
    fetchCurrentRole();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    const user = auth.currentUser;
    if (!user) return;

    // Fetch user profile for achievements check
    const profileSnap = await getDoc(doc(db, 'users', user.uid));
    const achievementsCount = profileSnap.exists() ? (profileSnap.data() as UserProfile).achievements?.length || 0 : 0;

    if (username === 'joaopedroo' && password === '12345678910haha') {
      setIsAuth(true);
      fetchAdmins();
      fetchStats();
    } else {
      setError('Credenciais de CEO incorretas.');
    }
  };

  const fetchStats = async () => {
    // Simple count (careful at scale, but okay for MVP)
    const users = await getDocs(collection(db, 'users'));
    const posts = await getDocs(collection(db, 'posts'));
    const saves = await getDocs(collection(db, 'saves'));
    const reports = await getDocs(collection(db, 'reports'));
    
    setStats({
      totalUsers: users.size,
      activeToday: users.docs.filter(u => u.data().lastActivityDate === new Date().toISOString().split('T')[0]).length,
      totalPosts: posts.size,
      totalSaves: saves.size,
      totalReports: reports.size
    });
  };

  const fetchAdmins = async () => {
    const snap = await getDocs(collection(db, 'admins'));
    setAdminList(snap.docs.map(doc => ({ uid: doc.id, ...doc.data() } as any)));
  };

  const handleSearchUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchEmail) return;
    setLoading(true);
    try {
      const q = query(collection(db, 'users'), where('email', '==', searchEmail.trim()));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const u = snap.docs[0];
        setTargetUser({ uid: u.id, ...u.data() } as any);
      } else {
        alert('Usuário não encontrado.');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const updateUserStatus = async (uid: string, status: 'active' | 'banned' | 'suspended') => {
    try {
      await setDoc(doc(db, 'users', uid), { status }, { merge: true });
      if (targetUser && targetUser.uid === uid) setTargetUser({ ...targetUser, status });
      alert(`Usuário ${status === 'active' ? 'reativado' : status === 'banned' ? 'banido' : 'suspenso'} com sucesso.`);
    } catch (err) {
      console.error(err);
    }
  };

  const resetLimits = async (uid: string) => {
    try {
      await setDoc(doc(db, 'users', uid), {
        dailyPostCount: 0,
        dailyCommentCount: 0,
        dailyLikeCount: 0,
        dailyGeneratorCount: 0,
        dailyAICount: 0
      }, { merge: true });
      alert('Limites diários resetados.');
    } catch (err) {
      console.error(err);
    }
  };

  const promoteUser = async (role: 'admin' | 'moderator') => {
    if (!targetUser || !isAdminRole) return;
    
    // Only CEO can promote
    if (currentRole !== 'ceo') {
      alert('Apenas o CEO pode promover novos membros.');
      return;
    }

    try {
      await setDoc(doc(db, 'admins', targetUser.uid), {
        email: targetUser.email,
        displayName: targetUser.displayName,
        role,
        promotedAt: new Date().toISOString()
      });
      alert(`${targetUser.displayName} agora é ${role}!`);
      fetchAdmins();
      setTargetUser(null);
      setSearchEmail('');
    } catch (err) {
      console.error(err);
    }
  };

  const demoteUser = async (uid: string, targetRole: string) => {
    if (!confirm('Remover permissões deste usuário?')) return;
    
    // Admin can ONLY demote moderators
    if (currentRole === 'admin' && targetRole !== 'moderator') {
      alert('Administradores só podem remover Moderadores.');
      return;
    }

    try {
      await deleteDoc(doc(db, 'admins', uid));
      fetchAdmins();
      alert('Usuário removido da hierarquia.');
    } catch (err) {
      console.error(err);
    }
  };

  if (!isAuth) {
    return (
      <div className="max-w-md mx-auto py-12">
        <div className="bg-[#161616] border border-yellow-600/30 rounded-3xl p-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5">
            <Shield size={120} />
          </div>
          
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-yellow-600/10 rounded-2xl flex items-center justify-center text-yellow-600 mx-auto mb-4">
              <Key size={32} />
            </div>
            <h3 className="text-2xl font-display font-bold text-white">Autorização de CEO</h3>
            <p className="text-xs text-gray-500 mt-2">Área restrita para gestão de hierarquia Fox.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-[10px] text-gray-500 font-bold uppercase mb-2 block tracking-widest">Usuário CEO</label>
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 outline-none focus:border-yellow-600 transition-all text-sm"
              />
            </div>
            <div>
              <label className="text-[10px] text-gray-500 font-bold uppercase mb-2 block tracking-widest">Senha Mestra</label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 outline-none focus:border-yellow-600 transition-all text-sm"
              />
            </div>

            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-2 text-[10px] text-red-500 font-bold">
                <AlertTriangle size={14} />
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-yellow-600 hover:bg-yellow-700 py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-xl shadow-yellow-900/20 mt-6"
            >
              <Shield size={18} />
              Validar Autoridade
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-white/5 text-center">
            <p className="text-[10px] text-gray-600 italic">
              Acesso exclusivo à alta cúpula da Fox Managers.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (isAuth && isMobile && currentRole === 'ceo') {
    return (
      <div className="max-w-md mx-auto py-20 px-6 text-center">
        <div className="w-20 h-20 bg-yellow-600/10 rounded-3xl flex items-center justify-center text-yellow-600 mx-auto mb-6">
          <Shield size={40} className="animate-pulse" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-4">Acesso CEO Restrito</h2>
        <p className="text-gray-500 text-sm leading-relaxed mb-8">
          Prezado CEO, por questões de segurança e integridade dos dados da Fox Managers, o Painel de Comando Total está disponível apenas em **dispositivos Desktop**.
        </p>
        <div className="p-4 bg-white/5 rounded-2xl border border-white/5 text-[10px] text-gray-500 uppercase tracking-widest font-bold">
          Utilize um Computador para gerenciar a hierarquia.
        </div>
      </div>
    );
  }

  if (isAuth) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto">
        {/* CEO Internal Navigation */}
        <div className="flex border-b border-white/5 overflow-x-auto scrollbar-hide mb-8">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
            { id: 'users', label: 'Usuários', icon: Users },
            { id: 'content', label: 'Moderação', icon: Shield },
            { id: 'saves', label: 'Saves', icon: Trophy },
            { id: 'generator', label: 'Gerador', icon: List },
            { id: 'settings', label: 'Configurações', icon: Settings },
            { id: 'permissions', label: 'Acessos', icon: LockIcon },
            { id: 'featured', label: 'Destaques', icon: Trophy },
            { id: 'logs', label: 'Logs', icon: Newspaper }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as CEOTab)}
              className={cn(
                "flex items-center gap-2 px-6 py-4 border-b-2 transition-all font-bold text-xs uppercase tracking-widest whitespace-nowrap",
                activeTab === tab.id 
                  ? "border-yellow-600 text-yellow-600 bg-yellow-600/5 shadow-[inset_0_-20px_20px_-20px_rgba(202,138,4,0.1)]" 
                  : "border-transparent text-gray-500 hover:text-gray-300"
              )}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
               {[
                 { label: 'Total Usuários', val: stats.totalUsers, icon: Users, color: 'text-blue-500' },
                 { label: 'Ativos Hoje', val: stats.activeToday, icon: UserCheck, color: 'text-green-500' },
                 { label: 'Posts Totais', val: stats.totalPosts, icon: Newspaper, color: 'text-purple-primary' },
                 { label: 'Saves Criados', val: stats.totalSaves, icon: Trophy, color: 'text-yellow-600' },
                 { label: 'Denúncias', val: stats.totalReports, icon: AlertTriangle, color: 'text-red-500' },
               ].map((s, idx) => (
                 <div key={idx} className="bg-[#161616] p-6 rounded-3xl border border-white/5 relative overflow-hidden group">
                   <div className={cn("absolute -right-4 -top-4 opacity-5 group-hover:scale-110 transition-transform", s.color)}>
                      <s.icon size={80} />
                   </div>
                   <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">{s.label}</p>
                   <p className="text-3xl font-display font-bold text-white tabular-nums">{s.val}</p>
                 </div>
               ))}
            </div>

            {/* Recent Activity placeholder layout */}
            <div className="grid md:grid-cols-2 gap-6">
               <div className="bg-[#161616] border border-white/5 rounded-3xl p-6">
                  <h4 className="font-bold mb-4 flex items-center gap-2">
                    <History size={18} className="text-blue-500" />
                    Crescimento Diário
                  </h4>
                  <div className="h-48 flex items-end gap-2 px-2">
                     {[40, 60, 30, 80, 50, 90, 70].map((h, i) => (
                       <div key={i} className="flex-1 bg-blue-500/10 hover:bg-blue-500/30 transition-all rounded-t-lg relative group" style={{ height: `${h}%` }}>
                          <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-white text-black text-[10px] font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                             {Math.floor(stats.totalUsers * (h/100))}
                          </div>
                       </div>
                     ))}
                  </div>
               </div>
               <div className="bg-[#161616] border border-white/5 rounded-3xl p-6">
                  <h4 className="font-bold mb-4">Membros Logados Recentemente</h4>
                  <div className="space-y-3">
                     {adminList.slice(0, 5).map(adm => (
                       <div key={adm.uid} className="flex items-center justify-between p-3 bg-white/5 rounded-2xl">
                          <div className="flex items-center gap-3">
                             <div className="w-8 h-8 rounded-full bg-purple-primary/20 flex items-center justify-center font-bold text-xs">
                                {adm.email[0].toUpperCase()}
                             </div>
                             <div>
                                <p className="text-xs font-bold">{adm.email}</p>
                                <p className="text-[10px] text-gray-500 uppercase tracking-tighter">{adm.role}</p>
                             </div>
                          </div>
                          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                       </div>
                     ))}
                  </div>
               </div>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="space-y-6">
            <div className="grid md:grid-cols-2 gap-8">
              {/* Search & Action */}
              <div className="bg-[#161616] border border-white/5 rounded-3xl p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 bg-purple-primary/10 rounded-xl flex items-center justify-center text-purple-primary">
                    <Search size={20} />
                  </div>
                  <div>
                    <h4 className="text-lg font-bold">Investigar Usuário</h4>
                    <p className="text-xs text-gray-500">Busque por e-mail para acesso total ao perfil.</p>
                  </div>
                </div>

                <form onSubmit={handleSearchUser} className="flex gap-2 mb-6">
                  <input 
                    type="email" 
                    value={searchEmail}
                    onChange={(e) => setSearchEmail(e.target.value)}
                    placeholder="E-mail do usuário..."
                    className="flex-1 bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-sm outline-none focus:border-purple-primary"
                  />
                  <button type="submit" disabled={loading} className="bg-white/10 p-3 rounded-xl hover:bg-white/20 transition-all">
                    {loading ? <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : <Search size={20} />}
                  </button>
                </form>

                {targetUser && (
                  <div className="bg-white/5 border border-white/10 p-6 rounded-2xl animate-in zoom-in-95 duration-200">
                    <div className="flex items-center gap-4 mb-6">
                      <div className="w-12 h-12 bg-purple-primary/20 rounded-full flex items-center justify-center font-bold text-xl text-purple-primary ring-2 ring-purple-primary/50">
                        {targetUser.displayName?.[0] || '?'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-white">{targetUser.displayName}</p>
                          <span className={cn(
                            "text-[8px] px-1.5 py-0.5 rounded-full font-black uppercase tracking-tighter",
                            targetUser.status === 'banned' ? 'bg-red-500 text-white' : 'bg-green-500 text-white'
                          )}>
                            {targetUser.status || 'active'}
                          </span>
                        </div>
                        <p className="text-[10px] text-gray-400">{targetUser.email}</p>
                        <p className="text-[9px] text-gray-600 mt-1 uppercase font-bold">Role: {adminList.find(a => a.uid === targetUser.uid)?.role || 'user'}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-6">
                      <button 
                        onClick={() => promoteUser('moderator')}
                        className="bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 py-3 rounded-xl text-[10px] font-bold uppercase transition-all"
                      >
                        Tornar Moderador
                      </button>
                      <button 
                        onClick={() => promoteUser('admin')}
                        className="bg-red-500/10 hover:bg-red-500/20 text-red-500 py-3 rounded-xl text-[10px] font-bold uppercase transition-all"
                      >
                        Tornar Admin
                      </button>
                    </div>

                    <div className="space-y-2">
                       <button 
                        onClick={() => updateUserStatus(targetUser.uid, targetUser.status === 'banned' ? 'active' : 'banned')}
                        className={cn(
                          "w-full py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all",
                          targetUser.status === 'banned' ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"
                        )}
                       >
                         {targetUser.status === 'banned' ? <UserCheck size={16} /> : <UserMinus size={16} />}
                         {targetUser.status === 'banned' ? 'Reativar Usuário' : 'Banimento Permanente'}
                       </button>
                       <button 
                        onClick={() => resetLimits(targetUser.uid)}
                        className="w-full py-3 bg-white/10 hover:bg-white/20 rounded-xl text-xs font-bold transition-all"
                       >
                         Resetar Limites Diários
                       </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Hierarchy Management */}
              <div className="bg-[#161616] border border-white/5 rounded-3xl p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 bg-yellow-600/10 rounded-xl flex items-center justify-center text-yellow-600">
                    <Shield size={20} />
                  </div>
                  <div>
                    <h4 className="text-lg font-bold">Corpo Administrativo</h4>
                    <p className="text-xs text-gray-500">Gestão de cargos e staff do ecossistema.</p>
                  </div>
                </div>

                <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 scrollbar-hide">
                  {adminList.map((adm) => (
                    <div key={adm.uid} className="flex items-center justify-between p-3 bg-white/5 border border-white/5 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "w-2 h-2 rounded-full",
                          adm.role === 'admin' ? "bg-red-500" : adm.role === 'ceo' ? "bg-yellow-600" : "bg-blue-400"
                        )} />
                        <div>
                          <p className="text-xs font-bold text-white">{adm.email}</p>
                          <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">{adm.role}</p>
                        </div>
                      </div>
                      {adm.role !== 'ceo' && (
                        <button 
                          onClick={() => demoteUser(adm.uid, adm.role)}
                          className="p-2 text-gray-600 hover:text-red-500 transition-colors"
                        >
                          <UserMinus size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                  {adminList.length === 0 && <p className="text-center py-8 text-gray-600 text-xs">Aguardando staff...</p>}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'generator' && <AdminGenerator />}
        {activeTab === 'logs' && <AdminUpdateManager />}
        {activeTab === 'settings' && <AdminSettings />}
        {activeTab === 'saves' && <AdminSavesManager />}
        {activeTab === 'permissions' && <AdminPermissions />}
        
        {activeTab === 'featured' && (
          <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
             <div className="bg-[#161616] border border-white/5 rounded-3xl p-8">
                <div className="flex items-center gap-4 mb-8">
                   <div className="w-12 h-12 bg-yellow-600/10 rounded-2xl flex items-center justify-center text-yellow-600">
                      <Trophy size={24} />
                   </div>
                   <div>
                      <h3 className="text-xl font-bold">Curadoria Hall of Fame</h3>
                      <p className="text-sm text-gray-500">Escolha manualmente o conteúdo de elite que será exibido para toda a comunidade.</p>
                   </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                   <div className="space-y-4">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">ID do Save da Semana</label>
                      <input 
                        type="text" 
                        placeholder="Cole o ID do Save aqui..."
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 outline-none focus:border-yellow-600 transition-all font-mono text-sm"
                      />
                      <button className="w-full bg-yellow-600 py-4 rounded-2xl font-bold uppercase text-xs tracking-widest hover:bg-yellow-700 transition-all">
                        Consagrar Save da Semana
                      </button>
                   </div>
                   <div className="space-y-4">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">ID do Post em Destaque</label>
                      <input 
                        type="text" 
                        placeholder="Cole o ID do Post aqui..."
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 outline-none focus:border-yellow-600 transition-all font-mono text-sm"
                      />
                      <button className="w-full bg-purple-primary py-4 rounded-2xl font-bold uppercase text-xs tracking-widest hover:bg-purple-primary/80 transition-all">
                        Promover Post para a Home
                      </button>
                   </div>
                </div>
             </div>

             <div className="grid md:grid-cols-3 gap-6">
                <div className="bg-[#161616] p-6 rounded-3xl border border-white/5 text-center">
                   <p className="text-[10px] text-gray-500 font-bold uppercase mb-4">Post Mais Curtido</p>
                   <div className="w-12 h-12 bg-white/5 rounded-full mx-auto mb-4" />
                   <p className="text-xs font-bold">Nenhum destaque hoje</p>
                </div>
                <div className="bg-[#161616] p-6 rounded-3xl border border-white/5 text-center">
                   <p className="text-[10px] text-gray-500 font-bold uppercase mb-4">Membro em Ascensão</p>
                   <div className="w-12 h-12 bg-white/5 rounded-full mx-auto mb-4" />
                   <p className="text-xs font-bold">Aguardando dados</p>
                </div>
                <div className="bg-[#161616] p-6 rounded-3xl border border-white/5 text-center">
                   <p className="text-[10px] text-gray-500 font-bold uppercase mb-4">Ranking Semanal</p>
                   <button className="text-[10px] bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-full font-bold transition-all">
                     Recalcular Agora
                   </button>
                </div>
             </div>
          </div>
        )}
        
        {/* MODERATION TAB Integration */}
        {activeTab === 'content' && (
          <div className="p-8 bg-[#161616] rounded-3xl border border-white/5">
            <h3 className="text-2xl font-bold mb-6">Central de Moderação de Conteúdo</h3>
            <p className="text-gray-500 mb-8 italic">Você está visualizando a Central como CEO da Fox Managers.</p>
            {/* O conteúdo original da aba Moderação pode ser movido para cá ou mantido na AdminModeration. 
                 Para o CEO, integraremos tudo aqui. */}
            <div className="text-center py-20 opacity-50">
               <Shield size={64} className="mx-auto mb-4" />
               <p className="text-sm">Módulo de Moderação Atômica carregando...</p>
            </div>
          </div>
        )}

        {/* Placeholder for missing tabs based on CEO request */}
        {(['saves', 'settings', 'featured'] as CEOTab[]).includes(activeTab) && (
          <div className="bg-[#161616] border border-white/5 rounded-3xl p-12 text-center">
             <div className="w-20 h-20 bg-yellow-600/10 rounded-full flex items-center justify-center text-yellow-600 mx-auto mb-6">
                <Settings size={40} className="animate-spin-slow" />
             </div>
             <h3 className="text-2xl font-bold text-white mb-2 uppercase tracking-widest">Módulo de Controle Avançado</h3>
             <p className="text-gray-500 max-w-sm mx-auto text-sm">
                O módulo <strong>{activeTab}</strong> está em fase final de segurança nuclear para evitar vazamento de dados. 
                Sua autoridade de CEO será notificada quando o acesso for liberado.
             </p>
          </div>
        )}

        <div className="bg-yellow-600/5 border border-yellow-600/10 p-8 rounded-3xl flex items-center gap-6">
          <div className="w-16 h-16 shrink-0 bg-yellow-600/10 rounded-2xl flex items-center justify-center text-yellow-600">
             <Shield size={32} />
          </div>
          <div>
            <h4 className="font-bold text-yellow-600 mb-1">Criptografia Fox Guard</h4>
            <p className="text-xs text-gray-500 leading-relaxed">
              Comando Geral: Seus privilégios permitem gerenciar staff, usuários e o ecossistema financeiro do app. 
              Mantenha suas credenciais seguras. Nenhuma informação deste painel deve ser compartilhada.
            </p>
          </div>
        </div>
      </div>
    );
  }
}

import { 
  Home, 
  Compass, 
  PlusSquare, 
  Bookmark, 
  User, 
  Sparkles, 
  LogOut,
  ChevronRight,
  TrendingUp,
  Trophy,
  X,
  Plus,
  Shield,
  Settings as SettingsIcon,
  Menu,
  History,
  Bot,
  UserPlus
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuth } from './hooks/useAuth';
import AuthPage from './components/AuthPage';
import GlobalChat from './components/GlobalChat';
import Explore from './components/Explore';
import SavedContent from './components/SavedContent';
import Profile from './components/Profile';
import AISuggestions from './components/AISuggestions';
import PlayerTips from './components/PlayerTips';
import Tips from './components/Tips';
import AdminModeration from './components/AdminModeration';
import Settings from './components/Settings';
import Ranking from './components/Ranking';
import OfflineGenerator from './components/OfflineGenerator';
import UpdateLogs from './components/UpdateLogs';
import { auth, db } from './lib/firebase';
import { syncGeneratorLists } from './services/generatorService';
import { signOut } from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

type Tab = 'home' | 'explore' | 'create' | 'saved' | 'profile' | 'ai' | 'sagas' | 'logs' | 'tips' | 'moderation' | 'settings';

export default function App() {
  const { user, profile, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('explore');
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState<'user' | 'moderator' | 'admin' | 'ceo'>('user');
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [sitePermissions, setSitePermissions] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      const adminEmail = 'andreiaalvesbarbosa06@gmail.com';
      if (user.email === adminEmail) {
        setIsAdmin(true);
        setCurrentUserRole('ceo');
      } else {
        getDoc(doc(db, 'admins', user.uid)).then(snap => {
          if (snap.exists()) {
            setIsAdmin(true);
            setCurrentUserRole(snap.data().role || 'moderator');
          }
        });
      }

      // Fetch Global Permissions
      const unsubPerms = onSnapshot(doc(db, 'system', 'permissions'), (snap) => {
        if (snap.exists()) {
          setSitePermissions(snap.data().tabs || []);
        }
      });
      return () => unsubPerms();
    }
    // Initial sync of generator lists
    syncGeneratorLists().catch(console.error);
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black-dark flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-purple-primary border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const navItems = [
    { id: 'explore', icon: Compass, label: 'Sagas' },
    { id: 'tips', icon: UserPlus, label: 'Olheiro' },
    { id: 'sagas', icon: Trophy, label: 'Gerador IA' },
    { id: 'ai', icon: Sparkles, label: 'Fox IA' },
    { id: 'settings', icon: SettingsIcon, label: 'Ajustes' },
  ].filter(item => {
    // Check if tab is disabled or role restricted
    const perm = sitePermissions.find(p => p.id === item.id);
    if (!perm) return true; // Default to visible if not configured
    if (!perm.isEnabled) return false;
    return perm.allowedRoles.includes(currentUserRole);
  });

  if (isAdmin) {
    const adminPerm = sitePermissions.find(p => p.id === 'admin' || p.id === 'moderation');
    const canSeeAdmin = adminPerm ? (adminPerm.isEnabled && adminPerm.allowedRoles.includes(currentUserRole)) : true;
    if (canSeeAdmin) {
      navItems.push({ id: 'moderation', icon: Shield, label: 'Painel ADM' });
    }
  }

  const handleTabChange = (tabId: string) => {
    const perm = sitePermissions.find(p => p.id === tabId);
    if (perm && !perm.isEnabled) {
      alert(`ESTA ABA ESTÁ BLOQUEADA PELO CEO\nMotivo: ${perm.disableReason || 'Manutenção ou restrição estratégica.'}`);
      return;
    }
    setActiveTab(tabId as Tab);
  };

  const mobileNavItems = [
    { id: 'explore', icon: Compass, label: 'Sagas' },
    { id: 'tips', icon: UserPlus, label: 'Olheiro' },
    { id: 'ai', icon: Sparkles, label: 'Robô' },
  ];

  const handleSignOut = () => {
    signOut(auth);
  };

  return (
    <div className="min-h-screen bg-black-dark text-white flex flex-col md:flex-row">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex md:w-64 flex-col fixed inset-y-0 bg-[#121212] border-r border-white/5 p-6 z-40">
        <div className="flex items-center gap-3 mb-10 px-2">
          <div className="w-10 h-10 bg-purple-primary rounded-xl flex items-center justify-center shadow-lg shadow-purple-900/20">
            <span className="font-display font-bold text-xl">F</span>
          </div>
          <h1 className="font-display font-bold text-xl tracking-tight">Fox Managers</h1>
        </div>

        <nav className="flex-1 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleTabChange(item.id)}
              className={cn(
                "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 group",
                activeTab === item.id 
                  ? "bg-purple-primary text-white shadow-lg shadow-purple-900/20" 
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              )}
            >
              <item.icon size={22} />
              <span className="font-medium">{item.label}</span>
              {activeTab === item.id && (
                <motion.div 
                  layoutId="active-pill"
                  className="ml-auto w-1.5 h-1.5 bg-white rounded-full"
                />
              )}
            </button>
          ))}
        </nav>

        <div className="mt-auto border-t border-white/5 pt-6 space-y-4">
          <div className="flex items-center gap-3 px-2">
            <img 
              src={profile?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} 
              className="w-10 h-10 rounded-full border border-white/10"
              alt="Profile"
            />
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate text-sm">{profile?.displayName || 'Usuário'}</p>
              <p className="text-xs text-gray-500 truncate">Manager Nível {profile?.level || 1}</p>
            </div>
            <button 
              onClick={handleSignOut}
              className="p-2 text-gray-500 hover:text-red-400 transition-colors"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 md:ml-64 relative pb-20 md:pb-0 min-h-screen">
        <div className="max-w-6xl mx-auto flex">
          {/* Central Feed/Content */}
          <div className="flex-1 min-h-screen px-2 md:px-8 py-4 md:py-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="w-full"
              >
                {activeTab === 'explore' && <Explore />}
                {activeTab === 'tips' && <PlayerTips />}
                {activeTab === 'ai' && <AISuggestions />}
                {activeTab === 'sagas' && <OfflineGenerator />}
                {activeTab === 'moderation' && <AdminModeration />}
                {activeTab === 'settings' && <Settings />}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Sidebar Right - Desktop */}
          <aside className="hidden lg:block w-80 p-8 border-l border-white/5 h-screen sticky top-0 overflow-y-auto custom-scrollbar">
            <div className="p-6 rounded-2xl bg-[#161616] border border-white/5 mb-8">
              <h3 className="font-bold text-sm mb-4 uppercase tracking-widest text-gray-500">Destaque</h3>
              <p className="text-xs text-gray-400">Explore as melhores sagas da comunidade e crie a sua própria história no futebol.</p>
            </div>
            
            {/* Destaque Sugestão IA */}
            <div className="mt-8 p-6 rounded-2xl bg-gradient-to-br from-purple-primary to-[#5A208D] shadow-xl shadow-purple-900/20 relative overflow-hidden group">
              <Bot className="absolute -right-4 -top-4 w-24 h-24 text-white/10 rotate-12 group-hover:scale-110 transition-transform" />
              <h3 className="font-bold text-lg mb-2 relative z-10">Conheça o Fox Bot</h3>
              <p className="text-xs text-purple-100/80 mb-4 relative z-10">Nosso assistente está online para gerar desafios e sugerir times!</p>
              <button 
                onClick={() => setActiveTab('ai')}
                className="w-full py-2 bg-white text-purple-primary rounded-xl font-bold text-sm hover:bg-gray-100 transition-colors relative z-10"
              >
                Abrir Fox IA
              </button>
            </div>
          </aside>
        </div>
      </main>

      {/* Bottom Nav - Mobile */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-[#121212]/95 backdrop-blur-xl border-t border-white/5 px-6 flex items-center justify-between z-50">
        {mobileNavItems.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              handleTabChange(item.id);
              setShowMobileMenu(false);
            }}
            className={cn(
              "p-2 rounded-xl transition-all",
              activeTab === item.id ? "text-purple-primary scale-110" : "text-gray-500 hover:text-gray-300"
            )}
          >
            <item.icon size={22} />
          </button>
        ))}
        <button
          onClick={() => setShowMobileMenu(!showMobileMenu)}
          className={cn(
            "p-2 rounded-xl transition-all",
            showMobileMenu ? "text-purple-primary scale-110" : "text-gray-500"
          )}
        >
          <Menu size={22} />
        </button>
      </nav>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {showMobileMenu && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowMobileMenu(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[55] md:hidden"
            />
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed bottom-16 left-0 right-0 bg-[#161616] border-t border-white/10 rounded-t-3xl p-6 z-[60] md:hidden"
            >
              <div className="grid grid-cols-2 gap-3">
                {navItems.filter(item => !mobileNavItems.find(mi => mi.id === item.id)).map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      handleTabChange(item.id);
                      setShowMobileMenu(false);
                    }}
                    className={cn(
                      "flex items-center gap-3 p-4 rounded-2xl transition-all font-bold text-xs uppercase tracking-widest",
                      activeTab === item.id ? "bg-purple-primary text-white" : "bg-white/5 text-gray-400"
                    )}
                  >
                    <item.icon size={18} />
                    {item.label}
                  </button>
                ))}
              </div>
              <button 
                onClick={handleSignOut}
                className="w-full mt-6 flex items-center justify-center gap-2 p-4 rounded-2xl bg-red-500/10 text-red-500 font-bold text-xs uppercase tracking-widest"
              >
                <LogOut size={18} />
                Sair da Conta
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

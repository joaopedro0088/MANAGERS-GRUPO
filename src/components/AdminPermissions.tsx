import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { Lock as LockIcon, Unlock as UnlockIcon, Shield, AlertTriangle, Key, Eye, EyeOff, Save, RefreshCw, CheckCircle } from 'lucide-react';
import { cn } from '../lib/utils';

interface TabPermission {
  id: string;
  label: string;
  isEnabled: boolean;
  allowedRoles: ('user' | 'moderator' | 'admin' | 'ceo')[];
  disableReason?: string;
}

const DEFAULT_TABS: TabPermission[] = [
  { id: 'home', label: 'Feed/Home', isEnabled: true, allowedRoles: ['user', 'moderator', 'admin', 'ceo'], disableReason: '' },
  { id: 'saves', label: 'Saves/Projetos', isEnabled: true, allowedRoles: ['user', 'moderator', 'admin', 'ceo'], disableReason: '' },
  { id: 'generator', label: 'Gerador IA', isEnabled: true, allowedRoles: ['user', 'moderator', 'admin', 'ceo'], disableReason: '' },
  { id: 'offline', label: 'Gerador Offline', isEnabled: true, allowedRoles: ['user', 'moderator', 'admin', 'ceo'], disableReason: '' },
  { id: 'ranking', label: 'Ranking/Hall of Fame', isEnabled: true, allowedRoles: ['user', 'moderator', 'admin', 'ceo'], disableReason: '' },
  { id: 'profile', label: 'Perfil/Membro', isEnabled: true, allowedRoles: ['user', 'moderator', 'admin', 'ceo'], disableReason: '' },
  { id: 'admin', label: 'Painel Staff', isEnabled: true, allowedRoles: ['moderator', 'admin', 'ceo'], disableReason: '' },
];

export default function AdminPermissions() {
  const [permissions, setPermissions] = useState<TabPermission[]>(DEFAULT_TABS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'system', 'permissions'), (snap) => {
      if (snap.exists()) {
        const data = snap.data().tabs || [];
        // Merge with defaults to ensure new tabs appear even if not in DB
        const merged = DEFAULT_TABS.map(def => {
          const cloud = data.find((t: any) => t.id === def.id);
          return cloud ? { ...def, ...cloud } : def;
        });
        setPermissions(merged);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleToggleTab = (id: string) => {
    setPermissions(prev => prev.map(p => 
      p.id === id ? { ...p, isEnabled: !p.isEnabled } : p
    ));
  };

  const handleToggleRole = (tabId: string, role: any) => {
    setPermissions(prev => prev.map(p => {
      if (p.id !== tabId) return p;
      const roles = p.allowedRoles.includes(role)
        ? p.allowedRoles.filter(r => r !== role)
        : [...p.allowedRoles, role];
      return { ...p, allowedRoles: roles as any };
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'system', 'permissions'), {
        tabs: permissions,
        updatedAt: new Date().toISOString()
      });
      alert('Permissões globais atualizadas com sucesso!');
    } catch (err) {
      console.error(err);
      alert('Erro ao salvar permissões.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-20 text-center animate-pulse text-gray-500">Sincronizando Protocolos de Acesso...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-[#161616] border border-white/5 rounded-3xl p-8">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-purple-primary/10 rounded-2xl flex items-center justify-center text-purple-primary">
            <Shield size={24} />
          </div>
          <div>
            <h3 className="text-xl font-bold">Gestão de Visibilidade (CEO)</h3>
            <p className="text-sm text-gray-500">Controle quais abas estão ativas e quem pode acessá-las.</p>
          </div>
        </div>

        <div className="space-y-4">
          {permissions.map((tab) => (
            <div key={tab.id} className="bg-white/5 border border-white/5 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => handleToggleTab(tab.id)}
                  className={cn(
                    "w-12 h-12 rounded-xl flex items-center justify-center transition-all",
                    tab.isEnabled ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
                  )}
                >
                  {tab.isEnabled ? <UnlockIcon size={20} /> : <LockIcon size={20} />}
                </button>
                <div className="flex-1">
                  <p className="font-bold text-sm tracking-wide">{tab.label}</p>
                  <p className="text-[10px] text-gray-500 uppercase font-mono mb-2">{tab.id}</p>
                  
                  {!tab.isEnabled && (
                    <input 
                      type="text"
                      placeholder="Motivo do bloqueio..."
                      value={tab.disableReason || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPermissions(prev => prev.map(p => p.id === tab.id ? { ...p, disableReason: val } : p));
                      }}
                      className="w-full bg-[#0a0a0a] border border-white/5 rounded-lg px-3 py-1.5 text-[10px] text-gray-400 outline-none focus:border-red-500/50 transition-all font-medium"
                    />
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {['user', 'moderator', 'admin', 'ceo'].map((role) => (
                  <button
                    key={role}
                    onClick={() => handleToggleRole(tab.id, role)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all flex items-center gap-2 border",
                      tab.allowedRoles.includes(role as any)
                        ? "bg-purple-primary/10 text-purple-primary border-purple-primary/30"
                        : "bg-white/5 text-gray-600 border-white/5 opacity-50"
                    )}
                  >
                    {tab.allowedRoles.includes(role as any) ? <Eye size={12} /> : <EyeOff size={12} />}
                    {role}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full mt-10 bg-purple-primary hover:bg-purple-primary/80 disabled:opacity-50 py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-xl shadow-purple-900/20"
        >
          {saving ? <RefreshCw className="animate-spin" size={18} /> : <Save size={18} />}
          Publicar Novas Regras de Acesso
        </button>
      </div>

      <div className="p-4 bg-yellow-600/10 border border-yellow-600/20 rounded-2xl flex items-start gap-3">
        <CheckCircle size={18} className="text-yellow-600 shrink-0 mt-0.5" />
        <p className="text-[10px] text-gray-500 leading-relaxed italic">
          <strong>Atenção CEO:</strong> Desativar uma aba bloqueia o acesso instantâneo para todos. 
          Certifique-se de que o papel de Staff (Admin/Moderator) ainda tenha acesso às ferramentas de gestão.
        </p>
      </div>
    </div>
  );
}

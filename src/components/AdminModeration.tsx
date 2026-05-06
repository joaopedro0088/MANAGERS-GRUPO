import { useState, useEffect } from 'react';
import { db, auth } from '../lib/firebase';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  deleteDoc, 
  doc, 
  getDoc,
  updateDoc
} from 'firebase/firestore';
import { Shield, AlertTriangle, Trash2, CheckCircle, XCircle, UserMinus, BarChart3, Users, FileText, Trophy, List, Key } from 'lucide-react';
import AdminGenerator from './AdminGenerator';
import AdminUpdateManager from './AdminUpdateManager';
import CEOControl from './CEOControl';
import { cn } from '../lib/utils';
import { Report } from '../types';

import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function AdminModeration() {
  const [reports, setReports] = useState<Report[]>([]);
  const [activeTab, setActiveTab] = useState<'moderation' | 'generator' | 'system' | 'ceo'>('moderation');
  const [role, setRole] = useState<'ceo' | 'admin' | 'moderator' | 'user'>('user');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkRole = async () => {
      const user = auth.currentUser;
      if (!user) {
        setLoading(false);
        return;
      }
      
      const adminEmail = 'andreiaalvesbarbosa06@gmail.com';
      if (user.email === adminEmail) {
        setRole('ceo');
      } else {
        const adminDoc = await getDoc(doc(db, 'admins', user.uid));
        if (adminDoc.exists()) {
          setRole(adminDoc.data().role || 'moderator');
        }
      }
      setLoading(false);
    };

    checkRole();
  }, []);

  useEffect(() => {
    if (role === 'user') return;

    const q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setReports(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Report)));
    }, (err) => {
      console.warn("Sem acesso a denúncias ou erro de permissão.");
    });

    return () => unsub();
  }, [role]);

  const handleDeleteContent = async (report: Report) => {
    if (!confirm(`Tem certeza que deseja apagar este conteúdo (${report.targetType})?`)) return;
    try {
      await deleteDoc(doc(db, `${report.targetType === 'post' ? 'posts' : 'saves'}`, report.targetId));
      await deleteDoc(doc(db, 'reports', report.id));
    } catch (err) {
      console.error(err);
      alert("Erro ao apagar conteúdo. Verifique suas permissões.");
    }
  };

  const handleDismissReport = async (reportId: string) => {
    try {
      await deleteDoc(doc(db, 'reports', reportId));
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-primary"></div>
    </div>
  );

  if (!role || role === 'user') return (
    <div className="text-center py-20 px-6">
      <Shield size={64} className="mx-auto text-gray-800 mb-6 opacity-30" />
      <h2 className="text-2xl font-bold mb-2">Acesso Negado</h2>
      <p className="text-gray-500 text-sm max-w-sm mx-auto">Você não tem as chaves de acesso para a central de comando Fox. Apenas Moderadores, Admins e CEOs podem entrar aqui.</p>
    </div>
  );

  const isMobile = window.innerWidth < 768;
  if (role === 'ceo' && isMobile) {
    return (
      <div className="text-center py-20 px-6 bg-[#161616] border border-yellow-600/20 rounded-3xl m-4">
        <Key size={64} className="mx-auto text-yellow-600 mb-6 animate-bounce" />
        <h2 className="text-2xl font-bold mb-2 text-white">Acesso CEO Restrito</h2>
        <p className="text-gray-400 text-sm max-w-sm mx-auto">
          Por medidas de segurança e complexidade de dados, o Painel de CEO está disponível apenas em computadores (Desktop). 
          Utilize um monitor maior para gerenciar a hierarquia Fox.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto pb-20">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3 font-display">
          <div className="w-12 h-12 bg-red-500/10 text-red-500 rounded-2xl flex items-center justify-center">
            <Shield size={24} />
          </div>
          <div>
            <h2 className="text-3xl font-bold">Painel de Controle</h2>
            <p className="text-gray-500 text-sm capitalize">Nível de Autoridade: {role}</p>
          </div>
        </div>

        <div className="flex bg-[#161616] border border-white/5 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('moderation')}
            className={cn(
              "px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all",
              activeTab === 'moderation' ? "bg-red-500 text-white" : "text-gray-500 hover:text-white"
            )}
          >
            Moderação
          </button>
          
          {(role === 'admin' || role === 'ceo') && (
            <button
              onClick={() => setActiveTab('ceo')}
              className={cn(
                "px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all",
                activeTab === 'ceo' ? "bg-yellow-600 text-white" : "text-gray-500 hover:text-white"
              )}
            >
              Comando
            </button>
          )}
        </div>
      </div>

      {activeTab === 'moderation' && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-[#161616] p-4 rounded-2xl border border-white/5">
              <div className="flex items-center gap-2 text-purple-primary mb-2">
                <BarChart3 size={16} />
                <span className="text-[10px] font-bold uppercase">Denúncias</span>
              </div>
              <p className="text-2xl font-display font-bold">{reports.length}</p>
            </div>
            {/* ... stats ... */}
          </div>

          <div className="space-y-4">
            {reports.length === 0 ? (
              <div className="text-center py-20 bg-[#161616] border border-white/5 rounded-3xl">
                <CheckCircle className="mx-auto text-green-500 mb-4" size={40} />
                <p className="text-gray-500 font-medium">Nenhuma denúncia pendente. A comunidade está limpa!</p>
              </div>
            ) : (
              reports.map((report) => (
                <div key={report.id} className="bg-[#161616] border border-white/5 rounded-3xl p-6 flex flex-col md:flex-row gap-6 items-start md:items-center">
                  <div className="flex-1 text-sm">
                    <div className="flex items-center gap-2 mb-2">
                       <AlertTriangle size={16} className="text-yellow-500" />
                       <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">
                         CONTEÚDO DENUNCIADO: {report.targetType.toUpperCase()}
                       </span>
                    </div>
                    <h4 className="text-lg font-bold mb-1">Motivo: {report.reason}</h4>
                    <p className="text-xs text-gray-500">
                      Denunciado por: {report.reporterId} • 
                      {report.createdAt?.toDate ? formatDistanceToNow(report.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : 'Recentemente'}
                    </p>
                  </div>

                  <div className="flex gap-2 w-full md:w-auto">
                    <button 
                      onClick={() => handleDismissReport(report.id)}
                      className="flex-1 md:flex-none h-12 px-6 bg-white/5 hover:bg-white/10 rounded-xl font-bold text-xs uppercase text-gray-400 transition-all border border-white/5"
                    >
                      Manter
                    </button>
                    <button 
                      onClick={() => handleDeleteContent(report)}
                      className="flex-1 md:flex-none h-12 px-6 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-xl font-bold text-xs uppercase transition-all border border-red-500/20 flex items-center justify-center gap-2"
                    >
                      <Trash2 size={16} />
                      Apagar
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {activeTab === 'ceo' && <CEOControl />}
    </div>
  );
}

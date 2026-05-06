import { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { UpdateLog } from '../types';
import { History, Cpu, Shield, Newspaper, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function UpdateLogs() {
  const [logs, setLogs] = useState<UpdateLog[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'update_logs'), orderBy('createdAt', 'desc'), limit(15));
    const unsub = onSnapshot(q, (snap) => {
      setLogs(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as UpdateLog)));
    });
    return () => unsub();
  }, []);

  const getIcon = (type: UpdateLog['type']) => {
    switch (type) {
      case 'list_update': return <Cpu size={16} className="text-blue-400" />;
      case 'system_fix': return <Shield size={16} className="text-red-400" />;
      case 'news': return <Newspaper size={16} className="text-green-400" />;
      default: return <History size={16} />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center text-blue-500">
          <History size={20} />
        </div>
        <div>
          <h3 className="text-xl font-bold">Log de Atualizações</h3>
          <p className="text-xs text-gray-500">Acompanhe as mudanças feitas no ecossistema Fox.</p>
        </div>
      </div>

      <div className="space-y-3">
        {logs.map((log) => (
          <div key={log.id} className="bg-[#161616] border border-white/5 p-4 rounded-2xl flex items-start gap-4">
            <div className="mt-1">{getIcon(log.type)}</div>
            <div className="flex-1 min-w-0">
               <div className="flex justify-between items-start mb-1">
                 <p className="text-sm font-bold text-gray-200">{log.description}</p>
                 <span className="text-[10px] text-gray-500 flex items-center gap-1 whitespace-nowrap ml-2">
                   <Clock size={10} />
                   {log.createdAt?.toDate ? formatDistanceToNow(log.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : 'Recentemente'}
                 </span>
               </div>
               <p className="text-[10px] text-gray-500 font-medium">Por: <span className="text-blue-400">{log.adminName}</span></p>
            </div>
          </div>
        ))}

        {logs.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-xs text-gray-500 italic">Nenhum log registrado ainda.</p>
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { db, auth } from '../lib/firebase';
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  serverTimestamp,
  deleteDoc,
  doc,
  getDocs
} from 'firebase/firestore';
import { Lightbulb, Send, Loader2, Trash2, Bookmark, BookmarkCheck } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Tip } from '../types';
import { cn } from '../lib/utils';
import { checkLimit, incrementLimit } from '../lib/limits';

export default function Tips() {
  const [tips, setTips] = useState<Tip[]>([]);
  const [newTip, setNewTip] = useState('');
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const userId = auth.currentUser?.uid;

  useEffect(() => {
    const q = query(
      collection(db, 'tips'),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(q, (snap) => {
      setTips(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Tip)));
    });

    return () => unsub();
  }, []);

  const handleCreateTip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !newTip.trim() || creating) return;

    if (newTip.length > 500) {
      alert("A dica deve ter no máximo 500 caracteres.");
      return;
    }

    const limitCheck = await checkLimit(userId, 'tip');
    if (!limitCheck.allowed) {
      alert(limitCheck.message);
      return;
    }

    setCreating(true);
    try {
      await addDoc(collection(db, 'tips'), {
        authorId: userId,
        authorName: auth.currentUser?.displayName || 'Coach Fox',
        text: newTip.trim(),
        likesCount: 0,
        createdAt: serverTimestamp()
      });
      await incrementLimit(userId, 'tip');
      setNewTip('');
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteTip = async (tipId: string) => {
    if (!confirm("Deseja remover esta dica?")) return;
    try {
      await deleteDoc(doc(db, 'tips', tipId));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-2xl mx-auto pb-20">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-12 h-12 bg-yellow-500/10 text-yellow-500 rounded-2xl flex items-center justify-center">
          <Lightbulb size={24} />
        </div>
        <div>
          <h2 className="text-3xl font-display font-bold">Fox Tips</h2>
          <p className="text-gray-500 text-sm italic">Pílulas de conhecimento tático de gestores elite.</p>
        </div>
      </div>

      {/* Create Tip Form */}
      {userId && (
        <form onSubmit={handleCreateTip} className="bg-[#161616] p-6 rounded-3xl border border-white/5 mb-10 space-y-4 shadow-xl">
          <div className="flex items-center justify-between px-2">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Compartilhar Sabedoria</span>
            <span className={cn("text-[10px] font-bold", newTip.length > 450 ? "text-red-400" : "text-gray-600")}>
              {newTip.length}/500
            </span>
          </div>
          <textarea
            value={newTip}
            onChange={(e) => setNewTip(e.target.value)}
            placeholder="Ex: Treine seus pontas em 'Finalização' se quiser jogar no 4-3-3..."
            maxLength={500}
            className="w-full bg-[#1F1F1F] border border-white/5 rounded-2xl p-4 text-sm outline-none focus:border-purple-primary min-h-[100px] resize-none"
          />
          <button
            type="submit"
            disabled={!newTip.trim() || creating}
            className="w-full bg-purple-primary hover:bg-purple-600 h-12 rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-50 transition-all font-display tracking-wide uppercase text-xs"
          >
            {creating ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
            Distribuir Conhecimento
          </button>
        </form>
      )}

      {/* Tips List */}
      <div className="grid gap-4">
        {tips.map((tip) => (
          <div key={tip.id} className="bg-[#161616] border border-white/5 rounded-2xl p-6 hover:border-yellow-500/20 transition-all relative group">
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center gap-2">
                 <div className="w-8 h-8 rounded-full bg-purple-primary/20 text-purple-primary flex items-center justify-center text-[10px] font-black">
                   {tip.authorName.charAt(0)}
                 </div>
                 <div>
                   <h4 className="text-sm font-bold">{tip.authorName}</h4>
                   <span className="text-[10px] text-gray-500 uppercase font-medium">FOX GESTOR</span>
                 </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-gray-600 italic">
                  {tip.createdAt?.toDate ? formatDistanceToNow(tip.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : 'Recentemente'}
                </span>
                {tip.authorId === userId && (
                   <button 
                     onClick={() => handleDeleteTip(tip.id)}
                     className="text-gray-700 hover:text-red-500 transition-colors p-1"
                   >
                     <Trash2 size={14} />
                   </button>
                )}
              </div>
            </div>
            
            <p className="text-gray-300 text-sm leading-relaxed mb-4 italic">
              "{tip.text}"
            </p>

            <div className="flex items-center justify-between pt-4 border-t border-white/5">
               <div className="flex items-center gap-1 text-yellow-500">
                  <Lightbulb size={14} />
                  <span className="text-[10px] font-bold uppercase tracking-tighter">Dica de Ouro</span>
               </div>
               <button className="text-gray-600 hover:text-purple-primary transition-colors">
                  <Bookmark size={18} />
               </button>
            </div>
          </div>
        ))}
        {tips.length === 0 && (
          <div className="text-center py-20 bg-[#161616] border border-dashed border-white/10 rounded-3xl">
             <Lightbulb className="mx-auto text-gray-700 mb-4" size={40} />
             <p className="text-gray-500 font-medium italic underline decoration-purple-primary/30 underline-offset-4">Ainda não há sabedoria compartilhada. Seja o primeiro.</p>
          </div>
        )}
      </div>
    </div>
  );
}

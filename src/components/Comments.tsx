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
  updateDoc,
  doc,
  increment
} from 'firebase/firestore';
import { MessageSquare, Send, Loader2, User, CornerDownRight, X } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { checkLimit, incrementLimit } from '../lib/limits';
import { cn } from '../lib/utils';
import { Comment } from '../types';
import { addXP, XP_VALS } from '../lib/xp';

interface CommentsProps {
  postId: string;
  onCommentCountChange?: (count: number) => void;
}

export default function Comments({ postId, onCommentCountChange }: CommentsProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [loading, setLoading] = useState(false);
  const [spamDelay, setSpamDelay] = useState(false);
  const userId = auth.currentUser?.uid;

  useEffect(() => {
    const q = query(
      collection(db, 'comments'),
      where('postId', '==', postId),
      orderBy('createdAt', 'asc')
    );

    const unsub = onSnapshot(q, (snap) => {
      const docs = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Comment));
      setComments(docs);
      onCommentCountChange?.(docs.length);
    });

    return () => unsub();
  }, [postId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !newComment.trim() || loading || spamDelay) return;

    if (newComment.length > 250) {
      alert("Comentários podem ter no máximo 250 caracteres.");
      return;
    }

    const limitCheck = await checkLimit(userId, 'comment');
    if (!limitCheck.allowed) {
      alert(limitCheck.message);
      return;
    }

    setLoading(true);
    setSpamDelay(true);

    try {
      const commentData: any = {
        postId,
        authorId: userId,
        authorName: auth.currentUser?.displayName || 'Jogador Fox',
        authorPhoto: auth.currentUser?.photoURL || '',
        text: replyTo ? `@${replyTo.authorName} ${newComment.trim()}` : newComment.trim(),
        createdAt: serverTimestamp()
      };

      if (replyTo) {
        commentData.parentId = replyTo.id;
      }

      await addDoc(collection(db, 'comments'), commentData);

      // Update post comment count
      await updateDoc(doc(db, 'posts', postId), {
        commentsCount: increment(1)
      });

      await incrementLimit(userId, 'comment');
      await addXP(userId, XP_VALS.COMMENT);
      
      setNewComment('');
      setReplyTo(null);
      
      // Anti-spam delay: 2 seconds
      setTimeout(() => setSpamDelay(false), 2000);
    } catch (err) {
      console.error(err);
      setSpamDelay(false);
    } finally {
      setLoading(false);
    }
  };

  // Organize comments into threads
  const mainComments = comments.filter(c => !c.parentId);
  const replies = comments.filter(c => c.parentId);

  return (
    <div className="mt-4 pt-4 border-t border-white/5 space-y-4">
      {/* Reply indicator */}
      {replyTo && (
        <div className="flex items-center justify-between bg-purple-primary/10 px-4 py-2 rounded-xl border border-purple-primary/20">
          <div className="flex items-center gap-2 text-[10px] font-bold text-purple-primary uppercase">
            <CornerDownRight size={14} />
            Respondendo a {replyTo.authorName}
          </div>
          <button onClick={() => setReplyTo(null)} className="text-gray-500 hover:text-white">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="flex-1 relative">
          <input
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            disabled={!userId}
            maxLength={250}
            placeholder={userId ? (replyTo ? "Escreva sua resposta..." : "Participe da conversa...") : "Faça login para comentar"}
            className="w-full bg-black-dark border border-white/5 rounded-xl px-4 py-3 text-sm outline-none focus:border-purple-primary transition-colors pr-12"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-gray-600">
            {newComment.length}/250
          </div>
        </div>
        <button
          type="submit"
          disabled={!userId || !newComment.trim() || loading || spamDelay}
          className="bg-purple-primary text-white p-3 rounded-xl disabled:opacity-50 hover:bg-purple-600 transition-colors shrink-0"
        >
          {loading ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
        </button>
      </form>

      {/* List */}
      <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
        {mainComments.length === 0 ? (
          <p className="text-center text-xs text-gray-500 py-4 italic">Seja o primeiro a comentar sobre esta tática.</p>
        ) : (
          mainComments.map((comment) => (
            <div key={comment.id} className="space-y-3">
              <div className="flex gap-3 group">
                <img 
                  src={comment.authorPhoto || `https://api.dicebear.com/7.x/avataaars/svg?seed=${comment.authorId}`} 
                  className="w-8 h-8 rounded-full border border-white/5 bg-black" 
                  alt={comment.authorName}
                />
                <div className="flex-1 bg-white/5 rounded-2xl p-3 border border-white/5 group-hover:border-white/10 transition-colors">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-bold text-purple-primary">{comment.authorName}</span>
                    <span className="text-[10px] text-gray-500">
                      {comment.createdAt?.toDate ? formatDistanceToNow(comment.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : 'Agora'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-300 leading-relaxed mb-2">{comment.text}</p>
                  <button 
                    onClick={() => {
                      setReplyTo(comment);
                      setNewComment('');
                    }}
                    className="text-[10px] font-bold text-gray-500 hover:text-purple-primary transition-colors"
                  >
                    RESPONDER
                  </button>
                </div>
              </div>

              {/* Threaded Replies */}
              <div className="ml-10 space-y-3">
                {replies.filter(r => r.parentId === comment.id).map(reply => (
                  <div key={reply.id} className="flex gap-3 animate-in slide-in-from-left-2 transition-all">
                    <img 
                      src={reply.authorPhoto || `https://api.dicebear.com/7.x/avataaars/svg?seed=${reply.authorId}`} 
                      className="w-6 h-6 rounded-full border border-white/5 bg-black" 
                      alt={reply.authorName}
                    />
                    <div className="flex-1 bg-white/5 rounded-2xl p-3 border border-white/5">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[10px] font-bold text-gray-400">{reply.authorName}</span>
                        <span className="text-[10px] text-gray-600 italic">
                          {reply.createdAt?.toDate ? formatDistanceToNow(reply.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : 'Agora'}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-400 leading-relaxed">{reply.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

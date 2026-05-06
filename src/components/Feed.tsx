import React, { useState, useEffect } from 'react';
import { db, auth } from '../lib/firebase';
import { 
  collection, 
  query, 
  orderBy, 
  limit, 
  onSnapshot,
  doc,
  updateDoc,
  increment,
  setDoc,
  deleteDoc,
  getDoc,
  startAfter,
  getDocs,
  addDoc,
  serverTimestamp
} from 'firebase/firestore';
import { Post as PostType } from '../types';
import { Heart, MessageSquare, Bookmark, Share2, MoreHorizontal, AlertTriangle, Loader2, TrendingUp, Star, Trophy, Zap } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { checkLimit, incrementLimit } from '../lib/limits';
import Comments from './Comments';

export default function Feed() {
  const [posts, setPosts] = useState<PostType[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lastVisible, setLastVisible] = useState<any>(null);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    setLoading(true);
    const postsRef = collection(db, 'posts');
    const q = query(
      postsRef,
      orderBy('createdAt', 'desc'),
      limit(10)
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const postsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as PostType[];
      
      setPosts(postsData);
      setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
      setHasMore(snapshot.docs.length === 10);
      setLoading(false);
    }, (error) => {
      console.error("Erro no feed real-time:", error);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const fetchPosts = async (isMore = false) => {
    if (!isMore || loadingMore || !lastVisible) return;
    setLoadingMore(true);

    try {
      const postsRef = collection(db, 'posts');
      const q = query(postsRef, orderBy('createdAt', 'desc'), startAfter(lastVisible), limit(10));
      const snapshot = await getDocs(q);
      
      const postsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as PostType[];

      setPosts(prev => [...prev, ...postsData]);
      setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
      setHasMore(snapshot.docs.length === 10);
    } catch (error) {
      console.error("Erro ao carregar mais posts:", error);
    } finally {
      setLoadingMore(false);
    }
  };

  if (loading) return (
    <div className="space-y-6">
      {[1, 2, 3].map(i => (
        <div key={i} className="bg-[#161616] rounded-2xl p-6 animate-pulse h-64 border border-white/5" />
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl font-display font-bold">Feed Social</h2>
        <div className="flex gap-2">
            <button className="px-4 py-2 bg-purple-primary/10 text-purple-primary rounded-xl text-sm font-medium">Recentes</button>
            <button className="px-4 py-2 text-gray-500 rounded-xl text-sm font-medium hover:bg-white/5">Populares</button>
        </div>
      </div>

      {posts.length === 0 ? (
        <div className="text-center py-20 bg-[#161616] rounded-3xl border border-dashed border-white/10">
          <p className="text-gray-500">Nenhuma postagem ainda. Seja o primeiro!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
          
          {hasMore && (
            <button 
              onClick={() => fetchPosts(true)}
              disabled={loadingMore}
              className="w-full py-4 text-gray-500 hover:text-purple-primary font-bold text-sm bg-white/5 rounded-2xl border border-dashed border-white/10 transition-colors flex items-center justify-center gap-2"
            >
              {loadingMore ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  Sincronizando...
                </>
              ) : (
                'Carregar mais táticas'
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const PostCard: React.FC<{ post: PostType }> = ({ post }) => {
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [reported, setReported] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [likeLoading, setLikeLoading] = useState(false);
  const userId = auth.currentUser?.uid;

  const isHot = post.likesCount >= 10;

  useEffect(() => {
    if (!userId) return;
    
    // Check if liked
    const likeRef = doc(db, 'likes', `${userId}_${post.id}`);
    getDoc(likeRef).then(docSnap => setIsLiked(docSnap.exists()));
    
    // Check if saved
    const saveRef = doc(db, 'favorites', `${userId}_${post.id}`);
    getDoc(saveRef).then(docSnap => setIsSaved(docSnap.exists()));
  }, [post.id, userId]);

  const handleLike = async () => {
    if (!userId || likeLoading) return;
    setLikeLoading(true);
    const likeId = `${userId}_${post.id}`;
    const likeRef = doc(db, 'likes', likeId);
    
    try {
      if (isLiked) {
        setIsLiked(false);
        await deleteDoc(likeRef);
        await updateDoc(doc(db, 'posts', post.id), { likesCount: increment(-1) });
      } else {
        // Check limits
        const limitCheck = await checkLimit(userId, 'like');
        if (!limitCheck.allowed) {
          alert(limitCheck.message);
          return;
        }

        setIsLiked(true);
        await setDoc(likeRef, { userId, targetId: post.id, createdAt: new Date() });
        await updateDoc(doc(db, 'posts', post.id), { likesCount: increment(1) });
        await incrementLimit(userId, 'like');
      }
    } finally {
      // 1 second delay between like actions
      setTimeout(() => setLikeLoading(false), 1000);
    }
  };

  const handleSave = async () => {
    if (!userId) return;
    const saveId = `${userId}_${post.id}`;
    const saveRef = doc(db, 'favorites', saveId);
    
    if (isSaved) {
      setIsSaved(false);
      await deleteDoc(saveRef);
    } else {
      setIsSaved(true);
      await setDoc(saveRef, { userId, targetId: post.id, targetType: 'post', createdAt: new Date() });
    }
  };

  const handleReport = async () => {
    if (!userId) return;
    try {
      await addDoc(collection(db, 'reports'), {
        targetId: post.id,
        targetType: 'post',
        reporterId: userId,
        reason: 'Conteúdo impróprio',
        createdAt: serverTimestamp()
      });
      setReported(true);
      setShowOptions(false);
      setTimeout(() => setReported(false), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  const getCategoryTheme = () => {
    switch (post.category) {
      case 'save': return { icon: Trophy, color: 'text-yellow-500', bg: 'bg-yellow-500/10', label: 'Estratégia' };
      case 'challenge': return { icon: Star, color: 'text-purple-primary', bg: 'bg-purple-primary/10', label: 'Desafio' };
      case 'tip': return { icon: Zap, color: 'text-blue-400', bg: 'bg-blue-400/10', label: 'Dica' };
      default: return null;
    }
  };

  const theme = getCategoryTheme();

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="bg-[#161616] border border-white/5 rounded-2xl md:rounded-3xl p-4 md:p-6 hover:border-purple-primary/20 transition-all shadow-xl relative group"
    >
      {/* Category and Hot Badges */}
      <div className="flex gap-2 absolute top-4 md:top-6 right-14 md:right-16">
        {isHot && (
          <div className="flex items-center gap-1 px-2 md:px-3 py-1 bg-orange-500/10 text-orange-500 rounded-full border border-orange-500/20 animate-pulse">
            <TrendingUp size={10} className="md:w-3 md:h-3" />
            <span className="text-[8px] md:text-[10px] font-black uppercase tracking-widest">Em Alta</span>
          </div>
        )}
        {theme && (
          <div className={cn("flex items-center gap-1.5 px-2 md:px-3 py-1 rounded-full border", theme.bg, theme.color, "border-current/10")}>
            <theme.icon size={10} className="md:w-3 md:h-3" />
            <span className="text-[8px] md:text-[10px] font-black uppercase tracking-widest">{theme.label}</span>
          </div>
        )}
      </div>

      {/* Header */}
      <div className="flex items-center justify-between mb-4 md:mb-6">
        <div className="flex items-center gap-3 md:gap-4">
          <div className="relative">
            <img 
              src={post.authorPhoto} 
              referrerPolicy="no-referrer"
              className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl border-2 border-white/5 bg-black-dark object-cover" 
              alt={post.authorName} 
            />
          </div>
          <div>
            <h4 className="font-bold text-sm md:text-base group-hover:text-purple-primary transition-colors">{post.authorName}</h4>
            <p className="text-[10px] md:text-xs text-gray-500 font-medium">
              {post.createdAt?.toDate ? formatDistanceToNow(post.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : 'Recentemente'}
            </p>
          </div>
        </div>
        <div className="relative">
          <button 
            onClick={() => setShowOptions(!showOptions)}
            className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-white hover:bg-white/5 rounded-xl transition-all"
          >
            <MoreHorizontal size={20} />
          </button>
          
          <AnimatePresence>
            {showOptions && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 5 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="absolute right-0 top-10 w-48 bg-[#1F1F1F] border border-white/10 rounded-2xl shadow-2xl z-20 py-2"
              >
                <button 
                  onClick={handleReport}
                  className="w-full px-4 py-3 text-left text-xs font-bold text-red-400 hover:bg-red-500/5 flex items-center gap-2 transition-colors"
                >
                  <AlertTriangle size={14} />
                  Reportar Conteúdo
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {reported && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-md z-10 rounded-3xl flex items-center justify-center p-6 text-center">
           <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }}>
             <AlertTriangle className="text-purple-primary mx-auto mb-2" size={32} />
             <p className="text-sm font-bold">Obrigado pela denúncia!</p>
             <p className="text-xs text-gray-400">Nossa equipe de moderação irá analisar.</p>
           </motion.div>
        </div>
      )}

      {/* Content */}
      <div className="mb-6">
        <p className="text-gray-200 leading-relaxed text-sm md:text-base mb-6 whitespace-pre-wrap font-medium">
          {post.text}
        </p>
        {(post.images && post.images.length > 0) ? (
          <div className="grid gap-3 rounded-2xl overflow-hidden bg-black-dark border border-white/5">
            {post.images.map((img, idx) => (
              <div key={idx} className="relative overflow-hidden group">
                <img 
                  src={img} 
                  referrerPolicy="no-referrer"
                  className="w-full h-auto object-cover hover:scale-105 transition-transform duration-700" 
                  alt={`Post content ${idx + 1}`} 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            ))}
          </div>
        ) : (post as any).imageUrl && (
          <div className="rounded-2xl overflow-hidden bg-black-dark border border-white/5 relative group">
             <img 
               src={(post as any).imageUrl} 
               referrerPolicy="no-referrer"
               className="w-full h-auto object-cover group-hover:scale-105 transition-transform duration-700" 
               alt="Post content" 
             />
             <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex items-center gap-3 md:gap-8 pt-4 md:pt-6 border-t border-white/5">
        <button 
          onClick={handleLike}
          className={cn(
            "flex items-center gap-2 px-3 md:px-4 py-1.5 md:py-2 rounded-xl md:rounded-2xl transition-all shadow-lg",
            isLiked ? "bg-red-500/10 text-red-500 shadow-red-500/5 border border-red-500/20" : "text-gray-500 hover:text-white bg-white/5 hover:bg-white/10 border border-transparent"
          )}
        >
          <motion.div whileTap={{ scale: 1.5 }}>
            <Heart size={18} fill={isLiked ? "currentColor" : "none"} className="md:w-5 md:h-5" />
          </motion.div>
          <span className="font-bold text-xs md:text-sm">{post.likesCount || 0}</span>
        </button>

        <button 
          onClick={() => setShowComments(!showComments)}
          className={cn(
            "flex items-center gap-2 px-3 md:px-4 py-1.5 md:py-2 rounded-xl md:rounded-2xl transition-all",
            showComments ? "bg-purple-primary/10 text-purple-primary border border-purple-primary/20" : "text-gray-500 hover:text-white bg-white/5 hover:bg-white/10 border border-transparent"
          )}
        >
          <MessageSquare size={18} className="md:w-5 md:h-5" />
          <span className="font-bold text-xs md:text-sm">{post.commentsCount || 0}</span>
        </button>

        <button 
          onClick={handleSave}
          className={cn(
            "p-1.5 md:p-2 rounded-xl md:rounded-2xl transition-all ml-auto",
            isSaved ? "text-purple-primary bg-purple-primary/10 border border-purple-primary/20" : "text-gray-500 hover:text-white bg-white/5 hover:bg-white/10 border border-transparent"
          )}
        >
          <Bookmark size={18} fill={isSaved ? "currentColor" : "none"} className="md:w-5 md:h-5" />
        </button>
        
        <button className="text-gray-500 hover:text-white transition-all bg-white/5 p-1.5 md:p-2 rounded-xl md:rounded-2xl border border-transparent hover:border-white/10">
          <Share2 size={18} className="md:w-5 md:h-5" />
        </button>
      </div>

      <AnimatePresence>
        {showComments && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <Comments postId={post.id} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

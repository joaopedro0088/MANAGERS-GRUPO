import React, { useState, useEffect, useRef } from 'react';
import { db, auth, storage } from '../lib/firebase';
import { 
  collection, 
  query, 
  orderBy, 
  limit, 
  onSnapshot, 
  addDoc, 
  serverTimestamp, 
  doc, 
  updateDoc, 
  getDoc,
  increment 
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { 
  Send, 
  Image as ImageIcon, 
  Smile, 
  Bot, 
  Clock, 
  AlertCircle,
  X,
  User as UserIcon,
  ShieldCheck
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { askFoxBot } from '../services/botService';

interface ChatMessage {
  id: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  text: string;
  image?: string;
  createdAt: any;
  isBot?: boolean;
}

export default function GlobalChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [userLimits, setUserLimits] = useState({ count: 0, lastDate: '' });
  const [isCooldown, setIsCooldown] = useState(false);
  const [onlineCount, setOnlineCount] = useState(12);

  // Fluctuating online count
  useEffect(() => {
    const interval = setInterval(() => {
      setOnlineCount(prev => {
        const change = Math.floor(Math.random() * 3) - 1; // -1, 0, or 1
        return Math.max(5, Math.min(45, prev + change));
      });
    }, 30000);
    return () => clearInterval(interval);
  }, []);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Real-time messages
  useEffect(() => {
    const q = query(
      collection(db, 'chat'),
      orderBy('createdAt', 'asc'),
      limit(50)
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ChatMessage[];
      setMessages(msgs);
      
      // Auto scroll
      setTimeout(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
      }, 100);
    });

    return () => unsub();
  }, []);

  // Fetch daily limits
  useEffect(() => {
    if (!auth.currentUser) return;
    
    const fetchLimits = async () => {
      const userDoc = await getDoc(doc(db, 'users', auth.currentUser!.uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        const today = new Date().toISOString().split('T')[0];
        
        if (data.lastChatDate === today) {
          setUserLimits({ 
            count: data.dailyChatMessageCount || 0, 
            lastDate: today 
          });
        } else {
          // Reset if it's a new day
          setUserLimits({ count: 0, lastDate: today });
          await updateDoc(doc(db, 'users', auth.currentUser!.uid), {
            dailyChatMessageCount: 0,
            lastChatDate: today
          });
        }
      }
    };

    fetchLimits();
  }, [auth.currentUser]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1024 * 1024) { // 1MB
      alert("A imagem deve ter no máximo 1MB.");
      return;
    }

    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || isCooldown) return;
    if (!newMessage.trim() && !selectedImage) return;
    if (userLimits.count >= 30) {
      alert("Você atingiu o limite de 30 mensagens por hoje.");
      return;
    }

    setLoading(true);
    const userId = auth.currentUser.uid;
    const userName = auth.currentUser.displayName || 'Jogador';
    const userPhoto = auth.currentUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${userId}`;

    try {
      let imageUrl = '';
      if (selectedImage) {
        const storageRef = ref(storage, `chat/${userId}/${Date.now()}_${selectedImage.name}`);
        const snapshot = await uploadBytes(storageRef, selectedImage);
        imageUrl = await getDownloadURL(snapshot.ref);
      }

      const messageContent = newMessage.trim();
      
      // 1. Add current message
      await addDoc(collection(db, 'chat'), {
        authorId: userId,
        authorName: userName,
        authorPhoto: userPhoto,
        text: messageContent,
        image: imageUrl || null,
        createdAt: serverTimestamp(),
        isBot: false
      });

      // 2. Update limits
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        dailyChatMessageCount: increment(1),
        lastChatDate: new Date().toISOString().split('T')[0]
      });
      setUserLimits(prev => ({ ...prev, count: prev.count + 1 }));

      // 3. Cooldown
      setIsCooldown(true);
      setTimeout(() => setIsCooldown(false), 2000);

      // 4. Check for Fox Bot Commands
      const lowerMsg = messageContent.toLowerCase();
      const isBotCommand = lowerMsg.startsWith('/bot');

      if (isBotCommand) {
        // Remove /bot prefix from the prompt sent to the model
        const botPrompt = messageContent.replace(/^\/bot\s*/i, '');
        const botResponse = await askFoxBot(botPrompt || "Olá! Como posso ajudar?");
        await addDoc(collection(db, 'chat'), {
          authorId: 'fox-bot',
          authorName: 'Fox Bot',
          authorPhoto: 'https://api.dicebear.com/7.x/bottts/svg?seed=fox',
          text: botResponse,
          createdAt: serverTimestamp(),
          isBot: true
        });
      }

      // Reset input
      setNewMessage('');
      setSelectedImage(null);
      setImagePreview(null);
    } catch (error) {
      console.error("Error sending message:", error);
      alert("Erro ao enviar mensagem. Verifique sua conexão.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] md:h-[calc(100vh-60px)] bg-black-mid rounded-2xl border border-white/5 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-white/5 bg-white/5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-primary rounded-xl flex items-center justify-center">
            <Bot size={24} className="text-white" />
          </div>
          <div>
            <h2 className="font-bold text-sm tracking-wide">CHAT GERAL</h2>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
              {onlineCount} Managers Online
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-[10px] font-bold text-gray-500">
          <div className="flex items-center gap-1">
            <Clock size={12} />
            {userLimits.count}/30
          </div>
          <div className={cn("p-1.5 rounded-lg", isCooldown ? "bg-orange-500/10 text-orange-500" : "bg-green-500/10 text-green-500")}>
            {isCooldown ? "Aguarde 2s" : "Pronto"}
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar"
      >
        <div className="text-center py-8 opacity-50">
          <ShieldCheck className="w-12 h-12 mx-auto mb-2 text-purple-primary" />
          <p className="text-xs font-medium">BEM-VINDO AO CHAT DOS MANAGERS</p>
          <p className="text-[10px] mt-1">Regras: Respeitos sempre. Comandos: /bot [pergunta]</p>
        </div>

        {messages.map((msg) => {
          const isMe = msg.authorId === auth.currentUser?.uid;
          return (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={msg.id} 
              className={cn(
                "flex gap-3",
                isMe ? "flex-row-reverse" : "flex-row"
              )}
            >
              <img 
                src={msg.authorPhoto} 
                className="w-8 h-8 rounded-lg border border-white/10 shrink-0" 
                alt={msg.authorName} 
              />
              <div className={cn(
                "max-w-[80%]",
                isMe ? "items-end" : "items-start"
              )}>
                <div className="flex items-center gap-2 mb-1 px-1">
                  <span className="text-[10px] font-bold text-gray-400 capitalize">{msg.authorName}</span>
                  {msg.isBot && <span className="bg-purple-primary/20 text-purple-primary text-[8px] px-1 rounded uppercase font-black">Fox Bot</span>}
                </div>
                <div className={cn(
                  "p-3 rounded-2xl text-sm break-words",
                  msg.isBot ? "bg-purple-primary/10 border border-purple-primary/20 text-purple-100" :
                  isMe ? "bg-purple-primary text-white rounded-tr-none shadow-lg shadow-purple-900/20" : 
                  "bg-white/5 text-gray-200 rounded-tl-none border border-white/5"
                )}>
                  {msg.text}
                  {msg.image && (
                    <img 
                      src={msg.image} 
                      className="mt-2 rounded-xl border border-white/10 w-full max-h-64 object-cover" 
                      alt="Shared"
                    />
                  )}
                </div>
                <p className="text-[8px] text-gray-600 mt-1 px-1">
                  {msg.createdAt?.toDate ? msg.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Agora'}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Input Area */}
      <div className="p-4 bg-black-dark/50 border-t border-white/5">
        <AnimatePresence>
          {imagePreview && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mb-4 relative"
            >
              <img src={imagePreview} className="h-24 w-auto rounded-xl border border-white/10" alt="Preview" />
              <button 
                onClick={() => { setSelectedImage(null); setImagePreview(null); }}
                className="absolute -top-2 -right-2 p-1 bg-red-500 rounded-full text-white shadow-lg"
              >
                <X size={12} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSendMessage} className="flex items-end gap-2">
          <div className="flex-1 bg-white/5 rounded-2xl border border-white/10 p-1 flex flex-col">
            <textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value.slice(0, 300))}
              placeholder="Sua mensagem (máx 300)..."
              className="w-full h-10 bg-transparent px-3 py-2 text-sm focus:outline-none resize-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e);
                }
              }}
            />
            <div className="flex items-center justify-between px-2 py-1">
              <div className="flex items-center gap-1">
                <button 
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-1.5 text-gray-500 hover:text-purple-primary transition-colors hover:bg-purple-primary/10 rounded-lg"
                >
                  <ImageIcon size={18} />
                </button>
                <input 
                  ref={fileInputRef}
                  type="file" 
                  accept="image/*" 
                  onChange={handleImageSelect}
                  className="hidden"
                />
              </div>
              <span className={cn(
                "text-[9px] font-bold",
                newMessage.length > 280 ? "text-orange-500" : "text-gray-600"
              )}>
                {newMessage.length}/300
              </span>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading || isCooldown || (!newMessage.trim() && !selectedImage)}
            className={cn(
              "p-4 rounded-2xl transition-all duration-300",
              (loading || isCooldown) ? "bg-gray-800 text-gray-500" : "bg-purple-primary text-white shadow-lg shadow-purple-900/10 hover:scale-105 active:scale-95"
            )}
          >
            {loading ? <Clock className="animate-spin" size={20} /> : <Send size={20} />}
          </button>
        </form>
      </div>
    </div>
  );
}

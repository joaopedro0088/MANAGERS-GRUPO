import React, { useState, useRef } from 'react';
import { db, auth, storage } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, uploadBytesResumable } from 'firebase/storage';
import { Image as ImageIcon, FileText, Send, X, Trophy, Loader2, Upload, AlertCircle, Star, Zap, Gauge } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import imageCompression from 'browser-image-compression';
import { checkLimit, incrementLimit } from '../lib/limits';
import { addXP, XP_VALS, unlockAchievement } from '../lib/xp';
import { Post } from '../types';

// Simple profanity filter
const OFFENSIVE_WORDS = ['palavrao1', 'ofensa2']; // Placeholder, can be expanded

export default function CreateContent({ onComplete }: { onComplete: () => void }) {
  const [activeTab, setActiveTab] = useState<'post' | 'save'>('post');
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<Post['category']>('normal');
  
  // Save specific fields
  const [saveName, setSaveName] = useState('');
  const [game, setGame] = useState('');
  const [team, setTeam] = useState('');
  const [season, setSeason] = useState('');
  const [tactic, setTactic] = useState('');
  const [objective, setObjective] = useState('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');

  const containsOffensiveWords = (str: string) => {
    return OFFENSIVE_WORDS.some(word => str.toLowerCase().includes(word));
  };

  const containsLinks = (str: string) => {
    const urlPattern = /(https?:\/\/[^\s]+)/g;
    return urlPattern.test(str);
  };

  const isAdminEmail = auth.currentUser?.email === 'andreiaalvesbarbosa06@gmail.com';

  const [uploadProgress, setUploadProgress] = useState(0);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  // Cleanup blob URLs to prevent memory leaks
  React.useEffect(() => {
    return () => {
      images.forEach(url => {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
    };
  }, [images]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !auth.currentUser) return;

    const maxImages = activeTab === 'post' ? 2 : 3;
    if (images.length >= maxImages) {
      alert(`Limite de ${maxImages} imagens atingido.`);
      return;
    }

    // Strict 3MB limit as requested
    if (file.size > 3 * 1024 * 1024) {
      alert("ERRO: Esta foto excede o limite de 3MB. Reduza o tamanho da imagem para continuar.");
      return;
    }

    // Create local preview URL - INSTANT CARREGAMENTO
    const localUrl = URL.createObjectURL(file);
    setImages(prev => [...prev, localUrl]);
    setPendingFiles(prev => [...prev, file]);
    
    // Clear input for next selection
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const uploadFileWithProgress = (file: File, index: number, total: number): Promise<string> => {
    return new Promise((resolve, reject) => {
      const storageRef = ref(storage, `uploads/${auth.currentUser?.uid}/${Date.now()}_${file.name}`);
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on('state_changed', 
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          // Calculate overall progress
          const overallProgress = ((index / total) * 100) + (progress / total);
          setUploadProgress(overallProgress);
        }, 
        (error) => {
          console.error("Upload error:", error);
          reject(error);
        }, 
        async () => {
          const url = await getDownloadURL(uploadTask.snapshot.ref);
          resolve(url);
        }
      );
    });
  };

  const uploadAllFiles = async (): Promise<string[]> => {
    const uploadedUrls: string[] = [];
    setUploadProgress(0);
    setUploadingImage(true);
    
    try {
      for (let i = 0; i < pendingFiles.length; i++) {
        const url = await uploadFileWithProgress(pendingFiles[i], i, pendingFiles.length);
        uploadedUrls.push(url);
      }
      return uploadedUrls;
    } catch (err) {
      throw new Error("Erro durate o envio para a nuvem. Verifique sua conexão.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleCreatePost = async () => {
    const userId = auth.currentUser?.uid;
    if (!text || !userId) return;

    if (containsOffensiveWords(text)) {
      alert("Sua postagem contém palavras não permitidas.");
      return;
    }

    if (containsLinks(text) && !isAdminEmail) {
      alert("Apenas administradores podem postar links.");
      return;
    }

    const limitCheck = await checkLimit(userId, 'post');
    if (!limitCheck.allowed) {
      alert(limitCheck.message);
      return;
    }


    // 1. Start loading
    setLoading(true);
    setUploadProgress(0);
    
    // 2. Wrap in a fast-success promise to let user see "instant" feel if possible
    try {
      let finalImageUrls: string[] = [];
      if (pendingFiles.length > 0) {
        finalImageUrls = await uploadAllFiles();
      }

      await addDoc(collection(db, 'posts'), {
        authorId: userId,
        authorName: auth.currentUser?.displayName || 'Jogador Fox',
        authorPhoto: auth.currentUser?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${userId}`,
        text: text.slice(0, 500),
        images: finalImageUrls,
        category: category,
        likesCount: 0,
        commentsCount: 0,
        createdAt: serverTimestamp(),
      });

      await incrementLimit(userId, 'post');
      await addXP(userId, XP_VALS.POST);
      
      onComplete();
    } catch (err: any) {
      console.error(err);
      alert(`Erro ao publicar: ${err.message}`);
    } finally {
      setLoading(false);
      setUploadingImage(false);
    }
  };

  const handleCreateSave = async () => {
    const userId = auth.currentUser?.uid;
    if (!saveName || !userId) return;

    const limitCheck = await checkLimit(userId, 'save');
    if (!limitCheck.allowed) {
      alert(limitCheck.message);
      return;
    }

    setLoading(true);
    setUploadProgress(0);

    try {
      // 1. Upload images
      let finalImageUrls: string[] = [];
      if (pendingFiles.length > 0) {
        finalImageUrls = await uploadAllFiles();
      }

      const saveData = {
        authorId: userId,
        authorName: auth.currentUser?.displayName || 'Anonymous',
        name: saveName.slice(0, 50),
        game: game.slice(0, 30),
        team: team.slice(0, 50),
        season: season.slice(0, 20),
        tactic: tactic.slice(0, 200),
        objective: objective.slice(0, 300),
        difficulty,
        description: text.slice(0, 500),
        prints: finalImageUrls,
        likesCount: 0,
        createdAt: serverTimestamp(),
      };

      await addDoc(collection(db, 'saves'), saveData);
      await incrementLimit(userId, 'save');
      await addXP(userId, XP_VALS.SAVE_POPULAR); 
      await unlockAchievement(userId, 'first_save', 'Primeiro Save', '🥇');
      
      // Post social about it
      await addDoc(collection(db, 'posts'), {
        authorId: userId,
        authorName: auth.currentUser?.displayName || 'Jogador Fox',
        authorPhoto: auth.currentUser?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${userId}`,
        text: `🚀 Novo Save: ${saveName} no ${game}!`.slice(0, 500),
        category: 'save',
        images: finalImageUrls.length > 0 ? [finalImageUrls[0]] : [],
        likesCount: 0,
        commentsCount: 0,
        createdAt: serverTimestamp(),
      });
      
      setTimeout(() => {
        onComplete();
      }, 500);
    } catch (err: any) {
      console.error(err);
      alert(`Erro ao salvar: ${err.message}`);
    } finally {
      setLoading(false);
      setUploadingImage(false);
    }
  };

  const removeImage = (index: number) => {
    const urlToRemove = images[index];
    if (urlToRemove.startsWith('blob:')) {
      URL.revokeObjectURL(urlToRemove);
    }
    setImages(prev => prev.filter((_, i) => i !== index));
    setPendingFiles(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-display font-bold mb-2 text-purple-primary">Fox Lab</h2>
        <p className="text-gray-500 font-medium italic text-sm">Crie conteúdo seguindo as diretrizes da Fox Managers.</p>
      </div>

      <div className="bg-[#161616] border border-white/5 rounded-3xl p-1 mb-6 flex overflow-hidden">
        <button 
          onClick={() => { setActiveTab('post'); setImages([]); }}
          className={cn(
            "flex-1 py-3 font-bold rounded-2xl transition-all text-sm",
            activeTab === 'post' ? "bg-purple-primary text-white shadow-lg shadow-purple-900/30" : "text-gray-400 hover:text-white"
          )}
        >
          <div className="flex items-center justify-center gap-2">
            <FileText size={16} />
            Postagem (Max 2 Fotos)
          </div>
        </button>
        <button 
          onClick={() => { setActiveTab('save'); setImages([]); }}
          className={cn(
            "flex-1 py-3 font-bold rounded-2xl transition-all text-sm",
            activeTab === 'save' ? "bg-purple-primary text-white shadow-lg shadow-purple-900/30" : "text-gray-400 hover:text-white"
          )}
        >
             <div className="flex items-center justify-center gap-2">
            <Trophy size={16} />
            Dossier (Max 3 Fotos)
          </div>
        </button>
      </div>

      <div className="bg-[#161616] p-6 md:p-8 rounded-3xl border border-white/5 shadow-2xl space-y-6">
        {activeTab === 'post' ? (
          <>
            {/* Category Selection */}
            <div className="flex gap-2 mb-6">
              {[
                { id: 'normal', label: 'Feed', icon: Star },
                { id: 'save', label: 'Save', icon: Trophy },
                { id: 'challenge', label: 'Desafio', icon: Trophy },
                { id: 'tip', label: 'Dica', icon: Zap }
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setCategory(cat.id as any)}
                  className={cn(
                    "flex-1 flex flex-col items-center gap-1 p-2 rounded-xl border transition-all",
                    category === cat.id 
                      ? "bg-purple-primary/10 border-purple-primary text-purple-primary" 
                      : "bg-white/5 border-white/5 text-gray-500 hover:border-white/10"
                  )}
                >
                  <cat.icon size={14} />
                  <span className="text-[10px] font-bold uppercase">{cat.label}</span>
                </button>
              ))}
            </div>

            <textarea
              placeholder={
                category === 'tip' ? "Compartilhe uma dica valiosa..." :
                category === 'challenge' ? "Crie um desafio para a comunidade..." :
                "Descreva sua tática ou novidade..."
              }
              value={text}
              maxLength={500}
              onChange={(e) => setText(e.target.value)}
              className="w-full bg-transparent border-none text-xl outline-none resize-none min-h-[120px] placeholder:text-gray-700"
            />
            
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2">
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                  Prints ({images.length}/{activeTab === 'post' ? 2 : 3})
                </span>
                <span className={cn("text-[10px] font-bold", text.length > 450 ? "text-red-400" : "text-gray-600")}>
                  {text.length}/500
                </span>
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                {images.map((img, idx) => (
                  <div key={idx} className="relative group aspect-video rounded-xl overflow-hidden border border-white/10">
                    <img src={img} className="w-full h-full object-cover" alt="Upload" />
                    <button 
                      onClick={() => removeImage(idx)}
                      className="absolute top-2 right-2 p-1 bg-black/50 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
                {images.length < (activeTab === 'post' ? 2 : 3) && (
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={loading || uploadingImage}
                    className="aspect-video border-2 border-dashed border-white/5 rounded-xl flex flex-col items-center justify-center gap-2 hover:border-purple-primary/30 hover:bg-white/5 transition-all text-gray-500 overflow-hidden relative w-full"
                  >
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleImageUpload} 
                      className="hidden" 
                      accept="image/*"
                    />
                    {uploadingImage ? (
                      <div className="absolute inset-0 bg-purple-primary/10 flex items-center justify-center">
                         <div className="text-center">
                            <Loader2 className="animate-spin text-purple-primary mx-auto mb-2" />
                            <span className="text-[10px] font-bold text-purple-primary">{Math.round(uploadProgress)}%</span>
                         </div>
                      </div>
                    ) : (
                      <>
                        <Upload size={24} />
                        <span className="text-[10px] font-bold">Adicionar Foto</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
            
            <button
              onClick={handleCreatePost}
              disabled={loading || uploadingImage || !text}
              className="w-full bg-purple-primary hover:bg-purple-600 h-14 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50 shadow-xl shadow-purple-900/20"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  {uploadProgress > 0 && uploadProgress < 100 
                    ? `Enviando Fotos (${Math.round(uploadProgress)}%)` 
                    : 'Processando...'}
                </>
              ) : (
                <>
                  <Send size={18} />
                  Publicar na Fox
                </>
              )}
            </button>
          </>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 ml-2 uppercase">Nome do Save</label>
                <input
                  placeholder="Ex: Minha Saga"
                  value={saveName}
                  maxLength={50}
                  onChange={(e) => setSaveName(e.target.value)}
                  className="w-full bg-[#1F1F1F] border border-white/5 p-4 rounded-xl outline-none focus:border-purple-primary text-sm font-bold"
                />
              </div>
              <div className="space-y-1">
                 <label className="text-[10px] font-bold text-gray-500 ml-2 uppercase">Dificuldade</label>
                 <select 
                   value={difficulty}
                   onChange={(e) => setDifficulty(e.target.value as any)}
                   className="w-full bg-[#1F1F1F] border border-white/5 p-4 rounded-xl outline-none focus:border-purple-primary text-sm font-bold appearance-none"
                 >
                   <option value="easy">Fácil (Casual)</option>
                   <option value="medium">Médio (Padrão)</option>
                   <option value="hard">Difícil (Hardcore)</option>
                 </select>
              </div>
              <div className="space-y-1">
                 <label className="text-[10px] font-bold text-gray-500 ml-2 uppercase">Jogo</label>
                 <select 
                   value={game}
                   onChange={(e) => setGame(e.target.value)}
                   className="w-full bg-[#1F1F1F] border border-white/5 p-4 rounded-xl outline-none focus:border-purple-primary text-sm font-bold appearance-none"
                 >
                   <option>Football Manager 2026</option>
                   <option>Football Manager 2024</option>
                   <option>2021 Touch com update (Divisões 2021 / Elencos 2024)</option>
                   <option>Soccer Manager 2026</option>
                   <option>World Soccer Champs</option>
                   <option>OSM - Online Soccer Manager</option>
                   <option>Top Eleven</option>
                 </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 ml-2 uppercase">Time Escolhido</label>
                <input
                  placeholder="Equipe"
                  value={team}
                  maxLength={50}
                  onChange={(e) => setTeam(e.target.value)}
                  className="w-full bg-[#1F1F1F] border border-white/5 p-4 rounded-xl outline-none focus:border-purple-primary text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 ml-2 uppercase">Temporada Atual</label>
                <input
                  placeholder="2024/25"
                  value={season}
                  maxLength={20}
                  onChange={(e) => setSeason(e.target.value)}
                  className="w-full bg-[#1F1F1F] border border-white/5 p-4 rounded-xl outline-none focus:border-purple-primary text-sm"
                />
              </div>
            </div>
            
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 ml-2 uppercase">Descrição Curta</label>
              <textarea
                placeholder="Conte um pouco sobre o save..."
                value={text}
                maxLength={500}
                onChange={(e) => setText(e.target.value)}
                className="w-full bg-[#1F1F1F] border border-white/5 p-4 rounded-xl outline-none focus:border-purple-primary h-20 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 ml-2 uppercase">Imagens do Save ({images.length}/3)</label>
              <div className="grid grid-cols-3 gap-2">
                {images.map((img, idx) => (
                  <div key={idx} className="relative group aspect-square rounded-xl overflow-hidden border border-white/10">
                    <img src={img} className="w-full h-full object-cover" alt="Upload" />
                    <button 
                      onClick={() => removeImage(idx)}
                      className="absolute top-2 right-2 p-1 bg-black/50 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
                {images.length < 3 && (
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImage}
                    className="aspect-square border-2 border-dashed border-white/5 rounded-xl flex flex-col items-center justify-center gap-2 hover:border-purple-primary/30 hover:bg-white/5 transition-all text-gray-500 relative overflow-hidden"
                  >
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleImageUpload} 
                      className="hidden" 
                      accept="image/*"
                    />
                    {uploadingImage ? (
                      <div className="absolute inset-0 bg-purple-primary/10 flex items-center justify-center">
                        <span className="text-[10px] font-bold text-purple-primary">{Math.round(uploadProgress)}%</span>
                      </div>
                    ) : (
                      <Upload size={20} />
                    )}
                  </button>
                )}
              </div>
            </div>

             <button
              onClick={handleCreateSave}
              disabled={loading || uploadingImage || !saveName}
              className="w-full bg-purple-primary hover:bg-purple-600 h-14 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50 mt-4"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  {uploadProgress > 0 && uploadProgress < 100 
                    ? `Enviando Prints (${Math.round(uploadProgress)}%)` 
                    : 'Gravando...'}
                </>
              ) : (
                <>
                  <Trophy size={18} />
                  Eternizar Carreira
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

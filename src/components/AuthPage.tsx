import React, { useState } from 'react';
import { auth, db } from '../lib/firebase';
import { 
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { motion } from 'motion/react';
import { Bot, ChevronRight } from 'lucide-react';
import { cn } from '../lib/utils';

export default function AuthPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    const provider = new GoogleAuthProvider();

    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Check if profile exists
      const docRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        await setDoc(docRef, {
          uid: user.uid,
          displayName: user.displayName || 'Manager',
          photoURL: user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`,
          bio: 'Manager apaixonado por desafios!',
          favoriteGames: ['FM 2024', 'World Soccer Champs'],
          followersCount: 0,
          followingCount: 0,
          dailyChatMessageCount: 0,
          lastChatDate: new Date().toISOString().split('T')[0],
          createdAt: serverTimestamp(),
        });
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black-dark flex flex-col md:flex-row h-screen overflow-hidden">
      {/* Branding Side - Desktop */}
      <div className="hidden md:flex flex-1 flex-col justify-center p-16 bg-gradient-to-br from-purple-primary to-[#121212] relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20"></div>
        <div className="relative z-10">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-2xl mb-8"
          >
            <span className="text-purple-primary font-bold text-3xl">F</span>
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-6xl font-display font-bold mb-6"
          >
            Chat Global.<br/>Bot <span className="text-white/70 italic">Inteligente.</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl text-purple-100 max-w-md leading-relaxed"
          >
            A nova Fox Managers: Bate-papo em tempo real e desafios gerados por IA para viciados em gestão.
          </motion.p>
        </div>
        
        <div className="absolute -bottom-20 -right-20 w-96 h-96 bg-purple-500/20 blur-[100px] rounded-full"></div>
      </div>

      {/* Auth Side */}
      <div className="w-full md:w-[480px] flex flex-col justify-center px-8 md:px-16 py-12 bg-black-dark h-full">
        <div className="max-w-md mx-auto w-full text-center md:text-left">
          <div className="md:hidden flex flex-col items-center mb-10">
             <div className="w-12 h-12 bg-purple-primary rounded-xl flex items-center justify-center mb-4">
                <span className="font-bold text-xl text-white">F</span>
              </div>
              <h1 className="text-2xl font-bold">Fox Managers</h1>
          </div>

          <h2 className="text-4xl font-display font-bold mb-2">
            Bem-vindo à Fox
          </h2>
          <p className="text-gray-500 mb-12">
            Conecte-se com outros managers e desafie nosso Bot inteligente.
          </p>

          <div className="space-y-4">
            <button
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full bg-white text-black font-bold py-4 rounded-xl shadow-lg transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-3"
            >
              <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
              {loading ? 'Conectando...' : 'Entrar com Google'}
            </button>

            {error && (
              <p className="text-red-400 text-sm bg-red-400/10 p-4 rounded-xl border border-red-400/20 mt-4">
                {error}
              </p>
            )}
            
            <p className="text-[10px] text-gray-600 mt-6 uppercase tracking-wider font-bold">
              Ao entrar, você concorda em ser o melhor manager do mundo.
            </p>
          </div>

          <div className="mt-12 flex items-center justify-center gap-2 p-4 bg-purple-primary/5 rounded-2xl border border-purple-primary/10">
            <Bot className="text-purple-primary" size={20} />
            <p className="text-xs text-gray-400">
              <span className="text-purple-primary font-bold">Fox Bot</span> integrado para desafios de carreira.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

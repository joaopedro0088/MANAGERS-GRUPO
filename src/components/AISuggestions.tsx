import { useState, useEffect } from 'react';
import { getCareerSuggestion, generateChallenge, generateSaveTip } from '../services/geminiService';
import { SuggestionRequest, SuggestionResponse, UserProfile } from '../types';
import { 
  Sparkles, 
  Target, 
  Zap, 
  Loader2, 
  ChevronRight,
  Info,
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { auth, db } from '../lib/firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { checkLimit, incrementLimit, LIMITS } from '../lib/limits';

export default function AISuggestions() {
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<SuggestionResponse | null>(null);
  const [userStats, setUserStats] = useState<UserProfile | null>(null);
  const [request, setRequest] = useState<SuggestionRequest>({
    game: 'Football Manager 2024',
    difficulty: 'medium',
    careerType: 'long'
  });

  const userId = auth.currentUser?.uid;

  useEffect(() => {
    if (!userId) return;
    const unsub = onSnapshot(doc(db, 'users', userId), (snap) => {
      if (snap.exists()) setUserStats(snap.data() as UserProfile);
    });
    return () => unsub();
  }, [userId]);

  const handleGenerate = async () => {
    if (!userId) return;
    
    const limitCheck = await checkLimit(userId, 'ia');
    if (!limitCheck.allowed) {
      alert(limitCheck.message);
      return;
    }

    setLoading(true);
    try {
      const res = await getCareerSuggestion(request);
      setSuggestion(res);
      await incrementLimit(userId, 'ia');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickChallenge = async () => {
    if (!userId) return;

    const limitCheck = await checkLimit(userId, 'ia');
    if (!limitCheck.allowed) {
      alert(limitCheck.message);
      return;
    }

    setLoading(true);
    try {
      const res = await generateChallenge();
      setSuggestion(res);
      await incrementLimit(userId, 'ia');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateSaveTip = async () => {
    if (!userId) return;

    const limitCheck = await checkLimit(userId, 'ia');
    if (!limitCheck.allowed) {
      alert(limitCheck.message);
      return;
    }

    setLoading(true);
    try {
      const res = await generateSaveTip();
      setSuggestion(res);
      await incrementLimit(userId, 'ia');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];
  const iaUsage = userStats?.lastActivityDate === today ? (userStats?.dailyAICount || 0) : 0;
  const remainingIA = Math.max(0, LIMITS.IA_PER_DAY - iaUsage);

  return (
    <div className="max-w-4xl mx-auto pb-12">
      <header className="mb-10 text-center">
        <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-16 h-16 bg-purple-primary/20 text-purple-primary rounded-2xl flex items-center justify-center mx-auto mb-6"
        >
            <Sparkles size={32} />
        </motion.div>
        <h2 className="text-4xl font-display font-bold mb-3 tracking-tight">Fox AI Insights</h2>
        <div className="flex items-center justify-center gap-4 mb-3">
          <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full border border-white/5">
            <Clock size={12} className="text-purple-primary" />
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
              Limite Diário: <span className={cn(remainingIA === 0 ? "text-red-400" : "text-white")}>{remainingIA}/{LIMITS.IA_PER_DAY} Restantes</span>
            </span>
          </div>
        </div>
        <p className="text-gray-500 max-w-lg mx-auto">Nossa IA Fox analisa milhares de estatísticas para sugerir seu próximo grande desafio.</p>
      </header>

      <div className="grid md:grid-cols-2 gap-8 items-start">
        {/* Controls */}
        <section className="bg-[#161616] p-8 rounded-3xl border border-white/5 space-y-6">
          <div>
            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 block">Escolha o Jogo</label>
            <select 
              value={request.game}
              onChange={(e) => setRequest({...request, game: e.target.value})}
              className="w-full bg-[#1F1F1F] border border-white/5 p-4 rounded-xl outline-none focus:border-purple-primary transition-colors text-sm font-bold"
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

          <div>
             <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 block">Dificuldade</label>
             <div className="grid grid-cols-3 gap-3">
              {(['easy', 'medium', 'hard'] as const).map((diff) => (
                <button
                  key={diff}
                  onClick={() => setRequest({...request, difficulty: diff})}
                  className={cn(
                    "py-2 px-1 rounded-xl text-xs font-bold capitalize transition-all border",
                    request.difficulty === diff 
                      ? "bg-purple-primary border-purple-primary text-white shadow-lg shadow-purple-900/40" 
                      : "bg-white/5 border-transparent text-gray-500 hover:text-white"
                  )}
                >
                  {diff === 'easy' ? 'Fácil' : diff === 'medium' ? 'Médio' : 'Difícil'}
                </button>
              ))}
             </div>
          </div>

          <div>
             <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 block">Tipo de Carreira</label>
             <div className="grid grid-cols-1 gap-2">
                {[
                  { id: 'short', label: 'Curta (Sprint)', desc: 'Objetivos rápidos e troféus imediatos' },
                  { id: 'long', label: 'Longa (Road to Glory)', desc: 'Dash do fundo até o topo do mundo' },
                  { id: 'challenge', label: 'Desafio (Hardcore)', desc: 'Regras de elenco e orçamento restrito' }
                ].map((type) => (
                  <button
                    key={type.id}
                    onClick={() => setRequest({...request, careerType: type.id as any})}
                    className={cn(
                      "flex flex-col items-start p-4 rounded-2xl border transition-all text-left group",
                      request.careerType === type.id 
                        ? "bg-purple-primary/10 border-purple-primary/50" 
                        : "bg-white/5 border-transparent hover:bg-white/10"
                    )}
                  >
                    <span className={cn(
                      "font-bold text-sm",
                      request.careerType === type.id ? "text-purple-primary" : "text-white"
                    )}>{type.label}</span>
                    <span className="text-xs text-gray-500">{type.desc}</span>
                  </button>
                ))}
             </div>
          </div>

          <div className="flex flex-col gap-3 pt-4">
             <button
               onClick={handleGenerate}
               disabled={loading || remainingIA === 0}
               className="w-full bg-purple-primary hover:bg-purple-600 h-14 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-purple-900/20 disabled:opacity-50"
             >
               {loading ? <Loader2 className="animate-spin" size={20} /> : <Zap size={20} />}
               Gerar Minha Próxima Saga
             </button>
             
             <div className="grid grid-cols-2 gap-3">
               <button
                 onClick={handleQuickChallenge}
                 disabled={loading || remainingIA === 0}
                 className="bg-white/5 hover:bg-white/10 h-14 rounded-2xl flex items-center justify-center gap-2 transition-all disabled:opacity-30 text-xs font-bold"
               >
                  <Sparkles size={18} className="text-purple-primary" />
                  Desafio Rápido
               </button>
               <button
                 onClick={handleGenerateSaveTip}
                 disabled={loading || remainingIA === 0}
                 className="bg-white/5 hover:bg-white/10 h-14 rounded-2xl flex items-center justify-center gap-2 transition-all disabled:opacity-30 text-xs font-bold underline decoration-purple-primary"
               >
                  <Info size={18} className="text-purple-primary" />
                  Dica de Save
               </button>
             </div>
          </div>
        </section>

        {/* Results */}
        <section className="min-h-[400px]">
          <AnimatePresence mode="wait">
            {!suggestion && !loading && (
              <motion.div 
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full flex flex-col items-center justify-center text-center p-8 bg-[#161616] border border-dashed border-white/10 rounded-3xl"
              >
                <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mb-4">
                   <Target size={24} className="text-gray-600" />
                </div>
                <h3 className="font-bold text-lg mb-2">Prepare suas táticas</h3>
                <p className="text-sm text-gray-500">Configure as opções ao lado e clique em Girar Táticas para receber uma sugestão da Fox IA.</p>
              </motion.div>
            )}

            {loading && (
               <motion.div 
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full flex flex-col items-center justify-center text-center p-8 bg-[#161616] rounded-3xl"
              >
                 <motion.div 
                   animate={{ 
                     scale: [1, 1.2, 1],
                     rotate: [0, 180, 360]
                   }}
                   transition={{ duration: 2, repeat: Infinity }}
                   className="mb-6"
                 >
                    <Sparkles size={48} className="text-purple-primary" />
                 </motion.div>
                <h3 className="font-bold text-lg mb-2">Consultando a Fox IA...</h3>
                <p className="text-sm text-gray-500 italic">"Analisando orçamentos e bases de dados mundiais..."</p>
              </motion.div>
            )}

            {suggestion && !loading && (
              <motion.div 
                key="result"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-[#161616] border border-purple-primary/30 p-8 rounded-3xl shadow-2xl relative overflow-hidden"
              >
                <div className="absolute -top-12 -right-12 w-40 h-40 bg-purple-primary/10 blur-[60px] rounded-full"></div>
                
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-purple-primary/10 text-purple-primary rounded-full text-xs font-bold mb-6">
                   <Sparkles size={14} />
                   Fox AI Insight
                </div>

                <h3 className="text-3xl font-display font-bold mb-1">{suggestion.team}</h3>
                <p className="text-purple-primary font-medium mb-8">Objetivo: {suggestion.objective}</p>

                <div className="space-y-6">
                   <div>
                      <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                         <Info size={14} />
                         Estilo de Jogo Sugestionado
                      </h4>
                      <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                         <p className="text-sm leading-relaxed text-gray-300 italic">"{suggestion.playStyle}"</p>
                      </div>
                   </div>

                   <div>
                      <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                         <Target size={14} />
                         Regras de Carreira
                      </h4>
                      <ul className="space-y-3">
                         {suggestion.rules.map((rule, i) => (
                           <li key={i} className="flex items-start gap-3 bg-white/5 p-3 rounded-xl border border-white/5 group hover:border-purple-primary/30 transition-colors">
                              <span className="w-6 h-6 flex items-center justify-center bg-purple-primary/10 text-purple-primary rounded-lg text-[10px] font-black shrink-0">{i + 1}</span>
                              <span className="text-sm text-gray-300">{rule}</span>
                           </li>
                         ))}
                      </ul>
                   </div>
                </div>

                <div className="pt-8 mt-8 border-t border-white/5 flex gap-3">
                   <button 
                     onClick={() => {}} // Could save to favorites
                     className="flex-1 py-3 px-4 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl font-bold text-xs transition-all uppercase tracking-widest"
                   >
                     Salvar no Dossier
                   </button>
                   <button 
                     onClick={handleGenerate}
                     className="py-3 px-4 bg-purple-primary hover:bg-purple-600 rounded-xl transition-all shadow-lg shadow-purple-900/40"
                   >
                      <ChevronRight size={20} />
                   </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>
    </div>
  );
}

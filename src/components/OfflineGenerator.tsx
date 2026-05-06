import { useState, useEffect } from 'react';
import { getLocalGeneratorLists, syncGeneratorLists, getLocalUsage, incrementLocalUsage } from '../services/generatorService';
import { GeneratorLists } from '../types';
import { Sparkles, RefreshCw, Trophy, Zap, Clock, Gamepad2, Info, BrainCircuit } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { askFoxBot } from '../services/botService';

const DAILY_LIMIT = 15; // AI is more expensive, lower limit

export default function OfflineGenerator() {
  const [lists, setLists] = useState<GeneratorLists | null>(null);
  const [suggestion, setSuggestion] = useState<{
    team: string;
    objective: string;
    rules: string[];
    context?: string;
    difficulty: string;
  } | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [usage, setUsage] = useState(0);
  const [cooldown, setCooldown] = useState(false);

  useEffect(() => {
    const data = getLocalGeneratorLists();
    setLists(data);
    
    const localUsage = getLocalUsage();
    setUsage(localUsage.count);
  }, []);

  const generateAIChallenge = async () => {
    if (cooldown) return;
    if (usage >= DAILY_LIMIT) {
      alert('Limite diário de IA atingido (15/15). Volte amanhã!');
      return;
    }

    setLoading(true);
    setCooldown(true);

    try {
      const response = await askFoxBot("Gere uma saga aleatória épica", 'saga');
      
      // Advanced JSON cleaning: find the first '{' and last '}'
      const startIndex = response.indexOf('{');
      const endIndex = response.lastIndexOf('}');
      
      if (startIndex === -1 || endIndex === -1) {
        throw new Error("Resposta da IA não contém um JSON válido");
      }
      
      const cleanJson = response.substring(startIndex, endIndex + 1);
      const data = JSON.parse(cleanJson);
      
      setSuggestion({
        team: data.team,
        objective: data.objective,
        context: data.context,
        rules: data.rules,
        difficulty: data.difficulty
      });

      const newCount = incrementLocalUsage();
      setUsage(newCount);
    } catch (err) {
      console.error('AI Suggestion Failed', err);
      // Fallback to offline
      generateOfflineChallenge();
    } finally {
      setLoading(false);
      setTimeout(() => setCooldown(false), 5000); // 5s cooldown for AI
    }
  };

  const generateOfflineChallenge = () => {
    if (!lists) return;
    
    const random = (arr: any[]) => arr[Math.floor(Math.random() * arr.length)];
    
    const difficulty = random(lists.dificuldades);
    const rulesCount = difficulty === 'Extremo' ? 4 : difficulty === 'Difícil' ? 3 : difficulty === 'Médio' ? 2 : 1;
    
    const selectedRules: string[] = [];
    const availableRules = [...lists.regras];
    for(let i=0; i<rulesCount; i++) {
      if(availableRules.length === 0) break;
      const idx = Math.floor(Math.random() * availableRules.length);
      selectedRules.push(availableRules[idx]);
      availableRules.splice(idx, 1);
    }

    setSuggestion({
      team: random(lists.times),
      objective: random(lists.objetivos),
      rules: selectedRules,
      difficulty
    });
    
    setLoading(false);
  };

  return (
    <div className="max-w-2xl mx-auto pb-20">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-purple-primary/10 rounded-2xl flex items-center justify-center text-purple-primary">
            <BrainCircuit size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-display font-bold italic">Gerador de Sagas</h2>
            <p className="text-xs text-gray-500">Desenvolvido por Fox IA Intelligence.</p>
          </div>
        </div>
      </div>

      <div className="bg-[#161616] border border-white/5 rounded-3xl p-5 md:p-8 mb-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-primary to-blue-500" />
        
        <div className="flex justify-between items-center mb-6 md:mb-8">
           <div className="flex items-center gap-4">
              <div className="bg-purple-primary/10 px-3 py-1 rounded-full flex items-center gap-2">
                 <div className={cn("w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]")} />
                 <span className="text-[9px] md:text-[10px] font-black uppercase text-purple-primary">
                   Powered by AI
                 </span>
              </div>
           </div>
           <div className="text-right">
              <p className="text-[9px] md:text-[10px] text-gray-500 font-bold uppercase mb-1">Cargas IA Hoje</p>
              <p className={cn("text-base md:text-lg font-display font-bold", usage >= DAILY_LIMIT ? "text-red-500" : "text-white")}>
                {usage} / {DAILY_LIMIT}
              </p>
           </div>
        </div>

        <AnimatePresence mode="wait">
          {suggestion ? (
            <motion.div 
              key="suggestion"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4 md:space-y-6"
            >
              <div className="p-4 md:p-6 bg-white/5 border border-white/5 rounded-2xl">
                 <div className="flex justify-between items-start mb-4 md:mb-6">
                    <div>
                      <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Missão Gerada</h4>
                      <p className="text-xl md:text-2xl font-display font-bold text-white italic">{suggestion.team}</p>
                    </div>
                    <div className={cn(
                      "px-2 md:px-3 py-1 rounded-lg text-[8px] md:text-[10px] font-black uppercase",
                      suggestion.difficulty === 'Extremo' ? "bg-red-500 text-white" : "bg-purple-primary/20 text-purple-primary"
                    )}>
                      {suggestion.difficulty}
                    </div>
                 </div>

                 {suggestion.context && (
                   <div className="mb-4 md:mb-6 p-4 bg-purple-primary/5 border border-purple-primary/10 rounded-xl">
                      <p className="text-[9px] text-purple-400 font-bold uppercase mb-2">Contexto da História</p>
                      <p className="text-[11px] md:text-xs text-gray-400 leading-relaxed italic line-clamp-4">
                        {suggestion.context}
                      </p>
                   </div>
                 )}

                 <div className="bg-white/5 p-3 md:p-4 rounded-xl mb-4 md:mb-6">
                    <p className="text-[9px] md:text-[10px] text-gray-500 font-bold uppercase mb-2 flex items-center gap-1">
                       <Trophy size={10} className="text-yellow-500" /> Objetivo Principal
                    </p>
                    <p className="text-[10px] md:text-xs font-bold text-white">{suggestion.objective}</p>
                 </div>

                 <div className="space-y-2 md:space-y-3">
                    <p className="text-[9px] md:text-[10px] text-gray-500 font-bold uppercase tracking-widest">Regras do Desafio</p>
                    {suggestion.rules.map((rule, idx) => (
                      <div key={idx} className="flex items-center gap-2 md:gap-3 bg-red-500/5 border border-red-500/10 p-2.5 md:p-3 rounded-xl">
                         <div className="w-1 md:w-1.5 h-1 md:h-1.5 bg-red-500 rounded-full shrink-0" />
                         <p className="text-[10px] md:text-xs text-red-100/70 font-medium">{rule}</p>
                      </div>
                    ))}
                 </div>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="placeholder"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="py-12 text-center"
            >
              <Sparkles size={48} className="text-gray-800 mx-auto mb-4" />
              <p className="text-sm font-medium text-gray-500">Pronto para sua próxima aventura épica?</p>
              <p className="text-xs text-gray-600 mt-2">A IA do Fox Bot vai criar uma história exclusiva para você.</p>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          onClick={generateAIChallenge}
          disabled={loading || cooldown || usage >= DAILY_LIMIT}
          className={cn(
            "w-full mt-10 h-16 rounded-2xl font-display font-bold text-lg flex items-center justify-center gap-3 transition-all",
            loading ? "bg-white/5 text-gray-400" : 
            usage >= DAILY_LIMIT ? "bg-red-500/10 text-red-500 border border-red-500/20" :
            "bg-purple-primary hover:bg-purple-600 text-white shadow-xl shadow-purple-900/40"
          )}
        >
          {loading ? (
            <>
              <RefreshCw className="animate-spin" size={20} />
              <span>Processando Neurônios...</span>
            </>
          ) : cooldown ? (
            <>
              <Clock size={20} />
              <span>Resfriando Sistema...</span>
            </>
          ) : (
            <>
              <Sparkles size={20} />
              <span>Gerar Saga com IA</span>
            </>
          )}
        </button>

        <div className="mt-8 pt-6 border-t border-white/5 flex items-start gap-3">
           <Info size={16} className="text-purple-primary mt-0.5" />
           <p className="text-[10px] text-gray-500 leading-relaxed italic">
             Este gerador utiliza modelos avançados de IA para criar narrativas e desafios. 
             O processamento pode levar alguns segundos.
           </p>
        </div>
      </div>
    </div>
  );
}


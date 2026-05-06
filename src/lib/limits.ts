import { db } from './firebase';
import { doc, getDoc, updateDoc, increment, collection, query, where, getDocs } from 'firebase/firestore';
import { UserProfile } from '../types';

export const LIMITS = {
  POSTS_PER_DAY: 5,
  COMMENTS_PER_DAY: 10,
  LIKES_PER_DAY: 50,
  IA_PER_DAY: 5,
  SAVES_PER_DAY: 1,
  SAVES_PER_MONTH: 3,
  TOTAL_SAVES: 20,
  TIPS_PER_USER: 5,
};

export type ActionType = 'post' | 'comment' | 'like' | 'ia' | 'save' | 'tip';

export async function checkLimit(userId: string, type: ActionType): Promise<{ allowed: boolean; message?: string }> {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);
  
  if (!userSnap.exists()) return { allowed: false, message: "Perfil não encontrado." };
  
  const userData = userSnap.data() as UserProfile;
  const today = new Date().toISOString().split('T')[0];
  const thisMonth = today.slice(0, 7);

  // Reset counters if new day/month
  const isNewDay = userData.lastActivityDate !== today;
  const isNewMonth = userData.lastActivityMonth !== thisMonth;

  let stats = {
    dailyPostCount: isNewDay ? 0 : (userData.dailyPostCount || 0),
    dailyCommentCount: isNewDay ? 0 : (userData.dailyCommentCount || 0),
    dailyLikeCount: isNewDay ? 0 : (userData.dailyLikeCount || 0),
    dailyAICount: isNewDay ? 0 : (userData.dailyAICount || 0),
    monthlySaveCount: isNewMonth ? 0 : (userData.monthlySaveCount || 0),
    totalSaveCount: userData.totalSaveCount || 0,
    dailySaveCount: isNewDay ? 0 : (userData.dailySaveCount || 0),
    tipCount: 0 // Will fetch below
  };

  switch (type) {
    case 'post':
      if (stats.dailyPostCount >= LIMITS.POSTS_PER_DAY) return { allowed: false, message: `Limite diário de ${LIMITS.POSTS_PER_DAY} posts atingido.` };
      break;
    case 'comment':
      if (stats.dailyCommentCount >= LIMITS.COMMENTS_PER_DAY) return { allowed: false, message: `Limite diário de ${LIMITS.COMMENTS_PER_DAY} comentários atingido.` };
      break;
    case 'like':
      if (stats.dailyLikeCount >= LIMITS.LIKES_PER_DAY) return { allowed: false, message: `Limite diário de ${LIMITS.LIKES_PER_DAY} curtidas atingido.` };
      break;
    case 'ia':
      if (stats.dailyAICount >= LIMITS.IA_PER_DAY) return { allowed: false, message: `Limite diário de ${LIMITS.IA_PER_DAY} sugestões de IA atingido.` };
      break;
    case 'save':
      if (stats.dailySaveCount >= LIMITS.SAVES_PER_DAY) return { allowed: false, message: `Limite diário de ${LIMITS.SAVES_PER_DAY} save atingido.` };
      if (stats.monthlySaveCount >= LIMITS.SAVES_PER_MONTH) return { allowed: false, message: `Limite mensal de ${LIMITS.SAVES_PER_MONTH} saves atingido.` };
      if (stats.totalSaveCount >= LIMITS.TOTAL_SAVES) return { allowed: false, message: `Limite total de ${LIMITS.TOTAL_SAVES} saves atingido. Apague algum para continuar.` };
      break;
    case 'tip':
      // Total tips across time
      const tipsSnap = await getDocs(query(collection(db, 'tips'), where('authorId', '==', userId)));
      if (tipsSnap.size >= LIMITS.TIPS_PER_USER) return { allowed: false, message: `Limite total de ${LIMITS.TIPS_PER_USER} dicas por usuário atingido.` };
      break;
  }

  return { allowed: true };
}

export async function incrementLimit(userId: string, type: ActionType) {
  const userRef = doc(db, 'users', userId);
  const today = new Date().toISOString().split('T')[0];
  const thisMonth = today.slice(0, 7);

  const update: any = {
    lastActivityDate: today,
    lastActivityMonth: thisMonth,
  };

  switch (type) {
    case 'post': update.dailyPostCount = increment(1); break;
    case 'comment': update.dailyCommentCount = increment(1); break;
    case 'like': update.dailyLikeCount = increment(1); break;
    case 'ia': update.dailyAICount = increment(1); break;
    case 'save': 
      update.dailySaveCount = increment(1);
      update.monthlySaveCount = increment(1);
      update.totalSaveCount = increment(1);
      break;
  }

  await updateDoc(userRef, update);
}

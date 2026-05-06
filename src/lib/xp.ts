import { db } from './firebase';
import { doc, updateDoc, increment, getDoc, arrayUnion } from 'firebase/firestore';

export const XP_VALS = {
  POST: 20,
  COMMENT: 5,
  SAVE_POPULAR: 50,
  DAILY_LOGIN: 10
};

export function getLevel(xp: number) {
  return Math.floor(Math.sqrt(xp / 100)) + 1;
}

export function getXpProgress(xp: number) {
  const currentLevel = getLevel(xp);
  const currentLevelXp = Math.pow(currentLevel - 1, 2) * 100;
  const nextLevelXp = Math.pow(currentLevel, 2) * 100;
  const progress = ((xp - currentLevelXp) / (nextLevelXp - currentLevelXp)) * 100;
  return Math.min(100, Math.max(0, progress));
}

export async function addXP(userId: string, amount: number) {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);
  
  if (!userSnap.exists()) return;
  
  const userData = userSnap.data();
  const oldXp = userData.xp || 0;
  const newXp = oldXp + amount;
  const oldLevel = getLevel(oldXp);
  const newLevel = getLevel(newXp);
  
  const update: any = {
    xp: increment(amount),
    level: newLevel
  };

  await updateDoc(userRef, update);

  return {
    leveledUp: newLevel > oldLevel,
    newLevel
  };
}

export async function unlockAchievement(userId: string, achievementId: string, title: string, icon: string) {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);
  
  if (!userSnap.exists()) return;
  const userData = userSnap.data();
  const achievements = userData.achievements || [];
  
  if (achievements.find((a: any) => a.id === achievementId)) return;

  await updateDoc(userRef, {
    achievements: arrayUnion({
      id: achievementId,
      title,
      icon,
      unlockedAt: new Date()
    }),
    xp: increment(100) // Huge bonus for achievement
  });
}

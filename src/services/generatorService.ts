import { db } from '../lib/firebase';
import { doc, getDoc, setDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { GeneratorLists, UpdateLog } from '../types';

const LOCAL_STORAGE_KEY = 'fox_generator_lists';

export const DEFAULT_LISTS: GeneratorLists = {
  times: ['Manchester United', 'Real Madrid', 'Flamengo', 'Benfica', 'AC Milan'],
  objetivos: ['Vencer a Champions', 'Revelar 5 Wonderkids', 'Triunfo Nacional', 'Invencibilidade'],
  regras: ['Sem contratações acima de 23 anos', 'Apenas jogadores da base', 'Teto salarial rígido'],
  estilos: ['Gegenpressing', 'Tiki-Taka', 'Catenaccio', 'Contra-ataque'],
  dificuldades: ['Fácil', 'Médio', 'Difícil', 'Extremo'],
  updatedAt: new Date().toISOString()
};

export async function syncGeneratorLists() {
  const isOnline = navigator.onLine;
  
  if (isOnline) {
    try {
      const docRef = doc(db, 'generator_lists', 'default');
      const snap = await getDoc(docRef);
      
      if (snap.exists()) {
        const data = snap.data() as GeneratorLists;
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
        return data;
      } else {
        // Only admins should initialize
        const adminEmail = 'andreiaalvesbarbosa06@gmail.com';
        const currentUser = (await import('../lib/firebase')).auth.currentUser;
        
        if (currentUser?.email === adminEmail) {
          await setDoc(docRef, DEFAULT_LISTS);
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(DEFAULT_LISTS));
          return DEFAULT_LISTS;
        }
      }
    } catch (err) {
      console.error('Error syncing generator lists:', err);
    }
  }

  // Fallback to local storage or defaults
  const local = localStorage.getItem(LOCAL_STORAGE_KEY);
  return local ? JSON.parse(local) as GeneratorLists : DEFAULT_LISTS;
}

export function getLocalGeneratorLists(): GeneratorLists {
  const local = localStorage.getItem(LOCAL_STORAGE_KEY);
  return local ? JSON.parse(local) as GeneratorLists : DEFAULT_LISTS;
}

export async function updateGeneratorLists(data: GeneratorLists, adminId: string, adminName: string) {
  const docRef = doc(db, 'generator_lists', 'default');
  await setDoc(docRef, { ...data, updatedAt: serverTimestamp() });
  
  // Add to log
  await addDoc(collection(db, 'update_logs'), {
    adminId,
    adminName,
    type: 'list_update',
    description: 'Atualização das listas do gerador de desafios.',
    createdAt: serverTimestamp()
  });
  
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
}

export async function addSystemLog(adminId: string, adminName: string, type: UpdateLog['type'], description: string) {
  await addDoc(collection(db, 'update_logs'), {
    adminId,
    adminName,
    type,
    description,
    createdAt: serverTimestamp()
  });
}

export function getLocalUsage(): { count: number; date: string } {
  const data = localStorage.getItem('fox_generator_usage');
  const today = new Date().toISOString().split('T')[0];
  if (!data) return { count: 0, date: today };
  
  const parsed = JSON.parse(data);
  if (parsed.date !== today) return { count: 0, date: today };
  return parsed;
}

export function incrementLocalUsage() {
  const usage = getLocalUsage();
  usage.count += 1;
  localStorage.setItem('fox_generator_usage', JSON.stringify(usage));
  return usage.count;
}

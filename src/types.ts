export type UserProfile = {
  uid: string;
  displayName: string;
  photoURL: string;
  bio: string;
  favoriteGames: string[];
  followersCount: number;
  followingCount: number;
  isAdmin?: boolean;
  createdAt: any;
  // Stats for limits
  dailyPostCount?: number;
  dailyCommentCount?: number;
  dailyLikeCount?: number;
  dailyAICount?: number;
  dailySaveCount?: number;
  monthlySaveCount?: number;
  totalSaveCount?: number;
  lastActivityDate?: string; // YYYY-MM-DD
  lastActivityMonth?: string; // YYYY-MM
  dailyGeneratorCount?: number;
  status: 'active' | 'banned' | 'suspended';
  role: 'user' | 'moderator' | 'admin' | 'ceo';
  email?: string;
  xp?: number;
  level?: number;
  achievements?: {
    id: string;
    title: string;
    icon: string;
    unlockedAt: any;
  }[];
};

export type GeneratorLists = {
  times: string[];
  objetivos: string[];
  regras: string[];
  estilos: string[];
  dificuldades: string[];
  updatedAt: any;
};

export type UpdateLog = {
  id: string;
  adminId: string;
  adminName: string;
  type: 'list_update' | 'system_fix' | 'news';
  description: string;
  createdAt: any;
};

export type Post = {
  id: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  text: string;
  images: string[]; // Updated to multiple images
  category?: 'normal' | 'save' | 'challenge' | 'tip';
  likesCount: number;
  commentsCount: number;
  createdAt: any;
};

export type GameSave = {
  id: string;
  authorId: string;
  authorName: string;
  name: string;
  game: string;
  team: string;
  season: string;
  tactic: string;
  objective: string;
  difficulty: 'easy' | 'medium' | 'hard';
  description: string;
  prints: string[];
  likesCount: number;
  createdAt: any;
};

export type Tip = {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: any;
};

export type Comment = {
  id: string;
  postId: string;
  parentId?: string; // For replies
  authorId: string;
  authorName: string;
  authorPhoto: string;
  text: string;
  createdAt: any;
};

export type Report = {
  id: string;
  targetId: string;
  targetType: 'post' | 'save' | 'comment';
  reporterId: string;
  reason: string;
  createdAt: any;
};

export type SuggestionRequest = {
  game: string;
  difficulty: 'easy' | 'medium' | 'hard';
  careerType: 'short' | 'long' | 'challenge';
};

export type SuggestionResponse = {
  team: string;
  objective: string;
  rules: string[];
  playStyle: string;
};

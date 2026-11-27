import { 
  Task, 
  Category, 
  UserContext, 
  UserSettings 
} from '../types';
import { DEFAULT_PRIORITY_WEIGHTS } from '../intelligence/priorityEngine';

export const STORAGE_VERSION = 2;
export const STORAGE_KEY = 'TODO_INTELLIGENCE_APP_V2';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat_work', name: 'Work', color: '#2563EB', icon: 'Briefcase', isDefault: true },
  { id: 'cat_personal', name: 'Personal', color: '#059669', icon: 'User', isDefault: true },
  { id: 'cat_learning', name: 'Learning', color: '#D97706', icon: 'BookOpen', isDefault: true },
  { id: 'cat_health', name: 'Health', color: '#DB2777', icon: 'Heart', isDefault: true },
  { id: 'cat_projects', name: 'Projects', color: '#7C3AED', icon: 'FolderGit2', isDefault: true },
  { id: 'cat_other', name: 'Other', color: '#4B5563', icon: 'MoreHorizontal', isDefault: true },
];

export const DEFAULT_USER_CONTEXT: UserContext = {
  mood: 'Neutral',
  energy: 'Medium',
  focus: 'Medium',
  availableTimeMinutes: 180, // 3 hours available in current session
  dailyCapacityMinutes: 360, // 6 hours max daily capacity
  bufferTimeMinutes: 30,     // 30 mins buffer
  updatedAt: new Date().toISOString(),
};

export const DEFAULT_USER_SETTINGS: UserSettings = {
  theme: 'light',
  defaultCapacityMinutes: 360,
  defaultEstimatedDurationMinutes: 45,
  showRiskScores: true,
  priorityWeights: DEFAULT_PRIORITY_WEIGHTS,
};

export interface PersistedAppState {
  version: number;
  tasks: Task[];
  categories: Category[];
  userContext: UserContext;
  userSettings: UserSettings;
}

export class StorageService {
  public static loadState(): PersistedAppState {
    if (typeof window === 'undefined' || !window.localStorage) {
      return this.getDefaultState();
    }

    try {
      // Also clean up any legacy storage key with starter tasks if present
      const legacyKey = 'TODO_INTELLIGENCE_APP_V1';
      const raw = window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem(legacyKey);

      if (!raw) {
        const defaultState = this.getDefaultState();
        this.saveState(defaultState);
        return defaultState;
      }

      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') {
        return this.getDefaultState();
      }

      // Filter out any fake starter tasks or sample tasks
      const rawTasks = Array.isArray(parsed.tasks) ? parsed.tasks : [];
      const cleanTasks: Task[] = rawTasks.filter((t: any) => 
        t && 
        typeof t === 'object' && 
        t.id && 
        !t.id.startsWith('task_starter_') && 
        !t.isSample
      );

      const cleanState: PersistedAppState = {
        version: STORAGE_VERSION,
        tasks: cleanTasks,
        categories: Array.isArray(parsed.categories) && parsed.categories.length > 0 
          ? parsed.categories 
          : DEFAULT_CATEGORIES,
        userContext: parsed.userContext ? { ...DEFAULT_USER_CONTEXT, ...parsed.userContext } : DEFAULT_USER_CONTEXT,
        userSettings: parsed.userSettings ? { ...DEFAULT_USER_SETTINGS, ...parsed.userSettings } : DEFAULT_USER_SETTINGS,
      };

      // Save sanitized state under new key
      this.saveState(cleanState);
      if (window.localStorage.getItem(legacyKey)) {
        window.localStorage.removeItem(legacyKey);
      }

      return cleanState;
    } catch (err) {
      console.error('Failed to parse localStorage data, falling back to clean state:', err);
      return this.getDefaultState();
    }
  }

  public static saveState(state: PersistedAppState): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed to persist state to localStorage:', err);
    }
  }

  public static getDefaultState(): PersistedAppState {
    return {
      version: STORAGE_VERSION,
      tasks: [],
      categories: DEFAULT_CATEGORIES,
      userContext: DEFAULT_USER_CONTEXT,
      userSettings: DEFAULT_USER_SETTINGS,
    };
  }

  public static resetToDefaults(): PersistedAppState {
    const defaultState = this.getDefaultState();
    this.saveState(defaultState);
    return defaultState;
  }

  public static clearAllData(): PersistedAppState {
    const emptyState: PersistedAppState = {
      version: STORAGE_VERSION,
      tasks: [],
      categories: DEFAULT_CATEGORIES,
      userContext: DEFAULT_USER_CONTEXT,
      userSettings: DEFAULT_USER_SETTINGS,
    };
    this.saveState(emptyState);
    return emptyState;
  }
}

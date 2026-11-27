import React, { 
  createContext, 
  useContext, 
  useState, 
  useEffect, 
  useMemo, 
  useCallback 
} from 'react';
import { 
  Task, 
  Category, 
  UserContext, 
  UserSettings, 
  DelayReason, 
  SchedulingRecommendationResult, 
  CriticalPathAnalysis, 
  ProductivitySummary, 
  WorkloadStatus,
  TaskStatus,
  SuggestedTaskIdea
} from '../types';
import { 
  StorageService, 
  PersistedAppState 
} from '../services/storage';
import { 
  SchedulerEngine, 
  GraphAlgorithms, 
  DependencyEngine, 
  ProductivityEngine, 
  WorkloadEngine, 
  DelayAnalysisEngine, 
  RecurringTaskEngine,
  TaskSuggestionEngine,
  StateProfileSummary
} from '../intelligence';

interface TodoContextValue {
  // Personal Data
  tasks: Task[];
  categories: Category[];
  userContext: UserContext;
  userSettings: UserSettings;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;

  // Derived Intelligence
  recommendations: SchedulingRecommendationResult;
  stateProfile: StateProfileSummary;
  suggestedTaskIdeas: SuggestedTaskIdea[];
  criticalPath: CriticalPathAnalysis;
  productivity: ProductivitySummary;
  workload: WorkloadStatus;

  // Task Actions
  createTask: (taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'delayHistory'>) => Task;
  acceptSuggestedTask: (idea: SuggestedTaskIdea, startImmediately?: boolean) => Task;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTaskStatus: (id: string) => void;
  shiftTaskDueDate: (id: string, newDueDate: string, reason: DelayReason, notes?: string) => void;
  addSubtask: (taskId: string, title: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  deleteSubtask: (taskId: string, subtaskId: string) => void;

  // Dependency Actions
  addDependency: (prereqId: string, successorId: string) => { success: boolean; error?: string };
  removeDependency: (prereqId: string, successorId: string) => void;

  // Category Actions
  addCategory: (name: string, color: string, icon?: string) => Category;
  updateCategory: (id: string, updates: Partial<Category>) => void;
  deleteCategory: (id: string) => void;

  // Context & Settings Actions
  updateUserContext: (updates: Partial<UserContext>) => void;
  updateUserSettings: (updates: Partial<UserSettings>) => void;

  // Global Actions
  resetToDefaults: () => void;
  clearAllData: () => void;
}

const TodoContext = createContext<TodoContextValue | null>(null);

export const TodoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Load initial clean state from storage (with any unreal starter data automatically filtered)
  const [appState, setAppState] = useState<PersistedAppState>(() => StorageService.loadState());

  const { tasks, categories, userContext, userSettings } = appState;
  const theme = userSettings.theme;

  // Update theme class on HTML element
  useEffect(() => {
    if (typeof document !== 'undefined') {
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }, [theme]);

  // Persist state to localStorage on state change
  const persist = useCallback((nextState: PersistedAppState) => {
    setAppState(nextState);
    StorageService.saveState(nextState);
  }, []);

  const setTheme = useCallback((newTheme: 'light' | 'dark') => {
    persist({
      ...appState,
      userSettings: {
        ...appState.userSettings,
        theme: newTheme,
      },
    });
  }, [appState, persist]);

  // Update blocked status automatically based on prerequisites
  const tasksWithDynamicStatus = useMemo<Task[]>(() => {
    return tasks.map((t) => {
      if (t.status === 'Completed') return t;
      const isReady = DependencyEngine.isTaskReady(t, tasks);
      if (!isReady && t.status !== 'Blocked') {
        return { ...t, status: 'Blocked' };
      }
      if (isReady && t.status === 'Blocked') {
        return { ...t, status: 'Pending' };
      }
      return t;
    });
  }, [tasks]);

  // Derived Intelligence Calculations
  const recommendations = useMemo<SchedulingRecommendationResult>(() => {
    return SchedulerEngine.getDailyRecommendations(tasksWithDynamicStatus, userContext, userSettings);
  }, [tasksWithDynamicStatus, userContext, userSettings]);

  const stateProfile = useMemo<StateProfileSummary>(() => {
    return TaskSuggestionEngine.getStateProfileSummary(userContext);
  }, [userContext]);

  const suggestedTaskIdeas = useMemo<SuggestedTaskIdea[]>(() => {
    return TaskSuggestionEngine.getSuggestedTaskIdeas(userContext, tasksWithDynamicStatus, categories, 6);
  }, [userContext, tasksWithDynamicStatus, categories]);

  const criticalPath = useMemo<CriticalPathAnalysis>(() => {
    return GraphAlgorithms.calculateCriticalPath(tasksWithDynamicStatus);
  }, [tasksWithDynamicStatus]);

  const productivity = useMemo<ProductivitySummary>(() => {
    return ProductivityEngine.calculateProductivitySummary(tasksWithDynamicStatus, categories);
  }, [tasksWithDynamicStatus, categories]);

  const workload = useMemo<WorkloadStatus>(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const todayTasks = tasksWithDynamicStatus.filter(
      (t) => t.dueDate === todayStr || t.status === 'In Progress'
    );
    return WorkloadEngine.calculateDailyWorkload(todayTasks, userContext);
  }, [tasksWithDynamicStatus, userContext]);

  // Task Actions
  const createTask = useCallback((taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'delayHistory'>): Task => {
    const newTask: Task = {
      ...taskData,
      id: `task_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      delayHistory: [],
      subtasks: taskData.subtasks || [],
      dependencyIds: taskData.dependencyIds || [],
      actualDurationMinutes: taskData.actualDurationMinutes || 0,
      tags: taskData.tags || [],
    };

    const nextTasks = [newTask, ...tasks];
    persist({ ...appState, tasks: nextTasks });
    return newTask;
  }, [appState, tasks, persist]);

  const acceptSuggestedTask = useCallback((idea: SuggestedTaskIdea, startImmediately = false): Task => {
    const todayDate = new Date().toISOString().split('T')[0];
    return createTask({
      title: idea.title,
      description: idea.description,
      categoryId: idea.categoryId,
      priority: idea.priority,
      status: startImmediately ? 'In Progress' : 'Pending',
      dueDate: todayDate,
      estimatedDurationMinutes: idea.estimatedDurationMinutes,
      actualDurationMinutes: 0,
      energyRequired: idea.energyRequired,
      focusRequired: idea.focusRequired,
      idealMood: idea.idealMood,
      tags: idea.tags,
      subtasks: [],
      dependencyIds: [],
      recurrence: null,
      notes: `Suggested for ${userContext.mood} mood, ${userContext.energy} energy, ${userContext.focus} focus.`,
    });
  }, [createTask, userContext.mood, userContext.energy, userContext.focus]);

  const updateTask = useCallback((id: string, updates: Partial<Task>) => {
    const nextTasks = tasks.map((t) => {
      if (t.id !== id) return t;
      return {
        ...t,
        ...updates,
        updatedAt: new Date().toISOString(),
      };
    });
    persist({ ...appState, tasks: nextTasks });
  }, [appState, tasks, persist]);

  const deleteTask = useCallback((id: string) => {
    const nextTasks = tasks
      .filter((t) => t.id !== id)
      .map((t) => ({
        ...t,
        dependencyIds: (t.dependencyIds || []).filter((depId) => depId !== id),
      }));
    persist({ ...appState, tasks: nextTasks });
  }, [appState, tasks, persist]);

  const toggleTaskStatus = useCallback((id: string) => {
    const target = tasks.find((t) => t.id === id);
    if (!target) return;

    const willBeCompleted = target.status !== 'Completed';
    const nextStatus: TaskStatus = willBeCompleted ? 'Completed' : 'Pending';
    const completedAt = willBeCompleted ? new Date().toISOString() : null;

    let updatedTasks = tasks.map((t) => {
      if (t.id === id) {
        return {
          ...t,
          status: nextStatus,
          completedAt,
          updatedAt: new Date().toISOString(),
        };
      }
      return t;
    });

    // If recurring task completed, generate next occurrence according to engine
    if (willBeCompleted && target.recurrence) {
      const { nextOccurrence } = RecurringTaskEngine.handleTaskCompletion(target, tasks);
      if (nextOccurrence) {
        updatedTasks = [nextOccurrence, ...updatedTasks];
      }
    }

    persist({ ...appState, tasks: updatedTasks });
  }, [appState, tasks, persist]);

  const shiftTaskDueDate = useCallback((
    id: string, 
    newDueDate: string, 
    reason: DelayReason, 
    notes?: string
  ) => {
    const target = tasks.find((t) => t.id === id);
    if (!target) return;

    const delayRecord = DelayAnalysisEngine.createDelayRecord(
      target.dueDate,
      newDueDate,
      reason,
      notes
    );

    const nextTasks = tasks.map((t) => {
      if (t.id !== id) return t;
      return {
        ...t,
        dueDate: newDueDate,
        delayHistory: [...(t.delayHistory || []), delayRecord],
        updatedAt: new Date().toISOString(),
      };
    });

    persist({ ...appState, tasks: nextTasks });
  }, [appState, tasks, persist]);

  const addSubtask = useCallback((taskId: string, title: string) => {
    const subtask = {
      id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title: title.trim(),
      completed: false,
      createdAt: new Date().toISOString(),
    };

    const nextTasks = tasks.map((t) => {
      if (t.id !== taskId) return t;
      return {
        ...t,
        subtasks: [...(t.subtasks || []), subtask],
        updatedAt: new Date().toISOString(),
      };
    });

    persist({ ...appState, tasks: nextTasks });
  }, [appState, tasks, persist]);

  const toggleSubtask = useCallback((taskId: string, subtaskId: string) => {
    const nextTasks = tasks.map((t) => {
      if (t.id !== taskId) return t;
      const updatedSubtasks = (t.subtasks || []).map((s) => {
        if (s.id === subtaskId) {
          return { ...s, completed: !s.completed };
        }
        return s;
      });
      return {
        ...t,
        subtasks: updatedSubtasks,
        updatedAt: new Date().toISOString(),
      };
    });

    persist({ ...appState, tasks: nextTasks });
  }, [appState, tasks, persist]);

  const deleteSubtask = useCallback((taskId: string, subtaskId: string) => {
    const nextTasks = tasks.map((t) => {
      if (t.id !== taskId) return t;
      return {
        ...t,
        subtasks: (t.subtasks || []).filter((s) => s.id !== subtaskId),
        updatedAt: new Date().toISOString(),
      };
    });

    persist({ ...appState, tasks: nextTasks });
  }, [appState, tasks, persist]);

  // Dependency Actions
  const addDependency = useCallback((prereqId: string, successorId: string): { success: boolean; error?: string } => {
    const validation = DependencyEngine.validateNewDependency(tasks, prereqId, successorId);
    if (!validation.isValid) {
      return { success: false, error: validation.error };
    }

    const nextTasks = tasks.map((t) => {
      if (t.id === successorId) {
        return {
          ...t,
          dependencyIds: Array.from(new Set([...(t.dependencyIds || []), prereqId])),
          updatedAt: new Date().toISOString(),
        };
      }
      return t;
    });

    persist({ ...appState, tasks: nextTasks });
    return { success: true };
  }, [appState, tasks, persist]);

  const removeDependency = useCallback((prereqId: string, successorId: string) => {
    const nextTasks = tasks.map((t) => {
      if (t.id === successorId) {
        return {
          ...t,
          dependencyIds: (t.dependencyIds || []).filter((id) => id !== prereqId),
          updatedAt: new Date().toISOString(),
        };
      }
      return t;
    });

    persist({ ...appState, tasks: nextTasks });
  }, [appState, tasks, persist]);

  // Category Actions
  const addCategory = useCallback((name: string, color: string, icon?: string): Category => {
    const newCategory: Category = {
      id: `cat_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      color: color || '#3B82F6',
      icon: icon || 'Tag',
      isDefault: false,
    };

    const nextCategories = [...categories, newCategory];
    persist({ ...appState, categories: nextCategories });
    return newCategory;
  }, [appState, categories, persist]);

  const updateCategory = useCallback((id: string, updates: Partial<Category>) => {
    const nextCategories = categories.map((c) => (c.id === id ? { ...c, ...updates } : c));
    persist({ ...appState, categories: nextCategories });
  }, [appState, categories, persist]);

  const deleteCategory = useCallback((id: string) => {
    const nextCategories = categories.filter((c) => c.id !== id);
    const fallbackId = nextCategories[0]?.id || 'cat_other';
    const nextTasks = tasks.map((t) => (t.categoryId === id ? { ...t, categoryId: fallbackId } : t));

    persist({ ...appState, categories: nextCategories, tasks: nextTasks });
  }, [appState, categories, tasks, persist]);

  // Context & Settings Actions
  const updateUserContext = useCallback((updates: Partial<UserContext>) => {
    const nextContext: UserContext = {
      ...userContext,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    persist({ ...appState, userContext: nextContext });
  }, [appState, userContext, persist]);

  const updateUserSettings = useCallback((updates: Partial<UserSettings>) => {
    const nextSettings: UserSettings = {
      ...userSettings,
      ...updates,
    };
    persist({ ...appState, userSettings: nextSettings });
  }, [appState, userSettings, persist]);

  // Global Actions
  const resetToDefaults = useCallback(() => {
    const defaultState = StorageService.resetToDefaults();
    setAppState(defaultState);
  }, []);

  const clearAllData = useCallback(() => {
    const emptyState = StorageService.clearAllData();
    setAppState(emptyState);
  }, []);

  const value: TodoContextValue = {
    tasks: tasksWithDynamicStatus,
    categories,
    userContext,
    userSettings,
    theme,
    setTheme,
    recommendations,
    stateProfile,
    suggestedTaskIdeas,
    criticalPath,
    productivity,
    workload,
    createTask,
    acceptSuggestedTask,
    updateTask,
    deleteTask,
    toggleTaskStatus,
    shiftTaskDueDate,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
    addDependency,
    removeDependency,
    addCategory,
    updateCategory,
    deleteCategory,
    updateUserContext,
    updateUserSettings,
    resetToDefaults,
    clearAllData,
  };

  return <TodoContext.Provider value={value}>{children}</TodoContext.Provider>;
};

export const useTodo = (): TodoContextValue => {
  const context = useContext(TodoContext);
  if (!context) {
    throw new Error('useTodo must be used within a TodoProvider');
  }
  return context;
};

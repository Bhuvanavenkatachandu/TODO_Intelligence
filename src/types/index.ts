export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type TaskStatus = 'Pending' | 'In Progress' | 'Completed' | 'Blocked';

export type MoodLevel = 'Low' | 'Neutral' | 'Good';

export type EnergyLevel = 'Low' | 'Medium' | 'High';

export type FocusLevel = 'Low' | 'Medium' | 'High';

export type RecurrenceFrequency = 'Daily' | 'Weekly' | 'Bi-weekly' | 'Monthly' | 'Custom';

export type DelayReason = 
  | 'Dependency Block'
  | 'Scope Expansion'
  | 'Resource Reallocation'
  | 'Technical Roadblock'
  | 'Client Feedback'
  | 'Personal Emergency'
  | 'None'
  | 'Other';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

export interface RecurrenceConfig {
  frequency: RecurrenceFrequency;
  intervalDays: number;
  isPaused: boolean;
  nextDueDate: string | null;
  stopAfterOccurrences: number | null;
  occurrencesGenerated: number;
}

export interface DelayRecord {
  id: string;
  dateShifted: string;
  originalDueDate: string;
  newDueDate: string;
  shiftDays: number;
  shiftReason: DelayReason;
  notes?: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  tags: string[];
  priority: TaskPriority;
  status: TaskStatus;
  createdAt: string;
  startDate?: string;
  dueDate: string;
  completedAt?: string | null;
  estimatedDurationMinutes: number;
  actualDurationMinutes: number;
  energyRequired?: EnergyLevel;
  focusRequired?: FocusLevel;
  idealMood?: MoodLevel | 'Any';
  dependencyIds: string[]; // Prerequisite task IDs that block this task until complete
  subtasks: Subtask[];
  recurrence?: RecurrenceConfig | null;
  delayHistory: DelayRecord[];
  notes?: string;
  isSample?: boolean;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  icon?: string;
  isDefault?: boolean;
}

export interface UserContext {
  mood: MoodLevel;
  energy: EnergyLevel;
  focus: FocusLevel;
  availableTimeMinutes: number;
  dailyCapacityMinutes: number;
  bufferTimeMinutes: number;
  updatedAt: string;
}

export interface UserSettings {
  theme: 'light' | 'dark';
  defaultCapacityMinutes: number;
  defaultEstimatedDurationMinutes: number;
  showRiskScores: boolean;
  priorityWeights: {
    importance: number;
    urgency: number;
    dependency: number;
    risk: number;
    context: number;
  };
}

// Intelligence Breakdown Types

export interface PriorityScoreBreakdown {
  score: number; // 0 - 100
  importance: number; // I: 0 - 100
  urgency: number; // U: 0 - 100
  dependencyImpact: number; // D: 0 - 100
  delayRisk: number; // R: 0 - 100
  contextFit: number; // F: 0 - 100
  explanation: string[];
}

export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export interface DeadlineRiskAssessment {
  riskScore: number; // 0 - 100
  level: RiskLevel;
  isOverdue: boolean;
  hoursRemaining: number;
  factors: string[];
}

export interface ContextFitBreakdown {
  score: number; // 0 - 100
  moodScore: number; // 0 - 100
  energyScore: number; // 0 - 100
  focusScore: number; // 0 - 100
  timeScore: number; // 0 - 100
  effectiveEnergy: EnergyLevel;
  effectiveFocus: FocusLevel;
  effectiveMood: MoodLevel | 'Any';
  matchLabel: 'Perfect Match' | 'Great Fit' | 'Moderate Fit' | 'Low Fit';
  reasons: string[];
  mismatches: string[];
}

export interface SuggestedTaskIdea {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  priority: TaskPriority;
  estimatedDurationMinutes: number;
  energyRequired: EnergyLevel;
  focusRequired: FocusLevel;
  idealMood: MoodLevel | 'Any';
  tags: string[];
  matchScore: number;
  matchLabel: 'Perfect Match' | 'Great Fit' | 'Moderate Fit' | 'Low Fit';
  matchReasons: string[];
}

export interface TaskRecommendation {
  task: Task;
  dynamicPriorityScore: number;
  priorityBreakdown: PriorityScoreBreakdown;
  deadlineRisk: DeadlineRiskAssessment;
  estimatedDurationMinutes: number;
  isReady: boolean;
  blockingPrerequisites: Task[];
  blockedDownstreamCount: number;
  contextSuitabilityScore: number;
  contextFitBreakdown: ContextFitBreakdown;
  stateMatchScore: number;
  reasons: string[];
  warnings: string[];
}

export interface NonRecommendedCandidate {
  task: Task;
  reason: string;
}

export interface SchedulingRecommendationResult {
  recommendedTask: TaskRecommendation | null;
  rankedCandidates: TaskRecommendation[];
  contextMatchedCandidates: TaskRecommendation[];
  nonEligibleCandidates: NonRecommendedCandidate[];
  overallSummary: string;
  capacityUtilizationPct: number;
  remainingCapacityMinutes: number;
}

export interface CriticalPathNode {
  taskId: string;
  title: string;
  durationMinutes: number;
  earlyStart: number;
  earlyFinish: number;
  lateStart: number;
  lateFinish: number;
  slack: number;
  isCritical: boolean;
}

export interface CriticalPathAnalysis {
  criticalPath: CriticalPathNode[];
  criticalPathTaskIds: Set<string>;
  totalProjectDurationMinutes: number;
  longestChain: string[];
  explanation: string;
}

export interface TaskImpactAnalysis {
  taskId: string;
  taskTitle: string;
  directDependentCount: number;
  directDependents: Task[];
  totalDownstreamCount: number;
  totalDownstreamTasks: Task[];
  longestDownstreamChainLength: number;
  isOnCriticalPath: boolean;
  potentialDelayImpactDays: number;
  affectedTaskTitles: string[];
  impactSummary: string;
}

export interface WorkloadStatus {
  totalPlannedMinutes: number;
  availableTimeMinutes: number;
  dailyCapacityMinutes: number;
  remainingCapacityMinutes: number;
  utilizationPercentage: number;
  isOverloaded: boolean;
  warningMessage?: string;
}

export interface ProductivitySummary {
  totalTasksCompleted: number;
  onTimeCount: number;
  earlyCount: number;
  delayedCount: number;
  onTimePct: number;
  earlyPct: number;
  delayedPct: number;
  avgEstimatedDurationMinutes: number;
  avgActualDurationMinutes: number;
  categoryStats: { [categoryName: string]: { completed: number; delayed: number; onTime: number } };
  delayReasonStats: { [reason: string]: number };
  dailyCompletionHistory: { date: string; count: number }[];
  weeklyCompletionTrend: { week: string; count: number }[];
  hasSufficientData: boolean;
}

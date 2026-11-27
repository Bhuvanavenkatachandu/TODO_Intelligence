import { 
  Task, 
  TaskPriority, 
  UserContext, 
  PriorityScoreBreakdown, 
  UserSettings,
  EnergyLevel,
  FocusLevel,
  MoodLevel,
  ContextFitBreakdown
} from '../types';

export const DEFAULT_PRIORITY_WEIGHTS = {
  importance: 0.25,
  urgency: 0.30,
  dependency: 0.20,
  risk: 0.15,
  context: 0.10,
};

export const IMPORTANCE_MAPPING: Record<TaskPriority, number> = {
  Urgent: 100,
  High: 80,
  Medium: 55,
  Low: 30,
};

export class PriorityEngine {
  /**
   * Calculates dynamic priority score between 0 and 100 using formula:
   * P = 0.25I + 0.30U + 0.20D + 0.15R + 0.10F
   */
  public static calculateDynamicPriority(
    task: Task,
    context?: UserContext,
    options?: {
      blockedDownstreamCount?: number;
      delayRiskScore?: number;
      weights?: UserSettings['priorityWeights'];
      now?: Date;
    }
  ): PriorityScoreBreakdown {
    const now = options?.now || new Date();
    const weights = options?.weights || DEFAULT_PRIORITY_WEIGHTS;

    // 1. Original Importance (I)
    let baseImportance = IMPORTANCE_MAPPING[task.priority] ?? 55;
    const isOverdue = this.checkIsOverdue(task.dueDate, now);
    if (isOverdue && task.status !== 'Completed') {
      // Overdue tasks receive a priority boost in importance
      baseImportance = Math.min(100, baseImportance + 15);
    }
    const I = Math.max(0, Math.min(100, baseImportance));

    // 2. Deadline Urgency (U)
    const U = this.calculateUrgency(task.dueDate, now, isOverdue);

    // 3. Dependency Impact (D)
    // How many downstream tasks does this task block?
    const downstreamCount = options?.blockedDownstreamCount ?? 0;
    const D = this.calculateDependencyImpact(downstreamCount);

    // 4. Delay Risk (R)
    const R = Math.max(0, Math.min(100, options?.delayRiskScore ?? (task.delayHistory?.length ? 45 : 15)));

    // 5. Context and Task Suitability (F)
    const F = this.calculateContextFit(task, context);

    // Weighted Formula
    let totalScore = (
      weights.importance * I +
      weights.urgency * U +
      weights.dependency * D +
      weights.risk * R +
      weights.context * F
    );

    // Rule 6: Never allow low dynamic priority to hide an overdue urgent task
    if (isOverdue && task.priority === 'Urgent') {
      totalScore = Math.max(totalScore, 90);
    } else if (isOverdue && task.priority === 'High') {
      totalScore = Math.max(totalScore, 80);
    }

    const finalScore = Math.round(Math.max(0, Math.min(100, totalScore)));

    const explanation: string[] = [];
    explanation.push(`Original Priority: ${task.priority} (${I} pts)`);
    if (isOverdue) {
      explanation.push(`Task is OVERDUE -> Maximum urgency applied`);
    } else {
      explanation.push(`Deadline urgency: ${Math.round(U)} pts`);
    }
    if (downstreamCount > 0) {
      explanation.push(`Blocks ${downstreamCount} downstream task(s) (${Math.round(D)} pts impact)`);
    }
    if (R > 50) {
      explanation.push(`Elevated delay risk: ${Math.round(R)} pts`);
    }
    explanation.push(`Context suitability: ${Math.round(F)} pts`);

    return {
      score: finalScore,
      importance: I,
      urgency: Math.round(U),
      dependencyImpact: Math.round(D),
      delayRisk: Math.round(R),
      contextFit: Math.round(F),
      explanation,
    };
  }

  public static checkIsOverdue(dueDateStr?: string, now: Date = new Date()): boolean {
    if (!dueDateStr) return false;
    const due = new Date(dueDateStr);
    if (isNaN(due.getTime())) return false;
    // Set end of day if only date is provided
    if (dueDateStr.length === 10) {
      due.setHours(23, 59, 59, 999);
    }
    return due.getTime() < now.getTime();
  }

  /**
   * Calculates urgency (0 to 100) based on hours remaining until deadline
   */
  public static calculateUrgency(dueDateStr?: string, now: Date = new Date(), isOverdue?: boolean): number {
    if (isOverdue) return 100;
    if (!dueDateStr) return 15; // Low baseline urgency if no deadline

    const due = new Date(dueDateStr);
    if (isNaN(due.getTime())) return 15;
    if (dueDateStr.length === 10) {
      due.setHours(23, 59, 59, 999);
    }

    const diffHours = (due.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (diffHours <= 0) return 100;
    if (diffHours <= 12) return 98;
    if (diffHours <= 24) return 90;
    if (diffHours <= 48) return 75;
    if (diffHours <= 72) return 60;
    if (diffHours <= 168) return 40; // within 1 week
    if (diffHours <= 336) return 25; // within 2 weeks
    return 10;
  }

  /**
   * Dependency Impact: 0 tasks = 0, 1 = 35, 2 = 65, 3+ = 90, 5+ = 100
   */
  public static calculateDependencyImpact(downstreamCount: number): number {
    if (downstreamCount <= 0) return 0;
    if (downstreamCount === 1) return 35;
    if (downstreamCount === 2) return 65;
    if (downstreamCount === 3) return 85;
    if (downstreamCount === 4) return 95;
    return 100;
  }

  /**
   * Infers energy demand if task does not specify one explicitly.
   */
  public static inferTaskEnergy(task: Task): EnergyLevel {
    if (task.energyRequired) return task.energyRequired;
    const duration = task.estimatedDurationMinutes || 30;
    const text = `${task.title} ${task.description || ''} ${(task.tags || []).join(' ')}`.toLowerCase();

    if (
      duration >= 60 ||
      /workout|run|gym|architect|build|implement|migrate|presentation|refactor/.test(text)
    ) {
      return 'High';
    }
    if (
      duration <= 25 ||
      /email|inbox|tidy|clean|stretch|hydrate|organize|check|quick|log|update/.test(text)
    ) {
      return 'Low';
    }
    return 'Medium';
  }

  /**
   * Infers focus demand if task does not specify one explicitly.
   */
  public static inferTaskFocus(task: Task): FocusLevel {
    if (task.focusRequired) return task.focusRequired;
    const duration = task.estimatedDurationMinutes || 30;
    const text = `${task.title} ${task.description || ''} ${(task.tags || []).join(' ')}`.toLowerCase();

    if (
      duration >= 50 ||
      task.priority === 'Urgent' ||
      /debug|architect|design|study|write|spec|algorithm|review|code|analysis|plan/.test(text)
    ) {
      return 'High';
    }
    if (
      duration <= 25 ||
      /errand|clean|tidy|walk|stretch|email|groceries|call|water|rest/.test(text)
    ) {
      return 'Low';
    }
    return 'Medium';
  }

  /**
   * Infers ideal mood suitability if task does not specify one explicitly.
   */
  public static inferTaskIdealMood(task: Task): MoodLevel | 'Any' {
    if (task.idealMood) return task.idealMood;
    const energy = this.inferTaskEnergy(task);
    const focus = this.inferTaskFocus(task);
    const duration = task.estimatedDurationMinutes || 30;

    if (energy === 'Low' && focus === 'Low' && duration <= 30) {
      return 'Low';
    }
    if (energy === 'High' && focus === 'High') {
      return 'Good';
    }
    if (energy === 'Medium' && focus === 'Medium') {
      return 'Neutral';
    }
    return 'Any';
  }

  private static levelRank(level: EnergyLevel | FocusLevel): number {
    if (level === 'Low') return 1;
    if (level === 'Medium') return 2;
    return 3;
  }

  /**
   * Evaluates detailed compatibility across Mood, Energy, Focus, and Time Window.
   */
  public static evaluateContextFit(task: Task, context?: UserContext): ContextFitBreakdown {
    const effectiveEnergy = this.inferTaskEnergy(task);
    const effectiveFocus = this.inferTaskFocus(task);
    const effectiveMood = this.inferTaskIdealMood(task);
    const duration = task.estimatedDurationMinutes || 30;

    if (!context) {
      return {
        score: 70,
        moodScore: 70,
        energyScore: 70,
        focusScore: 70,
        timeScore: 75,
        effectiveEnergy,
        effectiveFocus,
        effectiveMood,
        matchLabel: 'Great Fit',
        reasons: ['Neutral context baseline applied.'],
        mismatches: [],
      };
    }

    const reasons: string[] = [];
    const mismatches: string[] = [];

    // 1. Energy Fit (0 - 100)
    const energyDiff = this.levelRank(context.energy) - this.levelRank(effectiveEnergy);
    let energyScore = 70;
    if (energyDiff === 0) {
      energyScore = 100;
      reasons.push(`Energy match: ${context.energy} energy fits this ${effectiveEnergy.toLowerCase()}-energy task.`);
    } else if (energyDiff === 1) {
      energyScore = 82;
      reasons.push(`Comfortable energy headroom (${context.energy} energy for ${effectiveEnergy.toLowerCase()}-energy task).`);
    } else if (energyDiff === 2) {
      energyScore = 64;
    } else if (energyDiff === -1) {
      energyScore = 45;
      mismatches.push(`Needs ${effectiveEnergy} energy (currently ${context.energy}).`);
    } else {
      energyScore = 15;
      mismatches.push(`Requires ${effectiveEnergy} energy, while your energy is ${context.energy}.`);
    }

    // 2. Focus Fit (0 - 100)
    const focusDiff = this.levelRank(context.focus) - this.levelRank(effectiveFocus);
    let focusScore = 70;
    if (focusDiff === 0) {
      focusScore = 100;
      reasons.push(`Focus match: ${context.focus} mental focus aligns with ${effectiveFocus.toLowerCase()}-focus work.`);
    } else if (focusDiff === 1) {
      focusScore = 85;
      reasons.push(`Focus headroom (${context.focus} focus handles ${effectiveFocus.toLowerCase()}-focus work smoothly).`);
    } else if (focusDiff === 2) {
      focusScore = 65;
    } else if (focusDiff === -1) {
      focusScore = 45;
      mismatches.push(`Needs ${effectiveFocus} focus (currently ${context.focus}).`);
    } else {
      focusScore = 15;
      mismatches.push(`Deep-focus task (${effectiveFocus}) is tough when focus is ${context.focus}.`);
    }

    // 3. Mood Fit (0 - 100)
    let moodScore = 80;
    if (effectiveMood === 'Any') {
      if (context.mood === 'Low') {
        if (duration <= 30 || effectiveEnergy === 'Low') {
          moodScore = 90;
          reasons.push('Mood-friendly small win suitable for a Low mood.');
        } else {
          moodScore = 50;
          mismatches.push('Longer effort may feel heavy during a Low mood.');
        }
      } else if (context.mood === 'Neutral') {
        moodScore = 85;
        reasons.push('Steady task suits your Neutral mood.');
      } else {
        moodScore = task.priority === 'High' || task.priority === 'Urgent' || effectiveEnergy === 'High' ? 96 : 88;
        reasons.push('Your Good mood supports positive momentum on this task.');
      }
    } else if (effectiveMood === context.mood) {
      moodScore = 100;
      reasons.push(`Mood match: well-suited for a ${context.mood} mood.`);
    } else if (
      (context.mood === 'Neutral' && (effectiveMood === 'Low' || effectiveMood === 'Good')) ||
      (effectiveMood === 'Neutral' && (context.mood === 'Low' || context.mood === 'Good'))
    ) {
      moodScore = 75;
    } else if (context.mood === 'Low' && effectiveMood === 'Good') {
      moodScore = 30;
      mismatches.push('Best tackled in a Good mood; consider a lighter quick win right now.');
    } else {
      moodScore = 70;
    }

    // 4. Time Window Fit (0 - 100)
    let timeScore = 75;
    if (context.availableTimeMinutes > 0) {
      if (duration <= context.availableTimeMinutes) {
        timeScore = duration >= context.availableTimeMinutes * 0.3 ? 100 : 90;
        reasons.push(`Fits within your ${context.availableTimeMinutes}m session window (${duration}m).`);
      } else if (duration <= context.availableTimeMinutes * 1.3) {
        timeScore = 50;
        mismatches.push(`Slightly exceeds your ${context.availableTimeMinutes}m window (${duration}m).`);
      } else {
        timeScore = 20;
        mismatches.push(`Duration (${duration}m) exceeds your ${context.availableTimeMinutes}m session window.`);
      }
    }

    const score = Math.round(
      0.25 * moodScore +
      0.30 * energyScore +
      0.30 * focusScore +
      0.15 * timeScore
    );

    let matchLabel: ContextFitBreakdown['matchLabel'] = 'Low Fit';
    if (score >= 85) matchLabel = 'Perfect Match';
    else if (score >= 70) matchLabel = 'Great Fit';
    else if (score >= 50) matchLabel = 'Moderate Fit';

    return {
      score,
      moodScore,
      energyScore,
      focusScore,
      timeScore,
      effectiveEnergy,
      effectiveFocus,
      effectiveMood,
      matchLabel,
      reasons,
      mismatches,
    };
  }

  /**
   * Evaluates how well the task fits the user's current mood, energy, focus, and available time
   */
  public static calculateContextFit(task: Task, context?: UserContext): number {
    return this.evaluateContextFit(task, context).score;
  }
}

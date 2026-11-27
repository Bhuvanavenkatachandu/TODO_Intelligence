import { 
  Task, 
  DelayReason, 
  DelayRecord 
} from '../types';

export interface TaskDelaySummary {
  taskId: string;
  taskTitle: string;
  shiftCount: number;
  totalShiftDays: number;
  delayHistory: DelayRecord[];
  isRepeatedlyDelayed: boolean;
  warning?: string;
}

export interface CategoryDelayPattern {
  category: string;
  totalTasks: number;
  delayedCount: number;
  delayRatePct: number;
  avgShiftDays: number;
  topDelayReason: string;
}

export class DelayAnalysisEngine {
  /**
   * Records a manual postponement event for a task
   */
  public static createDelayRecord(
    originalDueDate: string,
    newDueDate: string,
    shiftReason: DelayReason,
    notes?: string
  ): DelayRecord {
    const orig = new Date(originalDueDate);
    const updated = new Date(newDueDate);
    const diffTime = updated.getTime() - orig.getTime();
    const shiftDays = Math.max(1, Math.round(diffTime / (1000 * 60 * 60 * 24)));

    return {
      id: `delay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      dateShifted: new Date().toISOString().split('T')[0],
      originalDueDate,
      newDueDate,
      shiftDays,
      shiftReason,
      notes,
    };
  }

  /**
   * Summarizes delay history for an individual task
   */
  public static analyzeTaskDelays(task: Task): TaskDelaySummary {
    const history = task.delayHistory || [];
    const shiftCount = history.length;
    const totalShiftDays = history.reduce((acc, h) => acc + (h.shiftDays || 0), 0);
    const isRepeatedlyDelayed = shiftCount >= 2;

    let warning: string | undefined;
    if (isRepeatedlyDelayed) {
      warning = `⚠️ Repeated Delay Warning: This task has been postponed ${shiftCount} times (shifted by ${totalShiftDays} days total). Re-evaluate scope or underlying blockers.`;
    }

    return {
      taskId: task.id,
      taskTitle: task.title,
      shiftCount,
      totalShiftDays,
      delayHistory: history,
      isRepeatedlyDelayed,
      warning,
    };
  }

  /**
   * Analyzes delay patterns by category across real personal tasks
   */
  public static analyzeCategoryDelayPatterns(
    tasks: { category: string; isDelayed: boolean; shiftDays?: number; shiftReason?: string }[]
  ): CategoryDelayPattern[] {
    const catMap = new Map<string, { total: number; delayed: number; shiftDays: number; reasons: Map<string, number> }>();

    for (const t of tasks) {
      const cat = t.category || 'General';
      if (!catMap.has(cat)) {
        catMap.set(cat, { total: 0, delayed: 0, shiftDays: 0, reasons: new Map() });
      }
      const entry = catMap.get(cat)!;
      entry.total += 1;
      if (t.isDelayed) {
        entry.delayed += 1;
        entry.shiftDays += t.shiftDays || 0;
        if (t.shiftReason && t.shiftReason !== 'None') {
          entry.reasons.set(t.shiftReason, (entry.reasons.get(t.shiftReason) || 0) + 1);
        }
      }
    }

    const results: CategoryDelayPattern[] = [];
    for (const [cat, data] of catMap.entries()) {
      let topReason = 'None';
      let maxCount = 0;
      for (const [r, count] of data.reasons.entries()) {
        if (count > maxCount) {
          maxCount = count;
          topReason = r;
        }
      }

      results.push({
        category: cat,
        totalTasks: data.total,
        delayedCount: data.delayed,
        delayRatePct: data.total > 0 ? Math.round((data.delayed / data.total) * 100) : 0,
        avgShiftDays: data.delayed > 0 ? Number((data.shiftDays / data.delayed).toFixed(1)) : 0,
        topDelayReason: topReason,
      });
    }

    // Sort by delay rate descending
    return results.sort((a, b) => b.delayRatePct - a.delayRatePct);
  }

  /**
   * Suggests realistic duration based on the user's completed personal tasks
   */
  public static suggestRealisticDuration(
    taskTitle: string,
    currentEstimatedMinutes: number,
    completedPersonalTasks: Task[]
  ): {
    suggestedMinutes: number;
    benchmarkExplanation: string;
    hasBenchmark: boolean;
  } {
    if (!completedPersonalTasks || completedPersonalTasks.length === 0) {
      return {
        suggestedMinutes: currentEstimatedMinutes,
        benchmarkExplanation: 'No personal task history available yet.',
        hasBenchmark: false,
      };
    }

    const lowerTitle = taskTitle.toLowerCase();
    const words = lowerTitle.split(/\s+/).filter((w) => w.length > 3);
    if (words.length === 0) {
      return {
        suggestedMinutes: currentEstimatedMinutes,
        benchmarkExplanation: '',
        hasBenchmark: false,
      };
    }

    const matchingRecords = completedPersonalTasks.filter((t) => {
      const tTitle = t.title.toLowerCase();
      return words.some((w) => tTitle.includes(w));
    });

    if (matchingRecords.length < 2) {
      return {
        suggestedMinutes: currentEstimatedMinutes,
        benchmarkExplanation: '',
        hasBenchmark: false,
      };
    }

    let totalEst = 0;
    let totalAct = 0;
    for (const m of matchingRecords) {
      totalEst += m.estimatedDurationMinutes || 30;
      totalAct += m.actualDurationMinutes || m.estimatedDurationMinutes || 30;
    }

    if (totalAct > totalEst * 1.25) {
      const multiplier = totalAct / totalEst;
      const suggested = Math.round(currentEstimatedMinutes * multiplier);
      return {
        suggestedMinutes: suggested,
        benchmarkExplanation: `Based on ${matchingRecords.length} similar tasks you completed, actual time typically exceeded estimates by ${Math.round((multiplier - 1) * 100)}%. Suggested: ${suggested}m.`,
        hasBenchmark: true,
      };
    }

    return {
      suggestedMinutes: currentEstimatedMinutes,
      benchmarkExplanation: `Your estimate of ${currentEstimatedMinutes}m aligns with your past ${matchingRecords.length} completed task(s).`,
      hasBenchmark: true,
    };
  }
}

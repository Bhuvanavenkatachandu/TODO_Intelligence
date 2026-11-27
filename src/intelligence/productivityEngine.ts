import { 
  Task, 
  Category, 
  ProductivitySummary 
} from '../types';

export class ProductivityEngine {
  /**
   * Computes productivity statistics strictly from personal user tasks in the application
   */
  public static calculateProductivitySummary(
    personalTasks: Task[],
    categories: Category[]
  ): ProductivitySummary {
    const completedTasks = personalTasks.filter((t) => t.status === 'Completed');
    const totalCompleted = completedTasks.length;

    const hasSufficientData = totalCompleted >= 3;

    if (totalCompleted === 0) {
      return {
        totalTasksCompleted: 0,
        onTimeCount: 0,
        earlyCount: 0,
        delayedCount: 0,
        onTimePct: 0,
        earlyPct: 0,
        delayedPct: 0,
        avgEstimatedDurationMinutes: 0,
        avgActualDurationMinutes: 0,
        categoryStats: {},
        delayReasonStats: {},
        dailyCompletionHistory: [],
        weeklyCompletionTrend: [],
        hasSufficientData: false,
      };
    }

    let onTimeCount = 0;
    let earlyCount = 0;
    let delayedCount = 0;
    let totalEst = 0;
    let totalAct = 0;

    const catNameMap = new Map<string, string>(categories.map((c) => [c.id, c.name]));
    const categoryStats: { [categoryName: string]: { completed: number; delayed: number; onTime: number } } = {};
    const delayReasonStats: { [reason: string]: number } = {};
    const dailyMap = new Map<string, number>();

    for (const t of completedTasks) {
      const est = t.estimatedDurationMinutes || 30;
      const act = t.actualDurationMinutes || est;
      totalEst += est;
      totalAct += act;

      // Completion timing comparison
      const completedDate = t.completedAt ? new Date(t.completedAt) : new Date(t.updatedAt);
      const dueDate = new Date(t.dueDate);
      if (t.dueDate.length === 10) {
        dueDate.setHours(23, 59, 59, 999);
      }

      // If user had recorded delay history or completed late
      const wasDelayed = (t.delayHistory && t.delayHistory.length > 0) || completedDate.getTime() > dueDate.getTime() + (2 * 60 * 60 * 1000);
      const diffHours = (dueDate.getTime() - completedDate.getTime()) / (1000 * 60 * 60);

      if (wasDelayed) {
        delayedCount += 1;
      } else if (diffHours > 12) {
        earlyCount += 1;
      } else {
        onTimeCount += 1;
      }

      // Delay reasons from task delay history
      for (const d of t.delayHistory || []) {
        if (d.shiftReason && d.shiftReason !== 'None') {
          delayReasonStats[d.shiftReason] = (delayReasonStats[d.shiftReason] || 0) + 1;
        }
      }

      // Category breakdown
      const catName = catNameMap.get(t.categoryId) || 'General';
      if (!categoryStats[catName]) {
        categoryStats[catName] = { completed: 0, delayed: 0, onTime: 0 };
      }
      categoryStats[catName].completed += 1;
      if (wasDelayed) {
        categoryStats[catName].delayed += 1;
      } else {
        categoryStats[catName].onTime += 1;
      }

      // Daily completion counts
      const dayKey = completedDate.toISOString().split('T')[0];
      dailyMap.set(dayKey, (dailyMap.get(dayKey) || 0) + 1);
    }

    // Daily history array sorted chronologically
    const dailyCompletionHistory = Array.from(dailyMap.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Weekly completion trend (group by week string YYYY-Www)
    const weeklyMap = new Map<string, number>();
    for (const item of dailyCompletionHistory) {
      const d = new Date(item.date);
      const oneJan = new Date(d.getFullYear(), 0, 1);
      const numberOfDays = Math.floor((d.getTime() - oneJan.getTime()) / (24 * 60 * 60 * 1000));
      const weekNum = Math.ceil((d.getDay() + 1 + numberOfDays) / 7);
      const weekKey = `${d.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
      weeklyMap.set(weekKey, (weeklyMap.get(weekKey) || 0) + item.count);
    }

    const weeklyCompletionTrend = Array.from(weeklyMap.entries())
      .map(([week, count]) => ({ week, count }))
      .sort((a, b) => a.week.localeCompare(b.week));

    return {
      totalTasksCompleted: totalCompleted,
      onTimeCount,
      earlyCount,
      delayedCount,
      onTimePct: Math.round((onTimeCount / totalCompleted) * 100),
      earlyPct: Math.round((earlyCount / totalCompleted) * 100),
      delayedPct: Math.round((delayedCount / totalCompleted) * 100),
      avgEstimatedDurationMinutes: Math.round(totalEst / totalCompleted),
      avgActualDurationMinutes: Math.round(totalAct / totalCompleted),
      categoryStats,
      delayReasonStats,
      dailyCompletionHistory,
      weeklyCompletionTrend,
      hasSufficientData,
    };
  }
}

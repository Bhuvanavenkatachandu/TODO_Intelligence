import { 
  Task, 
  DeadlineRiskAssessment, 
  RiskLevel, 
  UserContext 
} from '../types';

export class DeadlineRiskEngine {
  /**
   * Assesses deadline risk from 0 to 100 with clear heuristics and explainable factors
   */
  public static assessRisk(
    task: Task,
    options?: {
      hasIncompletePrerequisites?: boolean;
      incompletePrerequisiteCount?: number;
      context?: UserContext;
      now?: Date;
    }
  ): DeadlineRiskAssessment {
    const now = options?.now || new Date();
    const factors: string[] = [];
    let score = 15; // baseline low risk

    if (!task.dueDate) {
      return {
        riskScore: 10,
        level: 'Low',
        isOverdue: false,
        hoursRemaining: Infinity,
        factors: ['No explicit deadline set (open-ended).'],
      };
    }

    const due = new Date(task.dueDate);
    if (task.dueDate.length === 10) {
      due.setHours(23, 59, 59, 999);
    }

    const msRemaining = due.getTime() - now.getTime();
    const hoursRemaining = msRemaining / (1000 * 60 * 60);
    const isOverdue = msRemaining <= 0;

    // Rule 1: Overdue tasks are always Critical
    if (isOverdue) {
      score = 95;
      factors.push(`Task is OVERDUE by ${Math.abs(Math.round(hoursRemaining))} hour(s).`);
    } else if (hoursRemaining <= 12) {
      score += 65;
      factors.push(`Deadline is imminently due within 12 hours (${Math.round(hoursRemaining)} hrs left).`);
    } else if (hoursRemaining <= 24) {
      score += 45;
      factors.push(`Task is due within 24 hours (${Math.round(hoursRemaining)} hrs left).`);
    } else if (hoursRemaining <= 48) {
      score += 25;
      factors.push(`Due in under 48 hours.`);
    } else if (hoursRemaining <= 96) {
      score += 10;
      factors.push(`Due in under 4 days.`);
    } else {
      score -= 5;
      factors.push(`Ample time remaining before deadline (${Math.round(hoursRemaining / 24)} days).`);
    }

    // Rule 2: Incomplete dependencies increase risk significantly
    if (options?.hasIncompletePrerequisites) {
      const depCount = options.incompletePrerequisiteCount || 1;
      score += 25;
      factors.push(`Blocked by ${depCount} incomplete prerequisite task(s).`);
    }

    // Rule 3: Task requiring more time than remaining available capacity
    const duration = task.estimatedDurationMinutes || 30;
    if (options?.context) {
      const avail = options.context.availableTimeMinutes;
      if (avail > 0 && duration > avail) {
        score += 20;
        factors.push(`Estimated duration (${duration}m) exceeds available session time (${avail}m).`);
      }
    }

    // Rule 4: Repeated postponements / shift history increases risk
    const shiftCount = task.delayHistory ? task.delayHistory.length : 0;
    if (shiftCount > 0) {
      const extraRisk = Math.min(25, shiftCount * 10);
      score += extraRisk;
      factors.push(`Task has been postponed ${shiftCount} time(s) previously.`);
    }

    // Rule 5: Priority weighting
    if (task.priority === 'Urgent') {
      score += 10;
      factors.push(`Marked with Urgent priority.`);
    }

    // Clamp score
    const finalScore = Math.max(0, Math.min(100, Math.round(score)));

    // Categorize
    let level: RiskLevel = 'Low';
    if (finalScore >= 80 || isOverdue) {
      level = 'Critical';
    } else if (finalScore >= 60) {
      level = 'High';
    } else if (finalScore >= 30) {
      level = 'Medium';
    } else {
      level = 'Low';
    }

    return {
      riskScore: finalScore,
      level,
      isOverdue,
      hoursRemaining: Math.round(hoursRemaining),
      factors,
    };
  }
}

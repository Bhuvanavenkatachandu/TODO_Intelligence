import { 
  Task, 
  UserContext, 
  SchedulingRecommendationResult, 
  TaskRecommendation, 
  NonRecommendedCandidate, 
  UserSettings 
} from '../types';
import { PriorityEngine } from './priorityEngine';
import { DeadlineRiskEngine } from './deadlineRiskEngine';
import { DependencyEngine } from './dependencyEngine';
import { WorkloadEngine } from './workloadEngine';

export class SchedulerEngine {
  /**
   * Generates explainable, deterministic task scheduling recommendations for the user
   */
  public static getDailyRecommendations(
    allTasks: Task[],
    context: UserContext,
    settings?: UserSettings,
    now: Date = new Date()
  ): SchedulingRecommendationResult {
    // 1. Filter out completed tasks
    const incompleteTasks = allTasks.filter((t) => t.status !== 'Completed');

    if (incompleteTasks.length === 0) {
      return {
        recommendedTask: null,
        rankedCandidates: [],
        contextMatchedCandidates: [],
        nonEligibleCandidates: [],
        overallSummary: 'All tasks completed! You are all caught up for today.',
        capacityUtilizationPct: 0,
        remainingCapacityMinutes: context.dailyCapacityMinutes || 360,
      };
    }

    // 2. Identify dependency states for all incomplete tasks
    const readyTasks: Task[] = [];
    const nonEligibleCandidates: NonRecommendedCandidate[] = [];

    for (const task of incompleteTasks) {
      const incompletePrereqs = DependencyEngine.getIncompletePrerequisites(task, allTasks);
      if (incompletePrereqs.length > 0) {
        const prereqNames = incompletePrereqs.map((p) => `"${p.title}"`).join(', ');
        nonEligibleCandidates.push({
          task,
          reason: `Blocked by ${incompletePrereqs.length} incomplete prerequisite(s): ${prereqNames}.`,
        });
      } else {
        readyTasks.push(task);
      }
    }

    // 3. Compute dynamic priorities, deadline risks, and context fit for ready tasks
    const candidateRecommendations: TaskRecommendation[] = [];

    for (const task of readyTasks) {
      const blockedDownstream = DependencyEngine.getTasksBlockedBy(task.id, allTasks);
      const risk = DeadlineRiskEngine.assessRisk(task, {
        hasIncompletePrerequisites: false,
        incompletePrerequisiteCount: 0,
        context,
        now,
      });

      const contextFitBreakdown = PriorityEngine.evaluateContextFit(task, context);
      const priorityBreakdown = PriorityEngine.calculateDynamicPriority(task, context, {
        blockedDownstreamCount: blockedDownstream.length,
        delayRiskScore: risk.riskScore,
        weights: settings?.priorityWeights,
        now,
      });

      const reasons: string[] = [];
      const warnings: string[] = [...contextFitBreakdown.mismatches];

      // Build explainable reasons
      if (task.priority === 'Urgent') {
        reasons.push('Has highest original priority (Urgent).');
      } else if (task.priority === 'High') {
        reasons.push('Has High original priority.');
      }

      if (risk.isOverdue) {
        reasons.push('Task is OVERDUE and requires urgent attention.');
        warnings.unshift('Task is overdue.');
      } else if (risk.hoursRemaining <= 24 && risk.hoursRemaining > 0) {
        reasons.push(`Deadline is approaching within ${risk.hoursRemaining} hours.`);
      }

      if (blockedDownstream.length > 0) {
        reasons.push(`Completing this will unblock ${blockedDownstream.length} downstream task(s).`);
      }

      const duration = task.estimatedDurationMinutes || 30;
      for (const contextReason of contextFitBreakdown.reasons) {
        reasons.push(contextReason);
      }

      const stateMatchScore = Math.round(
        0.65 * contextFitBreakdown.score + 0.35 * priorityBreakdown.score
      );

      candidateRecommendations.push({
        task,
        dynamicPriorityScore: priorityBreakdown.score,
        priorityBreakdown,
        deadlineRisk: risk,
        estimatedDurationMinutes: duration,
        isReady: true,
        blockingPrerequisites: [],
        blockedDownstreamCount: blockedDownstream.length,
        contextSuitabilityScore: contextFitBreakdown.score,
        contextFitBreakdown,
        stateMatchScore,
        reasons,
        warnings,
      });
    }

    // 4. Rank candidates considering dynamic priority, deadline risk, and time fit
    candidateRecommendations.sort((a, b) => {
      // Overdue tasks always float to top
      if (a.deadlineRisk.isOverdue && !b.deadlineRisk.isOverdue) return -1;
      if (!a.deadlineRisk.isOverdue && b.deadlineRisk.isOverdue) return 1;

      // Fit into available time preferred if user set an explicit available time
      const avail = context.availableTimeMinutes;
      if (avail > 0) {
        const aFits = a.estimatedDurationMinutes <= avail;
        const bFits = b.estimatedDurationMinutes <= avail;
        if (aFits && !bFits && Math.abs(a.dynamicPriorityScore - b.dynamicPriorityScore) < 20) {
          return -1; // Prefer task that fits when priorities are close
        }
        if (!aFits && bFits && Math.abs(a.dynamicPriorityScore - b.dynamicPriorityScore) < 20) {
          return 1;
        }
      }

      return b.dynamicPriorityScore - a.dynamicPriorityScore;
    });

    // 5. Rank specifically by Mood, Energy, Focus & Time fit
    const contextMatchedCandidates = [...candidateRecommendations].sort((a, b) => {
      if (b.contextSuitabilityScore !== a.contextSuitabilityScore) {
        return b.contextSuitabilityScore - a.contextSuitabilityScore;
      }
      return b.stateMatchScore - a.stateMatchScore;
    });

    // 6. Select recommended next task
    let recommendedTask: TaskRecommendation | null = candidateRecommendations[0] || null;

    // Check why non-top tasks weren't recommended
    if (candidateRecommendations.length > 1) {
      for (let i = 1; i < candidateRecommendations.length; i++) {
        const other = candidateRecommendations[i];
        if (context.availableTimeMinutes > 0 && other.estimatedDurationMinutes > context.availableTimeMinutes) {
          nonEligibleCandidates.push({
            task: other.task,
            reason: `Estimated duration (${other.estimatedDurationMinutes}m) exceeds available session time (${context.availableTimeMinutes}m).`,
          });
        }
      }
    }

    // 7. Compute workload utilization
    const workload = WorkloadEngine.calculateDailyWorkload(incompleteTasks, context);

    let overallSummary = '';
    if (recommendedTask) {
      overallSummary = `Recommended: "${recommendedTask.task.title}" (Score: ${recommendedTask.dynamicPriorityScore}/100, State Fit: ${recommendedTask.contextSuitabilityScore}%, Risk: ${recommendedTask.deadlineRisk.level}).`;
      if (workload.isOverloaded) {
        overallSummary += ` ${workload.warningMessage}`;
      }
    } else if (readyTasks.length === 0 && incompleteTasks.length > 0) {
      overallSummary = `All remaining ${incompleteTasks.length} task(s) are blocked by prerequisites. Complete prerequisite tasks first.`;
    } else {
      overallSummary = 'No eligible tasks found for current session.';
    }

    return {
      recommendedTask,
      rankedCandidates: candidateRecommendations,
      contextMatchedCandidates,
      nonEligibleCandidates,
      overallSummary,
      capacityUtilizationPct: workload.utilizationPercentage,
      remainingCapacityMinutes: workload.remainingCapacityMinutes,
    };
  }
}

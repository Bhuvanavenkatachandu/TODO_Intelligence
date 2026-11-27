import {
  Category,
  EnergyLevel,
  FocusLevel,
  MoodLevel,
  SuggestedTaskIdea,
  Task,
  TaskPriority,
  UserContext,
} from '../types';
import { PriorityEngine } from './priorityEngine';

export interface StateProfileSummary {
  modeTitle: string;
  guidance: string;
  idealDurationLabel: string;
  recommendedFocusStyle: string;
}

interface TaskIdeaTemplate {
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
}

const TASK_IDEA_TEMPLATES: TaskIdeaTemplate[] = [
  // --- Low Mood / Low Energy / Low Focus (Gentle resets & easy wins) ---
  {
    id: 'idea_hydrate_stretch',
    title: '5-minute stretch & hydration reset',
    description: 'Step away from screens briefly, drink water, and do gentle neck/shoulder stretches to restore baseline comfort.',
    categoryId: 'cat_health',
    priority: 'Medium',
    estimatedDurationMinutes: 10,
    energyRequired: 'Low',
    focusRequired: 'Low',
    idealMood: 'Low',
    tags: ['wellness', 'reset', 'quick-win'],
  },
  {
    id: 'idea_desk_tidy',
    title: 'Clear workspace & close unused tabs',
    description: 'Tidy your desk surface and close stale browser tabs to reduce mental clutter with zero heavy thinking.',
    categoryId: 'cat_personal',
    priority: 'Low',
    estimatedDurationMinutes: 15,
    energyRequired: 'Low',
    focusRequired: 'Low',
    idealMood: 'Low',
    tags: ['organize', 'quick-win', 'low-friction'],
  },
  {
    id: 'idea_top_one_list',
    title: 'Pick just 1 small win for today',
    description: 'Review your backlog and choose one tiny, achievable task so you build momentum without overwhelm.',
    categoryId: 'cat_work',
    priority: 'Medium',
    estimatedDurationMinutes: 15,
    energyRequired: 'Low',
    focusRequired: 'Low',
    idealMood: 'Low',
    tags: ['planning', 'quick-win'],
  },
  {
    id: 'idea_easy_replies',
    title: 'Clear 3 quick messages or emails',
    description: 'Handle three short, straightforward replies that take under 5 minutes each.',
    categoryId: 'cat_work',
    priority: 'Medium',
    estimatedDurationMinutes: 20,
    energyRequired: 'Low',
    focusRequired: 'Low',
    idealMood: 'Low',
    tags: ['communication', 'inbox', 'quick-win'],
  },
  {
    id: 'idea_ambient_walk',
    title: 'Take a slow 15-minute outdoor walk',
    description: 'Get fresh air and sunlight at an easy pace to lift mood and reset mental fatigue.',
    categoryId: 'cat_health',
    priority: 'Medium',
    estimatedDurationMinutes: 15,
    energyRequired: 'Low',
    focusRequired: 'Low',
    idealMood: 'Low',
    tags: ['walk', 'mood-boost', 'outdoors'],
  },

  // --- Low Energy + Medium/High Focus (Calm analytical / low physical strain) ---
  {
    id: 'idea_read_article',
    title: 'Read & annotate 1 saved technical article',
    description: 'Quietly read a bookmarked article or documentation page and jot down 3 key takeaways.',
    categoryId: 'cat_learning',
    priority: 'Medium',
    estimatedDurationMinutes: 25,
    energyRequired: 'Low',
    focusRequired: 'Medium',
    idealMood: 'Any',
    tags: ['reading', 'notes', 'calm'],
  },
  {
    id: 'idea_code_review_calm',
    title: 'Review a pull request or design doc',
    description: 'Read through a teammate’s PR or spec carefully while sitting quietly—high focus, low physical effort.',
    categoryId: 'cat_work',
    priority: 'High',
    estimatedDurationMinutes: 30,
    energyRequired: 'Low',
    focusRequired: 'High',
    idealMood: 'Neutral',
    tags: ['review', 'code-quality', 'calm-focus'],
  },
  {
    id: 'idea_break_down_subtasks',
    title: 'Break a large project into small subtasks',
    description: 'Take one intimidating task and decompose it into clear 15–30 minute steps for future sessions.',
    categoryId: 'cat_projects',
    priority: 'High',
    estimatedDurationMinutes: 25,
    energyRequired: 'Low',
    focusRequired: 'High',
    idealMood: 'Any',
    tags: ['planning', 'subtasks', 'clarity'],
  },
  {
    id: 'idea_flashcards_review',
    title: 'Quiet flashcard or concept review session',
    description: 'Reinforce concepts you already studied without tackling brand-new heavy material.',
    categoryId: 'cat_learning',
    priority: 'Low',
    estimatedDurationMinutes: 20,
    energyRequired: 'Low',
    focusRequired: 'Medium',
    idealMood: 'Low',
    tags: ['study', 'review'],
  },

  // --- High Energy + Low/Medium Mood (Channel restlessness into action/wins) ---
  {
    id: 'idea_brisk_workout',
    title: '25-minute brisk cardio or mobility workout',
    description: 'Burn off restlessness and trigger an endorphin boost with structured movement.',
    categoryId: 'cat_health',
    priority: 'High',
    estimatedDurationMinutes: 30,
    energyRequired: 'High',
    focusRequired: 'Low',
    idealMood: 'Low',
    tags: ['fitness', 'mood-boost', 'active'],
  },
  {
    id: 'idea_declutter_sprint',
    title: '30-minute physical space & errands sprint',
    description: 'Channel physical energy into clearing chores, groceries, or room organization for an instant visible win.',
    categoryId: 'cat_personal',
    priority: 'Medium',
    estimatedDurationMinutes: 30,
    energyRequired: 'High',
    focusRequired: 'Low',
    idealMood: 'Low',
    tags: ['errands', 'action', 'reset'],
  },
  {
    id: 'idea_finish_almost_done',
    title: 'Wrap up an 80%-complete task',
    description: 'Pick an in-progress item that just needs final polish and finish it completely for a strong sense of closure.',
    categoryId: 'cat_projects',
    priority: 'High',
    estimatedDurationMinutes: 40,
    energyRequired: 'Medium',
    focusRequired: 'Medium',
    idealMood: 'Low',
    tags: ['closure', 'momentum'],
  },
  {
    id: 'idea_clear_nagging_blocker',
    title: 'Clear a nagging bug or tech-debt item',
    description: 'Channel high energy and sharp focus into fixing one concrete annoyance so you get an immediate relief win.',
    categoryId: 'cat_work',
    priority: 'High',
    estimatedDurationMinutes: 45,
    energyRequired: 'High',
    focusRequired: 'High',
    idealMood: 'Low',
    tags: ['bugfix', 'relief-win', 'deep-work'],
  },
  {
    id: 'idea_batch_sprint_execution',
    title: 'Execute a focused 45-minute build sprint',
    description: 'Power through well-defined implementation tasks using high energy and steady concentration.',
    categoryId: 'cat_projects',
    priority: 'High',
    estimatedDurationMinutes: 45,
    energyRequired: 'High',
    focusRequired: 'Medium',
    idealMood: 'Neutral',
    tags: ['sprint', 'execution'],
  },

  // --- Neutral Mood + Medium Energy + Medium Focus (Steady routine execution) ---
  {
    id: 'idea_update_docs',
    title: 'Update project README or status notes',
    description: 'Document recent decisions, setup steps, or progress updates while details are still fresh.',
    categoryId: 'cat_work',
    priority: 'Medium',
    estimatedDurationMinutes: 35,
    energyRequired: 'Medium',
    focusRequired: 'Medium',
    idealMood: 'Neutral',
    tags: ['documentation', 'steady'],
  },
  {
    id: 'idea_triage_backlog',
    title: 'Triage & prioritize weekly task backlog',
    description: 'Assign due dates, clean up stale items, and tag dependencies across upcoming tasks.',
    categoryId: 'cat_work',
    priority: 'Medium',
    estimatedDurationMinutes: 30,
    energyRequired: 'Medium',
    focusRequired: 'Medium',
    idealMood: 'Neutral',
    tags: ['planning', 'triage'],
  },
  {
    id: 'idea_practice_exercise',
    title: 'Complete 1 guided tutorial or coding kata',
    description: 'Practice a focused skill with clear instructions—structured enough for medium energy and focus.',
    categoryId: 'cat_learning',
    priority: 'Medium',
    estimatedDurationMinutes: 45,
    energyRequired: 'Medium',
    focusRequired: 'Medium',
    idealMood: 'Neutral',
    tags: ['practice', 'skill-building'],
  },
  {
    id: 'idea_meal_plan',
    title: 'Plan meals & prep grocery checklist',
    description: 'Outline simple meals for the next 3 days and list the exact ingredients needed.',
    categoryId: 'cat_personal',
    priority: 'Medium',
    estimatedDurationMinutes: 25,
    energyRequired: 'Medium',
    focusRequired: 'Low',
    idealMood: 'Neutral',
    tags: ['routine', 'home'],
  },
  {
    id: 'idea_write_tests',
    title: 'Add unit tests for a recent module',
    description: 'Write clean regression tests for existing code—methodical, steady work with clear payoff.',
    categoryId: 'cat_projects',
    priority: 'High',
    estimatedDurationMinutes: 45,
    energyRequired: 'Medium',
    focusRequired: 'Medium',
    idealMood: 'Neutral',
    tags: ['testing', 'quality'],
  },

  // --- Good Mood + High Energy + High Focus (Peak flow / Deep creative & hard work) ---
  {
    id: 'idea_deep_architecture',
    title: 'Deep-work block: Architect & build core feature',
    description: 'Protect an uninterrupted 90-minute block to tackle your highest-leverage technical design or implementation.',
    categoryId: 'cat_projects',
    priority: 'Urgent',
    estimatedDurationMinutes: 90,
    energyRequired: 'High',
    focusRequired: 'High',
    idealMood: 'Good',
    tags: ['deep-work', 'architecture', 'high-impact'],
  },
  {
    id: 'idea_hard_bug_hunt',
    title: 'Solve a complex bug or performance bottleneck',
    description: 'Use peak energy and razor-sharp focus to profile, trace root causes, and fix a tricky issue.',
    categoryId: 'cat_work',
    priority: 'High',
    estimatedDurationMinutes: 60,
    energyRequired: 'High',
    focusRequired: 'High',
    idealMood: 'Good',
    tags: ['debugging', 'deep-work'],
  },
  {
    id: 'idea_deep_study_project',
    title: 'Build a hands-on prototype for a new concept',
    description: 'Turn a challenging new topic you want to master into a working mini-experiment.',
    categoryId: 'cat_learning',
    priority: 'High',
    estimatedDurationMinutes: 75,
    energyRequired: 'High',
    focusRequired: 'High',
    idealMood: 'Good',
    tags: ['prototype', 'learning', 'creative'],
  },
  {
    id: 'idea_strategic_roadmap',
    title: 'Draft quarterly goals & milestone roadmap',
    description: 'Think big-picture while mood and clarity are high—map out major milestones and dependencies.',
    categoryId: 'cat_work',
    priority: 'High',
    estimatedDurationMinutes: 60,
    energyRequired: 'Medium',
    focusRequired: 'High',
    idealMood: 'Good',
    tags: ['strategy', 'roadmap'],
  },

  // --- Good Mood + High Energy + Low/Medium Focus (Social, creative, active) ---
  {
    id: 'idea_brainstorm_ideas',
    title: 'Creative brainstorm for upcoming project ideas',
    description: 'Capture bold ideas freely without worrying about rigid structure yet.',
    categoryId: 'cat_projects',
    priority: 'Medium',
    estimatedDurationMinutes: 30,
    energyRequired: 'Medium',
    focusRequired: 'Low',
    idealMood: 'Good',
    tags: ['brainstorm', 'creative'],
  },
  {
    id: 'idea_collaborate_sync',
    title: 'Reach out & unblock teammates or stakeholders',
    description: 'Use upbeat energy to schedule quick check-ins, share feedback, and align on shared work.',
    categoryId: 'cat_work',
    priority: 'Medium',
    estimatedDurationMinutes: 30,
    energyRequired: 'High',
    focusRequired: 'Low',
    idealMood: 'Good',
    tags: ['collaboration', 'sync'],
  },
  {
    id: 'idea_strength_session',
    title: 'Full strength or endurance training session',
    description: 'Capitalize on high energy and great mood with a challenging 45-minute workout.',
    categoryId: 'cat_health',
    priority: 'Medium',
    estimatedDurationMinutes: 45,
    energyRequired: 'High',
    focusRequired: 'Medium',
    idealMood: 'Good',
    tags: ['fitness', 'strength'],
  },

  // --- Good Mood + Low Energy (Gentle creative / appreciative / light) ---
  {
    id: 'idea_gratitude_review',
    title: 'Reflect on recent wins & weekly highlights',
    description: 'Write down 3 things that went well this week and refine your lighter goals for tomorrow.',
    categoryId: 'cat_personal',
    priority: 'Low',
    estimatedDurationMinutes: 15,
    energyRequired: 'Low',
    focusRequired: 'Low',
    idealMood: 'Good',
    tags: ['reflection', 'journal'],
  },
  {
    id: 'idea_clean_refactor',
    title: 'Light polish & UI/copy cleanup',
    description: 'Enjoy smoothing rough edges, naming variables clearly, or tidying UI labels at a relaxed pace.',
    categoryId: 'cat_projects',
    priority: 'Low',
    estimatedDurationMinutes: 30,
    energyRequired: 'Low',
    focusRequired: 'Medium',
    idealMood: 'Good',
    tags: ['polish', 'cleanup'],
  },
];

export class TaskSuggestionEngine {
  /**
   * Returns a human-readable strategy summary tailored to Mood, Energy, and Focus.
   */
  public static getStateProfileSummary(context: UserContext): StateProfileSummary {
    const { mood, energy, focus, availableTimeMinutes } = context;

    if (energy === 'High' && focus === 'High' && mood === 'Good') {
      return {
        modeTitle: 'Peak Flow Mode',
        guidance: 'Optimal state for ambitious deep work, architecture, complex problem-solving, and critical-path blockers.',
        idealDurationLabel: `${Math.min(availableTimeMinutes, 90)}m+ deep block`,
        recommendedFocusStyle: 'Uninterrupted Deep Work',
      };
    }

    if (energy === 'Low' && focus === 'Low' && mood === 'Low') {
      return {
        modeTitle: 'Gentle Recovery & Quick Wins',
        guidance: 'Keep friction near zero. Choose tiny 10–20 minute resets, workspace tidying, or restorative breaks to rebuild momentum.',
        idealDurationLabel: '10–20m micro-tasks',
        recommendedFocusStyle: 'Zero-Friction Wins',
      };
    }

    if (energy === 'Low' && focus === 'High') {
      return {
        modeTitle: 'Calm Analytical Mode',
        guidance: 'Physical energy is low, but mental clarity is sharp. Great time for reviews, reading, planning, and breaking tasks down.',
        idealDurationLabel: '20–40m quiet focus',
        recommendedFocusStyle: 'Quiet Precision Work',
      };
    }

    if (energy === 'High' && focus === 'Low') {
      return {
        modeTitle: 'Action & Momentum Mode',
        guidance: 'You have physical energy without deep concentration. Knock out active errands, workouts, syncs, or space organization.',
        idealDurationLabel: '20–45m active sprints',
        recommendedFocusStyle: 'Hands-On Action',
      };
    }

    if (mood === 'Low') {
      return {
        modeTitle: 'Supportive Momentum Mode',
        guidance: 'Protect your bandwidth with clearly bounded tasks that offer visible progress and fast closure.',
        idealDurationLabel: '15–35m bounded wins',
        recommendedFocusStyle: 'Achievable Closure',
      };
    }

    if (focus === 'High') {
      return {
        modeTitle: 'Deep Concentration Window',
        guidance: 'Channel high mental focus into high-priority deliverables, debugging, writing, or structured learning.',
        idealDurationLabel: `${Math.min(availableTimeMinutes, 60)}m focused block`,
        recommendedFocusStyle: 'Structured Deep Work',
      };
    }

    if (energy === 'Low') {
      return {
        modeTitle: 'Low-Strain Pace',
        guidance: 'Stick to lightweight, low-effort maintenance tasks and routine checklists until energy rebounds.',
        idealDurationLabel: '15–30m light tasks',
        recommendedFocusStyle: 'Light Maintenance',
      };
    }

    return {
      modeTitle: 'Steady Execution Mode',
      guidance: 'Balanced mood, energy, and focus—ideal for knocking out medium-sized sprint work, documentation, and consistent progress.',
      idealDurationLabel: '25–45m steady blocks',
      recommendedFocusStyle: 'Balanced Progress',
    };
  }

  /**
   * Generates personalized task ideas scored by Mood, Energy, Focus, and Available Time.
   */
  public static getSuggestedTaskIdeas(
    context: UserContext,
    existingTasks: Task[],
    categories: Category[],
    limit = 6
  ): SuggestedTaskIdea[] {
    const activeTitles = new Set(
      existingTasks
        .filter((t) => t.status !== 'Completed')
        .map((t) => t.title.trim().toLowerCase())
    );

    const validCategoryIds = new Set(categories.map((c) => c.id));
    const fallbackCategoryId = categories[0]?.id || 'cat_other';
    const nowIso = new Date().toISOString();
    const todayDate = nowIso.split('T')[0];

    const scored: SuggestedTaskIdea[] = [];

    for (const template of TASK_IDEA_TEMPLATES) {
      if (activeTitles.has(template.title.trim().toLowerCase())) {
        continue;
      }

      const resolvedCategoryId = validCategoryIds.has(template.categoryId)
        ? template.categoryId
        : fallbackCategoryId;

      const syntheticTask: Task = {
        id: template.id,
        title: template.title,
        description: template.description,
        categoryId: resolvedCategoryId,
        tags: template.tags,
        priority: template.priority,
        status: 'Pending',
        createdAt: nowIso,
        dueDate: todayDate,
        estimatedDurationMinutes: template.estimatedDurationMinutes,
        actualDurationMinutes: 0,
        energyRequired: template.energyRequired,
        focusRequired: template.focusRequired,
        idealMood: template.idealMood,
        dependencyIds: [],
        subtasks: [],
        delayHistory: [],
        updatedAt: nowIso,
      };

      const fit = PriorityEngine.evaluateContextFit(syntheticTask, context);

      scored.push({
        id: template.id,
        title: template.title,
        description: template.description,
        categoryId: resolvedCategoryId,
        priority: template.priority,
        estimatedDurationMinutes: template.estimatedDurationMinutes,
        energyRequired: template.energyRequired,
        focusRequired: template.focusRequired,
        idealMood: template.idealMood,
        tags: template.tags,
        matchScore: fit.score,
        matchLabel: fit.matchLabel,
        matchReasons: fit.reasons.length > 0 ? fit.reasons : ['Balanced option for your current schedule.'],
      });
    }

    scored.sort((a, b) => b.matchScore - a.matchScore);

    // Pick top results while encouraging category variety across top suggestions
    const selected: SuggestedTaskIdea[] = [];
    const categoryCounts = new Map<string, number>();

    for (const item of scored) {
      if (selected.length >= limit) break;
      const count = categoryCounts.get(item.categoryId) || 0;
      if (count < 2 || scored.length <= limit) {
        selected.push(item);
        categoryCounts.set(item.categoryId, count + 1);
      }
    }

    if (selected.length < limit) {
      for (const item of scored) {
        if (selected.length >= limit) break;
        if (!selected.some((s) => s.id === item.id)) {
          selected.push(item);
        }
      }
    }

    return selected;
  }
}

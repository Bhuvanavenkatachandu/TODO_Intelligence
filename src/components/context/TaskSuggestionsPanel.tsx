import React, { useState } from 'react';
import {
  Clock,
  Play,
  Plus,
  Check,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  Eye,
  Compass,
} from 'lucide-react';
import { useTodo } from '../../context/TodoContext';
import { SuggestedTaskIdea, Task } from '../../types';
import { CategoryChip, DifficultyBadge } from '../common/TaskSignals';

interface TaskSuggestionsPanelProps {
  onSelectTask: (task: Task) => void;
  defaultShowIdeas?: boolean;
  title?: string;
  variant?: 'default' | 'rail' | 'compact-list';
  maxIdeas?: number;
}

export const TaskSuggestionsPanel: React.FC<TaskSuggestionsPanelProps> = ({
  onSelectTask,
  defaultShowIdeas = true,
  title = 'State-Matched Suggestions',
  variant = 'default',
  maxIdeas,
}) => {
  const {
    tasks,
    categories,
    userContext,
    recommendations,
    stateProfile,
    suggestedTaskIdeas,
    updateTask,
    acceptSuggestedTask,
  } = useTodo();

  const [showIdeas, setShowIdeas] = useState(defaultShowIdeas);
  const [recentAddedTitle, setRecentAddedTitle] = useState<string | null>(null);

  const matchedTasks = recommendations.contextMatchedCandidates.slice(
    0,
    variant === 'rail' ? 3 : 4
  );
  const visibleIdeas = maxIdeas
    ? suggestedTaskIdeas.slice(0, maxIdeas)
    : suggestedTaskIdeas;
  const hasActiveTasks = tasks.some((t) => t.status !== 'Completed');

  const getCategoryMeta = (categoryId: string) =>
    categories.find((c) => c.id === categoryId) || {
      name: 'General',
      color: '#73786F',
    };

  const getFitColor = (score: number) => {
    if (score >= 85) return 'var(--state-easy-text)';
    if (score >= 70) return 'var(--state-moderate-text)';
    if (score >= 50) return 'var(--state-hard-text)';
    return 'var(--state-difficult-text)';
  };

  const handleAcceptIdea = (idea: SuggestedTaskIdea, startImmediately: boolean) => {
    acceptSuggestedTask(idea, startImmediately);
    setRecentAddedTitle(idea.title);
    setTimeout(() => {
      setRecentAddedTitle((prev) => (prev === idea.title ? null : prev));
    }, 3000);
  };

  const isCompactList = variant === 'rail' || variant === 'compact-list';

  return (
    <section
      className={variant === 'rail' ? '' : 'card'}
      aria-label={title}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: isCompactList ? '12px' : '16px',
        padding: variant === 'rail' ? '0' : undefined,
      }}
    >
      {/* State Profile Readout */}
      <div
        style={{
          paddingTop: variant === 'rail' ? '12px' : 0,
          borderTop: variant === 'rail' ? '1px solid var(--border-strong)' : 'none',
          paddingBottom: '10px',
          borderBottom: '1px solid var(--border-strong)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '6px',
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Compass size={13} color="var(--primary)" aria-hidden="true" />
            <span
              style={{
                fontSize: '10.5px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: 'var(--primary)',
              }}
            >
              {stateProfile.recommendedFocusStyle}
            </span>
          </div>
          <span
            className="font-mono"
            style={{ fontSize: '11px', color: 'var(--text-secondary)' }}
          >
            <Clock size={11} style={{ verticalAlign: '-1px' }} aria-hidden="true" />{' '}
            {stateProfile.idealDurationLabel}
          </span>
        </div>

        <h3
          className="font-serif"
          style={{
            fontSize: variant === 'rail' ? '17px' : '19px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            marginTop: '4px',
            lineHeight: 1.25,
          }}
        >
          {stateProfile.modeTitle}
        </h3>
        <p
          style={{
            fontSize: '12px',
            color: 'var(--text-secondary)',
            marginTop: '3px',
            lineHeight: 1.45,
          }}
        >
          {stateProfile.guidance}
        </p>
      </div>

      {recentAddedTitle && (
        <div
          role="status"
          style={{
            padding: '8px 12px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--state-easy-bg)',
            border: '1px solid var(--state-easy-border)',
            color: 'var(--state-easy-text)',
            fontSize: '12px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Check size={14} aria-hidden="true" />
          <span>Added &ldquo;{recentAddedTitle}&rdquo; for today.</span>
        </div>
      )}

      {/* Ready Matches from Backlog (Charcoal secondary buttons instead of competing green CTAs) */}
      {matchedTasks.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
          <div className="section-header">
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Best Backlog Fits ({recommendations.contextMatchedCandidates.length})
            </span>
          </div>

          <div className="ledger-list">
            {matchedTasks.map((item) => {
              const cat = getCategoryMeta(item.task.categoryId);
              const fit = item.contextFitBreakdown;
              const fitColor = getFitColor(fit.score);
              const isInProgress = item.task.status === 'In Progress';

              return (
                <div
                  key={item.task.id}
                  className="ledger-row"
                  style={{
                    flexWrap: 'wrap',
                    padding: isCompactList ? '9px 12px' : '11px 14px',
                  }}
                >
                  <div style={{ flex: '1 1 170px', minWidth: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '7px',
                        flexWrap: 'wrap',
                        marginBottom: '2px',
                      }}
                    >
                      <CategoryChip name={cat.name} color={cat.color} />
                      <DifficultyBadge
                        energy={fit.effectiveEnergy}
                        focus={fit.effectiveFocus}
                        compact
                      />
                      <span
                        className="font-mono"
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          color: fitColor,
                        }}
                      >
                        {fit.score}%
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectTask(item.task)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        textAlign: 'left',
                        fontSize: '13px',
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                        cursor: 'pointer',
                      }}
                    >
                      {item.task.title}
                    </button>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      flexShrink: 0,
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onSelectTask(item.task)}
                      aria-label={`Details for ${item.task.title}`}
                    >
                      <Eye size={12} aria-hidden="true" />
                    </button>
                    {!isInProgress ? (
                      <button
                        type="button"
                        className="btn btn-charcoal btn-sm"
                        onClick={() =>
                          updateTask(item.task.id, { status: 'In Progress' })
                        }
                      >
                        <Play size={11} aria-hidden="true" /> Start
                      </button>
                    ) : (
                      <span className="badge badge-inprogress">Active</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : hasActiveTasks ? (
        <div
          style={{
            padding: '10px 12px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            fontSize: '12px',
            color: 'var(--text-secondary)',
          }}
        >
          Existing incomplete tasks are blocked by prerequisites. Pick a quick-fit idea below.
        </div>
      ) : null}

      {/* State-Calibrated Task Ideas */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Lightbulb size={14} color="var(--accent)" aria-hidden="true" />
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
              {isCompactList
                ? `Quick-Fit Ideas (${userContext.mood}/${userContext.energy}/${userContext.focus})`
                : `Task Ideas for ${userContext.mood} Mood · ${userContext.energy} Energy · ${userContext.focus} Focus`}
            </span>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setShowIdeas((prev) => !prev)}
            aria-expanded={showIdeas}
          >
            {showIdeas ? (
              <>
                <ChevronUp size={13} aria-hidden="true" /> Hide
              </>
            ) : (
              <>
                <ChevronDown size={13} aria-hidden="true" /> Show (
                {visibleIdeas.length})
              </>
            )}
          </button>
        </div>

        {showIdeas &&
          (isCompactList ? (
            <div className="ledger-list">
              {visibleIdeas.map((idea) => {
                const cat = getCategoryMeta(idea.categoryId);
                const fitColor = getFitColor(idea.matchScore);

                return (
                  <div
                    key={idea.id}
                    className="ledger-row"
                    style={{
                      padding: '10px 12px',
                      flexWrap: 'wrap',
                      gap: '8px',
                    }}
                  >
                    <div style={{ flex: '1 1 170px', minWidth: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '7px',
                          flexWrap: 'wrap',
                          marginBottom: '2px',
                        }}
                      >
                        <CategoryChip name={cat.name} color={cat.color} />
                        <DifficultyBadge
                          energy={idea.energyRequired}
                          focus={idea.focusRequired}
                          compact
                        />
                        <span
                          className="font-mono"
                          style={{ fontSize: '11px', color: 'var(--text-secondary)' }}
                        >
                          {idea.estimatedDurationMinutes}m
                        </span>
                        <span
                          className="font-mono"
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            color: fitColor,
                          }}
                        >
                          {idea.matchScore}%
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: '12.5px',
                          fontWeight: 600,
                          color: 'var(--text-primary)',
                        }}
                      >
                        {idea.title}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleAcceptIdea(idea, false)}
                        title="Add to today's tasks"
                      >
                        <Plus size={12} aria-hidden="true" /> Add
                      </button>
                      <button
                        type="button"
                        className="btn btn-charcoal btn-sm"
                        onClick={() => handleAcceptIdea(idea, true)}
                        title="Add and start now"
                      >
                        <Play size={11} aria-hidden="true" /> Start
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="suggestions-grid">
              {visibleIdeas.map((idea) => {
                const cat = getCategoryMeta(idea.categoryId);
                const fitColor = getFitColor(idea.matchScore);

                return (
                  <div
                    key={idea.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-page)',
                      borderTop: `2px solid ${cat.color}`,
                      borderRight: '1px solid var(--border)',
                      borderBottom: '1px solid var(--border)',
                      borderLeft: '1px solid var(--border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '6px',
                      }}
                    >
                      <CategoryChip name={cat.name} color={cat.color} />
                      <span
                        className="font-mono"
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          color: fitColor,
                        }}
                      >
                        {idea.estimatedDurationMinutes}m · {idea.matchScore}%
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                      }}
                    >
                      {idea.title}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '6px',
                        marginTop: 'auto',
                        paddingTop: '6px',
                        borderTop: '1px solid var(--border)',
                      }}
                    >
                      <DifficultyBadge
                        energy={idea.energyRequired}
                        focus={idea.focusRequired}
                        compact
                      />
                      <div style={{ display: 'flex', gap: '5px' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleAcceptIdea(idea, false)}
                        >
                          <Plus size={12} aria-hidden="true" /> Add
                        </button>
                        <button
                          type="button"
                          className="btn btn-charcoal btn-sm"
                          onClick={() => handleAcceptIdea(idea, true)}
                        >
                          <Play size={11} aria-hidden="true" /> Start
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
      </div>
    </section>
  );
};

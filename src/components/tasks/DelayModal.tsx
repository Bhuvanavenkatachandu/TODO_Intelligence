import React, { useState } from 'react';
import { X, AlertTriangle, History } from 'lucide-react';
import { Task, DelayReason } from '../../types';
import { useTodo } from '../../context/TodoContext';
import { DelayAnalysisEngine } from '../../intelligence';

interface DelayModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: Task | null;
}

export const DelayModal: React.FC<DelayModalProps> = ({
  isOpen,
  onClose,
  task,
}) => {
  const { shiftTaskDueDate } = useTodo();

  const [newDueDate, setNewDueDate] = useState('');
  const [reason, setReason] = useState<DelayReason>('Dependency Block');
  const [notes, setNotes] = useState('');

  if (!isOpen || !task) return null;

  const delaySummary = DelayAnalysisEngine.analyzeTaskDelays(task);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDueDate) return;

    shiftTaskDueDate(task.id, newDueDate, reason, notes.trim());
    setNewDueDate('');
    setNotes('');
    onClose();
  };

  const delayReasons: DelayReason[] = [
    'Dependency Block',
    'Scope Expansion',
    'Resource Reallocation',
    'Technical Roadblock',
    'Client Feedback',
    'Personal Emergency',
    'Other',
  ];

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delay-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '500px' }}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <History size={17} color="var(--warning)" aria-hidden="true" />
            <h2 id="delay-modal-title" style={{ fontSize: '16px', fontWeight: 700 }}>
              Postpone &amp; Record Delay
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            aria-label="Close dialog"
            style={{ padding: '6px' }}
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="surface-tonal" style={{ padding: '12px 14px' }}>
            <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
              {task.title}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 4 }}>
              Current Due Date:{' '}
              <strong className="font-mono" style={{ color: 'var(--text-primary)' }}>
                {task.dueDate}
              </strong>{' '}
              · Postponed{' '}
              <strong className="font-mono" style={{ color: 'var(--text-primary)' }}>
                {delaySummary.shiftCount}
              </strong>{' '}
              time(s)
            </div>
          </div>

          {delaySummary.isRepeatedlyDelayed && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--danger-light)',
                border: '1px solid var(--state-difficult-border)',
                fontSize: '12px',
                color: 'var(--danger)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <AlertTriangle size={15} style={{ flexShrink: 0 }} aria-hidden="true" />
              <div>{delaySummary.warning}</div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="new-due-date">
              New Shifted Due Date <span style={{ color: 'var(--danger)' }}>*</span>
            </label>
            <input
              id="new-due-date"
              type="date"
              required
              min={new Date().toISOString().split('T')[0]}
              className="form-input"
              value={newDueDate}
              onChange={(e) => setNewDueDate(e.target.value)}
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="delay-reason">
              Reason for Postponement <span style={{ color: 'var(--danger)' }}>*</span>
            </label>
            <select
              id="delay-reason"
              className="form-select"
              value={reason}
              onChange={(e) => setReason(e.target.value as DelayReason)}
            >
              {delayReasons.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="delay-notes">
              Context Notes (Optional)
            </label>
            <textarea
              id="delay-notes"
              className="form-textarea"
              rows={2}
              placeholder="What caused the schedule adjustment?"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {task.delayHistory && task.delayHistory.length > 0 && (
            <div>
              <div
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginBottom: 6,
                }}
              >
                Postponement History ({task.delayHistory.length})
              </div>
              <div
                className="ledger-list"
                style={{ maxHeight: '120px', overflowY: 'auto' }}
              >
                {task.delayHistory.map((h, i) => (
                  <div
                    key={h.id || i}
                    className="ledger-row"
                    style={{
                      fontSize: '11.5px',
                      padding: '7px 10px',
                    }}
                  >
                    <span className="font-mono">
                      {h.originalDueDate} → {h.newDueDate} (+{h.shiftDays}d)
                    </span>
                    <span style={{ fontWeight: 600, color: 'var(--accent-text)' }}>
                      {h.shiftReason}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Confirm Postponement
          </button>
        </div>
      </form>
    </div>
  );
};

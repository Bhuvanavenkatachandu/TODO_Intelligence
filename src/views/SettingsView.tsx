import React, { useState } from 'react';
import {
  Sun,
  Moon,
  RotateCcw,
  Trash2,
  Save,
  Download,
  Plus,
  Check,
} from 'lucide-react';
import { useTodo } from '../context/TodoContext';
import { STORAGE_KEY, STORAGE_VERSION } from '../services/storage';

export const SettingsView: React.FC = () => {
  const {
    theme,
    setTheme,
    userSettings,
    updateUserSettings,
    categories,
    addCategory,
    deleteCategory,
    resetToDefaults,
    clearAllData,
  } = useTodo();

  const [weights, setWeights] = useState(userSettings.priorityWeights);
  const [defaultCapacity, setDefaultCapacity] = useState(
    userSettings.defaultCapacityMinutes
  );
  const [defaultDuration, setDefaultDuration] = useState(
    userSettings.defaultEstimatedDurationMinutes
  );
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#49634F');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const totalWeightPct = Math.round(
    (weights.importance +
      weights.urgency +
      weights.dependency +
      weights.risk +
      weights.context) *
      100
  );

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserSettings({
      defaultCapacityMinutes: Number(defaultCapacity),
      defaultEstimatedDurationMinutes: Number(defaultDuration),
      priorityWeights: weights,
    });
    setSaveMessage('Settings saved successfully.');
    setTimeout(() => setSaveMessage(null), 3000);
  };

  const handleAddCat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    addCategory(newCatName.trim(), newCatColor);
    setNewCatName('');
  };

  const handleExportData = () => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const blob = new Blob([raw], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `todo_intelligence_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const weightControls: {
    key: keyof typeof weights;
    label: string;
    symbol: string;
    color: string;
  }[] = [
    { key: 'importance', label: 'Importance', symbol: 'w_I', color: '#49634F' },
    { key: 'urgency', label: 'Urgency', symbol: 'w_U', color: '#B86F58' },
    { key: 'dependency', label: 'Dependency Impact', symbol: 'w_D', color: '#496D86' },
    { key: 'risk', label: 'Delay Risk', symbol: 'w_R', color: '#A34E43' },
    { key: 'context', label: 'Context Fit', symbol: 'w_F', color: '#397451' },
  ];

  const weightSumSafe = Math.max(
    0.01,
    weights.importance +
      weights.urgency +
      weights.dependency +
      weights.risk +
      weights.context
  );

  return (
    <div className="settings-sheet">
      {/* Row 1: Appearance */}
      <section className="settings-row" aria-label="Appearance settings">
        <div>
          <h2 className="section-title">Appearance</h2>
          <p className="section-subtitle" style={{ marginTop: 4, lineHeight: 1.5 }}>
            Choose between Warm Ivory daylight paper and Charcoal Studio dark mode.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '10px',
          }}
        >
          <button
            type="button"
            onClick={() => setTheme('light')}
            aria-pressed={theme === 'light'}
            style={{
              padding: '12px',
              borderRadius: 'var(--radius-md)',
              border:
                theme === 'light'
                  ? '2px solid var(--primary)'
                  : '1px solid var(--border-strong)',
              background: '#F7F6F1',
              color: '#252A25',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              opacity: theme === 'light' ? 1 : 0.78,
              boxShadow: theme === 'light' ? 'var(--shadow)' : 'none',
              transition: 'opacity 0.15s ease, box-shadow 0.15s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '13px' }}>
                <Sun size={15} color="#49634F" aria-hidden="true" /> Warm Ivory
              </span>
              {theme === 'light' && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    fontSize: '10.5px',
                    fontWeight: 700,
                    color: '#FFFFFF',
                    background: '#49634F',
                    padding: '1px 7px',
                    borderRadius: 'var(--radius-full)',
                  }}
                >
                  <Check size={11} /> Active
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: '4px' }}>
              <span style={{ width: 18, height: 8, borderRadius: 2, background: '#FFFFFF', border: '1px solid #E4E2D9' }} />
              <span style={{ width: 18, height: 8, borderRadius: 2, background: '#49634F' }} />
              <span style={{ width: 18, height: 8, borderRadius: 2, background: '#252A25' }} />
              <span style={{ width: 18, height: 8, borderRadius: 2, background: '#B86F58' }} />
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTheme('dark')}
            aria-pressed={theme === 'dark'}
            style={{
              padding: '12px',
              borderRadius: 'var(--radius-md)',
              border:
                theme === 'dark'
                  ? '2px solid var(--primary)'
                  : '1px solid var(--border-strong)',
              background: '#2E342D',
              color: '#F1F0EA',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              opacity: theme === 'dark' ? 1 : 0.72,
              boxShadow: theme === 'dark' ? 'var(--shadow)' : 'none',
              transition: 'opacity 0.15s ease, box-shadow 0.15s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '13px' }}>
                <Moon size={15} color="#7DC497" aria-hidden="true" /> Charcoal Studio
              </span>
              {theme === 'dark' && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    fontSize: '10.5px',
                    fontWeight: 700,
                    color: '#151815',
                    background: '#7DC497',
                    padding: '1px 7px',
                    borderRadius: 'var(--radius-full)',
                  }}
                >
                  <Check size={11} /> Active
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: '4px' }}>
              <span style={{ width: 18, height: 8, borderRadius: 2, background: '#1C201C', border: '1px solid #464D44' }} />
              <span style={{ width: 18, height: 8, borderRadius: 2, background: '#6D9075' }} />
              <span style={{ width: 18, height: 8, borderRadius: 2, background: '#CE866E' }} />
            </div>
          </button>
        </div>
      </section>

      {/* Row 2: Priority Formula Calibration & Session Defaults (Focal Charcoal Plaque) */}
      <form onSubmit={handleSaveSettings} className="settings-row">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <h2 className="section-title">Priority Engine Weights</h2>
            <p className="section-subtitle" style={{ marginTop: 4, lineHeight: 1.5 }}>
              Tune how the deterministic scorer balances intrinsic priority, deadline urgency, downstream dependencies, risk, and personal state fit.
            </p>
          </div>

          <div
            className="surface-charcoal"
            style={{
              padding: '13px 15px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <span
                className="font-mono"
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: 'var(--accent-on-dark)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                }}
              >
                Scoring Formula
              </span>
              <span
                className={`badge font-mono ${
                  totalWeightPct === 100
                    ? 'badge-difficulty-easy'
                    : 'badge-difficulty-hard'
                }`}
              >
                Total {totalWeightPct}%
              </span>
            </div>

            <div
              className="font-mono"
              style={{
                fontSize: '12px',
                color: 'var(--text-on-charcoal)',
                lineHeight: 1.45,
              }}
            >
              P = {weights.importance.toFixed(2)}I + {weights.urgency.toFixed(2)}U +{' '}
              {weights.dependency.toFixed(2)}D + {weights.risk.toFixed(2)}R +{' '}
              {weights.context.toFixed(2)}F
            </div>

            <div
              style={{
                height: '8px',
                borderRadius: 'var(--radius-full)',
                overflow: 'hidden',
                display: 'flex',
                background: 'var(--bg-charcoal-soft)',
              }}
              aria-label="Weight allocation preview"
            >
              {weightControls.map((ctrl) => (
                <div
                  key={ctrl.key}
                  style={{
                    width: `${(weights[ctrl.key] / weightSumSafe) * 100}%`,
                    background: ctrl.color,
                    transition: 'width 0.15s ease',
                  }}
                  title={`${ctrl.label}: ${Math.round(weights[ctrl.key] * 100)}%`}
                />
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
            {weightControls.map((ctrl) => (
              <div key={ctrl.key}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '12.5px',
                    marginBottom: 3,
                  }}
                >
                  <label
                    htmlFor={`weight-${ctrl.key}`}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  >
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: ctrl.color,
                      }}
                    />
                    <span>
                      {ctrl.label}{' '}
                      <span
                        className="font-mono"
                        style={{ color: 'var(--text-secondary)', fontSize: '11px' }}
                      >
                        ({ctrl.symbol})
                      </span>
                    </span>
                  </label>
                  <strong className="font-mono">
                    {Math.round(weights[ctrl.key] * 100)}%
                  </strong>
                </div>
                <input
                  id={`weight-${ctrl.key}`}
                  type="range"
                  min="0"
                  max="0.5"
                  step="0.05"
                  value={weights[ctrl.key]}
                  onChange={(e) =>
                    setWeights({ ...weights, [ctrl.key]: Number(e.target.value) })
                  }
                  style={{ width: '100%' }}
                />
              </div>
            ))}
          </div>

          <div
            className="form-row"
            style={{ paddingTop: '12px', borderTop: '1px solid var(--border)' }}
          >
            <div className="form-group">
              <label className="form-label" htmlFor="default-duration">
                Default Duration (Min)
              </label>
              <input
                id="default-duration"
                type="number"
                min="5"
                max="480"
                step="5"
                className="form-input"
                value={defaultDuration}
                onChange={(e) => setDefaultDuration(Number(e.target.value))}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="default-capacity">
                Default Daily Capacity (Min)
              </label>
              <input
                id="default-capacity"
                type="number"
                min="60"
                max="960"
                step="30"
                className="form-input"
                value={defaultCapacity}
                onChange={(e) => setDefaultCapacity(Number(e.target.value))}
              />
            </div>
          </div>

          {saveMessage && (
            <div
              role="status"
              style={{
                padding: '8px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--state-easy-bg)',
                color: 'var(--state-easy-text)',
                fontSize: '12.5px',
                fontWeight: 600,
              }}
            >
              {saveMessage}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary">
              <Save size={14} aria-hidden="true" /> Save Calibration
            </button>
          </div>
        </div>
      </form>

      {/* Row 3: Category Taxonomy */}
      <section className="settings-row" aria-label="Category management">
        <div>
          <h2 className="section-title">Categories ({categories.length})</h2>
          <p className="section-subtitle" style={{ marginTop: 4, lineHeight: 1.5 }}>
            Organize tasks by personal domain. Custom categories can be removed anytime.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <form onSubmit={handleAddCat} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
              type="text"
              className="form-input"
              placeholder="New category name..."
              aria-label="New category name"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              style={{ flex: 1 }}
            />
            <input
              type="color"
              aria-label="New category color"
              value={newCatColor}
              onChange={(e) => setNewCatColor(e.target.value)}
              style={{
                width: '36px',
                height: '36px',
                border: '1px solid var(--border-strong)',
                cursor: 'pointer',
                borderRadius: 'var(--radius-sm)',
              }}
            />
            <button type="submit" className="btn btn-charcoal">
              <Plus size={14} aria-hidden="true" /> Add
            </button>
          </form>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {categories.map((c) => (
              <div
                key={c.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '5px 11px',
                  borderRadius: 'var(--radius-full)',
                  background: 'var(--bg-stone)',
                  border: '1px solid var(--border-strong)',
                  fontSize: '12.5px',
                }}
              >
                <span
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    background: c.color,
                  }}
                />
                <span style={{ fontWeight: 600 }}>{c.name}</span>
                {!c.isDefault && (
                  <button
                    type="button"
                    onClick={() => deleteCategory(c.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 2,
                      color: 'var(--danger)',
                      display: 'inline-flex',
                    }}
                    title={`Delete ${c.name}`}
                    aria-label={`Delete category ${c.name}`}
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Row 4: Local Storage Vault */}
      <section className="settings-row" aria-label="Storage and persistence">
        <div>
          <h2 className="section-title">Storage &amp; Persistence</h2>
          <p className="section-subtitle" style={{ marginTop: 4, lineHeight: 1.5 }}>
            Stored strictly locally (<code className="font-mono">{STORAGE_KEY}</code> · v{STORAGE_VERSION}). Zero external servers.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportData}>
            <Download size={14} aria-hidden="true" /> Export JSON
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              if (confirm('Reset workspace settings and categories to clean defaults?')) {
                resetToDefaults();
              }
            }}
          >
            <RotateCcw size={14} aria-hidden="true" /> Reset Defaults
          </button>

          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => {
              if (
                confirm(
                  'Are you sure you want to delete ALL personal tasks and data? This cannot be undone.'
                )
              ) {
                clearAllData();
              }
            }}
          >
            <Trash2 size={14} aria-hidden="true" /> Clear All Tasks
          </button>
        </div>
      </section>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import { PlannerData } from '../../types/planner';
import { formatEditedAt } from '../../utils/dates';
import { t } from '../../utils/i18n';

interface NotebookViewProps {
  data: PlannerData;
  onAddNote: () => string;
  onUpdateNote: (id: string, patch: { title?: string; body?: string }) => void;
  onDeleteNote: (id: string) => void;
}

export const NotebookView: React.FC<NotebookViewProps> = ({
  data,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
}) => {
  const lang = data.settings.lang;
  const tr = t(lang);

  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState<string>(() => data.notes[0]?.id ?? '');

  const sortedNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...data.notes]
      .filter((n) => {
        if (!q) return true;
        return n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q);
      })
      .sort((a, b) => b.at - a.at);
  }, [data.notes, query]);

  const currentNote =
    data.notes.find((n) => n.id === activeId) ?? sortedNotes[0] ?? data.notes[0] ?? null;

  const handleNew = () => {
    const id = onAddNote();
    setQuery('');
    setActiveId(id);
  };

  return (
    <div>
      <div className="row-hd">
        <div>
          <h1>{tr.tabs.notes}</h1>
          <div className="muted" style={{ marginTop: 4 }}>
            {tr.notebookSubtitle}
          </div>
        </div>
        <button type="button" className="btn p" onClick={handleNew}>
          {tr.newNote}
        </button>
      </div>

      <div className="nb">
        {/* Note sidebar */}
        <aside className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input
            type="search"
            className="fi"
            placeholder={tr.searchNotes}
            aria-label={tr.searchNotes}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 480, overflowY: 'auto' }}>
            {sortedNotes.length === 0 ? (
              <div className="muted" style={{ fontSize: 13.5, padding: 12 }}>
                {tr.noNotes}
              </div>
            ) : (
              sortedNotes.map((n) => {
                const isSel = currentNote?.id === n.id;
                const snippet = n.body.replace(/\s+/g, ' ').trim();
                return (
                  <button
                    key={n.id}
                    type="button"
                    className={`ni${isSel ? ' on' : ''}`}
                    onClick={() => setActiveId(n.id)}
                  >
                    <div className="ni-t">{n.title || tr.untitled}</div>
                    <div className="ni-p">{snippet || '—'}</div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Editor */}
        <section className="card">
          {!currentNote ? (
            <div style={{ padding: '48px 16px', textAlign: 'center' }}>
              <h2>{tr.blankPage}</h2>
              <div className="muted" style={{ marginTop: 8 }}>
                {tr.createNoteHint}
              </div>
            </div>
          ) : (
            <div>
              <input
                type="text"
                className="ed-title"
                placeholder={tr.untitled}
                value={currentNote.title}
                onChange={(e) => onUpdateNote(currentNote.id, { title: e.target.value })}
              />
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  marginTop: 6,
                }}
              >
                <span className="muted" style={{ fontSize: 12.5 }}>
                  {tr.lastEdited(formatEditedAt(currentNote.at, lang))}
                </span>
                <button
                  type="button"
                  className="btn sm d"
                  onClick={() => {
                    onDeleteNote(currentNote.id);
                    setActiveId('');
                  }}
                >
                  {tr.deleteBtn}
                </button>
              </div>
              <textarea
                className="ed-body"
                placeholder={tr.startWriting}
                value={currentNote.body}
                onChange={(e) => onUpdateNote(currentNote.id, { body: e.target.value })}
              />
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

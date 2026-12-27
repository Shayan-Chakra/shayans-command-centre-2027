import React, { useEffect, useRef, useState } from 'react';
import { PlannerData } from '../../types/planner';
import { t } from '../../utils/i18n';

interface AssistantViewProps {
  data: PlannerData;
  onSendMessage: (text: string) => void;
}

export const AssistantView: React.FC<AssistantViewProps> = ({ data, onSendMessage }) => {
  const tr = t(data.settings.lang);
  const [input, setInput] = useState('');
  const threadRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [data.chat]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const txt = input.trim();
    if (!txt) return;
    onSendMessage(txt);
    setInput('');
  };

  return (
    <div>
      <div className="row-hd">
        <div>
          <h1>{tr.tabs.assistant}</h1>
          <div className="muted" style={{ marginTop: 4 }}>
            {tr.assistantSubtitle}
          </div>
        </div>
      </div>

      <section className="card">
        <div ref={threadRef} className="msgs">
          {data.chat.map((m) => (
            <div key={m.id} className={`msg ${m.who}`}>
              {m.text}
            </div>
          ))}
        </div>

        <div className="chips" style={{ marginBottom: 12 }}>
          {tr.quickPrompts.map((qp) => (
            <button
              key={qp}
              type="button"
              className="chip"
              onClick={() => onSendMessage(qp)}
            >
              {qp}
            </button>
          ))}
        </div>

        <form className="inline-form" onSubmit={handleSubmit}>
          <input
            type="text"
            className="fi grow"
            aria-label="Message"
            placeholder={tr.assistantPlaceholder}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button type="submit" className="btn p">
            {tr.send}
          </button>
        </form>
      </section>
    </div>
  );
};

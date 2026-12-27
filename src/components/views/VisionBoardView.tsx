import React from 'react';
import { PlannerData, VisionItem } from '../../types/planner';
import { t } from '../../utils/i18n';

export const VISION_GRADIENTS = [
  'linear-gradient(145deg, #B6C9CB, #D7CEB8)', // 0 Sea
  'linear-gradient(145deg, #DCE3D5, #C7D4C0)', // 1 Sage
  'linear-gradient(145deg, #F2D2C7, #EAB6A3)', // 2 Coral
  'linear-gradient(145deg, #F2E2BA, #E8C794)', // 3 Honey
  'linear-gradient(145deg, #F7DDC8, #EDC2A4)', // 4 Peach
  'linear-gradient(145deg, #EAD0D2, #DFB4B9)', // 5 Rose
];

interface VisionBoardViewProps {
  data: PlannerData;
  onAddAffirmationModal: () => void;
  onAddImageModal: () => void;
  onEditVisionCard: (card: VisionItem) => void;
}

export const VisionBoardView: React.FC<VisionBoardViewProps> = ({
  data,
  onAddAffirmationModal,
  onAddImageModal,
  onEditVisionCard,
}) => {
  const tr = t(data.settings.lang);

  return (
    <div>
      <div className="row-hd">
        <div>
          <h1>{tr.tabs.vision}</h1>
          <div className="muted" style={{ marginTop: 4 }}>
            {tr.visionSubtitle}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn" onClick={onAddAffirmationModal}>
            {tr.addAffirmation}
          </button>
          <button type="button" className="btn p" onClick={onAddImageModal}>
            {tr.addImage}
          </button>
        </div>
      </div>

      {data.vision.length === 0 ? (
        <div className="card" style={{ maxWidth: 460 }}>
          <div className="muted">{tr.nothingPlanned}</div>
        </div>
      ) : (
        <div className="vb">
          {data.vision.map((card) => {
            const sizeCls = card.size === 'tall' ? ' tall' : card.size === 'wide' ? ' wide' : '';
            if (card.type === 'txt') {
              return (
                <button
                  key={card.id}
                  type="button"
                  className={`vc txt${sizeCls}`}
                  onClick={() => onEditVisionCard(card)}
                >
                  {card.text}
                </button>
              );
            }
            const bg = VISION_GRADIENTS[card.g ?? 0] ?? VISION_GRADIENTS[0];
            return (
              <button
                key={card.id}
                type="button"
                className={`vc${sizeCls}`}
                style={{ background: bg }}
                onClick={() => onEditVisionCard(card)}
              >
                {card.url ? (
                  <img src={card.url} alt={card.cap || 'Vision board card'} />
                ) : (
                  <span className="vc-emoji">{card.emoji || '✨'}</span>
                )}
                {card.cap && <span className="cp">{card.cap}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

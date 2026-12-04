import React from 'react';
import { createPortal } from 'react-dom';
import { CardDefinition, NATION_LABELS_EN } from '../../types/vg';

export interface HoverZoomTarget {
  card: CardDefinition;
  rect: DOMRect;
}

interface CardHoverZoomProps {
  target: HoverZoomTarget | null;
}

export const CardHoverZoom: React.FC<CardHoverZoomProps> = ({ target }) => {
  if (!target || typeof document === 'undefined' || typeof window === 'undefined') {
    return null;
  }

  const { card, rect } = target;
  const zoomH = Math.min(540, Math.floor(window.innerHeight * 0.72));
  const zoomW = Math.round(zoomH * (350 / 510));

  const left =
    rect.right + 16 + zoomW <= window.innerWidth - 12
      ? rect.right + 14
      : Math.max(12, rect.left - zoomW - 14);

  const rawTop = rect.top + rect.height / 2 - zoomH / 2;
  const top = Math.max(12, Math.min(rawTop, window.innerHeight - zoomH - 12));

  return createPortal(
    <div
      style={{
        position: 'fixed',
        left,
        top,
        width: zoomW,
        height: zoomH,
        zIndex: 200,
        pointerEvents: 'none',
      }}
      className="rounded-[10px] border-2 border-[#D4D8DF] bg-[#111215] shadow-[0_24px_60px_rgba(0,0,0,0.92)] overflow-hidden"
    >
      {card.imageUrl ? (
        <img
          src={card.imageUrl}
          alt={card.name}
          className="w-full h-full object-contain bg-[#111215]"
        />
      ) : (
        <div className="w-full h-full p-[18px] flex flex-col justify-between bg-[#14161A]">
          <div className="flex items-start justify-between">
            <span className="font-display text-[28px] font-extrabold text-[#E6E9EF]">
              G{card.grade}
            </span>
            <span className="px-[8px] py-[3px] rounded bg-[#1B1D22] border border-[#525866] font-display text-[11px] font-bold text-[#B8BFC9]">
              {card.category.toUpperCase()}
            </span>
          </div>
          <div className="rounded-[6px] bg-[#0E1013] border border-[#525866] p-[12px] flex flex-col gap-[8px]">
            <p className="text-[12px] leading-[1.5] text-[#D4D8DF] whitespace-pre-line">
              {card.skillText}
            </p>
            <div className="text-[15px] font-bold text-white">{card.name}</div>
            <div className="font-display text-[13px] font-extrabold text-[#B8BFC9] flex justify-between">
              <span>PWR {card.power}</span>
              <span>{NATION_LABELS_EN[card.nation]}</span>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};

import React from 'react';
import { X } from 'lucide-react';
import { useBattleStore } from '../../store/useBattleStore';
import { NATION_LABELS_ZH } from '../../types/vg';

export const CardInspector: React.FC = () => {
  const { inspectorOpen, inspectCardId, cardsCatalog, toggleInspector } =
    useBattleStore();

  if (!inspectorOpen) return null;

  const card = inspectCardId ? cardsCatalog[inspectCardId] : undefined;

  return (
    <div className="absolute left-[20px] top-[56px] z-40 w-[310px] rounded-[8px] vg-bevel-outer p-[6px] shadow-[0_18px_40px_rgba(0,0,0,0.85)]">
      <div className="vg-recessed-well rounded-[5px] p-[14px] flex flex-col gap-[10px]">
        <div className="flex items-center justify-between border-b border-[#3E434D] pb-[8px]">
          <span className="font-display text-[11px] font-bold text-[#9AA1AE]">
            CARD INSPECTOR [C]
          </span>
          <button
            onClick={toggleInspector}
            className="p-[3px] rounded bg-[#1E2025] border border-[#454B57] text-[#9AA1AE] hover:text-white cursor-pointer"
          >
            <X className="w-[13px] h-[13px]" />
          </button>
        </div>

        {!card ? (
          <div className="py-[24px] text-center text-[12px] text-[#6E7480]">
            滑鼠移至任意卡片即可檢視能力
          </div>
        ) : (
          <>
            {card.imageUrl && (
              <div className="w-full h-[156px] rounded-[5px] overflow-hidden border border-[#454B57] bg-[#121417]">
                <img
                  src={card.imageUrl}
                  alt={card.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="flex items-start justify-between gap-[8px]">
              <div className="text-[15px] font-bold text-white leading-[1.3]">
                {card.name}
              </div>
              <span className="px-[7px] py-[2px] rounded bg-[#24272D] border border-[#8B929E] font-display text-[12px] font-extrabold text-white shrink-0">
                G{card.grade}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-[6px] font-display text-[11px]">
              <div className="px-[8px] py-[5px] rounded bg-[#181A1F] border border-[#3E434D]">
                <div className="text-[9px] text-[#6E7480]">POWER</div>
                <div className="font-bold text-[#E6E9EF]">{card.power}</div>
              </div>
              <div className="px-[8px] py-[5px] rounded bg-[#181A1F] border border-[#3E434D]">
                <div className="text-[9px] text-[#6E7480]">SHIELD</div>
                <div className="font-bold text-[#E6E9EF]">{card.shield}</div>
              </div>
              <div className="px-[8px] py-[5px] rounded bg-[#181A1F] border border-[#3E434D]">
                <div className="text-[9px] text-[#6E7480]">CRIT</div>
                <div className="font-bold text-[#E6E9EF]">★{card.critical}</div>
              </div>
            </div>

            <div className="text-[11px] font-medium text-[#9AA1AE]">
              {NATION_LABELS_ZH[card.nation]} · {card.category.toUpperCase()}
              {card.triggerType !== 'none' ? ` · ${card.triggerType.toUpperCase()}` : ''}
            </div>

            <div className="p-[10px] rounded-[5px] bg-[#14161A] border border-[#3E434D] text-[12px] leading-[1.5] text-[#D4D8DF] whitespace-pre-line max-h-[210px] overflow-y-auto vg-scrollbar">
              {card.skillText}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

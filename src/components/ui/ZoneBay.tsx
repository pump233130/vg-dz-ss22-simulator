import React from 'react';
import { CardDefinition } from '../../types/vg';

interface CornerTicksProps {
  width: number;
  height: number;
}

const CornerTicks: React.FC<CornerTicksProps> = ({ width, height }) => (
  <svg
    width={width}
    height={height}
    viewBox={`0 0 ${width} ${height}`}
    fill="none"
    className="absolute inset-0 pointer-events-none z-20"
  >
    <path d="M5 13 L5 5 L13 5" stroke="#8B929E" strokeWidth="1.2" />
    <path
      d={`M${width - 13} 5 L${width - 5} 5 L${width - 5} 13`}
      stroke="#8B929E"
      strokeWidth="1.2"
    />
    <path
      d={`M5 ${height - 13} L5 ${height - 5} L13 ${height - 5}`}
      stroke="#8B929E"
      strokeWidth="1.2"
    />
    <path
      d={`M${width - 13} ${height - 5} L${width - 5} ${height - 5} L${width - 5} ${height - 13}`}
      stroke="#8B929E"
      strokeWidth="1.2"
    />
  </svg>
);

export interface ZoneCardVisual {
  mode: 'back' | 'face';
  card?: CardDefinition;
  stackDepth: number;
}

interface ZoneBayProps {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  subLabel?: string;
  count?: number | string | null;
  active?: boolean;
  cardVisual?: ZoneCardVisual | null;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragEnd?: (e: React.DragEvent) => void;
  onMouseEnter?: (e: React.MouseEvent) => void;
  onMouseLeave?: () => void;
  onClick?: () => void;
}

export const ZoneBay: React.FC<ZoneBayProps> = ({
  x,
  y,
  width,
  height,
  label,
  subLabel,
  count,
  active = false,
  cardVisual,
  draggable = false,
  onDragStart,
  onDragEnd,
  onMouseEnter,
  onMouseLeave,
  onClick,
}) => {
  const hasStack = Boolean(cardVisual && cardVisual.stackDepth > 0);
  const stackLayers = hasStack ? Math.min(3, Math.max(0, cardVisual!.stackDepth - 1)) : 0;
  const isHorizontal = width > height;

  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onClick={onClick}
      style={{ left: x, top: y, width, height }}
      className={`absolute rounded-[6px] p-[4px] transition-colors ${
        active ? 'vg-bevel-outer-active' : 'vg-bevel-outer'
      } ${
        draggable
          ? 'cursor-grab active:cursor-grabbing hover:border-[#d4d8df]'
          : onClick
          ? 'cursor-pointer hover:border-[#d4d8df]'
          : ''
      }`}
    >
      <div className="relative w-full h-full rounded-[4px] vg-recessed-well overflow-hidden select-none">
        <CornerTicks width={width - 8} height={height - 8} />

        {/* Physical Card / Stack Visual inside Zone Bay */}
        {hasStack && cardVisual && (
          <div className="absolute inset-[3px] z-0 pointer-events-none">
            {Array.from({ length: stackLayers }).map((_, idx) => {
              const offset = (stackLayers - idx) * 2;
              return (
                <div
                  key={idx}
                  style={{
                    transform: `translate(${-offset}px, ${offset}px)`,
                  }}
                  className="absolute inset-0 rounded-[4px] bg-[#16181D] border border-[#4B515E]"
                />
              );
            })}

            <div
              style={{
                background:
                  cardVisual.mode === 'back'
                    ? 'linear-gradient(155deg, #252932 0%, #13151A 100%)'
                    : 'linear-gradient(155deg, #323640 0%, #181A20 100%)',
              }}
              className="relative w-full h-full rounded-[4px] border border-[#7A818E] overflow-hidden"
            >
              {cardVisual.mode === 'back' ? (
                <div className="w-full h-full p-[5px] flex items-center justify-center">
                  <div className="w-full h-full rounded-[3px] border border-[#3E434D] flex flex-col items-center justify-center gap-[4px]">
                    <div className="w-[22px] h-[22px] rounded-full border border-[#5A606D] flex items-center justify-center">
                      <div className="w-[8px] h-[8px] rotate-45 border border-[#8B929E]" />
                    </div>
                    <span className="font-display text-[7px] font-bold tracking-[0.1em] text-[#6E7480]">
                      VANGUARD
                    </span>
                  </div>
                </div>
              ) : cardVisual.card?.imageUrl ? (
                <img
                  src={cardVisual.card.imageUrl}
                  alt={cardVisual.card.name}
                  draggable={false}
                  style={
                    isHorizontal
                      ? {
                          width: Math.max(40, height - 14),
                          height: Math.max(40, width - 14),
                          transform: 'translate(-50%, -50%) rotate(90deg)',
                        }
                      : undefined
                  }
                  className={
                    isHorizontal
                      ? 'absolute left-1/2 top-1/2 max-w-none object-cover pointer-events-none select-none'
                      : 'w-full h-full object-cover pointer-events-none select-none'
                  }
                />
              ) : (
                <div className="relative w-full h-full p-[6px] flex flex-col justify-between">
                  <div className="relative flex items-center justify-between">
                    <span className="font-display text-[10px] font-extrabold text-[#E6E9EF]">
                      G{cardVisual.card?.grade ?? 0}
                    </span>
                    <span className="font-display text-[9px] font-bold text-[#9AA1AE]">
                      {cardVisual.card?.power ?? 0}
                    </span>
                  </div>
                  <div className="relative text-[9px] font-bold text-[#D4D8DF] truncate pr-[22px]">
                    {cardVisual.card?.name}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Zone Label Pill (stays crisp over card art) */}
        <div
          className={`relative z-10 px-[9px] pt-[9px] font-display text-[11px] font-bold leading-[1.2] tracking-[0.04em] whitespace-pre-line ${
            hasStack
              ? 'text-[#D4D8DF] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]'
              : 'text-[#8B929E]'
          }`}
        >
          {label}
        </div>
        {subLabel && (
          <div className="relative z-10 px-[9px] pt-[3px] text-[10px] font-medium text-[#7A818E] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
            {subLabel}
          </div>
        )}
        {count !== undefined && count !== null && (
          <div className="absolute right-[7px] bottom-[6px] z-20 px-[6px] py-[2px] rounded bg-[#0E1014]/90 border border-[#525866] font-display text-[16px] font-extrabold leading-none text-[#E6E9EF]">
            {count}
          </div>
        )}
      </div>
    </div>
  );
};

interface DamageBayProps {
  x: number;
  y: number;
  width: number;
  height: number;
  countText: string;
  flipped?: boolean;
  onClick?: () => void;
}

export const DamageBay: React.FC<DamageBayProps> = ({
  x,
  y,
  width,
  height,
  countText,
  flipped = false,
  onClick,
}) => {
  // 1 main bay (96px) + 5 stepped grooves (33px + 4px gap = 37px pitch) = 6 aligned slots inside 294px height
  const groovesList = Array.from({ length: 5 });

  const mainWell = (
    <div className="relative w-full h-[96px] rounded-[4px] vg-recessed-well shrink-0 select-none">
      <div
        className={`absolute inset-x-[8px] flex items-center justify-between ${
          flipped ? 'top-[7px]' : 'bottom-[7px]'
        }`}
      >
        <span className="font-display text-[10px] font-bold tracking-[0.04em] text-[#8B929E]">
          DAMAGE ZONE
        </span>
        <span className="font-display text-[14px] font-extrabold text-[#D4D8DF]">
          {countText}
        </span>
      </div>
    </div>
  );

  const grooves = (
    <div className="flex flex-col gap-[4px] w-full">
      {groovesList.map((_, idx) => (
        <div
          key={idx}
          className="w-full h-[33px] rounded-[3px] bg-[#14161A] border border-[#3A3F4A] shadow-[inset_0_2px_4px_rgba(0,0,0,0.85)]"
        />
      ))}
    </div>
  );

  return (
    <div
      onClick={onClick}
      style={{ left: x, top: y, width, height }}
      className={`absolute rounded-[6px] p-[6px] vg-bevel-outer flex flex-col gap-[4px] ${
        onClick ? 'cursor-pointer hover:border-[#d4d8df]' : ''
      }`}
    >
      {flipped ? (
        <>
          {grooves}
          {mainWell}
        </>
      ) : (
        <>
          {mainWell}
          {grooves}
        </>
      )}
    </div>
  );
};

interface EnergyBayProps {
  x: number;
  y: number;
  width: number;
  height: number;
  energy: number;
  maxEnergy?: number;
  flipped?: boolean;
  onStep?: (delta: number) => void;
}

export const EnergyBay: React.FC<EnergyBayProps> = ({
  x,
  y,
  width,
  height,
  energy,
  maxEnergy = 10,
  flipped = false,
  onStep,
}) => {
  const ww = width - 8;
  const wh = height - 8;

  const orbMatrix = (
    <div className="grid grid-cols-5 gap-x-[9px] gap-y-[7px]">
      {Array.from({ length: maxEnergy }).map((_, idx) => {
        const active = idx < energy;
        return (
          <div
            key={idx}
            className="w-[15px] h-[15px] rounded-full transition-all"
            style={
              active
                ? {
                    background:
                      'radial-gradient(circle at 35% 35%, #FFFFFF 0%, #B4BBC6 65%, #6E7480 100%)',
                    border: '1px solid #E6E9EF',
                    boxShadow: '0 0 6px rgba(230,233,239,0.35)',
                  }
                : {
                    background: '#111214',
                    border: '1px solid #3E434D',
                  }
            }
          />
        );
      })}
    </div>
  );

  const labelRow = (
    <div className="flex items-center justify-between px-[10px] w-full">
      <span className="font-display text-[10px] font-bold tracking-[0.06em] text-[#8B929E]">
        ENERGY
      </span>
      <span className="font-display text-[13px] font-extrabold text-[#E6E9EF]">
        {energy}/{maxEnergy}
      </span>
    </div>
  );

  return (
    <div
      onClick={() => onStep?.(1)}
      onContextMenu={(e) => {
        if (!onStep) return;
        e.preventDefault();
        onStep(-1);
      }}
      style={{ left: x, top: y, width, height }}
      title={onStep ? '左鍵 +1 / 右鍵 -1 能源' : undefined}
      className={`absolute rounded-[6px] p-[4px] select-none ${
        flipped ? 'vg-bevel-outer' : 'vg-bevel-outer-active'
      } ${onStep ? 'cursor-pointer hover:border-[#ffffff]' : ''}`}
    >
      <div className="relative w-full h-full rounded-[4px] vg-recessed-well overflow-hidden flex flex-col items-center justify-between py-[8px]">
        <CornerTicks width={ww} height={wh} />
        {flipped ? (
          <>
            {labelRow}
            {orbMatrix}
          </>
        ) : (
          <>
            {orbMatrix}
            {labelRow}
          </>
        )}
      </div>
    </div>
  );
};

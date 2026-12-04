import React from 'react';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import { CardDefinition, CardInstance } from '../../types/vg';
import { ZoneRef } from '../../store/useBattleStore';

interface BoardCardProps {
  instance: CardInstance;
  def: CardDefinition | undefined;
  zoneRef: ZoneRef;
  width?: number;
  height?: number;
  stackCount?: number;
  armsLeft?: CardInstance | null;
  armsRight?: CardInstance | null;
  markers?: string[];
  personaActive?: boolean;
  divineUsed?: boolean;
  isAttackSource?: boolean;
  isAttackTarget?: boolean;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  onHover?: (cardId: string) => void;
  onHoverZoom?: (card: CardDefinition | null, rect?: DOMRect) => void;
  onClickStack?: (e: React.MouseEvent) => void;
}

export const DRAG_DATA_MIME = 'application/x-vg-card';

export const BoardCard: React.FC<BoardCardProps> = ({
  instance,
  def,
  zoneRef,
  width = 88,
  height = 124,
  stackCount = 0,
  armsLeft,
  armsRight,
  markers = [],
  personaActive = false,
  divineUsed = false,
  isAttackSource = false,
  isAttackTarget = false,
  className = '',
  onClick,
  onContextMenu,
  onHover,
  onHoverZoom,
  onClickStack,
}) => {
  const basePower = def?.power ?? 0;
  const totalPower = basePower + instance.powerMod;
  const baseCrit = def?.critical ?? 1;
  const totalCrit = Math.max(0, baseCrit + instance.critMod);
  const isBuffed = instance.powerMod !== 0;

  const handleDragStart = (e: React.DragEvent) => {
    onHoverZoom?.(null);
    e.dataTransfer.setData(
      DRAG_DATA_MIME,
      JSON.stringify({ instanceId: instance.instanceId, from: zoneRef })
    );
    e.dataTransfer.effectAllowed = 'move';
  };

  const stackEdges = Math.min(3, stackCount);

  return (
    <motion.div
      layout
      initial={{ scale: 0.92, opacity: 0.6 }}
      animate={{
        scale: 1,
        opacity: 1,
        rotate: instance.rested ? 90 : 0,
      }}
      transition={{ type: 'spring', stiffness: 360, damping: 26 }}
      style={{ width, height }}
      className={`relative shrink-0 select-none ${className}`}
      onMouseEnter={(e) => {
        onHover?.(instance.cardId);
        if (!instance.faceDown && !instance.locked && def) {
          onHoverZoom?.(def, e.currentTarget.getBoundingClientRect());
        }
      }}
      onMouseLeave={() => onHoverZoom?.(null)}
      onClick={onClick}
      onContextMenu={onContextMenu}
    >
      {/* Physical Stacked Card Edges Underneath (Soul / X-overDress) */}
      {Array.from({ length: stackEdges }).map((_, i) => {
        const layer = stackEdges - i;
        return (
          <div
            key={`stack-edge-${layer}`}
            style={{
              transform: `translate(${-layer * 3}px, ${layer * 3}px)`,
            }}
            className="absolute inset-0 rounded-[6px] bg-[#181A1F] border border-[#5A606D] pointer-events-none"
          />
        );
      })}

      <div
        draggable
        onDragStart={handleDragStart}
        style={{
          background:
            instance.faceDown || instance.locked
              ? 'linear-gradient(155deg, #252830 0%, #121418 100%)'
              : 'linear-gradient(155deg, #323640 0%, #191B20 100%)',
        }}
        className={`relative w-full h-full rounded-[6px] overflow-hidden cursor-grab active:cursor-grabbing transition-shadow ${
          isAttackSource
            ? 'border-2 border-white shadow-[0_0_18px_rgba(255,255,255,0.45)]'
            : isAttackTarget
            ? 'border-2 border-[#D4D8DF] shadow-[0_0_16px_rgba(212,216,223,0.4)]'
            : instance.locked
            ? 'border-[1.5px] border-[#9AA1AE]'
            : 'border-[1.5px] border-[#7A818E] hover:border-[#E6E9EF]'
        }`}
      >
        {instance.faceDown || instance.locked ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-[6px] gap-[4px]">
            <div className="w-[74%] h-[78%] rounded-[4px] border border-[#3E434D] flex flex-col items-center justify-center gap-[4px]">
              {instance.locked ? (
                <>
                  <Lock className="w-[16px] h-[16px] text-[#D4D8DF]" />
                  <span className="font-display text-[9px] font-bold text-[#D4D8DF] tracking-[0.06em]">
                    LOCK
                  </span>
                </>
              ) : (
                <span className="font-display text-[9px] font-bold text-[#6E7480] tracking-[0.08em]">
                  VANGUARD
                </span>
              )}
            </div>
          </div>
        ) : def?.imageUrl ? (
          <>
            <img
              src={def.imageUrl}
              alt={def.name}
              className="w-full h-full object-cover pointer-events-none"
            />
            {(isBuffed || (totalCrit !== 1 && baseCrit > 0)) && (
              <div className="absolute inset-x-0 bottom-0 h-[22px] bg-[#0D0F13]/85 px-[6px] flex items-center justify-between border-t border-[#3E434D]/60">
                {isBuffed ? (
                  <span className="font-display text-[11px] font-extrabold text-white">
                    {totalPower}
                  </span>
                ) : (
                  <span />
                )}
                {totalCrit !== 1 && baseCrit > 0 && (
                  <span className="font-display text-[10px] font-bold text-white">
                    ★{totalCrit}
                  </span>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            {/* Top row: Grade + Category/Token tag */}
            <div className="relative flex items-center justify-between px-[7px] pt-[5px]">
              <span className="font-display text-[11px] font-extrabold text-[#E6E9EF] drop-shadow">
                G{def?.grade ?? 0}
              </span>
              {def?.isSentinel && (
                <span className="px-[4px] py-[1px] rounded bg-[#D4D8DF] text-[#111214] font-display text-[8px] font-bold">
                  PG
                </span>
              )}
              {def?.isToken && (
                <span className="px-[4px] py-[1px] rounded bg-[#2B2F37] border border-[#8B929E] text-[#D4D8DF] font-display text-[8px] font-bold">
                  TOK
                </span>
              )}
              {def?.triggerType && def.triggerType !== 'none' && (
                <span className="px-[4px] py-[1px] rounded bg-[#1E2025] border border-[#9AA1AE] text-[#E6E9EF] font-display text-[8px] font-bold uppercase">
                  {def.triggerType.slice(0, 4)}
                </span>
              )}
            </div>

            {/* Card Name */}
            <div className="relative px-[7px] pt-[4px] text-[10px] font-medium leading-[1.22] text-[#E6E9EF] line-clamp-3 drop-shadow">
              {def?.name ?? instance.cardId}
            </div>

            {/* Bottom Power / Crit Bar */}
            <div className="absolute inset-x-0 bottom-0 h-[26px] bg-[#0D0F13]/92 px-[7px] flex items-center justify-between border-t border-[#3E434D]/60">
              <span
                className={`font-display text-[11px] font-extrabold ${
                  isBuffed ? 'text-white' : 'text-[#B8BFC9]'
                }`}
              >
                {totalPower}
              </span>
              {totalCrit !== 1 && baseCrit > 0 && (
                <span className="font-display text-[10px] font-bold text-white">
                  ★{totalCrit}
                </span>
              )}
            </div>
          </>
        )}
      </div>

      {/* Soul / Stack Count Pill (clickable to pull cards out) */}
      {stackCount > 0 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onClickStack?.(e);
          }}
          title="點擊查看並拎出疊層／靈魂卡片"
          className="absolute -top-[7px] -right-[7px] px-[5px] py-[1px] rounded bg-[#181A1F] border border-[#D4D8DF] font-display text-[9px] font-bold text-white shadow hover:bg-[#D4D8DF] hover:text-[#111214] cursor-pointer z-10"
        >
          +{stackCount}
        </button>
      )}

      {/* Arms Left / Right Indicators on V */}
      {armsLeft && (
        <div className="absolute top-[36px] -left-[10px] px-[4px] py-[2px] rounded bg-[#24272D] border border-[#B8BFC9] font-display text-[8px] font-bold text-white shadow">
          L武
        </div>
      )}
      {armsRight && (
        <div className="absolute top-[36px] -right-[10px] px-[4px] py-[2px] rounded bg-[#24272D] border border-[#B8BFC9] font-display text-[8px] font-bold text-white shadow">
          R武
        </div>
      )}

      {/* Persona / Divine Micro Badges */}
      {(personaActive || divineUsed) && (
        <div className="absolute -bottom-[9px] left-[2px] flex gap-[3px]">
          {personaActive && (
            <span className="px-[4px] py-[1px] rounded bg-[#E6E9EF] text-[#111214] font-display text-[8px] font-extrabold">
              P+10k
            </span>
          )}
          {divineUsed && (
            <span className="px-[4px] py-[1px] rounded bg-[#2A2D34] border border-[#8B929E] text-[#9AA1AE] font-display text-[8px] font-bold">
              DIV
            </span>
          )}
        </div>
      )}

      {/* Circle Markers */}
      {markers.length > 0 && (
        <div className="absolute -bottom-[10px] right-0 flex gap-[3px]">
          {markers.map((m) => (
            <span
              key={m}
              className="px-[5px] py-[1px] rounded bg-[#181A1F] border border-[#D4D8DF] text-[9px] font-bold text-[#E6E9EF] shadow"
            >
              {m}
            </span>
          ))}
        </div>
      )}
    </motion.div>
  );
};

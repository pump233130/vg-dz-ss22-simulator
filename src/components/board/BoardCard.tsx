import React from 'react';
import { Lock, RotateCcw } from 'lucide-react';
import { CardDefinition, CardInstance } from '../../types/vg';
import { ZoneRef } from '../../store/useBattleStore';

interface BoardCardProps {
  instance: CardInstance;
  def: CardDefinition | undefined;
  zoneRef: ZoneRef;
  width?: number;
  height?: number;
  horizontal?: boolean;
  stackCount?: number;
  armsLeft?: CardInstance | null;
  armsRight?: CardInstance | null;
  markers?: string[];
  personaActive?: boolean;
  divineUsed?: boolean;
  attackPower?: number | null;
  isAttacking?: boolean;
  isAttackSource?: boolean;
  isAttackTarget?: boolean;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
  onDoubleClick?: (e: React.MouseEvent) => void;
  onStand?: () => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  onHover?: (cardId: string) => void;
  onHoverZoom?: (card: CardDefinition | null, rect?: DOMRect) => void;
  onClickStack?: (e: React.MouseEvent) => void;
}

export const DRAG_DATA_MIME = 'application/x-vg-card';

export interface DragPayload {
  instanceId: string;
  from: ZoneRef;
}

let activeDragPayload: DragPayload | null = null;

export const getActiveDragPayload = (): DragPayload | null => activeDragPayload;

export const clearActiveDragPayload = () => {
  activeDragPayload = null;
};

export const startCardDrag = (
  e: React.DragEvent,
  payload: DragPayload,
  onHideHover?: () => void
) => {
  activeDragPayload = payload;
  const json = JSON.stringify(payload);
  try {
    e.dataTransfer.setData(DRAG_DATA_MIME, json);
    e.dataTransfer.setData('text/plain', json);
  } catch {
    // Fallback handled by activeDragPayload
  }
  e.dataTransfer.effectAllowed = 'move';
  // Defer any React state clear (like hover zoom) until next frame so Chromium doesn't abort dragstart
  if (onHideHover) {
    requestAnimationFrame(() => onHideHover());
  }
};

export const readDragPayload = (e: React.DragEvent): DragPayload | null => {
  try {
    const raw =
      e.dataTransfer.getData(DRAG_DATA_MIME) ||
      e.dataTransfer.getData('text/plain');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.instanceId && parsed.from) {
        return parsed as DragPayload;
      }
    }
  } catch {
    // Ignore parse failures and fall back to module state
  }
  return activeDragPayload;
};

export const BoardCard: React.FC<BoardCardProps> = ({
  instance,
  def,
  zoneRef,
  width = 104,
  height = 146,
  horizontal = false,
  stackCount = 0,
  armsLeft,
  armsRight,
  markers = [],
  personaActive = false,
  divineUsed = false,
  attackPower = null,
  isAttacking = false,
  isAttackSource = false,
  isAttackTarget = false,
  className = '',
  onClick,
  onDoubleClick,
  onStand,
  onContextMenu,
  onHover,
  onHoverZoom,
  onClickStack,
}) => {
  const basePower = def?.power ?? 0;
  const totalPower = basePower + instance.powerMod;
  const displayPower = attackPower ?? totalPower;
  const baseCrit = def?.critical ?? 1;
  const totalCrit = Math.max(0, baseCrit + instance.critMod);
  const isBuffed = instance.powerMod !== 0;

  const stackEdges = Math.min(3, stackCount);
  const showStatPill =
    !instance.faceDown &&
    !instance.locked &&
    (attackPower !== null ||
      isBuffed ||
      personaActive ||
      (totalCrit !== 1 && baseCrit > 0));

  const cardFaceContent = (
    <>
      {instance.faceDown || instance.locked ? (
        <div className="w-full h-full flex flex-col items-center justify-center p-[6px] gap-[4px]">
          <div className="w-[74%] h-[78%] rounded-[4px] border border-[#3E434D] flex flex-col items-center justify-center gap-[4px]">
            {instance.locked ? (
              <>
                <Lock className="w-[18px] h-[18px] text-[#D4D8DF]" />
                <span className="font-display text-[10px] font-bold text-[#D4D8DF] tracking-[0.06em]">
                  LOCK
                </span>
              </>
            ) : (
              <span className="font-display text-[10px] font-bold text-[#6E7480] tracking-[0.08em]">
                VANGUARD
              </span>
            )}
          </div>
        </div>
      ) : def?.imageUrl ? (
        <img
          src={def.imageUrl}
          alt={def.name}
          draggable={false}
          style={
            horizontal
              ? {
                  width: height,
                  height: width,
                  transform: 'translate(-50%, -50%) rotate(90deg)',
                }
              : undefined
          }
          className={
            horizontal
              ? 'absolute left-1/2 top-1/2 max-w-none object-cover pointer-events-none select-none'
              : 'w-full h-full object-cover pointer-events-none select-none'
          }
        />
      ) : (
        <div
          style={
            horizontal
              ? {
                  width: height,
                  height: width,
                  transform: 'translate(-50%, -50%) rotate(90deg)',
                }
              : undefined
          }
          className={
            horizontal
              ? 'absolute left-1/2 top-1/2'
              : 'relative w-full h-full'
          }
        >
          <div className="relative flex items-center justify-between px-[7px] pt-[5px]">
            <span className="font-display text-[12px] font-extrabold text-[#E6E9EF] drop-shadow">
              G{def?.grade ?? 0}
            </span>
            {def?.isSentinel && (
              <span className="px-[4px] py-[1px] rounded bg-[#D4D8DF] text-[#111214] font-display text-[9px] font-bold">
                PG
              </span>
            )}
            {def?.isToken && (
              <span className="px-[4px] py-[1px] rounded bg-[#2B2F37] border border-[#8B929E] text-[#D4D8DF] font-display text-[9px] font-bold">
                TOK
              </span>
            )}
            {def?.triggerType && def.triggerType !== 'none' && (
              <span className="px-[4px] py-[1px] rounded bg-[#1E2025] border border-[#9AA1AE] text-[#E6E9EF] font-display text-[9px] font-bold uppercase">
                {def.triggerType.slice(0, 4)}
              </span>
            )}
          </div>

          <div className="relative px-[7px] pt-[4px] text-[11px] font-medium leading-[1.22] text-[#E6E9EF] line-clamp-3 drop-shadow">
            {def?.name ?? instance.cardId}
          </div>

          <div className="absolute inset-x-0 bottom-0 h-[28px] bg-[#0D0F13]/92 px-[7px] flex items-center justify-between border-t border-[#3E434D]/60">
            <span className="font-display text-[13px] font-extrabold text-[#D4D8DF]">
              {totalPower}
            </span>
          </div>
        </div>
      )}
    </>
  );

  return (
    <div
      draggable={!instance.locked}
      onDragStart={(e) => {
        e.stopPropagation();
        startCardDrag(
          e,
          { instanceId: instance.instanceId, from: zoneRef },
          () => onHoverZoom?.(null)
        );
      }}
      onDragEnd={clearActiveDragPayload}
      style={{ width, height }}
      className={`relative shrink-0 select-none ${
        instance.locked ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
      } ${className}`}
      onMouseEnter={(e) => {
        onHover?.(instance.cardId);
        if (!instance.faceDown && !instance.locked && def) {
          onHoverZoom?.(def, e.currentTarget.getBoundingClientRect());
        }
      }}
      onMouseLeave={() => onHoverZoom?.(null)}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onContextMenu={onContextMenu}
    >
      {/* Rotatable Physical Card & Stack Wrapper (CSS transform instead of framer-motion layout so HTML5 drag never aborts) */}
      <div
        style={{
          transform: instance.rested && !horizontal ? 'rotate(90deg)' : 'rotate(0deg)',
        }}
        className="relative w-full h-full transition-transform duration-200 ease-out pointer-events-none"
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
          style={{
            background:
              instance.faceDown || instance.locked
                ? 'linear-gradient(155deg, #252830 0%, #121418 100%)'
                : 'linear-gradient(155deg, #323640 0%, #191B20 100%)',
          }}
          className={`relative w-full h-full rounded-[6px] overflow-hidden transition-shadow ${
            isAttacking || isAttackSource
              ? 'border-2 border-white shadow-[0_0_20px_rgba(255,255,255,0.55)]'
              : isAttackTarget
              ? 'border-2 border-[#D4D8DF] shadow-[0_0_16px_rgba(212,216,223,0.4)]'
              : instance.locked
              ? 'border-[1.5px] border-[#9AA1AE]'
              : 'border-[1.5px] border-[#7A818E] hover:border-[#E6E9EF]'
          }`}
        >
          {cardFaceContent}
        </div>
      </div>

      {/* UPRIGHT Overlays (never rotate 90deg when rested) */}
      {instance.rested && !instance.locked && onStand && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onStand();
          }}
          title="點擊豎置回復 (Stand)／亦可雙擊卡片"
          className="absolute -top-[10px] -left-[10px] w-[26px] h-[26px] rounded-full bg-[#E6E9EF] text-[#111214] border-2 border-white shadow-[0_4px_12px_rgba(0,0,0,0.85)] flex items-center justify-center hover:bg-white cursor-pointer z-30"
        >
          <RotateCcw className="w-[14px] h-[14px]" />
        </button>
      )}

      {stackCount > 0 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onClickStack?.(e);
          }}
          title="點擊查看並拎出疊層／靈魂卡片"
          className="absolute -top-[8px] -right-[8px] px-[6px] py-[2px] rounded bg-[#181A1F] border-[1.5px] border-[#D4D8DF] font-display text-[11px] font-extrabold text-white shadow hover:bg-[#D4D8DF] hover:text-[#111214] cursor-pointer z-20"
        >
          +{stackCount}
        </button>
      )}

      {armsLeft && (
        <div className="absolute top-[42px] -left-[12px] px-[5px] py-[2px] rounded bg-[#24272D] border border-[#B8BFC9] font-display text-[10px] font-bold text-white shadow z-20">
          L武
        </div>
      )}
      {armsRight && (
        <div className="absolute top-[42px] -right-[12px] px-[5px] py-[2px] rounded bg-[#24272D] border border-[#B8BFC9] font-display text-[10px] font-bold text-white shadow z-20">
          R武
        </div>
      )}

      {markers.length > 0 && (
        <div className="absolute -top-[14px] left-1/2 -translate-x-1/2 flex gap-[4px] z-25 whitespace-nowrap pointer-events-none">
          {markers.map((m) => (
            <span
              key={m}
              className="px-[8px] py-[2px] rounded-[5px] bg-[#E6E9EF] text-[#111214] border-2 border-white text-[12px] font-extrabold shadow-[0_4px_12px_rgba(0,0,0,0.9)]"
            >
              {m}
            </span>
          ))}
        </div>
      )}

      {(personaActive || divineUsed) && (
        <div className="absolute -bottom-[11px] left-[2px] flex gap-[3px] z-20 pointer-events-none">
          {personaActive && (
            <span className="px-[5px] py-[1px] rounded bg-[#E6E9EF] text-[#111214] font-display text-[10px] font-extrabold shadow">
              P+10k
            </span>
          )}
          {divineUsed && (
            <span className="px-[5px] py-[1px] rounded bg-[#2A2D34] border border-[#8B929E] text-[#D4D8DF] font-display text-[10px] font-bold shadow">
              DIV
            </span>
          )}
        </div>
      )}

      {showStatPill && (
        <div className="absolute -bottom-[14px] left-1/2 -translate-x-1/2 z-30 px-[9px] py-[2px] rounded-[6px] bg-[#0B0D11]/95 border-2 border-white shadow-[0_6px_16px_rgba(0,0,0,0.95)] flex items-center gap-[5px] whitespace-nowrap pointer-events-none">
          {isAttacking && (
            <span className="px-[4px] py-[1px] rounded-[3px] bg-[#E6E9EF] text-[#111214] font-display text-[10px] font-black leading-none">
              ATK
            </span>
          )}
          <span className="font-display text-[17px] font-black text-white leading-none">
            {displayPower}
          </span>
          {totalCrit !== 1 && baseCrit > 0 && (
            <span className="font-display text-[15px] font-black text-[#F5D76E] leading-none">
              ★{totalCrit}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

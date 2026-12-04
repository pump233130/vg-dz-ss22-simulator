import React from 'react';
import { CardDefinition, CardInstance } from '../../types/vg';
import { Side, useBattleStore, ZoneRef } from '../../store/useBattleStore';

export interface ContextMenuTarget {
  x: number;
  y: number;
  instance: CardInstance;
  from: ZoneRef;
}

interface ContextMenuProps {
  target: ContextMenuTarget | null;
  onClose: () => void;
  onStartAttack: (
    from: ZoneRef,
    totalPower: number,
    boosterRef?: ZoneRef
  ) => void;
  onOpenPile: (zone: ZoneRef) => void;
}

const BACK_ROW_BEHIND: Partial<Record<'v' | 0 | 1, 2 | 3 | 4>> = {
  0: 2,
  v: 3,
  1: 4,
};

export const ContextMenu: React.FC<ContextMenuProps> = ({
  target,
  onClose,
  onStartAttack,
  onOpenPile,
}) => {
  const store = useBattleStore();
  if (!target) return null;

  const { instance, from } = target;
  const def: CardDefinition | undefined = store.cardsCatalog[instance.cardId];
  const side: Side = from.side === 'shared' ? instance.ownerSide : from.side;
  const otherSide: Side = side === 'player' ? 'opponent' : 'player';
  const board = store[side];

  const left = Math.min(target.x, 1920 - 256);
  const top = Math.min(target.y, 1080 - 420);

  const firstEmptyR = (): 0 | 1 | 2 | 3 | 4 => {
    const idx = board.rCircles.findIndex((r) => !r.mainCard);
    return (idx === -1 ? 0 : idx) as 0 | 1 | 2 | 3 | 4;
  };

  const personaBonus =
    board.personaRide &&
    (from.zone === 'v' || (from.zone === 'r' && (from.index === 0 || from.index === 1)))
      ? 10000
      : 0;
  const totalPower = (def?.power ?? 0) + instance.powerMod + personaBonus;

  // Check if a standing back-row booster sits directly behind this front-row unit
  let boosterInfo: { ref: ZoneRef; totalPower: number } | null = null;
  if (from.zone === 'v' || (from.zone === 'r' && (from.index === 0 || from.index === 1))) {
    const key: 'v' | 0 | 1 = from.zone === 'v' ? 'v' : (from.index as 0 | 1);
    const backIdx = BACK_ROW_BEHIND[key];
    if (backIdx !== undefined) {
      const bSlot = board.rCircles[backIdx];
      if (bSlot.mainCard && !bSlot.mainCard.rested && !bSlot.mainCard.locked) {
        const bDef = store.cardsCatalog[bSlot.mainCard.cardId];
        const bPower = (bDef?.power ?? 0) + bSlot.mainCard.powerMod;
        boosterInfo = {
          ref: { side, zone: 'r', index: backIdx, sub: 'main' },
          totalPower: totalPower + bPower,
        };
      }
    }
  }

  const btn = (label: string, action: () => void, highlight = false) => (
    <button
      key={label}
      onClick={() => {
        action();
        onClose();
      }}
      className={`w-full text-left px-[10px] py-[6px] rounded-[4px] text-[12px] font-medium cursor-pointer transition-colors ${
        highlight
          ? 'bg-[#D4D8DF] text-[#111214] font-bold hover:bg-white'
          : 'text-[#D4D8DF] hover:bg-[#262A33] hover:text-white'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ left, top }}
        className="absolute w-[244px] rounded-[8px] vg-bevel-outer p-[5px] shadow-[0_18px_40px_rgba(0,0,0,0.85)]"
      >
        <div className="vg-recessed-well rounded-[5px] p-[8px] flex flex-col gap-[3px]">
          <div className="px-[8px] pb-[5px] mb-[3px] border-b border-[#3E434D] flex items-center justify-between">
            <span className="text-[12px] font-bold text-white truncate max-w-[170px]">
              {def?.name ?? instance.cardId}
            </span>
            <span className="font-display text-[10px] text-[#9AA1AE]">
              G{def?.grade ?? 0}
            </span>
          </div>

          {(from.zone === 'v' || from.zone === 'r') && (
            <>
              {btn(
                `⚔ 宣告攻擊 (${totalPower})`,
                () => onStartAttack(from, totalPower),
                true
              )}
              {boosterInfo &&
                btn(
                  `⚔ 連後排 Boost 攻擊 (${boosterInfo.totalPower})`,
                  () =>
                    onStartAttack(
                      from,
                      boosterInfo!.totalPower,
                      boosterInfo!.ref
                    ),
                  true
                )}
              {btn(instance.rested ? '豎置 (Stand)' : '橫置 (Rest)', () =>
                store.toggleRest(side, from.zone === 'v' ? 'v' : from.index)
              )}
              {from.zone === 'r' && from.index >= 2 && (
                <div className="grid grid-cols-3 gap-[4px] py-[2px]">
                  {(['v', 0, 1] as const).map((t) => {
                    const hasFront =
                      t === 'v'
                        ? Boolean(board.vCircle.mainCard)
                        : Boolean(board.rCircles[t].mainCard);
                    if (!hasFront) return null;
                    const label = t === 'v' ? '⚡援V' : `⚡援R${t + 1}`;
                    return (
                      <button
                        key={String(t)}
                        onClick={() => {
                          store.boostUnit(side, from.index, t);
                          onClose();
                        }}
                        className="py-[4px] rounded bg-[#242832] border border-[#7A818E] text-[10px] font-bold text-white hover:border-white cursor-pointer"
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="grid grid-cols-3 gap-[4px] py-[2px]">
                <button
                  onClick={() =>
                    store.modifyUnitStats(
                      side,
                      from.zone === 'v' ? 'v' : from.index,
                      5000
                    )
                  }
                  className="py-[4px] rounded bg-[#1E2025] border border-[#454B57] font-display text-[10px] text-[#E6E9EF] hover:border-white cursor-pointer"
                >
                  +5k
                </button>
                <button
                  onClick={() =>
                    store.modifyUnitStats(
                      side,
                      from.zone === 'v' ? 'v' : from.index,
                      10000
                    )
                  }
                  className="py-[4px] rounded bg-[#1E2025] border border-[#454B57] font-display text-[10px] text-[#E6E9EF] hover:border-white cursor-pointer"
                >
                  +10k
                </button>
                <button
                  onClick={() =>
                    store.modifyUnitStats(
                      side,
                      from.zone === 'v' ? 'v' : from.index,
                      -5000
                    )
                  }
                  className="py-[4px] rounded bg-[#1E2025] border border-[#454B57] font-display text-[10px] text-[#9AA1AE] hover:border-white cursor-pointer"
                >
                  -5k
                </button>
                <button
                  onClick={() =>
                    store.modifyUnitStats(
                      side,
                      from.zone === 'v' ? 'v' : from.index,
                      100000000
                    )
                  }
                  className="py-[4px] rounded bg-[#1E2025] border border-[#454B57] font-display text-[10px] text-[#E6E9EF] hover:border-white cursor-pointer"
                >
                  +1億
                </button>
                <button
                  onClick={() =>
                    store.modifyUnitStats(
                      side,
                      from.zone === 'v' ? 'v' : from.index,
                      0,
                      1
                    )
                  }
                  className="py-[4px] rounded bg-[#1E2025] border border-[#454B57] font-display text-[10px] text-[#E6E9EF] hover:border-white cursor-pointer"
                >
                  ★+1
                </button>
                <button
                  onClick={() =>
                    store.resetUnitStats(
                      side,
                      from.zone === 'v' ? 'v' : from.index
                    )
                  }
                  className="py-[4px] rounded bg-[#1E2025] border border-[#454B57] font-display text-[10px] text-[#8B929E] hover:border-white cursor-pointer"
                >
                  歸零
                </button>
              </div>
              {btn('檢視／拎出靈魂與疊卡', () => onOpenPile(from))}
              {from.zone === 'v' && (
                <>
                  {btn('切換 Persona Ride (+10k)', () =>
                    store.togglePersonaRide(side)
                  )}
                  {btn('切換神聖／宿命技已用標記', () =>
                    store.toggleDivineSkill(side)
                  )}
                </>
              )}
              {from.zone === 'r' && (
                <>
                  {btn(
                    instance.locked ? '解除咒縛 (Unlock)' : '咒縛 (LOCK 裏側)',
                    () => store.toggleLock(side, from.index)
                  )}
                  {btn('切換「無限眼」標記', () =>
                    store.toggleCircleMarker(side, from.index, '無限眼')
                  )}
                  {btn('切換「龍樹」標記', () =>
                    store.toggleCircleMarker(side, from.index, '龍樹')
                  )}
                </>
              )}
              {btn('退卻 → 棄牌區 (Drop)', () =>
                store.moveCard(instance.instanceId, from, {
                  side: instance.ownerSide,
                  zone: 'drop',
                })
              )}
              {btn('移入對方監獄 (Order Zone)', () =>
                store.moveCard(instance.instanceId, from, {
                  side: otherSide,
                  zone: 'order',
                })
              )}
              {btn('移入 V 靈魂', () =>
                store.moveCard(
                  instance.instanceId,
                  from,
                  { side, zone: 'v' },
                  { asStackUnder: true }
                )
              )}
              {btn('表側封鎖 (Bind)', () =>
                store.moveCard(
                  instance.instanceId,
                  from,
                  { side: instance.ownerSide, zone: 'bind' },
                  { faceDown: false }
                )
              )}
              {btn('裏側封鎖 (Bind 裏)', () =>
                store.moveCard(
                  instance.instanceId,
                  from,
                  { side: instance.ownerSide, zone: 'bind' },
                  { faceDown: true }
                )
              )}
              {btn('回到手牌', () =>
                store.moveCard(instance.instanceId, from, {
                  side: instance.ownerSide,
                  zone: 'hand',
                })
              )}
            </>
          )}

          {from.zone === 'hand' && (
            <>
              {btn(
                `呼喚至後衛 R#${firstEmptyR() + 1}`,
                () =>
                  store.moveCard(instance.instanceId, from, {
                    side,
                    zone: 'r',
                    index: firstEmptyR(),
                  }),
                true
              )}
              {btn('騎乘上先導者 V', () =>
                store.moveCard(instance.instanceId, from, { side, zone: 'v' })
              )}
              {btn('防禦至中央 G 區', () =>
                store.moveCard(instance.instanceId, from, {
                  side: 'shared',
                  zone: 'g',
                })
              )}
              {btn('放置 Order 區', () =>
                store.moveCard(instance.instanceId, from, {
                  side,
                  zone: 'order',
                })
              )}
              {btn('裝備至 V 左武裝 (Arms L)', () =>
                store.moveCard(
                  instance.instanceId,
                  from,
                  { side, zone: 'v' },
                  { asArms: 'left' }
                )
              )}
              {btn('裝備至 V 右武裝 (Arms R)', () =>
                store.moveCard(
                  instance.instanceId,
                  from,
                  { side, zone: 'v' },
                  { asArms: 'right' }
                )
              )}
              {btn('放入 V 靈魂', () =>
                store.moveCard(
                  instance.instanceId,
                  from,
                  { side, zone: 'v' },
                  { asStackUnder: true }
                )
              )}
              {btn('丟棄至棄牌區 (Drop)', () =>
                store.moveCard(instance.instanceId, from, {
                  side,
                  zone: 'drop',
                })
              )}
              {btn('移入對方監獄 (Order)', () =>
                store.moveCard(instance.instanceId, from, {
                  side: otherSide,
                  zone: 'order',
                })
              )}
              {btn('裏側封鎖 (Bind 裏)', () =>
                store.moveCard(
                  instance.instanceId,
                  from,
                  { side, zone: 'bind' },
                  { faceDown: true }
                )
              )}
            </>
          )}

          {from.zone === 'damage' && (
            <>
              {btn(
                instance.faceDown ? '翻為表側 (CC)' : '翻為裏側 (CB)',
                () => store.toggleFaceDown(side, 'damage', instance.instanceId),
                true
              )}
              {btn('治療 → 棄牌區 (Drop)', () =>
                store.moveCard(instance.instanceId, from, {
                  side,
                  zone: 'drop',
                })
              )}
              {btn('入手牌', () =>
                store.moveCard(instance.instanceId, from, {
                  side,
                  zone: 'hand',
                })
              )}
              {btn('呼喚至 R (空位)', () =>
                store.moveCard(instance.instanceId, from, {
                  side,
                  zone: 'r',
                  index: firstEmptyR(),
                })
              )}
            </>
          )}

          {(from.zone === 'drop' ||
            from.zone === 'order' ||
            from.zone === 'bind' ||
            from.zone === 'g' ||
            from.zone === 'rideDeck') && (
            <>
              {btn('呼喚至 R (空位)', () =>
                store.moveCard(instance.instanceId, from, {
                  side: instance.ownerSide,
                  zone: 'r',
                  index: firstEmptyR(),
                })
              )}
              {btn('放到 V (騎乘)', () =>
                store.moveCard(instance.instanceId, from, {
                  side: instance.ownerSide,
                  zone: 'v',
                })
              )}
              {btn('放回手牌', () =>
                store.moveCard(instance.instanceId, from, {
                  side: instance.ownerSide,
                  zone: 'hand',
                })
              )}
              {btn('送入棄牌區 (Drop)', () =>
                store.moveCard(instance.instanceId, from, {
                  side: instance.ownerSide,
                  zone: 'drop',
                })
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

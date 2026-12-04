import React, { useEffect, useState } from 'react';
import { X, Shuffle, Eye, Layers, Sparkles, GripVertical } from 'lucide-react';
import { CardInstance } from '../../types/vg';
import { Side, useBattleStore, ZoneRef } from '../../store/useBattleStore';
import { clearActiveDragPayload, startCardDrag } from './BoardCard';
import { CardHoverZoom, HoverZoomTarget } from '../ui/CardHoverZoom';

export type ModalKind =
  | { kind: 'deck'; side: Side }
  | { kind: 'pile'; ref: ZoneRef }
  | { kind: 'token'; side: Side }
  | null;

interface ZoneModalProps {
  modal: ModalKind;
  onClose: () => void;
}

export const ZoneModal: React.FC<ZoneModalProps> = ({ modal, onClose }) => {
  const store = useBattleStore();
  const [lookCount, setLookCount] = useState<number | 'all' | null>(null);
  const [mulliganSelected, setMulliganSelected] = useState<string[]>([]);
  const [mulliganMode, setMulliganMode] = useState(false);
  const [targetRIdx, setTargetRIdx] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [hoverZoom, setHoverZoom] = useState<HoverZoomTarget | null>(null);

  useEffect(() => {
    setLookCount(null);
    setMulliganMode(false);
    setMulliganSelected([]);
    setHoverZoom(null);
  }, [modal]);

  if (!modal) return null;

  const sideLabel = (s: Side) => (s === 'player' ? '我方' : '對手');

  const firstEmptyR = (side: Side): 0 | 1 | 2 | 3 | 4 => {
    const idx = store[side].rCircles.findIndex((r) => !r.mainCard);
    return (idx === -1 ? 0 : idx) as 0 | 1 | 2 | 3 | 4;
  };

  const renderCardRow = (card: CardInstance, fromRef: ZoneRef) => {
    const def = store.cardsCatalog[card.cardId];
    const owner = card.ownerSide;
    const effectiveFrom: ZoneRef =
      fromRef.zone === 'v'
        ? { side: fromRef.side, zone: 'v', sub: 'soul' }
        : fromRef.zone === 'r'
        ? { side: fromRef.side, zone: 'r', index: fromRef.index, sub: 'under' }
        : fromRef;

    return (
      <div
        key={card.instanceId}
        draggable
        onDragStart={(e) => {
          startCardDrag(
            e,
            { instanceId: card.instanceId, from: effectiveFrom },
            () => setHoverZoom(null)
          );
        }}
        onDragEnd={clearActiveDragPayload}
        className="p-[10px] rounded-[6px] bg-[#181A1F] border border-[#454B57] hover:border-[#8B929E] flex items-center justify-between gap-[12px] cursor-grab active:cursor-grabbing"
      >
        <div
          onMouseEnter={(e) => {
            store.setInspectCard(card.cardId);
            if (!card.faceDown && def) {
              setHoverZoom({
                card: def,
                rect: e.currentTarget.getBoundingClientRect(),
              });
            }
          }}
          onMouseLeave={() => setHoverZoom(null)}
          className="flex items-center gap-[12px] min-w-0 flex-1"
        >
          <GripVertical className="w-[14px] h-[14px] text-[#6E7480] shrink-0" />
          {!card.faceDown && def?.imageUrl ? (
            <img
              src={def.imageUrl}
              alt={def.name}
              draggable={false}
              className="w-[54px] h-[78px] rounded-[4px] object-cover border border-[#6E7480] shrink-0"
            />
          ) : (
            <div className="w-[54px] h-[78px] rounded-[4px] bg-[#121417] border border-[#525866] flex items-center justify-center font-display text-[12px] font-bold text-[#9AA1AE] shrink-0">
              {card.faceDown ? '裏側' : `G${def?.grade ?? 0}`}
            </div>
          )}
          <div className="min-w-0 flex flex-col gap-[3px]">
            <div className="text-[13px] font-bold text-white truncate flex items-center gap-[6px]">
              <span className="px-[6px] py-[1px] rounded bg-[#121417] border border-[#6E7480] font-display text-[10px] font-bold text-[#E6E9EF] shrink-0">
                G{def?.grade ?? 0}
              </span>
              <span className="truncate">{def?.name ?? card.cardId}</span>
              {fromRef.side !== 'shared' && card.ownerSide !== fromRef.side && (
                <span className="px-[5px] py-[1px] rounded bg-[#D4D8DF] text-[#111214] text-[10px] font-extrabold shrink-0">
                  {sideLabel(card.ownerSide)}卡 (收押)
                </span>
              )}
              {card.faceDown && (
                <span className="px-[5px] py-[1px] rounded bg-[#262930] border border-[#7A818E] text-[#9AA1AE] text-[10px] shrink-0">
                  裏側
                </span>
              )}
            </div>
            <div className="text-[11px] font-display text-[#B8BFC9] truncate">
              PWR {def?.power ?? 0} · SHD {def?.shield ?? 0}
            </div>
            {!card.faceDown && def?.skillText && (
              <div className="text-[11px] text-[#7A818E] truncate">
                {def.skillText.replace(/\s+/g, ' ')}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-[5px] shrink-0">
          {fromRef.zone === 'rideDeck' && (
            <button
              onClick={() => store.rideFromRideDeck(fromRef.side, card.instanceId)}
              className="px-[9px] py-[4px] rounded bg-[#D4D8DF] text-[#111214] text-[11px] font-bold cursor-pointer"
            >
              騎乘上 V
            </button>
          )}
          <button
            onClick={() =>
              store.moveCard(card.instanceId, effectiveFrom, {
                side: owner,
                zone: 'hand',
              })
            }
            className="px-[8px] py-[4px] rounded bg-[#24272D] border border-[#6E7480] text-[11px] text-[#E6E9EF] hover:border-white cursor-pointer"
          >
            入手牌
          </button>
          <button
            onClick={() =>
              store.moveCard(card.instanceId, effectiveFrom, {
                side: owner,
                zone: 'v',
              })
            }
            className="px-[8px] py-[4px] rounded bg-[#24272D] border border-[#6E7480] text-[11px] text-[#E6E9EF] hover:border-white cursor-pointer"
          >
            上 V
          </button>
          <button
            onClick={() =>
              store.moveCard(card.instanceId, effectiveFrom, {
                side: owner,
                zone: 'r',
                index: firstEmptyR(owner),
              })
            }
            className="px-[8px] py-[4px] rounded bg-[#24272D] border border-[#6E7480] text-[11px] text-[#E6E9EF] hover:border-white cursor-pointer"
          >
            呼喚 R
          </button>
          <button
            onClick={() =>
              store.moveCard(
                card.instanceId,
                effectiveFrom,
                { side: owner, zone: 'v' },
                { asStackUnder: true }
              )
            }
            className="px-[8px] py-[4px] rounded bg-[#24272D] border border-[#525866] text-[11px] text-[#B8BFC9] hover:border-white cursor-pointer"
          >
            入魂
          </button>
          <button
            onClick={() =>
              store.moveCard(card.instanceId, effectiveFrom, {
                side: owner,
                zone: 'drop',
              })
            }
            className="px-[8px] py-[4px] rounded bg-[#1E2025] border border-[#454B57] text-[11px] text-[#9AA1AE] hover:border-white cursor-pointer"
          >
            入 Drop
          </button>
          <button
            onClick={() =>
              store.moveCard(
                card.instanceId,
                effectiveFrom,
                { side: owner, zone: 'deck' },
                { position: 'bottom' }
              )
            }
            className="px-[8px] py-[4px] rounded bg-[#1E2025] border border-[#454B57] text-[11px] text-[#9AA1AE] hover:border-white cursor-pointer"
          >
            牌底
          </button>
          {(fromRef.zone === 'bind' || fromRef.zone === 'damage') && (
            <button
              onClick={() =>
                store.toggleFaceDown(
                  fromRef.side,
                  fromRef.zone as 'bind' | 'damage',
                  card.instanceId
                )
              }
              className="px-[8px] py-[4px] rounded bg-[#2A2D34] border border-[#8B929E] text-[11px] text-white cursor-pointer"
            >
              翻面
            </button>
          )}
          {fromRef.zone === 'hand' && (
            <>
              <button
                onClick={() =>
                  store.moveCard(
                    card.instanceId,
                    fromRef,
                    { side: fromRef.side, zone: 'v' },
                    { asArms: 'left' }
                  )
                }
                className="px-[8px] py-[4px] rounded bg-[#24272D] border border-[#525866] text-[11px] text-[#B8BFC9]"
              >
                左武裝
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  // === DECK MODAL ===
  if (modal.kind === 'deck') {
    const side = modal.side;
    const deckCards = store[side].deck;
    const visibleDeck =
      lookCount === 'all'
        ? [...deckCards].sort((a, b) => {
            const da = store.cardsCatalog[a.cardId];
            const db = store.cardsCatalog[b.cardId];
            const gDiff = (da?.grade ?? 0) - (db?.grade ?? 0);
            if (gDiff !== 0) return gDiff;
            return (da?.name ?? '').localeCompare(db?.name ?? '');
          })
        : lookCount
        ? deckCards.slice(0, lookCount)
        : [];

    return (
      <div
        className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-[880px] max-h-[860px] rounded-[8px] vg-bevel-outer p-[7px]"
        >
          <div className="vg-recessed-well rounded-[5px] p-[22px] flex flex-col gap-[16px]">
            <div className="flex items-center justify-between border-b border-[#3E434D] pb-[12px]">
              <h3 className="text-[18px] font-bold text-[#E6E9EF]">
                {sideLabel(side)} DECK 操作（剩餘 {deckCards.length} 張）
              </h3>
              <button
                onClick={onClose}
                className="p-[6px] rounded bg-[#1E2025] border border-[#454B57] text-[#9AA1AE] hover:text-white cursor-pointer"
              >
                <X className="w-[16px] h-[16px]" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-[10px]">
              <button
                onClick={() => {
                  setLookCount(null);
                  store.drawCard(side, 1);
                }}
                className="vg-silver-btn py-[10px] rounded-[5px] text-[13px] font-bold cursor-pointer"
              >
                抽 1 張 (Draw)
              </button>
              <button
                onClick={() => {
                  setLookCount(null);
                  store.triggerCheck(side, 'drive');
                  onClose();
                }}
                className="vg-metal-btn py-[10px] rounded-[5px] text-[13px] font-bold text-white cursor-pointer"
              >
                攻擊判定 (Drive)
              </button>
              <button
                onClick={() => {
                  setLookCount(null);
                  store.triggerCheck(side, 'damage');
                  onClose();
                }}
                className="vg-metal-btn py-[10px] rounded-[5px] text-[13px] font-bold text-white cursor-pointer"
              >
                傷害判定 (Damage)
              </button>
              <button
                onClick={() => {
                  setLookCount(null);
                  store.shuffleDeck(side);
                }}
                className="vg-metal-btn py-[10px] rounded-[5px] text-[13px] font-bold text-[#D4D8DF] flex items-center justify-center gap-[6px] cursor-pointer"
              >
                <Shuffle className="w-[14px] h-[14px]" />
                洗牌 (Shuffle)
              </button>

              <button
                onClick={() => {
                  setMulliganMode(false);
                  setLookCount((prev) => (prev === 5 ? null : 5));
                }}
                className={`py-[9px] rounded-[5px] text-[12px] font-bold flex items-center justify-center gap-[5px] cursor-pointer ${
                  lookCount === 5
                    ? 'bg-[#D4D8DF] text-[#111214] border border-white'
                    : 'vg-metal-btn text-[#D4D8DF]'
                }`}
              >
                <Eye className="w-[13px] h-[13px]" />
                看牌頂 5 張
              </button>
              <button
                onClick={() => {
                  setMulliganMode(false);
                  setLookCount((prev) => (prev === 7 ? null : 7));
                }}
                className={`py-[9px] rounded-[5px] text-[12px] font-bold flex items-center justify-center gap-[5px] cursor-pointer ${
                  lookCount === 7
                    ? 'bg-[#D4D8DF] text-[#111214] border border-white'
                    : 'vg-metal-btn text-[#D4D8DF]'
                }`}
              >
                <Eye className="w-[13px] h-[13px]" />
                看牌頂 7 張
              </button>
              <button
                onClick={() => {
                  setMulliganMode(false);
                  setLookCount((prev) => (prev === 'all' ? null : 'all'));
                }}
                className={`py-[9px] rounded-[5px] text-[12px] font-bold cursor-pointer ${
                  lookCount === 'all'
                    ? 'bg-[#D4D8DF] text-[#111214] border border-white'
                    : 'vg-metal-btn text-[#D4D8DF]'
                }`}
              >
                檢索全牌組
              </button>
              <button
                onClick={() => {
                  setLookCount(null);
                  store.soulCharge(side, 1);
                }}
                className="vg-metal-btn py-[9px] rounded-[5px] text-[12px] font-bold text-[#D4D8DF] cursor-pointer"
              >
                SC 1（充魂）
              </button>

              <button
                onClick={() => {
                  setLookCount(null);
                  store.millCard(side, 1);
                }}
                className="vg-metal-btn py-[9px] rounded-[5px] text-[12px] font-bold text-[#B8BFC9] cursor-pointer"
              >
                牌頂 1 張入 Drop
              </button>
              <button
                onClick={() => {
                  setLookCount(null);
                  setMulliganMode((v) => !v);
                  setMulliganSelected([]);
                }}
                className="vg-metal-btn py-[9px] rounded-[5px] text-[12px] font-bold text-[#E6E9EF] col-span-2 cursor-pointer"
              >
                開局調度換手牌 (Mulligan)
              </button>
            </div>

            {mulliganMode && (
              <div className="p-[14px] rounded-[6px] bg-[#16181D] border border-[#525866] flex flex-col gap-[10px]">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-bold text-[#E6E9EF]">
                    點選要換回牌組重抽嘅手牌（已選 {mulliganSelected.length} 張）
                  </span>
                  <button
                    onClick={() => {
                      store.mulligan(side, mulliganSelected);
                      setMulliganMode(false);
                      setMulliganSelected([]);
                    }}
                    className="vg-silver-btn px-[14px] py-[6px] rounded text-[12px] font-bold cursor-pointer"
                  >
                    確認洗回並重抽
                  </button>
                </div>
                <div className="grid grid-cols-5 gap-[8px]">
                  {store[side].hand.map((h) => {
                    const def = store.cardsCatalog[h.cardId];
                    const picked = mulliganSelected.includes(h.instanceId);
                    return (
                      <button
                        key={h.instanceId}
                        onClick={() =>
                          setMulliganSelected((prev) =>
                            picked
                              ? prev.filter((id) => id !== h.instanceId)
                              : [...prev, h.instanceId]
                          )
                        }
                        className={`p-[8px] rounded-[5px] text-left cursor-pointer ${
                          picked
                            ? 'bg-[#D4D8DF] text-[#111214] border-2 border-white font-bold'
                            : 'bg-[#1D2027] text-[#D4D8DF] border border-[#454B57]'
                        }`}
                      >
                        <div className="font-display text-[10px]">
                          G{def?.grade ?? 0}
                        </div>
                        <div className="text-[11px] truncate">{def?.name}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {lookCount !== null && (
              <div className="flex flex-col gap-[8px]">
                <div className="flex items-center justify-between text-[12px] text-[#B8BFC9]">
                  <span>
                    {lookCount === 'all'
                      ? '全牌組檢索（依 Grade 排序，不暴露牌頂順序）'
                      : `牌組頂端前 ${visibleDeck.length} 張（由上至下）`}
                  </span>
                  <div className="flex items-center gap-[8px]">
                    <button
                      onClick={() => setLookCount(null)}
                      className="px-[10px] py-[4px] rounded bg-[#1B1D22] border border-[#525866] text-[#D4D8DF] hover:border-white text-[11px] font-bold cursor-pointer"
                    >
                      收起
                    </button>
                    <button
                      onClick={() => {
                        store.shuffleDeck(side);
                        setLookCount(null);
                        onClose();
                      }}
                      className="px-[10px] py-[4px] rounded bg-[#24272D] border border-[#7A818E] text-white text-[11px] font-bold cursor-pointer"
                    >
                      洗牌並關閉
                    </button>
                  </div>
                </div>
                <div className="max-h-[360px] overflow-y-auto vg-scrollbar flex flex-col gap-[6px]">
                  {visibleDeck.map((c) =>
                    renderCardRow(c, { side, zone: 'deck' })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
        <CardHoverZoom target={hoverZoom} />
      </div>
    );
  }

  // === TOKEN & MARKER MODAL ===
  if (modal.kind === 'token') {
    const side = modal.side;
    return (
      <div
        className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-[620px] rounded-[8px] vg-bevel-outer p-[7px]"
        >
          <div className="vg-recessed-well rounded-[5px] p-[22px] flex flex-col gap-[16px]">
            <div className="flex items-center justify-between border-b border-[#3E434D] pb-[12px]">
              <h3 className="text-[18px] font-bold text-[#E6E9EF] flex items-center gap-[8px]">
                <Sparkles className="w-[17px] h-[17px]" />
                {sideLabel(side)} Token 生成與圓環標記
              </h3>
              <button
                onClick={onClose}
                className="p-[6px] rounded bg-[#1E2025] border border-[#454B57] text-[#9AA1AE] hover:text-white cursor-pointer"
              >
                <X className="w-[16px] h-[16px]" />
              </button>
            </div>

            <div>
              <div className="text-[12px] font-bold text-[#9AA1AE] mb-[8px]">
                1. 選擇放置目標後衛圓環：
              </div>
              <div className="grid grid-cols-5 gap-[8px]">
                {([0, 1, 2, 3, 4] as const).map((idx) => {
                  const labels = ['前左 R1', '前右 R2', '後左 R3', '後中 R4', '後右 R5'];
                  return (
                    <button
                      key={idx}
                      onClick={() => setTargetRIdx(idx)}
                      className={`py-[8px] rounded-[5px] text-[12px] font-bold cursor-pointer ${
                        targetRIdx === idx
                          ? 'bg-[#D4D8DF] text-[#111214] border border-white'
                          : 'bg-[#181A1F] text-[#B8BFC9] border border-[#454B57]'
                      }`}
                    >
                      {labels[idx]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-[10px]">
              <button
                onClick={() => {
                  store.spawnToken(side, targetRIdx, 'shadow_army');
                  onClose();
                }}
                className="vg-metal-btn py-[12px] px-[10px] rounded-[6px] text-center cursor-pointer"
              >
                <div className="text-[13px] font-bold text-white">影軍 Token</div>
                <div className="font-display text-[11px] text-[#9AA1AE] mt-[2px]">
                  G1 / 10000 (アルティサリア)
                </div>
              </button>
              <button
                onClick={() => {
                  store.spawnToken(side, targetRIdx, 'plant');
                  onClose();
                }}
                className="vg-metal-btn py-[12px] px-[10px] rounded-[6px] text-center cursor-pointer"
              >
                <div className="text-[13px] font-bold text-white">植物 Token</div>
                <div className="font-display text-[11px] text-[#9AA1AE] mt-[2px]">
                  G0 / 5000 (基元)
                </div>
              </button>
              <button
                onClick={() => {
                  store.spawnToken(side, targetRIdx, 'generic');
                  onClose();
                }}
                className="vg-metal-btn py-[12px] px-[10px] rounded-[6px] text-center cursor-pointer"
              >
                <div className="text-[13px] font-bold text-white">通用 Token</div>
                <div className="font-display text-[11px] text-[#9AA1AE] mt-[2px]">
                  G0 / 5000
                </div>
              </button>
            </div>

            <div className="border-t border-[#3E434D] pt-[12px] flex items-center justify-between">
              <span className="text-[12px] font-bold text-[#9AA1AE]">
                圓環特殊標記（可跨場地標註於我方或對手 R 位）：
              </span>
              <div className="flex gap-[8px]">
                <button
                  onClick={() => store.toggleCircleMarker(side, targetRIdx, '無限眼')}
                  className="vg-metal-btn px-[12px] py-[6px] rounded text-[12px] font-bold text-white cursor-pointer"
                >
                  無限眼標記 (レヴィドラス)
                </button>
                <button
                  onClick={() => store.toggleCircleMarker(side, targetRIdx, '龍樹')}
                  className="vg-metal-btn px-[12px] py-[6px] rounded text-[12px] font-bold text-white cursor-pointer"
                >
                  龍樹標記 (ゼフィロギィラ)
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // === ZONE PILE VIEWER ===
  const ref = modal.ref;
  let list: CardInstance[] = [];
  let title = '';

  if (ref.side === 'shared') {
    list = store.guardianZone;
    title = '中央 G 防禦區 (Guardian Zone)';
  } else {
    const b = store[ref.side];
    if (ref.zone === 'v') {
      list = [
        ...(b.vCircle.armsLeft ? [b.vCircle.armsLeft] : []),
        ...(b.vCircle.armsRight ? [b.vCircle.armsRight] : []),
        ...b.vCircle.stackUnder,
      ];
      title = `${sideLabel(ref.side)} V 靈魂 (Soul ${b.vCircle.stackUnder.length}) 與武裝 (Arms)`;
    } else if (ref.zone === 'r') {
      list = b.rCircles[ref.index].stackUnder;
      title = `${sideLabel(ref.side)} R#${ref.index + 1} 疊卡底層 (X-overDress / Dress)`;
    } else if (ref.zone === 'rideDeck') {
      list = b.rideDeck;
      title = `${sideLabel(ref.side)} RIDE DECK`;
    } else if (ref.zone === 'drop') {
      list = b.dropZone;
      title = `${sideLabel(ref.side)} DROP 棄牌區`;
    } else if (ref.zone === 'order') {
      list = b.orderZone;
      title = `${sideLabel(ref.side)} ORDER ZONE（設置 / 監獄 / 基地 / 計量）`;
    } else if (ref.zone === 'bind') {
      list = b.bindZone;
      title = `${sideLabel(ref.side)} BIND 封鎖區（區分表側／裏側）`;
    } else if (ref.zone === 'damage') {
      list = b.damageZone;
      title = `${sideLabel(ref.side)} DAMAGE ZONE 傷害區`;
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-[760px] max-h-[760px] rounded-[8px] vg-bevel-outer p-[7px]"
      >
        <div className="vg-recessed-well rounded-[5px] p-[22px] flex flex-col gap-[14px]">
          <div className="flex items-center justify-between border-b border-[#3E434D] pb-[12px]">
            <h3 className="text-[17px] font-bold text-[#E6E9EF] flex items-center gap-[8px]">
              <Layers className="w-[16px] h-[16px]" />
              {title}（{list.length}）
            </h3>
            <div className="flex items-center gap-[8px]">
              {ref.side === 'shared' && list.length > 0 && (
                <button
                  onClick={() => {
                    store.clearGuardianZone();
                    onClose();
                  }}
                  className="vg-silver-btn px-[12px] py-[5px] rounded text-[12px] font-bold cursor-pointer"
                >
                  清空 G 區送雙方棄牌
                </button>
              )}
              <button
                onClick={onClose}
                className="p-[6px] rounded bg-[#1E2025] border border-[#454B57] text-[#9AA1AE] hover:text-white cursor-pointer"
              >
                <X className="w-[16px] h-[16px]" />
              </button>
            </div>
          </div>

          <div className="max-h-[480px] overflow-y-auto vg-scrollbar flex flex-col gap-[8px]">
            {list.length === 0 ? (
              <div className="py-[48px] text-center text-[13px] text-[#6E7480]">
                目前此區域無卡片（可直接從場上或手牌拖拉至此）
              </div>
            ) : (
              list.map((c) => renderCardRow(c, ref))
            )}
          </div>
        </div>
      </div>
      <CardHoverZoom target={hoverZoom} />
    </div>
  );
};

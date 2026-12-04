import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  RotateCcw,
  List,
  Volume2,
  VolumeX,
  Eye,
  RefreshCw,
  Swords,
  Dices,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import {
  Side,
  useBattleStore,
  ZoneRef,
} from '../../store/useBattleStore';
import {
  leaveOnlineRoom,
  rollRoomDice,
  subscribeRoom,
} from '../../services/roomSync';
import { CardDefinition, CardInstance, Phase } from '../../types/vg';
import { PRESET_DECKS } from '../../data/dzss22';
import { CircleG, CircleR, CircleV } from '../svg/CircleEmblems';
import { DamageBay, EnergyBay, ZoneBay } from '../ui/ZoneBay';
import { CardHoverZoom, HoverZoomTarget } from '../ui/CardHoverZoom';
import {
  BoardCard,
  DRAG_DATA_MIME,
  clearActiveDragPayload,
  getActiveDragPayload,
  readDragPayload,
  startCardDrag,
} from './BoardCard';
import { ContextMenu, ContextMenuTarget } from './ContextMenu';
import { ModalKind, ZoneModal } from './ZoneModal';
import { CardInspector } from './CardInspector';

const PHASES: Phase[] = ['STAND', 'DRAW', 'RIDE', 'MAIN', 'BATTLE', 'END'];

const BAY_W = 106;
const BAY_H = 144;
const H_BAY_W = 148;
const H_BAY_H = 102;
const CARD_W = BAY_W;
const CARD_H = BAY_H;
const UNIT_W = 104;
const UNIT_H = 146;
const HAND_W = 116;
const HAND_H = 162;
const MID_Y = 484;

const mirrorRect = (x: number, y: number, w: number, h: number) => ({
  x: 1920 - x - w,
  y: MID_Y * 2 - y - h,
  w,
  h,
});

const mirrorCenter = (cx: number, cy: number) => ({
  cx: 1920 - cx,
  cy: MID_Y * 2 - cy,
});

interface CircleLayout {
  key: string;
  zone: 'v' | 'r';
  rIndex?: 0 | 1 | 2 | 3 | 4;
  cx: number;
  cy: number;
  size: number;
}

const PLAYER_CIRCLES: CircleLayout[] = [
  { key: 'r0', zone: 'r', rIndex: 0, cx: 640, cy: 634, size: 158 },
  { key: 'v', zone: 'v', cx: 960, cy: 634, size: 168 },
  { key: 'r1', zone: 'r', rIndex: 1, cx: 1280, cy: 634, size: 158 },
  { key: 'r2', zone: 'r', rIndex: 2, cx: 640, cy: 808, size: 158 },
  { key: 'r3', zone: 'r', rIndex: 3, cx: 960, cy: 808, size: 158 },
  { key: 'r4', zone: 'r', rIndex: 4, cx: 1280, cy: 808, size: 158 },
];

export const BattleBoardView: React.FC = () => {
  const { setView, selectedDeckId, decks, cards } = useAppStore();
  const battle = useBattleStore();

  const [menuTarget, setMenuTarget] = useState<ContextMenuTarget | null>(null);
  const [modal, setModal] = useState<ModalKind>(null);
  const [showLogs, setShowLogs] = useState(false);
  const [hoveredHandId, setHoveredHandId] = useState<string | null>(null);
  const [attackSource, setAttackSource] = useState<{
    from: ZoneRef;
    cx: number;
    cy: number;
    power: number;
    boosterRef?: ZoneRef;
  } | null>(null);
  const [hoveredDmgId, setHoveredDmgId] = useState<string | null>(null);
  const [hoverZoom, setHoverZoom] = useState<HoverZoomTarget | null>(null);
  const [pendingDeckDrop, setPendingDeckDrop] = useState<{
    instanceId: string;
    from: ZoneRef;
    targetSide: Side;
  } | null>(null);
  const [pendingCircleDrop, setPendingCircleDrop] = useState<{
    instanceId: string;
    from: ZoneRef;
    to:
      | { side: Side; zone: 'v' }
      | { side: Side; zone: 'r'; index: 0 | 1 | 2 | 3 | 4 };
    x: number;
    y: number;
  } | null>(null);

  const handleHoverZoom = (card: CardDefinition | null, rect?: DOMRect) => {
    setHoverZoom(card && rect ? { card, rect } : null);
  };

  useEffect(() => {
    const clearDrag = () => clearActiveDragPayload();
    window.addEventListener('dragend', clearDrag);
    return () => window.removeEventListener('dragend', clearDrag);
  }, []);

  const playerDeck = useMemo(
    () => decks.find((d) => d.id === selectedDeckId) ?? decks[0] ?? PRESET_DECKS[0],
    [decks, selectedDeckId]
  );

  const defaultOppDeck = useMemo(
    () =>
      decks.find((d) => d.id !== playerDeck.id && d.id === 'dz_ss22_seraph') ??
      decks.find((d) => d.id !== playerDeck.id) ??
      decks[0],
    [decks, playerDeck.id]
  );

  useEffect(() => {
    if (battle.mode === 'multiplayer' && battle.roomCode) {
      const unsub = subscribeRoom(battle.roomCode, (doc) => {
        battle.applyRemoteRoomUpdate(doc);
      });
      return unsub;
    }
    if (!battle.initialized || battle.playerDeckId !== playerDeck.id) {
      battle.initSoloMatch(playerDeck, defaultOppDeck, cards);
    } else {
      battle.setCardsCatalog(cards);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerDeck.id, cards, battle.mode, battle.roomCode]);

  useEffect(() => {
    if (!battle.lastMove) return;
    const t = setTimeout(() => battle.clearLastMove(), 330);
    return () => clearTimeout(t);
  }, [battle.lastMove, battle]);

  // Keyboard shortcuts: C inspector, Ctrl+Z undo, Escape cancel
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'c' || e.key === 'C') {
        battle.toggleInspector();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        battle.undo();
      } else if (e.key === 'Escape') {
        setMenuTarget(null);
        setModal(null);
        setAttackSource(null);
        setPendingDeckDrop(null);
        setPendingCircleDrop(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [battle]);

  // Auto clear attack beam & trigger flash
  useEffect(() => {
    if (!battle.attackBeam) return;
    const t = setTimeout(() => battle.clearAttackBeam(), 950);
    return () => clearTimeout(t);
  }, [battle.attackBeam, battle]);

  useEffect(() => {
    if (!battle.triggerFlash) return;
    const t = setTimeout(() => battle.clearTriggerFlash(), 1100);
    return () => clearTimeout(t);
  }, [battle.triggerFlash, battle]);

  const parseDrag = (
    e: React.DragEvent
  ): { instanceId: string; from: ZoneRef } | null => readDragPayload(e);

  const allowDrop = (e: React.DragEvent) => {
    if (
      getActiveDragPayload() !== null ||
      e.dataTransfer.types.includes(DRAG_DATA_MIME) ||
      e.dataTransfer.types.includes('text/plain')
    ) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
    }
  };

  const getCircleCenter = (ref: ZoneRef): { cx: number; cy: number } | null => {
    if (ref.side === 'shared' || (ref.zone !== 'v' && ref.zone !== 'r')) return null;
    const layout = PLAYER_CIRCLES.find((c) =>
      ref.zone === 'v' ? c.zone === 'v' : c.rIndex === ref.index
    );
    if (!layout) return null;
    return ref.side === 'opponent'
      ? mirrorCenter(layout.cx, layout.cy)
      : { cx: layout.cx, cy: layout.cy };
  };

  const handleDropTo = (e: React.DragEvent, to: ZoneRef) => {
    e.preventDefault();
    e.stopPropagation();
    const payload = parseDrag(e);
    clearActiveDragPayload();
    if (!payload) return;

    // Ignore no-op drop back onto the exact same circle
    if (
      payload.from.side === to.side &&
      payload.from.zone === to.zone &&
      (to.zone !== 'r' ||
        (payload.from.zone === 'r' && payload.from.index === to.index)) &&
      (!('sub' in payload.from) || !payload.from.sub || payload.from.sub === 'main')
    ) {
      return;
    }

    // Drag-to-Attack: dragging a standing/field unit directly onto an enemy V/R circle!
    if (
      payload.from.side !== 'shared' &&
      to.side !== 'shared' &&
      payload.from.side !== to.side &&
      (payload.from.zone === 'v' || payload.from.zone === 'r') &&
      (!payload.from.sub || payload.from.sub === 'main') &&
      (to.zone === 'v' || to.zone === 'r')
    ) {
      const fromSide = payload.from.side;
      const fromBoard = battle[fromSide];
      const fromSlot =
        payload.from.zone === 'v'
          ? fromBoard.vCircle
          : fromBoard.rCircles[payload.from.index];
      const toBoard = battle[to.side];
      const toSlot =
        to.zone === 'v' ? toBoard.vCircle : toBoard.rCircles[to.index];
      const fromPos = getCircleCenter(payload.from);
      const toPos = getCircleCenter(to);

      if (fromSlot.mainCard && !fromSlot.mainCard.locked && fromPos && toPos) {
        const def = cards[fromSlot.mainCard.cardId];
        const personaBonus =
          fromBoard.personaRide &&
          (payload.from.zone === 'v' ||
            (payload.from.zone === 'r' &&
              (payload.from.index === 0 || payload.from.index === 1)))
            ? 10000
            : 0;
        const totalPower =
          (def?.power ?? 0) + fromSlot.mainCard.powerMod + personaBonus;
        const targetName = toSlot.mainCard
          ? cards[toSlot.mainCard.cardId]?.name ?? '目標單位'
          : to.zone === 'v'
          ? 'V 圓環'
          : `R#${to.index + 1}`;
        battle.declareAttack(
          payload.from,
          {
            fromX: fromPos.cx,
            fromY: fromPos.cy,
            toX: toPos.cx,
            toY: toPos.cy,
          },
          totalPower,
          `${to.side === 'opponent' ? '對手' : '我方'} ${targetName}`
        );
        setAttackSource(null);
        return;
      }
    }

    if (to.zone === 'deck') {
      if (payload.from.side === to.side && payload.from.zone === 'deck') return;
      setPendingDeckDrop({
        instanceId: payload.instanceId,
        from: payload.from,
        targetSide: to.side,
      });
      return;
    }

    // Drop onto a field V/R circle: if occupied -> show Swap / Overlay / Stack Under (/ Boost / Replace) popover!
    if (to.side !== 'shared' && (to.zone === 'v' || to.zone === 'r')) {
      const targetBoard = battle[to.side];
      const targetSlot =
        to.zone === 'v' ? targetBoard.vCircle : targetBoard.rCircles[to.index];
      if (targetSlot.mainCard) {
        const pos = getCircleCenter(to) ?? { cx: 960, cy: 484 };
        setMenuTarget(null);
        setPendingDeckDrop(null);
        setPendingCircleDrop({
          instanceId: payload.instanceId,
          from: payload.from,
          to:
            to.zone === 'v'
              ? { side: to.side, zone: 'v' }
              : { side: to.side, zone: 'r', index: to.index },
          x: Math.min(Math.max(pos.cx + 24, 30), 1920 - 270),
          y: Math.min(Math.max(pos.cy - 80, 50), 1080 - 270),
        });
        return;
      }
    }

    battle.moveCard(payload.instanceId, payload.from, to);
  };

  const openContextForCard = (
    e: React.MouseEvent,
    instance: CardInstance,
    from: ZoneRef
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const stageEl = (e.currentTarget as HTMLElement).closest(
      '[data-vg-stage="true"]'
    );
    if (stageEl) {
      const rect = stageEl.getBoundingClientRect();
      const scaleX = rect.width / 1920;
      const scaleY = rect.height / 1080;
      setMenuTarget({
        x: (e.clientX - rect.left) / scaleX,
        y: (e.clientY - rect.top) / scaleY,
        instance,
        from,
      });
    } else {
      setMenuTarget({ x: e.clientX, y: e.clientY, instance, from });
    }
  };

  // Exact Dear Days Symmetrical Zone Coordinates (maximized for 1920x1080, mirrored about MID_Y = 484)
  const pOrder = { x: 228, y: 512, w: H_BAY_W, h: H_BAY_H };
  const oOrder = mirrorRect(pOrder.x, pOrder.y, pOrder.w, pOrder.h);

  const pDmg = { x: 228, y: 622, w: H_BAY_W, h: 294 };
  const oDmg = mirrorRect(pDmg.x, pDmg.y, pDmg.w, pDmg.h);

  const pBind = { x: 112, y: 622, w: BAY_W, h: BAY_H };
  const oBind = mirrorRect(pBind.x, pBind.y, pBind.w, pBind.h);

  const pTrig = { x: 1500, y: 512, w: H_BAY_W, h: H_BAY_H };
  const oTrig = mirrorRect(pTrig.x, pTrig.y, pTrig.w, pTrig.h);

  const pEn = { x: 1658, y: 512, w: H_BAY_W, h: H_BAY_H };
  const oEn = mirrorRect(pEn.x, pEn.y, pEn.w, pEn.h);

  const pDeck = { x: 1542, y: 622, w: BAY_W, h: BAY_H };
  const oDeck = mirrorRect(pDeck.x, pDeck.y, pDeck.w, pDeck.h);

  const pRide = { x: 1658, y: 622, w: BAY_W, h: BAY_H };
  const oRide = mirrorRect(pRide.x, pRide.y, pRide.w, pRide.h);

  const pDrop = { x: 1542, y: 774, w: BAY_W, h: BAY_H };
  const oDrop = mirrorRect(pDrop.x, pDrop.y, pDrop.w, pDrop.h);

  const pToken = { x: 1658, y: 774, w: BAY_W, h: BAY_H };
  const oToken = mirrorRect(pToken.x, pToken.y, pToken.w, pToken.h);

  // Dynamic frameless hand positioning centered on x = 960
  const hand = battle.player.hand;
  const handStep = hand.length <= 6 ? 128 : Math.max(60, Math.floor(740 / hand.length));
  const handTotalSpan = hand.length > 0 ? (hand.length - 1) * handStep + HAND_W : 0;
  const handStartX = Math.round(960 - handTotalSpan / 2);

  const oppHandCount = battle.opponent.hand.length;
  const oppStep = oppHandCount <= 6 ? 128 : Math.max(60, Math.floor(740 / oppHandCount));
  const oppSpan = oppHandCount > 0 ? (oppHandCount - 1) * oppStep + HAND_W : 0;
  const oppStartX = Math.round(960 - oppSpan / 2);

  const renderUnitCircle = (side: Side, layout: CircleLayout) => {
    const board = battle[side];
    const slot =
      layout.zone === 'v'
        ? board.vCircle
        : board.rCircles[layout.rIndex!];
    const isMirror = side === 'opponent';
    const pos = isMirror ? mirrorCenter(layout.cx, layout.cy) : { cx: layout.cx, cy: layout.cy };
    const CircleComp = layout.zone === 'v' ? CircleV : CircleR;
    const zoneRef: ZoneRef =
      layout.zone === 'v'
        ? { side, zone: 'v', sub: 'main' }
        : { side, zone: 'r', index: layout.rIndex!, sub: 'main' };

    const isAttackSource =
      attackSource &&
      attackSource.from.side === side &&
      attackSource.from.zone === layout.zone &&
      (layout.zone === 'v' ||
        (attackSource.from.zone === 'r' &&
          attackSource.from.index === layout.rIndex));

    const canTarget = Boolean(
      attackSource &&
        attackSource.from.side !== side &&
        slot.mainCard &&
        !slot.mainCard.locked
    );

    return (
      <div
        key={`${side}-${layout.key}`}
        onDragOver={allowDrop}
        onDrop={(e) => handleDropTo(e, zoneRef)}
        onClick={(e) => {
          if (attackSource && attackSource.from.side !== side) {
            e.stopPropagation();
            const targetName = slot.mainCard
              ? cards[slot.mainCard.cardId]?.name ?? '目標單位'
              : layout.zone === 'v'
              ? 'V 圓環'
              : `R#${layout.rIndex! + 1}`;
            battle.declareAttack(
              attackSource.from,
              {
                fromX: attackSource.cx,
                fromY: attackSource.cy,
                toX: pos.cx,
                toY: pos.cy,
              },
              attackSource.power,
              `${side === 'opponent' ? '對手' : '我方'} ${targetName}`,
              attackSource.boosterRef
            );
            setAttackSource(null);
          }
        }}
        style={{
          left: pos.cx - layout.size / 2,
          top: pos.cy - layout.size / 2,
          width: layout.size,
          height: layout.size,
          zIndex: 10,
        }}
        className={`group absolute flex items-center justify-center rounded-full transition-all ${
          canTarget ? 'ring-2 ring-[#E6E9EF] cursor-crosshair' : ''
        }`}
      >
        <CircleComp size={layout.size} />

        {/* Empty Circle Marker Badge if markers placed without unit */}
        {!slot.mainCard && slot.markers.length > 0 && (
          <div className="absolute flex gap-[4px]">
            {slot.markers.map((m) => (
              <span
                key={m}
                className="px-[8px] py-[2px] rounded-[5px] bg-[#E6E9EF] border-2 border-white text-[12px] font-extrabold text-[#111214] shadow-md"
              >
                {m}
              </span>
            ))}
          </div>
        )}

        {slot.mainCard && (() => {
          const circleKey: 'v' | 0 | 1 | 2 | 3 | 4 =
            layout.zone === 'v' ? 'v' : (layout.rIndex as 0 | 1 | 2 | 3 | 4);
          const isAttacking =
            battle.activeAttack?.attackerSide === side &&
            battle.activeAttack.attackerCircle === circleKey;
          const personaBonus =
            board.personaRide &&
            (layout.zone === 'v' || layout.rIndex === 0 || layout.rIndex === 1)
              ? 10000
              : 0;
          const attackDisplayPower =
            isAttacking && slot.mainCard
              ? (cards[slot.mainCard.cardId]?.power ?? 0) +
                slot.mainCard.powerMod +
                personaBonus +
                (battle.activeAttack?.boostPower ?? 0)
              : null;
          return (
            <div className="absolute inset-0 flex items-center justify-center">
              <BoardCard
                instance={slot.mainCard}
                def={cards[slot.mainCard.cardId]}
                zoneRef={zoneRef}
                width={UNIT_W}
                height={UNIT_H}
                stackCount={slot.stackUnder.length}
                armsLeft={layout.zone === 'v' ? slot.armsLeft : null}
                armsRight={layout.zone === 'v' ? slot.armsRight : null}
                markers={slot.markers}
                personaActive={layout.zone === 'v' && board.personaRide}
                divineUsed={layout.zone === 'v' && board.divineSkillUsed}
                attackPower={attackDisplayPower}
                isAttacking={isAttacking}
                isAttackSource={Boolean(isAttackSource)}
                isAttackTarget={canTarget}
                onHover={(cid) => battle.setInspectCard(cid)}
                onHoverZoom={handleHoverZoom}
                onClickStack={() => setModal({ kind: 'pile', ref: zoneRef })}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  setMenuTarget(null);
                  battle.toggleRest(side, circleKey);
                }}
                onStand={() => battle.toggleRest(side, circleKey)}
                onClick={(e) => {
                  if (attackSource && attackSource.from.side !== side) return;
                  e.stopPropagation();
                  openContextForCard(e, slot.mainCard!, zoneRef);
                }}
                onContextMenu={(e) => openContextForCard(e, slot.mainCard!, zoneRef)}
              />
              {!attackSource &&
                !slot.mainCard.rested &&
                !slot.mainCard.locked && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      const def = cards[slot.mainCard!.cardId];
                      const pwr =
                        (def?.power ?? 0) + slot.mainCard!.powerMod + personaBonus;
                      setAttackSource({
                        from: zoneRef,
                        cx: pos.cx,
                        cy: pos.cy,
                        power: pwr,
                      });
                    }}
                    title="宣告攻擊（或直接拖拉至敵方單位）"
                    className="opacity-0 group-hover:opacity-100 absolute -top-[8px] -left-[6px] w-[28px] h-[28px] rounded-full bg-[#D4D8DF] border-2 border-white text-[#111214] flex items-center justify-center shadow-lg transition-opacity cursor-pointer z-20"
                  >
                    <Swords className="w-[14px] h-[14px]" />
                  </button>
                )}
            </div>
          );
        })()}
      </div>
    );
  };

  const getZoneCoords = (
    ref: ZoneRef
  ): { x: number; y: number; w: number; h: number } => {
    if (ref.side === 'shared') {
      return { x: 960 - 66, y: 484 - 47, w: 132, h: 94 };
    }
    const isOpp = ref.side === 'opponent';
    if (ref.zone === 'v' || ref.zone === 'r') {
      const c = getCircleCenter(ref);
      if (c) return { x: c.cx - UNIT_W / 2, y: c.cy - UNIT_H / 2, w: UNIT_W, h: UNIT_H };
    }
    const pick = (pBox: { x: number; y: number; w: number; h: number }) =>
      isOpp ? mirrorRect(pBox.x, pBox.y, pBox.w, pBox.h) : pBox;

    switch (ref.zone) {
      case 'order':
        return pick(pOrder);
      case 'damage':
        return pick({ x: pDmg.x + 6, y: pDmg.y + 6, w: 136, h: 96 });
      case 'bind':
        return pick(pBind);
      case 'trigger':
        return pick(pTrig);
      case 'deck':
        return pick(pDeck);
      case 'rideDeck':
        return pick(pRide);
      case 'drop':
        return pick(pDrop);
      case 'hand':
        return isOpp
          ? { x: 902, y: 0, w: HAND_W, h: HAND_H }
          : { x: 902, y: 908, w: HAND_W, h: HAND_H };
      default:
        return { x: 902, y: 416, w: CARD_W, h: CARD_H };
    }
  };

  const renderDamageCards = (side: Side, box: { x: number; y: number; w: number; h: number }, flipped: boolean) => {
    const dmg = battle[side].damageZone;
    const isHiddenOpp = battle.mode === 'multiplayer' && side === 'opponent';
    return (
      <div
        onDragOver={allowDrop}
        onDrop={(e) => handleDropTo(e, { side, zone: 'damage' })}
      >
        <DamageBay
          x={box.x}
          y={box.y}
          width={box.w}
          height={box.h}
          countText={`${dmg.length}/6`}
          flipped={flipped}
          onClick={() => setModal({ kind: 'pile', ref: { side, zone: 'damage' } })}
        />
        {dmg.slice(0, 7).map((c, idx) => {
          const def = cards[c.cardId];
          const cardW = box.w - 12; // 136px horizontal span matching DamageBay inner well
          const cardH = 96; // Exact 96px matching main well
          const step = dmg.length > 6 ? 31 : 37; // 33px groove + 4px gap = 37px pitch
          const cardTop = flipped
            ? box.y + box.h - 6 - cardH - idx * step
            : box.y + 6 + idx * step;
          const isHovered = hoveredDmgId === c.instanceId;

          return (
            <div
              key={c.instanceId}
              draggable
              onDragStart={(e) => {
                e.stopPropagation();
                startCardDrag(
                  e,
                  { instanceId: c.instanceId, from: { side, zone: 'damage' } },
                  () => handleHoverZoom(null)
                );
              }}
              onDragEnd={clearActiveDragPayload}
              onClick={(e) => {
                e.stopPropagation();
                battle.toggleFaceDown(side, 'damage', c.instanceId);
              }}
              onContextMenu={(e) =>
                openContextForCard(e, c, { side, zone: 'damage' })
              }
              onMouseEnter={(e) => {
                setHoveredDmgId(c.instanceId);
                if (!c.faceDown || !isHiddenOpp) {
                  battle.setInspectCard(c.cardId);
                }
                if (!c.faceDown && def) {
                  handleHoverZoom(def, e.currentTarget.getBoundingClientRect());
                }
              }}
              onMouseLeave={() => {
                setHoveredDmgId(null);
                handleHoverZoom(null);
              }}
              style={{
                left: box.x + 6,
                top: cardTop,
                width: cardW,
                height: cardH,
                zIndex: isHovered ? 32 : 10 + idx,
                background: c.faceDown
                  ? 'linear-gradient(155deg, #22252D 0%, #121418 100%)'
                  : 'linear-gradient(155deg, #323640 0%, #191B20 100%)',
              }}
              title="左鍵翻面 (CB/CC) · 拖拉移出 · 右鍵選單"
              className={`absolute rounded-[4px] overflow-hidden cursor-grab active:cursor-grabbing transition-transform ${
                isHovered
                  ? 'border-2 border-white -translate-y-[2px] shadow-[0_8px_18px_rgba(0,0,0,0.85)]'
                  : c.faceDown
                  ? 'border border-[#525866] shadow-[0_3px_8px_rgba(0,0,0,0.65)]'
                  : 'border border-[#8B929E] shadow-[0_3px_8px_rgba(0,0,0,0.65)]'
              }`}
            >
              {c.faceDown ? (
                <div className="w-full h-full flex items-center justify-between px-[12px] pointer-events-none">
                  <span className="font-display text-[11px] font-bold text-[#6E7480] tracking-[0.08em]">
                    VANGUARD
                  </span>
                  <span className="px-[6px] py-[2px] rounded bg-[#14161A] border border-[#454B57] font-display text-[10px] font-bold text-[#9AA1AE]">
                    CB
                  </span>
                </div>
              ) : def?.imageUrl ? (
                <img
                  src={def.imageUrl}
                  alt={def.name}
                  draggable={false}
                  style={{
                    width: cardH,
                    height: cardW,
                    transform: 'translate(-50%, -50%) rotate(90deg)',
                  }}
                  className="absolute left-1/2 top-1/2 max-w-none object-cover pointer-events-none select-none"
                />
              ) : (
                <div className="relative w-full h-full p-[7px] flex flex-col justify-between pointer-events-none">
                  <div className="relative flex items-center justify-between">
                    <span className="font-display text-[10px] font-extrabold text-[#E6E9EF]">
                      G{def?.grade ?? 0}
                    </span>
                    <span className="font-display text-[10px] font-bold text-[#D4D8DF]">
                      {def?.power ?? 0}
                    </span>
                  </div>
                  <div className="relative text-[10px] font-bold text-white truncate">
                    {def?.name ?? c.cardId}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderTriggerBox = (side: Side, box: { x: number; y: number; w: number; h: number }) => {
    const trig = battle[side].triggerZone;
    const topCard = trig[trig.length - 1];
    const def = topCard ? cards[topCard.cardId] : undefined;
    const isFlashing = battle.triggerFlash?.side === side;
    const cardW = box.w - 12; // 136 sideways inside 148x102 bay
    const cardH = box.h - 8; // 94
    const cardX = box.x + 6;
    const cardY = box.y + 4;
    const barLeft = side === 'player' ? box.x - 72 : box.x + box.w + 8;

    return (
      <div
        onDragOver={allowDrop}
        onDrop={(e) => handleDropTo(e, { side, zone: 'trigger' })}
      >
        <ZoneBay
          x={box.x}
          y={box.y}
          width={box.w}
          height={box.h}
          label={topCard ? '' : 'TRIGGER\nCHECK ZONE'}
          active={side === 'player' || Boolean(topCard)}
          onClick={() => battle.triggerCheck(side, 'drive')}
        />
        {isFlashing && (
          <motion.div
            initial={{ opacity: 0.9, scale: 0.9 }}
            animate={{ opacity: 0, scale: 1.18 }}
            transition={{ duration: 0.85 }}
            style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
            className="absolute rounded-[6px] border-2 border-white pointer-events-none"
          />
        )}
        {topCard && (
          <>
            <div style={{ left: cardX, top: cardY, zIndex: 35 }} className="absolute">
              <BoardCard
                instance={topCard}
                def={def}
                zoneRef={{ side, zone: 'trigger' }}
                width={cardW}
                height={cardH}
                horizontal
                stackCount={Math.max(0, trig.length - 1)}
                onHover={(cid) => battle.setInspectCard(cid)}
                onHoverZoom={handleHoverZoom}
                onClick={(e) => {
                  e.stopPropagation();
                  openContextForCard(e, topCard, { side, zone: 'trigger' });
                }}
                onContextMenu={(e) =>
                  openContextForCard(e, topCard, { side, zone: 'trigger' })
                }
              />
            </div>
            <div
              style={{
                left: barLeft,
                top: box.y + 4,
                width: 64,
                zIndex: 36,
              }}
              className="absolute flex flex-col gap-[5px] p-[4px] rounded-[6px] bg-[#14161A]/95 border border-[#6E7480] shadow-xl"
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleHoverZoom(null);
                  battle.resolveTrigger(side, 'hand');
                }}
                className="w-full py-[5px] rounded bg-[#E6E9EF] text-[#111214] text-[11px] font-extrabold cursor-pointer hover:bg-white"
              >
                入手牌
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleHoverZoom(null);
                  battle.resolveTrigger(side, 'damage');
                }}
                className="w-full py-[5px] rounded bg-[#1E2025] border border-[#7A818E] text-[#E6E9EF] text-[11px] font-extrabold cursor-pointer hover:border-white"
              >
                入傷害
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleHoverZoom(null);
                  battle.resolveTrigger(side, 'drop');
                }}
                className="w-full py-[5px] rounded bg-[#1E2025] border border-[#525866] text-[#B8BFC9] text-[11px] font-bold cursor-pointer hover:border-white"
              >
                棄
              </button>
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <div
      data-vg-stage="true"
      onClick={() => {
        setMenuTarget(null);
        setAttackSource(null);
        setPendingDeckDrop(null);
        setPendingCircleDrop(null);
      }}
      className="relative w-[1920px] h-[1080px] overflow-hidden select-none"
      style={{
        background:
          'radial-gradient(ellipse at 50% 45%, #1C1E22 0%, #15171A 60%, #0E0F12 100%)',
      }}
    >
      {/* Symmetrical Monochrome Axis & Hairline Circuit Traces */}
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        fill="none"
        className="absolute inset-0 pointer-events-none"
      >
        <g opacity="0.16" stroke="#5A606D" strokeWidth="1">
          <line x1="0" y1="484" x2="896" y2="484" strokeDasharray="6 4" />
          <line x1="1024" y1="484" x2="1920" y2="484" strokeDasharray="6 4" />
        </g>
        <g opacity="0.45" stroke="#4D535F" strokeWidth="1.5">
          <path d="M960 416 L960 432" />
          <path d="M960 536 L960 552" />
          <path d="M719 634 L876 634" />
          <path d="M1044 634 L1201 634" />
          <path d="M640 713 L640 729" />
          <path d="M960 718 L960 729" />
          <path d="M1280 713 L1280 729" />
          <path d="M561 634 L430 634 L390 563 L376 563" />
          <path d="M430 634 L390 710 L376 710" />
          <path d="M1359 634 L1450 634 L1480 563 L1500 563" />
          <path d="M1450 634 L1480 694 L1542 694" />
          <path d="M1201 334 L1044 334" />
          <path d="M876 334 L719 334" />
          <path d="M1280 255 L1280 239" />
          <path d="M960 250 L960 239" />
          <path d="M640 255 L640 239" />
          <path d="M1359 334 L1490 334 L1530 405 L1544 405" />
          <path d="M1490 334 L1530 258 L1544 258" />
          <path d="M561 334 L470 334 L440 405 L420 405" />
          <path d="M470 334 L440 274 L378 274" />
        </g>
        <g fill="#6E7480" opacity="0.5">
          <circle cx="561" cy="634" r="3" />
          <circle cx="1359" cy="634" r="3" />
          <circle cx="1359" cy="334" r="3" />
          <circle cx="561" cy="334" r="3" />
        </g>
      </svg>

      {/* Center Guardian Circle — sideways flat side-by-side non-overlapping card spread */}
      <div
        onDragOver={allowDrop}
        onDrop={(e) => handleDropTo(e, { side: 'shared', zone: 'g' })}
        onClick={(e) => {
          e.stopPropagation();
          setModal({ kind: 'pile', ref: { side: 'shared', zone: 'g' } });
        }}
        style={{ left: 690, top: 432, width: 540, height: 104 }}
        className="absolute flex items-center justify-center cursor-pointer z-20"
        title="點擊檢視 / 清空 G 區（可拖拉防禦卡至此，卡牌打橫並排攤開）"
      >
        <CircleG size={100} />
        {battle.guardianZone.length > 0 &&
          (() => {
            const gCards = battle.guardianZone;
            const gW = 132;
            const gH = 94;
            const gStep =
              gCards.length <= 3
                ? 142
                : Math.max(76, Math.floor((520 - gW) / (gCards.length - 1)));
            const totalW = (gCards.length - 1) * gStep + gW;
            const startX = Math.round((540 - totalW) / 2);
            return gCards.map((gc, idx) => (
              <div
                key={gc.instanceId}
                style={{ left: startX + idx * gStep, top: 5, zIndex: 22 + idx }}
                className="absolute"
              >
                <BoardCard
                  instance={gc}
                  def={cards[gc.cardId]}
                  zoneRef={{ side: 'shared', zone: 'g' }}
                  width={gW}
                  height={gH}
                  horizontal
                  onHover={(cid) => battle.setInspectCard(cid)}
                  onHoverZoom={handleHoverZoom}
                  onClick={(e) => {
                    e.stopPropagation();
                    openContextForCard(e, gc, { side: 'shared', zone: 'g' });
                  }}
                  onContextMenu={(e) =>
                    openContextForCard(e, gc, { side: 'shared', zone: 'g' })
                  }
                />
              </div>
            ));
          })()}
      </div>

      {/* End Attack Button beside Central Guardian Zone */}
      {(battle.activeAttack || battle.guardianZone.length > 0) && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleHoverZoom(null);
            battle.endAttack();
          }}
          style={{ left: 1246, top: 462, zIndex: 45 }}
          className="absolute flex items-center gap-[7px] px-[16px] py-[10px] rounded-[7px] bg-[#E6E9EF] hover:bg-white border-2 border-white text-[#111214] font-display text-[14px] font-black tracking-wide shadow-[0_8px_24px_rgba(0,0,0,0.85)] cursor-pointer transition-transform active:scale-95"
          title="清除目前攻擊顯示力量並將中央防禦區卡牌移至雙方棄牌區"
        >
          <Swords className="w-[16px] h-[16px]" />
          結束攻擊
        </button>
      )}

      {/* 6 Unit Circles per Side */}
      {PLAYER_CIRCLES.map((c) => (
        <React.Fragment key={c.key}>
          {renderUnitCircle('player', c)}
          {renderUnitCircle('opponent', c)}
        </React.Fragment>
      ))}

      {/* ORDER ZONE (Player & Opponent) — Draggable Top Card + Hover Zoom */}
      {(
        [
          { side: 'player' as Side, box: pOrder, list: battle.player.orderZone, active: true },
          { side: 'opponent' as Side, box: oOrder, list: battle.opponent.orderZone, active: false },
        ]
      ).map(({ side, box, list, active }) => {
        const top = list[list.length - 1];
        const def = top ? cards[top.cardId] : undefined;
        return (
          <div
            key={`order-${side}`}
            onDragOver={allowDrop}
            onDrop={(e) => handleDropTo(e, { side, zone: 'order' })}
          >
            <ZoneBay
              x={box.x}
              y={box.y}
              width={box.w}
              height={box.h}
              label={'ORDER\nZONE'}
              subLabel={list.length === 0 ? '監獄 / 設置 / 計量' : undefined}
              count={list.length}
              cardVisual={
                top
                  ? { mode: 'face', card: def, stackDepth: list.length }
                  : null
              }
              active={active}
              onClick={() => setModal({ kind: 'pile', ref: { side, zone: 'order' } })}
            />
            {top && (
              <div
                draggable
                onDragStart={(e) => {
                  e.stopPropagation();
                  startCardDrag(
                    e,
                    { instanceId: top.instanceId, from: { side, zone: 'order' } },
                    () => handleHoverZoom(null)
                  );
                }}
                onDragEnd={clearActiveDragPayload}
                onMouseEnter={(e) => {
                  battle.setInspectCard(top.cardId);
                  if (def) handleHoverZoom(def, e.currentTarget.getBoundingClientRect());
                }}
                onMouseLeave={() => handleHoverZoom(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  setModal({ kind: 'pile', ref: { side, zone: 'order' } });
                }}
                onContextMenu={(e) => openContextForCard(e, top, { side, zone: 'order' })}
                style={{ left: box.x, top: box.y, width: box.w, height: box.h, zIndex: 12 }}
                title="點擊檢視指令區 · 拖拉移出頂部卡牌 · 右鍵選單"
                className="absolute cursor-grab active:cursor-grabbing"
              />
            )}
          </div>
        );
      })}

      {/* DAMAGE ZONE (Player & Opponent) */}
      {renderDamageCards('player', pDmg, false)}
      {renderDamageCards('opponent', oDmg, true)}

      {/* BIND ZONE (Player & Opponent) — Draggable Top Card + Hover Zoom */}
      {(
        [
          { side: 'player' as Side, box: pBind, list: battle.player.bindZone },
          { side: 'opponent' as Side, box: oBind, list: battle.opponent.bindZone },
        ]
      ).map(({ side, box, list }) => {
        const top = list[list.length - 1];
        const isHidden = Boolean(
          top && top.faceDown && side === 'opponent' && battle.mode === 'multiplayer'
        );
        const def = top && !isHidden ? cards[top.cardId] : undefined;
        return (
          <div
            key={`bind-${side}`}
            onDragOver={allowDrop}
            onDrop={(e) => handleDropTo(e, { side, zone: 'bind' })}
          >
            <ZoneBay
              x={box.x}
              y={box.y}
              width={box.w}
              height={box.h}
              label="BIND"
              subLabel={`表${list.filter((c) => !c.faceDown).length} / 裏${
                list.filter((c) => c.faceDown).length
              }`}
              count={list.length}
              cardVisual={
                top
                  ? {
                      mode: top.faceDown ? 'back' : 'face',
                      card: top.faceDown ? undefined : cards[top.cardId],
                      stackDepth: list.length,
                    }
                  : null
              }
              onClick={() => setModal({ kind: 'pile', ref: { side, zone: 'bind' } })}
            />
            {top && (
              <div
                draggable={!isHidden}
                onDragStart={(e) => {
                  if (isHidden) {
                    e.preventDefault();
                    return;
                  }
                  e.stopPropagation();
                  startCardDrag(
                    e,
                    { instanceId: top.instanceId, from: { side, zone: 'bind' } },
                    () => handleHoverZoom(null)
                  );
                }}
                onDragEnd={clearActiveDragPayload}
                onMouseEnter={(e) => {
                  if (!isHidden) {
                    battle.setInspectCard(top.cardId);
                    if (def) handleHoverZoom(def, e.currentTarget.getBoundingClientRect());
                  }
                }}
                onMouseLeave={() => handleHoverZoom(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  setModal({ kind: 'pile', ref: { side, zone: 'bind' } });
                }}
                onContextMenu={(e) => openContextForCard(e, top, { side, zone: 'bind' })}
                style={{ left: box.x, top: box.y, width: box.w, height: box.h, zIndex: 12 }}
                title={
                  isHidden
                    ? '點擊檢視 BIND 區'
                    : '點擊檢視 BIND 區 · 拖拉移出頂部卡牌 · 右鍵選單'
                }
                className={`absolute ${
                  isHidden ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
                }`}
              />
            )}
          </div>
        );
      })}

      {/* TRIGGER CHECK ZONE */}
      {renderTriggerBox('player', pTrig)}
      {renderTriggerBox('opponent', oTrig)}

      {/* ENERGY GENERATOR */}
      <EnergyBay
        x={pEn.x}
        y={pEn.y}
        width={pEn.w}
        height={pEn.h}
        energy={battle.player.energy}
        onStep={(delta) => battle.adjustEnergy('player', delta)}
      />
      <EnergyBay
        x={oEn.x}
        y={oEn.y}
        width={oEn.w}
        height={oEn.h}
        energy={battle.opponent.energy}
        flipped
        onStep={(delta) => battle.adjustEnergy('opponent', delta)}
      />

      {/* DECK */}
      <div
        onDragOver={allowDrop}
        onDrop={(e) => handleDropTo(e, { side: 'player', zone: 'deck' })}
      >
        <ZoneBay
          x={pDeck.x}
          y={pDeck.y}
          width={pDeck.w}
          height={pDeck.h}
          label="DECK"
          subLabel={battle.player.deck.length === 0 ? '空' : undefined}
          count={battle.player.deck.length}
          cardVisual={{ mode: 'back', stackDepth: battle.player.deck.length }}
          active
          draggable={battle.player.deck.length > 0}
          onDragStart={(e) => {
            const top = battle.player.deck[0];
            if (!top) return;
            startCardDrag(
              e,
              { instanceId: top.instanceId, from: { side: 'player', zone: 'deck' } },
              () => handleHoverZoom(null)
            );
          }}
          onDragEnd={clearActiveDragPayload}
          onClick={() => setModal({ kind: 'deck', side: 'player' })}
        />
      </div>
      <div
        onDragOver={allowDrop}
        onDrop={(e) => handleDropTo(e, { side: 'opponent', zone: 'deck' })}
      >
        <ZoneBay
          x={oDeck.x}
          y={oDeck.y}
          width={oDeck.w}
          height={oDeck.h}
          label="DECK"
          subLabel={battle.opponent.deck.length === 0 ? '空' : undefined}
          count={battle.opponent.deck.length}
          cardVisual={{ mode: 'back', stackDepth: battle.opponent.deck.length }}
          draggable={battle.mode === 'solo' && battle.opponent.deck.length > 0}
          onDragStart={(e) => {
            const top = battle.opponent.deck[0];
            if (!top) return;
            startCardDrag(
              e,
              { instanceId: top.instanceId, from: { side: 'opponent', zone: 'deck' } },
              () => handleHoverZoom(null)
            );
          }}
          onDragEnd={clearActiveDragPayload}
          onClick={() => setModal({ kind: 'deck', side: 'opponent' })}
        />
      </div>

      {/* RIDE DECK */}
      <div
        onDragOver={allowDrop}
        onDrop={(e) => handleDropTo(e, { side: 'player', zone: 'rideDeck' })}
      >
        <ZoneBay
          x={pRide.x}
          y={pRide.y}
          width={pRide.w}
          height={pRide.h}
          label={'RIDE\nDECK'}
          count={battle.player.rideDeck.length}
          cardVisual={{
            mode: 'back',
            stackDepth: battle.player.rideDeck.length,
          }}
          onClick={() =>
            setModal({ kind: 'pile', ref: { side: 'player', zone: 'rideDeck' } })
          }
        />
      </div>
      <div
        onDragOver={allowDrop}
        onDrop={(e) => handleDropTo(e, { side: 'opponent', zone: 'rideDeck' })}
      >
        <ZoneBay
          x={oRide.x}
          y={oRide.y}
          width={oRide.w}
          height={oRide.h}
          label={'RIDE\nDECK'}
          count={battle.opponent.rideDeck.length}
          cardVisual={{
            mode: 'back',
            stackDepth: battle.opponent.rideDeck.length,
          }}
          onClick={() =>
            setModal({
              kind: 'pile',
              ref: { side: 'opponent', zone: 'rideDeck' },
            })
          }
        />
      </div>

      {/* DROP */}
      <div
        onDragOver={allowDrop}
        onDrop={(e) => handleDropTo(e, { side: 'player', zone: 'drop' })}
      >
        <ZoneBay
          x={pDrop.x}
          y={pDrop.y}
          width={pDrop.w}
          height={pDrop.h}
          label="DROP"
          count={battle.player.dropZone.length}
          cardVisual={
            battle.player.dropZone.length > 0
              ? {
                  mode: 'face',
                  card: cards[
                    battle.player.dropZone[battle.player.dropZone.length - 1]
                      .cardId
                  ],
                  stackDepth: battle.player.dropZone.length,
                }
              : null
          }
          draggable={battle.player.dropZone.length > 0}
          onDragStart={(e) => {
            const top =
              battle.player.dropZone[battle.player.dropZone.length - 1];
            if (!top) return;
            startCardDrag(
              e,
              { instanceId: top.instanceId, from: { side: 'player', zone: 'drop' } },
              () => handleHoverZoom(null)
            );
          }}
          onDragEnd={clearActiveDragPayload}
          onMouseEnter={(e) => {
            const top =
              battle.player.dropZone[battle.player.dropZone.length - 1];
            const def = top ? cards[top.cardId] : undefined;
            if (def) {
              battle.setInspectCard(def.id);
              handleHoverZoom(def, e.currentTarget.getBoundingClientRect());
            }
          }}
          onMouseLeave={() => handleHoverZoom(null)}
          onClick={() =>
            setModal({ kind: 'pile', ref: { side: 'player', zone: 'drop' } })
          }
        />
      </div>
      <div
        onDragOver={allowDrop}
        onDrop={(e) => handleDropTo(e, { side: 'opponent', zone: 'drop' })}
      >
        <ZoneBay
          x={oDrop.x}
          y={oDrop.y}
          width={oDrop.w}
          height={oDrop.h}
          label="DROP"
          count={battle.opponent.dropZone.length}
          cardVisual={
            battle.opponent.dropZone.length > 0
              ? {
                  mode: 'face',
                  card: cards[
                    battle.opponent.dropZone[
                      battle.opponent.dropZone.length - 1
                    ].cardId
                  ],
                  stackDepth: battle.opponent.dropZone.length,
                }
              : null
          }
          draggable={battle.opponent.dropZone.length > 0}
          onDragStart={(e) => {
            const top =
              battle.opponent.dropZone[battle.opponent.dropZone.length - 1];
            if (!top) return;
            startCardDrag(
              e,
              { instanceId: top.instanceId, from: { side: 'opponent', zone: 'drop' } },
              () => handleHoverZoom(null)
            );
          }}
          onDragEnd={clearActiveDragPayload}
          onMouseEnter={(e) => {
            const top =
              battle.opponent.dropZone[battle.opponent.dropZone.length - 1];
            const def = top ? cards[top.cardId] : undefined;
            if (def) {
              battle.setInspectCard(def.id);
              handleHoverZoom(def, e.currentTarget.getBoundingClientRect());
            }
          }}
          onMouseLeave={() => handleHoverZoom(null)}
          onClick={() =>
            setModal({ kind: 'pile', ref: { side: 'opponent', zone: 'drop' } })
          }
        />
      </div>

      {/* TOKEN & MARKER DRAWER */}
      <ZoneBay
        x={pToken.x}
        y={pToken.y}
        width={pToken.w}
        height={pToken.h}
        label="TOKEN"
        subLabel="標記 / 生成"
        onClick={() => setModal({ kind: 'token', side: 'player' })}
      />
      <ZoneBay
        x={oToken.x}
        y={oToken.y}
        width={oToken.w}
        height={oToken.h}
        label="TOKEN"
        subLabel="標記 / 生成"
        onClick={() => setModal({ kind: 'token', side: 'opponent' })}
      />

      {/* Point-to-Point Card Flight Animation Overlay */}
      <AnimatePresence>
        {battle.lastMove && (() => {
          const fromBox = getZoneCoords(battle.lastMove.from);
          const toBox = getZoneCoords(battle.lastMove.to);
          const def = cards[battle.lastMove.cardId];
          const isBack = Boolean(battle.lastMove.faceDown);
          return (
            <motion.div
              key={battle.lastMove.id}
              initial={{
                x: fromBox.x + fromBox.w / 2 - UNIT_W / 2,
                y: fromBox.y + fromBox.h / 2 - UNIT_H / 2,
                scale: 0.9,
                opacity: 0.95,
              }}
              animate={{
                x: toBox.x + toBox.w / 2 - UNIT_W / 2,
                y: toBox.y + toBox.h / 2 - UNIT_H / 2,
                scale: [0.95, 1.1, 1],
                opacity: [0.95, 1, 0.85],
              }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              style={{
                width: UNIT_W,
                height: UNIT_H,
                background: isBack
                  ? 'linear-gradient(155deg, #252830 0%, #121418 100%)'
                  : 'linear-gradient(155deg, #323640 0%, #191B20 100%)',
              }}
              className="absolute top-0 left-0 z-50 rounded-[6px] border-2 border-[#E6E9EF] shadow-[0_18px_36px_rgba(0,0,0,0.85)] overflow-hidden pointer-events-none p-[7px] flex flex-col justify-between"
            >
              {isBack ? (
                <div className="w-full h-full rounded-[3px] border border-[#454B57] flex items-center justify-center font-display text-[9px] font-bold text-[#6E7480]">
                  VANGUARD
                </div>
              ) : def?.imageUrl ? (
                <img
                  src={def.imageUrl}
                  alt={def.name}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <>
                  <span className="relative font-display text-[11px] font-extrabold text-white">
                    G{def?.grade ?? 0}
                  </span>
                  <span className="relative text-[10px] font-bold text-white truncate">
                    {def?.name}
                  </span>
                </>
              )}
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* Animated Attack Targeting Laser Beam */}
      <AnimatePresence>
        {battle.attackBeam && (
          <motion.svg
            key={battle.attackBeam.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            width={1920}
            height={1080}
            viewBox="0 0 1920 1080"
            className="absolute inset-0 pointer-events-none z-40"
          >
            <motion.line
              x1={battle.attackBeam.fromX}
              y1={battle.attackBeam.fromY}
              x2={battle.attackBeam.toX}
              y2={battle.attackBeam.toY}
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeDasharray="12 6"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.25 }}
            />
            <circle
              cx={battle.attackBeam.toX}
              cy={battle.attackBeam.toY}
              r="22"
              stroke="#E6E9EF"
              strokeWidth="3"
              fill="rgba(255,255,255,0.14)"
            />
            <g
              transform={`translate(${
                (battle.attackBeam.fromX + battle.attackBeam.toX) / 2 - 46
              }, ${(battle.attackBeam.fromY + battle.attackBeam.toY) / 2 - 14})`}
            >
              <rect
                width="92"
                height="28"
                rx="4"
                fill="#111214"
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
              <text
                x="46"
                y="18"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="12"
                fontWeight="800"
                fontFamily="Orbitron, sans-serif"
              >
                {battle.attackBeam.power}
              </text>
            </g>
          </motion.svg>
        )}
      </AnimatePresence>

      {/* Attack Mode Banner */}
      {attackSource && (
        <div className="absolute left-1/2 -translate-x-1/2 top-[12px] z-40 px-[16px] py-[6px] rounded-[6px] bg-[#D4D8DF] text-[#111214] text-[12px] font-bold flex items-center gap-[8px] shadow-lg">
          <Swords className="w-[14px] h-[14px]" />
          請點擊敵方圓環單位作為攻擊目標（ESC 取消）
        </div>
      )}

      {/* Top-Left Minimal Turn / Phase Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute left-[16px] top-[6px] z-30 flex items-center gap-[8px] px-[12px] py-[5px] rounded-[7px] bg-[#1A1C21]/95 border border-[#6E7480]/55 shadow-[0_6px_16px_rgba(0,0,0,0.6)]"
      >
        <button
          onClick={() => {
            if (battle.mode === 'multiplayer' && battle.roomCode) {
              const code = battle.roomCode;
              battle.leaveMultiplayer();
              leaveOnlineRoom(code).catch(() => {});
            }
            setView('lobby');
          }}
          className="flex items-center gap-[5px] px-[10px] py-[4px] rounded-[5px] bg-[#14161A] border border-[#3E434D] text-[13px] font-bold text-[#9AA1AE] hover:text-white hover:border-[#8B929E] cursor-pointer"
        >
          <ArrowLeft className="w-[14px] h-[14px]" />
          {battle.mode === 'multiplayer' ? '離開房間' : '大廳'}
        </button>

        {battle.mode === 'multiplayer' && battle.roomCode && (
          <span className="px-[8px] py-[4px] rounded-[5px] bg-[#24272D] border border-[#8B929E] font-display text-[12px] font-bold text-white">
            {battle.roomCode}
          </span>
        )}

        <span className="font-display text-[14px] font-extrabold text-[#E6E9EF] px-[5px]">
          TURN {battle.turn}
        </span>

        <div className="flex items-center gap-[5px]">
          {PHASES.map((p) => {
            const active = p === battle.phase;
            return (
              <button
                key={p}
                onClick={() => {
                  battle.setPhase(p);
                  if (p === 'STAND') battle.standAll('player');
                  if (p === 'END') battle.clearTurnMods('player');
                }}
                className={`px-[9px] py-[4px] rounded-[5px] font-display text-[12px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#D4D8DF] text-[#111214] border border-white'
                    : 'bg-[#14161A] text-[#8B929E] border border-[#3E434D] hover:border-[#7A818E]'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>

        <button
          onClick={() => battle.nextPhase()}
          className="px-[9px] py-[4px] rounded-[5px] bg-[#24272D] border border-[#6E7480] font-display text-[12px] font-bold text-white hover:border-white cursor-pointer"
          title="下一階段"
        >
          NEXT →
        </button>
      </div>

      {/* Top-Right Minimal Tool Bar (framed clear of opponent hand) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute right-[16px] top-[6px] z-30 flex items-center gap-[8px] px-[10px] py-[5px] rounded-[7px] bg-[#1A1C21]/95 border border-[#6E7480]/55 shadow-[0_6px_16px_rgba(0,0,0,0.6)]"
      >
        <button
          onClick={() => battle.toggleInspector()}
          className={`flex items-center gap-[4px] px-[9px] py-[4px] rounded-[5px] border text-[13px] font-bold cursor-pointer ${
            battle.inspectorOpen
              ? 'bg-[#D4D8DF] text-[#111214] border-white'
              : 'bg-[#1E2025] border-[#525866] text-[#B8BFC9]'
          }`}
          title="卡牌詳情 (快捷鍵 C)"
        >
          <Eye className="w-[13px] h-[13px]" />
          詳情
        </button>

        <button
          onClick={() => battle.toggleMute()}
          className="p-[5px] rounded-[5px] bg-[#1E2025] border border-[#525866] text-[#B8BFC9] hover:border-white cursor-pointer"
          title={battle.sfxMuted ? '開啟音效' : '靜音'}
        >
          {battle.sfxMuted ? (
            <VolumeX className="w-[14px] h-[14px]" />
          ) : (
            <Volume2 className="w-[14px] h-[14px]" />
          )}
        </button>

        <button
          onClick={() => battle.undo()}
          disabled={battle.history.length === 0}
          className="flex items-center gap-[4px] px-[9px] py-[4px] rounded-[5px] bg-[#1E2025] border border-[#525866] text-[13px] font-bold text-[#B8BFC9] hover:border-white disabled:opacity-40 cursor-pointer"
          title="復原上一步 (Ctrl+Z)"
        >
          <RotateCcw className="w-[13px] h-[13px]" />
          復原
        </button>

        <button
          onClick={() => setShowLogs((v) => !v)}
          className={`flex items-center gap-[4px] px-[9px] py-[4px] rounded-[5px] border text-[13px] font-bold cursor-pointer ${
            showLogs
              ? 'bg-[#D4D8DF] text-[#111214] border-white'
              : 'bg-[#1E2025] border-[#525866] text-[#B8BFC9]'
          }`}
        >
          <List className="w-[13px] h-[13px]" />
          紀錄
        </button>

        {battle.mode === 'multiplayer' && battle.roomCode ? (
          <button
            onClick={() => rollRoomDice(battle.roomCode!)}
            className="flex items-center gap-[4px] px-[9px] py-[4px] rounded-[5px] bg-[#1E2025] border border-[#525866] text-[13px] font-bold text-[#B8BFC9] hover:border-white cursor-pointer"
            title="雙方擲骰比大小"
          >
            <Dices className="w-[13px] h-[13px]" />
            {battle.diceResult
              ? `${battle.diceResult.host}v${battle.diceResult.guest}`
              : '擲骰'}
          </button>
        ) : (
          <button
            onClick={() => battle.initSoloMatch(playerDeck, defaultOppDeck, cards)}
            className="flex items-center gap-[4px] px-[9px] py-[4px] rounded-[5px] bg-[#1E2025] border border-[#525866] text-[13px] font-bold text-[#B8BFC9] hover:border-white cursor-pointer"
            title="重新洗牌開局"
          >
            <RefreshCw className="w-[13px] h-[13px]" />
            重開
          </button>
        )}
      </div>

      {/* Opponent Peeking Card Backs at Top Edge */}
      {battle.opponent.hand.map((c, idx) => (
        <div
          key={c.instanceId}
          onContextMenu={(e) => {
            if (battle.mode === 'multiplayer') {
              e.preventDefault();
              return;
            }
            openContextForCard(e, c, { side: 'opponent', zone: 'hand' });
          }}
          style={{
            left: oppStartX + idx * oppStep,
            top: -120,
            width: HAND_W,
            height: HAND_H,
            background: 'linear-gradient(155deg, #252830 0%, #15171B 100%)',
          }}
          className="absolute rounded-[6px] border-[1.5px] border-[#525866] shadow-lg cursor-pointer"
          title={
            battle.mode === 'multiplayer'
              ? `對手手牌 (${battle.opponent.hand.length})`
              : '右鍵操作對手手牌（單人試牌模式）'
          }
        />
      ))}

      {/* Frameless Normal-Sized Player Hand Cards (No Enclosing Container Box!) */}
      <div
        onDragOver={allowDrop}
        onDrop={(e) => handleDropTo(e, { side: 'player', zone: 'hand' })}
        className="absolute inset-x-0 bottom-0 h-[192px] pointer-events-none"
      >
        {hand.map((c, idx) => {
          const isHovered = hoveredHandId === c.instanceId;
          return (
            <div
              key={c.instanceId}
              style={{
                left: handStartX + idx * handStep,
                bottom: isHovered ? 38 : 16,
                zIndex: isHovered ? 35 : 15 + idx,
              }}
              onMouseEnter={() => setHoveredHandId(c.instanceId)}
              onMouseLeave={() => setHoveredHandId(null)}
              className="absolute pointer-events-auto transition-all duration-150"
            >
              <BoardCard
                instance={c}
                def={cards[c.cardId]}
                zoneRef={{ side: 'player', zone: 'hand' }}
                width={HAND_W}
                height={HAND_H}
                onHover={(cid) => battle.setInspectCard(cid)}
                onHoverZoom={handleHoverZoom}
                onClick={(e) =>
                  openContextForCard(e, c, { side: 'player', zone: 'hand' })
                }
                onContextMenu={(e) =>
                  openContextForCard(e, c, { side: 'player', zone: 'hand' })
                }
              />
            </div>
          );
        })}
      </div>

      {/* Card Inspector Panel */}
      <CardInspector />

      {/* Toggleable Monochrome Battle Log Drawer */}
      <AnimatePresence>
        {showLogs && (
          <motion.div
            initial={{ x: 340, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 340, opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="absolute right-[18px] top-[14px] z-40 w-[320px] h-[460px] rounded-[8px] vg-bevel-outer p-[6px]"
          >
            <div className="vg-recessed-well rounded-[5px] p-[14px] h-full flex flex-col gap-[10px]">
              <div className="flex items-center justify-between border-b border-[#3E434D] pb-[8px]">
                <span className="font-display text-[12px] font-bold text-[#E6E9EF]">
                  BATTLE LOG
                </span>
                <button
                  onClick={() => setShowLogs(false)}
                  className="text-[11px] text-[#9AA1AE] hover:text-white cursor-pointer"
                >
                  關閉
                </button>
              </div>
              <div className="flex-1 overflow-y-auto vg-scrollbar flex flex-col gap-[6px]">
                {battle.logs.map((entry) => (
                  <div
                    key={entry.id}
                    className="px-[8px] py-[6px] rounded bg-[#16181D] border border-[#323640] text-[11px] leading-[1.4] text-[#D4D8DF]"
                  >
                    <span className="font-display text-[9px] text-[#6E7480] mr-[6px]">
                      {entry.time}
                    </span>
                    {entry.text}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Deck Drop Position Choice Popover */}
      {pendingDeckDrop && (() => {
        const box = pendingDeckDrop.targetSide === 'player' ? pDeck : oDeck;
        const popX =
          pendingDeckDrop.targetSide === 'player' ? box.x - 168 : box.x + box.w + 10;
        const popY = box.y;
        return (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ left: popX, top: popY, zIndex: 70 }}
            className="absolute w-[158px] rounded-[7px] vg-bevel-outer p-[4px] shadow-[0_16px_38px_rgba(0,0,0,0.9)]"
          >
            <div className="rounded-[4px] bg-[#16181D] border border-[#525866] p-[8px] flex flex-col gap-[5px]">
              <div className="text-[11px] font-bold text-[#9AA1AE] px-[2px] pb-[2px] border-b border-[#2D3139]">
                放入{pendingDeckDrop.targetSide === 'player' ? '我方' : '對手'} DECK
              </div>
              <button
                onClick={() => {
                  battle.moveCard(
                    pendingDeckDrop.instanceId,
                    pendingDeckDrop.from,
                    { side: pendingDeckDrop.targetSide, zone: 'deck' },
                    { position: 'top' }
                  );
                  setPendingDeckDrop(null);
                }}
                className="w-full py-[5px] px-[8px] rounded bg-[#D4D8DF] text-[#111214] text-[12px] font-bold text-left cursor-pointer hover:bg-white"
              >
                放牌頂 (Top)
              </button>
              <button
                onClick={() => {
                  battle.moveCard(
                    pendingDeckDrop.instanceId,
                    pendingDeckDrop.from,
                    { side: pendingDeckDrop.targetSide, zone: 'deck' },
                    { position: 'bottom' }
                  );
                  setPendingDeckDrop(null);
                }}
                className="w-full py-[5px] px-[8px] rounded bg-[#22252D] border border-[#525866] text-[#E6E9EF] text-[12px] font-bold text-left cursor-pointer hover:border-white"
              >
                放牌底 (Bottom)
              </button>
              <button
                onClick={() => {
                  battle.moveCard(
                    pendingDeckDrop.instanceId,
                    pendingDeckDrop.from,
                    { side: pendingDeckDrop.targetSide, zone: 'deck' },
                    { position: 'bottom' }
                  );
                  battle.shuffleDeck(pendingDeckDrop.targetSide);
                  setPendingDeckDrop(null);
                }}
                className="w-full py-[5px] px-[8px] rounded bg-[#22252D] border border-[#525866] text-[#E6E9EF] text-[12px] font-bold text-left cursor-pointer hover:border-white"
              >
                洗入牌組 (Shuffle)
              </button>
              <button
                onClick={() => setPendingDeckDrop(null)}
                className="w-full py-[4px] px-[8px] rounded bg-[#14161A] text-[#8B929E] text-[11px] text-left cursor-pointer hover:text-white"
              >
                取消
              </button>
            </div>
          </div>
        );
      })()}

      {/* Occupied Circle Drop Action Popover (Swap / Overlay / Stack Under / Boost / Replace) */}
      {pendingCircleDrop && (() => {
        const { instanceId, from, to, x, y } = pendingCircleDrop;
        const isSameSideFieldMain =
          from.side === to.side &&
          (from.zone === 'v' || from.zone === 'r') &&
          (!('sub' in from) || !from.sub || from.sub === 'main');
        const isBackToFrontBoost =
          isSameSideFieldMain &&
          from.zone === 'r' &&
          from.index >= 2 &&
          (to.zone === 'v' || (to.zone === 'r' && to.index <= 1));
        const targetLabel = to.zone === 'v' ? 'V 圓環' : `R#${to.index + 1}`;
        return (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ left: x, top: y, zIndex: 75 }}
            className="absolute w-[238px] rounded-[8px] vg-bevel-outer p-[5px] shadow-[0_18px_42px_rgba(0,0,0,0.92)]"
          >
            <div className="rounded-[5px] bg-[#16181D] border border-[#6E7480] p-[9px] flex flex-col gap-[6px]">
              <div className="text-[12px] font-extrabold text-[#E6E9EF] px-[2px] pb-[4px] border-b border-[#2D3139]">
                拖放至 {targetLabel}（已有單位）
              </div>
              {isSameSideFieldMain ? (
                <>
                  {isBackToFrontBoost && (
                    <button
                      onClick={() => {
                        const targetCircle: 'v' | 0 | 1 =
                          to.zone === 'v' ? 'v' : (to.index as 0 | 1);
                        battle.boostUnit(
                          from.side as Side,
                          (from as { index: 0 | 1 | 2 | 3 | 4 }).index,
                          targetCircle
                        );
                        setPendingCircleDrop(null);
                      }}
                      className="w-full py-[6px] px-[9px] rounded bg-[#E6E9EF] text-[#111214] text-[12px] font-black text-left cursor-pointer hover:bg-white"
                    >
                      ⚡ 支援 (Boost)
                    </button>
                  )}
                  <button
                    onClick={() => {
                      battle.swapWithCircle(instanceId, from, to);
                      setPendingCircleDrop(null);
                    }}
                    className="w-full py-[6px] px-[9px] rounded bg-[#2A2D34] border border-[#9AA1AE] text-white text-[12px] font-bold text-left cursor-pointer hover:border-white"
                  >
                    ⇄ 交換位置
                  </button>
                  <button
                    onClick={() => {
                      battle.moveCard(instanceId, from, to, { asOverlay: true });
                      setPendingCircleDrop(null);
                    }}
                    className="w-full py-[6px] px-[9px] rounded bg-[#22252D] border border-[#6E7480] text-[#E6E9EF] text-[12px] font-bold text-left cursor-pointer hover:border-white"
                  >
                    ⬆ 重疊在上方（舊卡變疊底／魂）
                  </button>
                  <button
                    onClick={() => {
                      battle.moveCard(instanceId, from, to, { asStackUnder: true });
                      setPendingCircleDrop(null);
                    }}
                    className="w-full py-[6px] px-[9px] rounded bg-[#22252D] border border-[#525866] text-[#D4D8DF] text-[12px] font-bold text-left cursor-pointer hover:border-white"
                  >
                    ⬇ 疊底／入魂（墊在目標卡下面）
                  </button>
                </>
              ) : (
                <>
                  {to.zone === 'r' && (
                    <button
                      onClick={() => {
                        battle.moveCard(instanceId, from, to);
                        setPendingCircleDrop(null);
                      }}
                      className="w-full py-[6px] px-[9px] rounded bg-[#E6E9EF] text-[#111214] text-[12px] font-black text-left cursor-pointer hover:bg-white"
                    >
                      ⟳ 替換上場（舊卡入棄牌）
                    </button>
                  )}
                  <button
                    onClick={() => {
                      battle.moveCard(instanceId, from, to, { asOverlay: true });
                      setPendingCircleDrop(null);
                    }}
                    className="w-full py-[6px] px-[9px] rounded bg-[#2A2D34] border border-[#9AA1AE] text-white text-[12px] font-bold text-left cursor-pointer hover:border-white"
                  >
                    {to.zone === 'v'
                      ? '⬆ 騎乘 / 重疊在上方（舊卡入魂）'
                      : '⬆ 重疊在上方（舊卡變疊底）'}
                  </button>
                  <button
                    onClick={() => {
                      battle.moveCard(instanceId, from, to, { asStackUnder: true });
                      setPendingCircleDrop(null);
                    }}
                    className="w-full py-[6px] px-[9px] rounded bg-[#22252D] border border-[#6E7480] text-[#E6E9EF] text-[12px] font-bold text-left cursor-pointer hover:border-white"
                  >
                    ⬇ 疊底／入魂（墊在目標卡下面）
                  </button>
                  <button
                    onClick={() => {
                      battle.swapWithCircle(instanceId, from, to);
                      setPendingCircleDrop(null);
                    }}
                    className="w-full py-[6px] px-[9px] rounded bg-[#22252D] border border-[#525866] text-[#D4D8DF] text-[12px] font-bold text-left cursor-pointer hover:border-white"
                  >
                    ⇄ 交換位置（舊卡退回來源區）
                  </button>
                </>
              )}
              <button
                onClick={() => setPendingCircleDrop(null)}
                className="w-full py-[5px] px-[9px] rounded bg-[#14161A] text-[#8B929E] text-[11px] font-bold text-left cursor-pointer hover:text-white"
              >
                取消
              </button>
            </div>
          </div>
        );
      })()}

      {/* Context Menu */}
      <ContextMenu
        target={menuTarget}
        onClose={() => setMenuTarget(null)}
        onOpenPile={(ref) => setModal({ kind: 'pile', ref })}
        onStartAttack={(from, power, boosterRef) => {
          if (from.side === 'shared') return;
          const layout = PLAYER_CIRCLES.find((c) =>
            from.zone === 'v'
              ? c.zone === 'v'
              : from.zone === 'r' && c.rIndex === from.index
          );
          if (!layout) return;
          const pos =
            from.side === 'opponent'
              ? mirrorCenter(layout.cx, layout.cy)
              : { cx: layout.cx, cy: layout.cy };
          setAttackSource({ from, cx: pos.cx, cy: pos.cy, power, boosterRef });
        }}
      />

      {/* Zone Modal */}
      <ZoneModal modal={modal} onClose={() => setModal(null)} />
      <CardHoverZoom
        target={
          pendingCircleDrop || pendingDeckDrop || menuTarget ? null : hoverZoom
        }
      />
    </div>
  );
};

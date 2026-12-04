import { create } from 'zustand';
import {
  CardDefinition,
  CardInstance,
  CircleSlotState,
  DeckDefinition,
  Phase,
  PlayerBoardState,
} from '../types/vg';
import { sfx } from '../utils/sfx';
import {
  localToRoomSnapshot,
  pushRoomState,
  RoomDiceResult,
  RoomDocument,
  RoomRole,
  roomToLocalSnapshot,
} from '../services/roomSync';

export type Side = 'player' | 'opponent';

export type ZoneRef =
  | { side: Side; zone: 'v'; sub?: 'main' | 'soul' | 'armsLeft' | 'armsRight' }
  | { side: Side; zone: 'r'; index: 0 | 1 | 2 | 3 | 4; sub?: 'main' | 'under' }
  | { side: 'shared'; zone: 'g' }
  | {
      side: Side;
      zone:
        | 'hand'
        | 'deck'
        | 'rideDeck'
        | 'drop'
        | 'damage'
        | 'order'
        | 'bind'
        | 'trigger';
    };

export interface BattleLogEntry {
  id: string;
  time: string;
  text: string;
}

export interface AttackBeamState {
  id: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  power: number;
}

export interface TriggerFlashState {
  id: number;
  side: Side;
  cardId: string;
}

export interface LastMoveState {
  id: number;
  cardId: string;
  from: ZoneRef;
  to: ZoneRef;
  faceDown?: boolean;
}

export interface ActiveAttackState {
  attackerSide: Side;
  attackerCircle: 'v' | 0 | 1 | 2 | 3 | 4;
  boosterSide?: Side;
  boosterCircle?: 0 | 1 | 2 | 3 | 4;
  boostPower: number;
  targetLabel: string;
}

export interface BattleSnapshot {
  turn: number;
  phase: Phase;
  activeSide: Side;
  player: PlayerBoardState;
  opponent: PlayerBoardState;
  guardianZone: CardInstance[];
}

export interface MoveCardOptions {
  position?: 'top' | 'bottom';
  faceDown?: boolean;
  asStackUnder?: boolean;
  asOverlay?: boolean;
  asArms?: 'left' | 'right';
}

interface BattleState extends BattleSnapshot {
  initialized: boolean;
  mode: 'solo' | 'multiplayer';
  roomCode: string | null;
  myRole: RoomRole | null;
  roomSeq: number;
  diceResult: RoomDiceResult | null;
  opponentConnected: boolean;
  playerDeckId: string;
  opponentDeckId: string;
  cardsCatalog: Record<string, CardDefinition>;
  attackBeam: AttackBeamState | null;
  activeAttack: ActiveAttackState | null;
  triggerFlash: TriggerFlashState | null;
  lastMove: LastMoveState | null;
  logs: BattleLogEntry[];
  history: BattleSnapshot[];
  sfxMuted: boolean;
  inspectCardId: string | null;
  inspectorOpen: boolean;

  initSoloMatch: (
    playerDeck: DeckDefinition,
    opponentDeck: DeckDefinition,
    cardsCatalog: Record<string, CardDefinition>
  ) => void;
  enterMultiplayerMatch: (
    roomCode: string,
    myRole: RoomRole,
    roomDoc: RoomDocument,
    cardsCatalog: Record<string, CardDefinition>
  ) => void;
  applyRemoteRoomUpdate: (roomDoc: RoomDocument) => void;
  leaveMultiplayer: () => void;
  moveCard: (
    instanceId: string,
    from: ZoneRef,
    to: ZoneRef,
    opts?: MoveCardOptions
  ) => void;
  swapWithCircle: (
    instanceId: string,
    from: ZoneRef,
    to:
      | { side: Side; zone: 'v' }
      | { side: Side; zone: 'r'; index: 0 | 1 | 2 | 3 | 4 }
  ) => void;
  drawCard: (side: Side, count?: number) => void;
  mulligan: (side: Side, instanceIds: string[]) => void;
  shuffleDeck: (side: Side) => void;
  soulCharge: (side: Side, count?: number) => void;
  millCard: (side: Side, count?: number) => void;
  rideFromRideDeck: (side: Side, instanceId: string) => void;
  triggerCheck: (side: Side, kind: 'drive' | 'damage') => void;
  resolveTrigger: (
    side: Side,
    dest: 'hand' | 'damage' | 'drop' | 'bind'
  ) => void;
  toggleRest: (side: Side, circle: 'v' | 0 | 1 | 2 | 3 | 4) => void;
  toggleLock: (side: Side, rIndex: 0 | 1 | 2 | 3 | 4) => void;
  toggleFaceDown: (
    side: Side,
    zone: 'damage' | 'bind' | 'order',
    instanceId: string
  ) => void;
  modifyUnitStats: (
    side: Side,
    circle: 'v' | 0 | 1 | 2 | 3 | 4,
    powerDelta: number,
    critDelta?: number
  ) => void;
  resetUnitStats: (side: Side, circle: 'v' | 0 | 1 | 2 | 3 | 4) => void;
  standAll: (side: Side) => void;
  clearTurnMods: (side: Side) => void;
  clearGuardianZone: () => void;
  adjustEnergy: (side: Side, delta: number) => void;
  togglePersonaRide: (side: Side) => void;
  toggleDivineSkill: (side: Side) => void;
  toggleCircleMarker: (
    side: Side,
    rIndex: 0 | 1 | 2 | 3 | 4,
    marker: string
  ) => void;
  spawnToken: (
    side: Side,
    rIndex: 0 | 1 | 2 | 3 | 4,
    tokenType: 'shadow_army' | 'plant' | 'generic'
  ) => void;
  declareAttack: (
    from: ZoneRef,
    coords: { fromX: number; fromY: number; toX: number; toY: number },
    totalPower: number,
    targetLabel: string,
    boosterRef?: ZoneRef
  ) => void;
  boostUnit: (
    side: Side,
    boosterIndex: 0 | 1 | 2 | 3 | 4,
    targetCircle: 'v' | 0 | 1
  ) => void;
  endAttack: () => void;
  setCardsCatalog: (catalog: Record<string, CardDefinition>) => void;
  clearAttackBeam: () => void;
  clearTriggerFlash: () => void;
  clearLastMove: () => void;
  setPhase: (phase: Phase) => void;
  nextPhase: () => void;
  undo: () => void;
  toggleMute: () => void;
  setInspectCard: (cardId: string | null) => void;
  toggleInspector: () => void;
}

const PHASE_ORDER: Phase[] = ['STAND', 'DRAW', 'RIDE', 'MAIN', 'BATTLE', 'END'];

let uidCounter = 1;
const nextUid = (prefix: string) => `${prefix}_${Date.now()}_${uidCounter++}`;

const emptySlot = (): CircleSlotState => ({
  mainCard: null,
  stackUnder: [],
  armsLeft: null,
  armsRight: null,
  markers: [],
});

const emptyBoard = (): PlayerBoardState => ({
  vCircle: emptySlot(),
  rCircles: [emptySlot(), emptySlot(), emptySlot(), emptySlot(), emptySlot()],
  orderZone: [],
  orderGauges: {},
  bindZone: [],
  damageZone: [],
  deck: [],
  rideDeck: [],
  dropZone: [],
  triggerZone: [],
  hand: [],
  energy: 0,
  personaRide: false,
  divineSkillUsed: false,
});

const makeInstance = (cardId: string, ownerSide: Side): CardInstance => ({
  instanceId: nextUid(ownerSide === 'player' ? 'p' : 'o'),
  cardId,
  rested: false,
  faceDown: false,
  locked: false,
  powerMod: 0,
  critMod: 0,
  ownerSide,
});

const shuffleArray = <T>(arr: T[]): T[] => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const isTokenCard = (
  cardId: string,
  catalog: Record<string, CardDefinition>
): boolean => Boolean(catalog[cardId]?.isToken || cardId.startsWith('token_'));

const cloneSnapshot = (state: BattleSnapshot): BattleSnapshot =>
  structuredClone({
    turn: state.turn,
    phase: state.phase,
    activeSide: state.activeSide,
    player: state.player,
    opponent: state.opponent,
    guardianZone: state.guardianZone,
  });

const pushHistory = (state: BattleState): BattleSnapshot[] => {
  const next = [...state.history, cloneSnapshot(state)];
  return next.length > 40 ? next.slice(next.length - 40) : next;
};

const nowTime = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(
    d.getMinutes()
  ).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
};

const addLog = (logs: BattleLogEntry[], text: string): BattleLogEntry[] => {
  const next = [{ id: nextUid('log'), time: nowTime(), text }, ...logs];
  return next.slice(0, 80);
};

const sideLabel = (side: Side) => (side === 'player' ? '我方' : '對手');

const buildSideSetup = (
  deckDef: DeckDefinition,
  side: Side
): PlayerBoardState => {
  const board = emptyBoard();
  const [g0Id, ...restRide] = deckDef.rideDeck;
  if (g0Id) {
    board.vCircle.mainCard = makeInstance(g0Id, side);
  }
  board.rideDeck = restRide.map((cid) => makeInstance(cid, side));

  const mainInstances: CardInstance[] = [];
  for (const entry of deckDef.mainDeck) {
    for (let i = 0; i < entry.count; i++) {
      mainInstances.push(makeInstance(entry.cardId, side));
    }
  }
  const shuffled = shuffleArray(mainInstances);
  board.hand = shuffled.slice(0, 5);
  board.deck = shuffled.slice(5);
  return board;
};

const removeFromZone = (
  snap: BattleSnapshot,
  from: ZoneRef,
  instanceId: string
): CardInstance | null => {
  if (from.side === 'shared') {
    const idx = snap.guardianZone.findIndex((c) => c.instanceId === instanceId);
    if (idx === -1) return null;
    const [card] = snap.guardianZone.splice(idx, 1);
    return card;
  }

  const board = snap[from.side];

  if (from.zone === 'v') {
    const v = board.vCircle;
    if (v.mainCard?.instanceId === instanceId && from.sub !== 'soul') {
      const card = v.mainCard;
      v.mainCard = null;
      return card;
    }
    if (v.armsLeft?.instanceId === instanceId) {
      const card = v.armsLeft;
      v.armsLeft = null;
      return card;
    }
    if (v.armsRight?.instanceId === instanceId) {
      const card = v.armsRight;
      v.armsRight = null;
      return card;
    }
    const sIdx = v.stackUnder.findIndex((c) => c.instanceId === instanceId);
    if (sIdx !== -1) {
      const [card] = v.stackUnder.splice(sIdx, 1);
      return card;
    }
    return null;
  }

  if (from.zone === 'r') {
    const r = board.rCircles[from.index];
    if (r.mainCard?.instanceId === instanceId && from.sub !== 'under') {
      const card = r.mainCard;
      r.mainCard = null;
      return card;
    }
    const uIdx = r.stackUnder.findIndex((c) => c.instanceId === instanceId);
    if (uIdx !== -1) {
      const [card] = r.stackUnder.splice(uIdx, 1);
      return card;
    }
    return null;
  }

  const arrayKeyMap = {
    hand: 'hand',
    deck: 'deck',
    rideDeck: 'rideDeck',
    drop: 'dropZone',
    damage: 'damageZone',
    order: 'orderZone',
    bind: 'bindZone',
    trigger: 'triggerZone',
  } as const;

  const arr = board[arrayKeyMap[from.zone]];
  const idx = arr.findIndex((c) => c.instanceId === instanceId);
  if (idx !== -1) {
    const [card] = arr.splice(idx, 1);
    return card;
  }

  if (from.zone === 'order') {
    for (const key of Object.keys(board.orderGauges)) {
      const gArr = board.orderGauges[key];
      const gi = gArr.findIndex((c) => c.instanceId === instanceId);
      if (gi !== -1) {
        const [card] = gArr.splice(gi, 1);
        return card;
      }
    }
  }

  return null;
};

const insertIntoZone = (
  snap: BattleSnapshot,
  to: ZoneRef,
  card: CardInstance,
  catalog: Record<string, CardDefinition>,
  opts?: MoveCardOptions
): { vanished: boolean } => {
  const isTok = isTokenCard(card.cardId, catalog);
  if (isTok && to.zone !== 'r' && to.zone !== 'v') {
    return { vanished: true };
  }

  if (to.zone !== 'v' && to.zone !== 'r') {
    card.rested = false;
    card.locked = false;
    card.powerMod = 0;
    card.critMod = 0;
  }

  if (to.side === 'shared') {
    card.faceDown = false;
    snap.guardianZone.push(card);
    return { vanished: false };
  }

  const board = snap[to.side];

  if (to.zone === 'v') {
    const v = board.vCircle;
    if (opts?.asStackUnder) {
      card.rested = false;
      card.faceDown = false;
      v.stackUnder.push(card);
      return { vanished: false };
    }
    if (opts?.asArms === 'left') {
      if (v.armsLeft && !isTokenCard(v.armsLeft.cardId, catalog)) {
        v.armsLeft.rested = false;
        board.dropZone.push(v.armsLeft);
      }
      card.faceDown = false;
      v.armsLeft = card;
      return { vanished: false };
    }
    if (opts?.asArms === 'right') {
      if (v.armsRight && !isTokenCard(v.armsRight.cardId, catalog)) {
        v.armsRight.rested = false;
        board.dropZone.push(v.armsRight);
      }
      card.faceDown = false;
      v.armsRight = card;
      return { vanished: false };
    }
    if (v.mainCard) {
      v.mainCard.rested = false;
      v.mainCard.powerMod = 0;
      v.mainCard.critMod = 0;
      if (!isTokenCard(v.mainCard.cardId, catalog)) {
        v.stackUnder.push(v.mainCard);
      }
    }
    card.faceDown = false;
    v.mainCard = card;
    return { vanished: false };
  }

  if (to.zone === 'r') {
    const r = board.rCircles[to.index];
    if (opts?.asStackUnder) {
      card.rested = false;
      card.faceDown = false;
      r.stackUnder.push(card);
      return { vanished: false };
    }
    if (r.mainCard) {
      r.mainCard.rested = false;
      r.mainCard.locked = false;
      r.mainCard.powerMod = 0;
      r.mainCard.critMod = 0;
      if (!isTokenCard(r.mainCard.cardId, catalog)) {
        if (opts?.asOverlay) {
          r.stackUnder.push(r.mainCard);
        } else {
          board.dropZone.push(r.mainCard);
        }
      }
    }
    card.faceDown = false;
    r.mainCard = card;
    return { vanished: false };
  }

  if (to.zone === 'deck') {
    card.faceDown = false;
    if (opts?.position === 'bottom') {
      board.deck.push(card);
    } else {
      board.deck.unshift(card);
    }
    return { vanished: false };
  }

  if (to.zone === 'bind' || to.zone === 'damage') {
    card.faceDown = Boolean(opts?.faceDown);
    const arr = to.zone === 'bind' ? board.bindZone : board.damageZone;
    arr.push(card);
    return { vanished: false };
  }

  if (to.zone === 'order') {
    card.faceDown = false;
    board.orderZone.push(card);
    return { vanished: false };
  }

  card.faceDown = false;
  const map = {
    hand: 'hand',
    rideDeck: 'rideDeck',
    drop: 'dropZone',
    trigger: 'triggerZone',
  } as const;
  board[map[to.zone]].push(card);
  return { vanished: false };
};

export const useBattleStore = create<BattleState>((set, get) => {
  const syncNow = () => {
    const st = get();
    if (st.mode !== 'multiplayer' || !st.roomCode || !st.myRole) return;
    const nextSeq = st.roomSeq + 1;
    set({ roomSeq: nextSeq });
    const roomState = localToRoomSnapshot(
      cloneSnapshot(st),
      st.myRole,
      st.lastMove,
      st.attackBeam,
      st.logs,
      st.activeAttack
    );
    pushRoomState(st.roomCode, st.myRole, nextSeq, roomState).catch(() => {});
  };

  return {
  initialized: false,
  mode: 'solo',
  roomCode: null,
  myRole: null,
  roomSeq: 0,
  diceResult: null,
  opponentConnected: false,
  playerDeckId: '',
  opponentDeckId: '',
  cardsCatalog: {},
  turn: 1,
  phase: 'MAIN',
  activeSide: 'player',
  player: emptyBoard(),
  opponent: emptyBoard(),
  guardianZone: [],
  attackBeam: null,
  activeAttack: null,
  triggerFlash: null,
  lastMove: null,
  logs: [],
  history: [],
  sfxMuted: false,
  inspectCardId: null,
  inspectorOpen: false,

  initSoloMatch: (playerDeck, opponentDeck, cardsCatalog) => {
    const player = buildSideSetup(playerDeck, 'player');
    const opponent = buildSideSetup(opponentDeck, 'opponent');
    set({
      initialized: true,
      mode: 'solo',
      roomCode: null,
      myRole: null,
      roomSeq: 0,
      diceResult: null,
      opponentConnected: false,
      playerDeckId: playerDeck.id,
      opponentDeckId: opponentDeck.id,
      cardsCatalog,
      turn: 1,
      phase: 'MAIN',
      activeSide: 'player',
      player,
      opponent,
      guardianZone: [],
      attackBeam: null,
      activeAttack: null,
      triggerFlash: null,
      lastMove: null,
      history: [],
      inspectCardId: playerDeck.rideDeck[0] ?? null,
      logs: addLog(
        [],
        `開始單人試牌：我方「${playerDeck.name}」 vs 對手「${opponentDeck.name}」（雙方已抽 5 張起手）`
      ),
    });
  },

  enterMultiplayerMatch: (roomCode, myRole, roomDoc, cardsCatalog) => {
    if (!roomDoc.state) return;
    const local = roomToLocalSnapshot(roomDoc.state, myRole);
    set({
      initialized: true,
      mode: 'multiplayer',
      roomCode,
      myRole,
      roomSeq: roomDoc.seq,
      diceResult: roomDoc.dice,
      opponentConnected: roomDoc.hostConnected && roomDoc.guestConnected,
      playerDeckId: '',
      opponentDeckId: '',
      cardsCatalog: { ...cardsCatalog, ...(roomDoc.sharedCards ?? {}) },
      turn: local.turn,
      phase: local.phase,
      activeSide: local.activeSide,
      player: local.player,
      opponent: local.opponent,
      guardianZone: local.guardianZone,
      lastMove: local.lastMove,
      attackBeam: local.attackBeam,
      activeAttack: local.activeAttack,
      logs: local.logs,
      history: [],
      triggerFlash: null,
      inspectCardId: local.player.vCircle.mainCard?.cardId ?? null,
    });
  },

  applyRemoteRoomUpdate: (roomDoc) => {
    const st = get();
    if (st.mode !== 'multiplayer' || st.roomCode !== roomDoc.code || !st.myRole) {
      return;
    }
    const mergedCards = roomDoc.sharedCards
      ? { ...st.cardsCatalog, ...roomDoc.sharedCards }
      : st.cardsCatalog;

    if (roomDoc.seq <= st.roomSeq || roomDoc.updatedBy === st.myRole) {
      if (
        roomDoc.dice?.id !== st.diceResult?.id ||
        roomDoc.guestConnected !== st.opponentConnected
      ) {
        set({
          diceResult: roomDoc.dice,
          opponentConnected: roomDoc.hostConnected && roomDoc.guestConnected,
          cardsCatalog: mergedCards,
        });
      }
      return;
    }

    if (!roomDoc.state) return;
    const local = roomToLocalSnapshot(roomDoc.state, st.myRole);
    set({
      roomSeq: roomDoc.seq,
      diceResult: roomDoc.dice,
      opponentConnected: roomDoc.hostConnected && roomDoc.guestConnected,
      cardsCatalog: mergedCards,
      turn: local.turn,
      phase: local.phase,
      activeSide: local.activeSide,
      player: local.player,
      opponent: local.opponent,
      guardianZone: local.guardianZone,
      lastMove: local.lastMove,
      attackBeam: local.attackBeam,
      activeAttack: local.activeAttack,
      logs: local.logs,
    });
  },

  leaveMultiplayer: () => {
    set({
      initialized: false,
      mode: 'solo',
      roomCode: null,
      myRole: null,
      roomSeq: 0,
      diceResult: null,
      opponentConnected: false,
      lastMove: null,
      attackBeam: null,
      activeAttack: null,
    });
  },

  moveCard: (instanceId, from, to, opts) => {
    const state = get();
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    const card = removeFromZone(snap, from, instanceId);
    if (!card) return;

    const { vanished } = insertIntoZone(
      snap,
      to,
      card,
      state.cardsCatalog,
      opts
    );
    const cardName = state.cardsCatalog[card.cardId]?.name ?? card.cardId;
    if (vanished) {
      sfx.place();
      set({
        ...snap,
        history,
        lastMove: null,
        logs: addLog(state.logs, `Token「${cardName}」離場消滅`),
      });
      syncNow();
      return;
    }

    sfx.place();
    const destDesc =
      to.side === 'shared'
        ? '中央 G 防禦區'
        : `${sideLabel(to.side)} ${to.zone.toUpperCase()}${
            to.zone === 'r' ? ` #${to.index + 1}` : ''
          }${opts?.asArms ? ` (${opts.asArms}武裝)` : ''}${
            opts?.asStackUnder ? ' (疊底/魂)' : ''
          }${opts?.faceDown ? ' (裏側)' : ''}`;

    set({
      ...snap,
      history,
      lastMove: {
        id: Date.now() + uidCounter++,
        cardId: card.cardId,
        from,
        to,
        faceDown: card.faceDown,
      },
      logs: addLog(state.logs, `移動「${cardName}」→ ${destDesc}`),
    });
    syncNow();
  },

  swapWithCircle: (instanceId, from, to) => {
    const state = get();
    const isSameCircle =
      from.side === to.side &&
      from.zone === to.zone &&
      (from.zone === 'v' ||
        (from.zone === 'r' && to.zone === 'r' && from.index === to.index)) &&
      (!('sub' in from) || !from.sub || from.sub === 'main');
    if (isSameCircle) return;

    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    const toBoard = snap[to.side];
    const toSlot =
      to.zone === 'v' ? toBoard.vCircle : toBoard.rCircles[to.index];
    const targetCard = toSlot.mainCard;

    if (!targetCard) {
      const card = removeFromZone(snap, from, instanceId);
      if (!card) return;
      insertIntoZone(snap, to, card, state.cardsCatalog);
      const cardName = state.cardsCatalog[card.cardId]?.name ?? card.cardId;
      sfx.place();
      set({
        ...snap,
        history,
        lastMove: {
          id: Date.now() + uidCounter++,
          cardId: card.cardId,
          from,
          to,
          faceDown: card.faceDown,
        },
        logs: addLog(state.logs, `移動「${cardName}」→ ${sideLabel(to.side)} ${to.zone.toUpperCase()}`),
      });
      syncNow();
      return;
    }

    if (
      from.side !== 'shared' &&
      (from.zone === 'v' || from.zone === 'r') &&
      (!from.sub || from.sub === 'main')
    ) {
      const fromBoard = snap[from.side];
      const fromSlot =
        from.zone === 'v' ? fromBoard.vCircle : fromBoard.rCircles[from.index];
      const fromCard = fromSlot.mainCard;
      if (!fromCard) return;

      fromSlot.mainCard = targetCard;
      toSlot.mainCard = fromCard;

      // Preserve OverDress stacks when swapping two R circles
      if (from.zone === 'r' && to.zone === 'r') {
        const tmpUnder = fromBoard.rCircles[from.index].stackUnder;
        fromBoard.rCircles[from.index].stackUnder = toBoard.rCircles[to.index].stackUnder;
        toBoard.rCircles[to.index].stackUnder = tmpUnder;
      }

      const fromName = state.cardsCatalog[fromCard.cardId]?.name ?? fromCard.cardId;
      const toName = state.cardsCatalog[targetCard.cardId]?.name ?? targetCard.cardId;
      sfx.place();
      set({
        ...snap,
        history,
        lastMove: {
          id: Date.now() + uidCounter++,
          cardId: fromCard.cardId,
          from,
          to,
          faceDown: false,
        },
        logs: addLog(state.logs, `交換位置：「${fromName}」⇄「${toName}」`),
      });
      syncNow();
      return;
    }

    // Non-field zone (or soul/under stack) <-> occupied field circle
    const sourceCard = removeFromZone(snap, from, instanceId);
    if (!sourceCard) return;

    const oldTarget = { ...targetCard };
    oldTarget.rested = false;
    oldTarget.locked = false;
    oldTarget.powerMod = 0;
    oldTarget.critMod = 0;
    oldTarget.faceDown = false;

    sourceCard.faceDown = false;
    toSlot.mainCard = sourceCard;

    const returnOpts: MoveCardOptions | undefined =
      (from.zone === 'v' && from.sub === 'soul') ||
      (from.zone === 'r' && from.sub === 'under')
        ? { asStackUnder: true }
        : undefined;
    insertIntoZone(snap, from, oldTarget, state.cardsCatalog, returnOpts);

    const srcName = state.cardsCatalog[sourceCard.cardId]?.name ?? sourceCard.cardId;
    const tgtName = state.cardsCatalog[oldTarget.cardId]?.name ?? oldTarget.cardId;
    sfx.place();
    set({
      ...snap,
      history,
      lastMove: {
        id: Date.now() + uidCounter++,
        cardId: sourceCard.cardId,
        from,
        to,
        faceDown: false,
      },
      logs: addLog(state.logs, `交換上場：「${srcName}」⇄「${tgtName}」`),
    });
    syncNow();
  },

  drawCard: (side, count = 1) => {
    const state = get();
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    const board = snap[side];
    const drawn = board.deck.splice(0, count);
    if (drawn.length === 0) return;
    for (const c of drawn) c.faceDown = false;
    board.hand.push(...drawn);
    sfx.draw();
    set({
      ...snap,
      history,
      lastMove: {
        id: Date.now() + uidCounter++,
        cardId: drawn[0].cardId,
        from: { side, zone: 'deck' },
        to: { side, zone: 'hand' },
        faceDown: side === 'opponent',
      },
      logs: addLog(state.logs, `${sideLabel(side)}從牌組抽 ${drawn.length} 張卡`),
    });
    syncNow();
  },

  mulligan: (side, instanceIds) => {
    if (instanceIds.length === 0) return;
    const state = get();
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    const board = snap[side];
    const returned: CardInstance[] = [];
    board.hand = board.hand.filter((c) => {
      if (instanceIds.includes(c.instanceId)) {
        returned.push(c);
        return false;
      }
      return true;
    });
    if (returned.length === 0) return;
    board.deck = shuffleArray([...board.deck, ...returned]);
    const replacement = board.deck.splice(0, returned.length);
    board.hand.push(...replacement);
    sfx.draw();
    set({
      ...snap,
      history,
      logs: addLog(
        state.logs,
        `${sideLabel(side)}調度換回 ${returned.length} 張手牌並重抽`
      ),
    });
    syncNow();
  },

  shuffleDeck: (side) => {
    const state = get();
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    snap[side].deck = shuffleArray(snap[side].deck);
    sfx.draw();
    set({
      ...snap,
      history,
      logs: addLog(state.logs, `${sideLabel(side)}洗切主牌組`),
    });
    syncNow();
  },

  soulCharge: (side, count = 1) => {
    const state = get();
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    const popped = snap[side].deck.splice(0, count);
    if (popped.length === 0) return;
    snap[side].vCircle.stackUnder.push(...popped);
    sfx.place();
    set({
      ...snap,
      history,
      lastMove: {
        id: Date.now() + uidCounter++,
        cardId: popped[0].cardId,
        from: { side, zone: 'deck' },
        to: { side, zone: 'v', sub: 'soul' },
        faceDown: true,
      },
      logs: addLog(state.logs, `${sideLabel(side)} SC ${popped.length}`),
    });
    syncNow();
  },

  millCard: (side, count = 1) => {
    const state = get();
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    const popped = snap[side].deck.splice(0, count);
    if (popped.length === 0) return;
    snap[side].dropZone.push(...popped);
    sfx.place();
    set({
      ...snap,
      history,
      lastMove: {
        id: Date.now() + uidCounter++,
        cardId: popped[0].cardId,
        from: { side, zone: 'deck' },
        to: { side, zone: 'drop' },
      },
      logs: addLog(
        state.logs,
        `${sideLabel(side)}將牌頂 ${popped.length} 張送入 Drop`
      ),
    });
    syncNow();
  },

  rideFromRideDeck: (side, instanceId) => {
    get().moveCard(
      instanceId,
      { side, zone: 'rideDeck' },
      { side, zone: 'v', sub: 'main' }
    );
  },

  triggerCheck: (side, kind) => {
    const state = get();
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    const topCard = snap[side].deck.shift();
    if (!topCard) return;
    topCard.faceDown = false;
    snap[side].triggerZone.push(topCard);
    const def = state.cardsCatalog[topCard.cardId];
    sfx.trigger();
    set({
      ...snap,
      history,
      triggerFlash: { id: Date.now(), side, cardId: topCard.cardId },
      lastMove: {
        id: Date.now() + uidCounter++,
        cardId: topCard.cardId,
        from: { side, zone: 'deck' },
        to: { side, zone: 'trigger' },
      },
      inspectCardId: topCard.cardId,
      logs: addLog(
        state.logs,
        `${sideLabel(side)}${kind === 'drive' ? '攻擊判定' : '傷害判定'}翻出「${
          def?.name ?? topCard.cardId
        }」`
      ),
    });
    syncNow();
  },

  resolveTrigger: (side, dest) => {
    const state = get();
    const board = state[side];
    const topCard = board.triggerZone[board.triggerZone.length - 1];
    if (!topCard) return;
    get().moveCard(
      topCard.instanceId,
      { side, zone: 'trigger' },
      { side, zone: dest }
    );
  },

  toggleRest: (side, circle) => {
    const state = get();
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    const slot =
      circle === 'v' ? snap[side].vCircle : snap[side].rCircles[circle];
    if (!slot.mainCard) return;
    slot.mainCard.rested = !slot.mainCard.rested;
    sfx.rest();
    const cname = state.cardsCatalog[slot.mainCard.cardId]?.name ?? '單位';
    set({
      ...snap,
      history,
      logs: addLog(
        state.logs,
        `${sideLabel(side)}將「${cname}」${slot.mainCard.rested ? '橫置 (Rest)' : '豎置 (Stand)'}`
      ),
    });
    syncNow();
  },

  toggleLock: (side, rIndex) => {
    const state = get();
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    const slot = snap[side].rCircles[rIndex];
    if (!slot.mainCard) return;
    slot.mainCard.locked = !slot.mainCard.locked;
    slot.mainCard.faceDown = slot.mainCard.locked;
    if (slot.mainCard.locked) slot.mainCard.rested = false;
    sfx.rest();
    const cname = state.cardsCatalog[slot.mainCard.cardId]?.name ?? '單位';
    set({
      ...snap,
      history,
      logs: addLog(
        state.logs,
        `${sideLabel(side)} R#${rIndex + 1}「${cname}」${
          slot.mainCard.locked ? '進入咒縛 (LOCK)' : '解除咒縛 (UNLOCK)'
        }`
      ),
    });
    syncNow();
  },

  toggleFaceDown: (side, zone, instanceId) => {
    const state = get();
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    const arr =
      zone === 'damage'
        ? snap[side].damageZone
        : zone === 'bind'
        ? snap[side].bindZone
        : snap[side].orderZone;
    const card = arr.find((c) => c.instanceId === instanceId);
    if (!card) return;
    card.faceDown = !card.faceDown;
    sfx.rest();
    set({
      ...snap,
      history,
      logs: addLog(
        state.logs,
        `${sideLabel(side)} ${zone.toUpperCase()} 卡片翻為${
          card.faceDown ? '裏側' : '表側'
        }`
      ),
    });
    syncNow();
  },

  modifyUnitStats: (side, circle, powerDelta, critDelta = 0) => {
    const state = get();
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    const slot =
      circle === 'v' ? snap[side].vCircle : snap[side].rCircles[circle];
    if (!slot.mainCard) return;
    slot.mainCard.powerMod += powerDelta;
    slot.mainCard.critMod += critDelta;
    sfx.energy();
    set({
      ...snap,
      history,
      logs: addLog(
        state.logs,
        `${sideLabel(side)} ${circle === 'v' ? 'V' : `R#${circle + 1}`} 數值調整 (${
          powerDelta >= 0 ? `+${powerDelta}` : powerDelta
        }${critDelta ? ` / ★${critDelta >= 0 ? `+${critDelta}` : critDelta}` : ''})`
      ),
    });
    syncNow();
  },

  resetUnitStats: (side, circle) => {
    const state = get();
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    const slot =
      circle === 'v' ? snap[side].vCircle : snap[side].rCircles[circle];
    if (!slot.mainCard) return;
    slot.mainCard.powerMod = 0;
    slot.mainCard.critMod = 0;
    sfx.place();
    set({
      ...snap,
      history,
      logs: addLog(
        state.logs,
        `${sideLabel(side)} ${circle === 'v' ? 'V' : `R#${circle + 1}`} 臨時數值歸零`
      ),
    });
    syncNow();
  },

  standAll: (side) => {
    const state = get();
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    const b = snap[side];
    if (b.vCircle.mainCard) b.vCircle.mainCard.rested = false;
    for (const r of b.rCircles) {
      if (r.mainCard && !r.mainCard.locked) r.mainCard.rested = false;
    }
    for (const o of b.orderZone) o.rested = false;
    sfx.phase();
    set({
      ...snap,
      history,
      logs: addLog(state.logs, `${sideLabel(side)}全體單位重置 (Stand All)`),
    });
    syncNow();
  },

  clearTurnMods: (side) => {
    const state = get();
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    const b = snap[side];
    b.personaRide = false;
    if (b.vCircle.mainCard) {
      b.vCircle.mainCard.powerMod = 0;
      b.vCircle.mainCard.critMod = 0;
    }
    for (const r of b.rCircles) {
      if (r.mainCard) {
        r.mainCard.powerMod = 0;
        r.mainCard.critMod = 0;
      }
    }
    sfx.place();
    set({
      ...snap,
      history,
      logs: addLog(state.logs, `${sideLabel(side)}清除本回合臨時力量／爆擊加成`),
    });
    syncNow();
  },

  clearGuardianZone: () => {
    const state = get();
    if (state.guardianZone.length === 0) return;
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    const firstCard = snap.guardianZone[0];
    for (const g of snap.guardianZone) {
      g.rested = false;
      g.powerMod = 0;
      g.critMod = 0;
      if (!isTokenCard(g.cardId, state.cardsCatalog)) {
        snap[g.ownerSide].dropZone.push(g);
      }
    }
    snap.guardianZone = [];
    sfx.place();
    set({
      ...snap,
      history,
      lastMove: firstCard
        ? {
            id: Date.now() + uidCounter++,
            cardId: firstCard.cardId,
            from: { side: 'shared', zone: 'g' },
            to: { side: firstCard.ownerSide, zone: 'drop' },
          }
        : null,
      logs: addLog(state.logs, '清空中央 G 區守護者送入雙方棄牌區'),
    });
    syncNow();
  },

  adjustEnergy: (side, delta) => {
    const state = get();
    const nextEnergy = Math.max(0, Math.min(10, state[side].energy + delta));
    if (nextEnergy === state[side].energy) return;
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    snap[side].energy = nextEnergy;
    sfx.energy();
    set({
      ...snap,
      history,
      logs: addLog(
        state.logs,
        `${sideLabel(side)} Energy ${delta > 0 ? `+${delta}` : delta} → ${nextEnergy}/10`
      ),
    });
    syncNow();
  },

  togglePersonaRide: (side) => {
    const state = get();
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    snap[side].personaRide = !snap[side].personaRide;
    sfx.trigger();
    set({
      ...snap,
      history,
      logs: addLog(
        state.logs,
        `${sideLabel(side)} Persona Ride：${snap[side].personaRide ? '發動中 (+10000)' : '結束'}`
      ),
    });
    syncNow();
  },

  toggleDivineSkill: (side) => {
    const state = get();
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    snap[side].divineSkillUsed = !snap[side].divineSkillUsed;
    sfx.trigger();
    set({
      ...snap,
      history,
      logs: addLog(
        state.logs,
        `${sideLabel(side)}神聖／宿命技能標記：${
          snap[side].divineSkillUsed ? '已使用' : '未使用'
        }`
      ),
    });
    syncNow();
  },

  toggleCircleMarker: (side, rIndex, marker) => {
    const state = get();
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    const slot = snap[side].rCircles[rIndex];
    const has = slot.markers.includes(marker);
    slot.markers = has
      ? slot.markers.filter((m) => m !== marker)
      : [...slot.markers, marker];
    sfx.place();
    set({
      ...snap,
      history,
      logs: addLog(
        state.logs,
        `${sideLabel(side)} R#${rIndex + 1} ${has ? '移除' : '放置'}標記「${marker}」`
      ),
    });
    syncNow();
  },

  spawnToken: (side, rIndex, tokenType) => {
    const state = get();
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    const cardId =
      tokenType === 'shadow_army'
        ? 'token_shadow_army'
        : tokenType === 'plant'
        ? 'token_plant'
        : 'token_generic';
    const tok = makeInstance(cardId, side);
    insertIntoZone(snap, { side, zone: 'r', index: rIndex }, tok, state.cardsCatalog);
    sfx.place();
    const tName = state.cardsCatalog[cardId]?.name ?? cardId;
    set({
      ...snap,
      history,
      logs: addLog(state.logs, `${sideLabel(side)} R#${rIndex + 1} 生成「${tName}」`),
    });
    syncNow();
  },

  declareAttack: (from, coords, totalPower, targetLabel, boosterRef) => {
    const state = get();
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    let attackerName = '單位';
    const attackerSide: Side = from.side === 'shared' ? 'player' : from.side;
    const attackerCircle: 'v' | 0 | 1 | 2 | 3 | 4 =
      from.zone === 'v' ? 'v' : from.zone === 'r' ? from.index : 'v';

    if (from.side !== 'shared' && (from.zone === 'v' || from.zone === 'r')) {
      const slot =
        from.zone === 'v'
          ? snap[from.side].vCircle
          : snap[from.side].rCircles[from.index];
      if (slot.mainCard) {
        slot.mainCard.rested = true;
        attackerName = state.cardsCatalog[slot.mainCard.cardId]?.name ?? attackerName;
      }
    }

    const sameAttacker =
      state.activeAttack &&
      state.activeAttack.attackerSide === attackerSide &&
      state.activeAttack.attackerCircle === attackerCircle;
    let boostPower = sameAttacker ? state.activeAttack!.boostPower : 0;
    let boosterSide = sameAttacker ? state.activeAttack?.boosterSide : undefined;
    let boosterCircle = sameAttacker
      ? state.activeAttack?.boosterCircle
      : undefined;

    let boostLabel = boostPower > 0 ? ' (Boost)' : '';
    if (
      boosterRef &&
      boosterRef.side !== 'shared' &&
      boosterRef.zone === 'r'
    ) {
      const bSlot = snap[boosterRef.side].rCircles[boosterRef.index];
      if (bSlot.mainCard && !bSlot.mainCard.locked) {
        bSlot.mainCard.rested = true;
        boosterSide = boosterRef.side;
        boosterCircle = boosterRef.index;
        boostLabel = ' (Boost)';
      }
    }

    const beamPower = totalPower + (sameAttacker ? state.activeAttack!.boostPower : 0);
    sfx.attack();
    set({
      ...snap,
      history,
      attackBeam: { id: Date.now(), ...coords, power: beamPower },
      activeAttack: {
        attackerSide,
        attackerCircle,
        boosterSide,
        boosterCircle,
        boostPower,
        targetLabel,
      },
      logs: addLog(
        state.logs,
        `${attackerName}${boostLabel} (${beamPower}) 攻擊 ${targetLabel}`
      ),
    });
    syncNow();
  },

  boostUnit: (side, boosterIndex, targetCircle) => {
    const state = get();
    const bCard = state[side].rCircles[boosterIndex].mainCard;
    if (!bCard || bCard.locked) return;
    const targetCard =
      targetCircle === 'v'
        ? state[side].vCircle.mainCard
        : state[side].rCircles[targetCircle].mainCard;
    if (!targetCard) return;

    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    const snapB = snap[side].rCircles[boosterIndex].mainCard;
    if (snapB) snapB.rested = true;

    const bDef = state.cardsCatalog[bCard.cardId];
    const tDef = state.cardsCatalog[targetCard.cardId];
    const bPower = (bDef?.power ?? 0) + bCard.powerMod;
    const sameTarget =
      state.activeAttack &&
      state.activeAttack.attackerSide === side &&
      state.activeAttack.attackerCircle === targetCircle;

    const nextActiveAttack: ActiveAttackState = {
      attackerSide: side,
      attackerCircle: targetCircle,
      boosterSide: side,
      boosterCircle: boosterIndex,
      boostPower: (sameTarget ? state.activeAttack!.boostPower : 0) + bPower,
      targetLabel: sameTarget ? state.activeAttack!.targetLabel : '支援待機',
    };

    sfx.rest();
    set({
      ...snap,
      history,
      activeAttack: nextActiveAttack,
      logs: addLog(
        state.logs,
        `${sideLabel(side)}「${bDef?.name ?? bCard.cardId}」(+${bPower}) 支援「${
          tDef?.name ?? targetCard.cardId
        }」`
      ),
    });
    syncNow();
  },

  endAttack: () => {
    const state = get();
    if (!state.activeAttack && state.guardianZone.length === 0) return;
    const history = pushHistory(state);
    const snap = cloneSnapshot(state);
    const firstCard = snap.guardianZone[0];
    for (const g of snap.guardianZone) {
      g.rested = false;
      g.powerMod = 0;
      g.critMod = 0;
      if (!isTokenCard(g.cardId, state.cardsCatalog)) {
        snap[g.ownerSide].dropZone.push(g);
      }
    }
    snap.guardianZone = [];
    sfx.place();
    set({
      ...snap,
      history,
      activeAttack: null,
      attackBeam: null,
      lastMove: firstCard
        ? {
            id: Date.now() + uidCounter++,
            cardId: firstCard.cardId,
            from: { side: 'shared', zone: 'g' },
            to: { side: firstCard.ownerSide, zone: 'drop' },
          }
        : state.lastMove,
      logs: addLog(state.logs, '結束攻擊，清空中央 G 區'),
    });
    syncNow();
  },

  setCardsCatalog: (catalog) => set({ cardsCatalog: catalog }),

  clearAttackBeam: () => set({ attackBeam: null }),
  clearTriggerFlash: () => set({ triggerFlash: null }),
  clearLastMove: () => set({ lastMove: null }),

  setPhase: (phase) => {
    sfx.phase();
    set((s) => ({
      phase,
      logs: addLog(s.logs, `切換階段 → ${phase}`),
    }));
    syncNow();
  },

  nextPhase: () => {
    const { phase, turn, logs } = get();
    const idx = PHASE_ORDER.indexOf(phase);
    sfx.phase();
    if (idx === PHASE_ORDER.length - 1) {
      set({
        phase: PHASE_ORDER[0],
        turn: turn + 1,
        logs: addLog(logs, `進入 TURN ${turn + 1} / STAND`),
      });
    } else {
      const next = PHASE_ORDER[idx + 1];
      set({
        phase: next,
        logs: addLog(logs, `切換階段 → ${next}`),
      });
    }
    syncNow();
  },

  undo: () => {
    const state = get();
    if (state.history.length === 0) return;
    const prev = state.history[state.history.length - 1];
    sfx.rest();
    set({
      ...prev,
      history: state.history.slice(0, -1),
      attackBeam: null,
      activeAttack: null,
      lastMove: null,
      logs: addLog(state.logs, '↺ 已復原上一步操作'),
    });
    syncNow();
  },

  toggleMute: () => {
    set((s) => {
      const next = !s.sfxMuted;
      sfx.setMuted(next);
      return { sfxMuted: next };
    });
  },

  setInspectCard: (cardId) => set({ inspectCardId: cardId }),
  toggleInspector: () => set((s) => ({ inspectorOpen: !s.inspectorOpen })),
  };
});

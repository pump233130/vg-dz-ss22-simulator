import { get, onValue, ref, remove, set, update } from 'firebase/database';
import { isRtdbConfigured, rtdb } from '../lib/firebase';
import {
  CardDefinition,
  CardInstance,
  CircleSlotState,
  DeckDefinition,
  Phase,
  PlayerBoardState,
} from '../types/vg';
import type {
  ActiveAttackState,
  AttackBeamState,
  BattleLogEntry,
  BattleSnapshot,
  LastMoveState,
  ZoneRef,
} from '../store/useBattleStore';

export type RoomRole = 'host' | 'guest';

export interface RoomMatchState {
  turn: number;
  phase: Phase;
  activeRole: RoomRole;
  host: PlayerBoardState;
  guest: PlayerBoardState;
  guardianZone: CardInstance[];
  lastMove: LastMoveState | null;
  attackBeam: AttackBeamState | null;
  activeAttack?: ActiveAttackState | null;
  logs: BattleLogEntry[];
}

export interface RoomDiceResult {
  id: number;
  host: number;
  guest: number;
  winner: RoomRole | 'tie';
}

export interface RoomDocument {
  code: string;
  status: 'waiting' | 'playing';
  seq: number;
  updatedBy: RoomRole;
  hostConnected: boolean;
  guestConnected: boolean;
  hostDeckName: string;
  guestDeckName: string | null;
  sharedCards: Record<string, CardDefinition>;
  dice: RoomDiceResult | null;
  state: RoomMatchState | null;
  createdAt: number;
}

const ROOM_CHANNEL_NAME = 'vg_dzss22_room_sync';
const LS_ROOM_PREFIX = 'vg_room_';

const flipSide = (s: 'player' | 'opponent'): 'player' | 'opponent' =>
  s === 'player' ? 'opponent' : 'player';

/** Recursively removes keys whose value is undefined so Firebase RTDB never rejects writes. */
function stripUndefined<T>(value: T): T {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (v !== undefined) {
      out[k] = stripUndefined(v);
    }
  }
  return out as T;
}

/** Hydrates arrays or Firebase RTDB sparse index-keyed objects back into clean arrays. */
function toArray<T>(val: unknown): T[] {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val.filter((x) => x !== undefined && x !== null) as T[];
  }
  if (typeof val === 'object') {
    return Object.keys(val as Record<string, unknown>)
      .sort((a, b) => Number(a) - Number(b))
      .map((k) => (val as Record<string, unknown>)[k])
      .filter((x) => x !== undefined && x !== null) as T[];
  }
  return [];
}

const normalizeSlot = (
  raw?: Partial<CircleSlotState> | null
): CircleSlotState => ({
  mainCard: raw?.mainCard ?? null,
  stackUnder: toArray<CardInstance>(raw?.stackUnder),
  armsLeft: raw?.armsLeft ?? null,
  armsRight: raw?.armsRight ?? null,
  markers: toArray<string>(raw?.markers),
});

const normalizeBoard = (
  raw?: Partial<PlayerBoardState> | null
): PlayerBoardState => {
  const rawR = raw?.rCircles as
    | Record<number, Partial<CircleSlotState> | undefined>
    | undefined;
  const rawGauges = (raw?.orderGauges ?? {}) as Record<string, unknown>;
  const nextGauges: Record<string, CardInstance[]> = {};
  for (const [k, arr] of Object.entries(rawGauges)) {
    nextGauges[k] = toArray<CardInstance>(arr);
  }
  return {
    vCircle: normalizeSlot(raw?.vCircle),
    rCircles: [
      normalizeSlot(rawR?.[0]),
      normalizeSlot(rawR?.[1]),
      normalizeSlot(rawR?.[2]),
      normalizeSlot(rawR?.[3]),
      normalizeSlot(rawR?.[4]),
    ],
    orderZone: toArray<CardInstance>(raw?.orderZone),
    orderGauges: nextGauges,
    bindZone: toArray<CardInstance>(raw?.bindZone),
    damageZone: toArray<CardInstance>(raw?.damageZone),
    deck: toArray<CardInstance>(raw?.deck),
    rideDeck: toArray<CardInstance>(raw?.rideDeck),
    dropZone: toArray<CardInstance>(raw?.dropZone),
    triggerZone: toArray<CardInstance>(raw?.triggerZone),
    hand: toArray<CardInstance>(raw?.hand),
    energy: Number(raw?.energy ?? 0),
    personaRide: Boolean(raw?.personaRide),
    divineSkillUsed: Boolean(raw?.divineSkillUsed),
  };
};

export function normalizeRoomMatchState(
  raw: Partial<RoomMatchState>
): RoomMatchState {
  return {
    turn: Number(raw.turn ?? 1),
    phase: raw.phase ?? 'MAIN',
    activeRole: raw.activeRole ?? 'host',
    host: normalizeBoard(raw.host),
    guest: normalizeBoard(raw.guest),
    guardianZone: toArray<CardInstance>(raw.guardianZone),
    lastMove: raw.lastMove ?? null,
    attackBeam: raw.attackBeam ?? null,
    activeAttack: raw.activeAttack ?? null,
    logs: toArray<BattleLogEntry>(raw.logs),
  };
}

export function normalizeRoomDoc(raw: RoomDocument): RoomDocument {
  return {
    ...raw,
    sharedCards: raw.sharedCards ?? {},
    dice: raw.dice ?? null,
    state: raw.state ? normalizeRoomMatchState(raw.state) : null,
  };
}

const flipZoneRef = (refObj: ZoneRef): ZoneRef => {
  if (refObj.side === 'shared') return refObj;
  return { ...refObj, side: flipSide(refObj.side) };
};

const flipCardOwner = (c: CardInstance): CardInstance => ({
  ...c,
  ownerSide: flipSide(c.ownerSide),
});

const flipSlot = (slot: CircleSlotState): CircleSlotState => ({
  mainCard: slot.mainCard ? flipCardOwner(slot.mainCard) : null,
  stackUnder: slot.stackUnder.map(flipCardOwner),
  armsLeft: slot.armsLeft ? flipCardOwner(slot.armsLeft) : null,
  armsRight: slot.armsRight ? flipCardOwner(slot.armsRight) : null,
  markers: [...slot.markers],
});

const flipBoard = (board: PlayerBoardState): PlayerBoardState => {
  const nextGauges: Record<string, CardInstance[]> = {};
  for (const [k, arr] of Object.entries(board.orderGauges)) {
    nextGauges[k] = arr.map(flipCardOwner);
  }
  return {
    vCircle: flipSlot(board.vCircle),
    rCircles: [
      flipSlot(board.rCircles[0]),
      flipSlot(board.rCircles[1]),
      flipSlot(board.rCircles[2]),
      flipSlot(board.rCircles[3]),
      flipSlot(board.rCircles[4]),
    ],
    orderZone: board.orderZone.map(flipCardOwner),
    orderGauges: nextGauges,
    bindZone: board.bindZone.map(flipCardOwner),
    damageZone: board.damageZone.map(flipCardOwner),
    deck: board.deck.map(flipCardOwner),
    rideDeck: board.rideDeck.map(flipCardOwner),
    dropZone: board.dropZone.map(flipCardOwner),
    triggerZone: board.triggerZone.map(flipCardOwner),
    hand: board.hand.map(flipCardOwner),
    energy: board.energy,
    personaRide: board.personaRide,
    divineSkillUsed: board.divineSkillUsed,
  };
};

/**
 * Converts canonical RoomMatchState (host-centric) to the local player's 180-deg perspective.
 */
export function roomToLocalSnapshot(
  rawState: RoomMatchState,
  myRole: RoomRole
): BattleSnapshot & {
  lastMove: LastMoveState | null;
  attackBeam: AttackBeamState | null;
  activeAttack: ActiveAttackState | null;
  logs: BattleLogEntry[];
} {
  const roomState = normalizeRoomMatchState(rawState);
  if (myRole === 'host') {
    return {
      turn: roomState.turn,
      phase: roomState.phase,
      activeSide: roomState.activeRole === 'host' ? 'player' : 'opponent',
      player: structuredClone(roomState.host),
      opponent: structuredClone(roomState.guest),
      guardianZone: structuredClone(roomState.guardianZone),
      lastMove: roomState.lastMove ? structuredClone(roomState.lastMove) : null,
      attackBeam: roomState.attackBeam ? structuredClone(roomState.attackBeam) : null,
      activeAttack: roomState.activeAttack
        ? structuredClone(roomState.activeAttack)
        : null,
      logs: structuredClone(roomState.logs),
    };
  }

  return {
    turn: roomState.turn,
    phase: roomState.phase,
    activeSide: roomState.activeRole === 'guest' ? 'player' : 'opponent',
    player: flipBoard(roomState.guest),
    opponent: flipBoard(roomState.host),
    guardianZone: roomState.guardianZone.map(flipCardOwner),
    lastMove: roomState.lastMove
      ? {
          ...roomState.lastMove,
          from: flipZoneRef(roomState.lastMove.from),
          to: flipZoneRef(roomState.lastMove.to),
        }
      : null,
    attackBeam: roomState.attackBeam
      ? {
          ...roomState.attackBeam,
          fromX: 1920 - roomState.attackBeam.fromX,
          fromY: 968 - roomState.attackBeam.fromY,
          toX: 1920 - roomState.attackBeam.toX,
          toY: 968 - roomState.attackBeam.toY,
        }
      : null,
    activeAttack: roomState.activeAttack
      ? {
          ...roomState.activeAttack,
          attackerSide: flipSide(roomState.activeAttack.attackerSide),
          boosterSide: roomState.activeAttack.boosterSide
            ? flipSide(roomState.activeAttack.boosterSide)
            : undefined,
        }
      : null,
    logs: structuredClone(roomState.logs),
  };
}

/**
 * Converts local BattleSnapshot back into canonical RoomMatchState (host-centric).
 */
export function localToRoomSnapshot(
  localSnap: BattleSnapshot,
  myRole: RoomRole,
  lastMove: LastMoveState | null,
  attackBeam: AttackBeamState | null,
  logs: BattleLogEntry[],
  activeAttack: ActiveAttackState | null = null
): RoomMatchState {
  if (myRole === 'host') {
    return {
      turn: localSnap.turn,
      phase: localSnap.phase,
      activeRole: localSnap.activeSide === 'player' ? 'host' : 'guest',
      host: structuredClone(localSnap.player),
      guest: structuredClone(localSnap.opponent),
      guardianZone: structuredClone(localSnap.guardianZone),
      lastMove: lastMove ? structuredClone(lastMove) : null,
      attackBeam: attackBeam ? structuredClone(attackBeam) : null,
      activeAttack: activeAttack ? structuredClone(activeAttack) : null,
      logs: structuredClone(logs),
    };
  }

  return {
    turn: localSnap.turn,
    phase: localSnap.phase,
    activeRole: localSnap.activeSide === 'player' ? 'guest' : 'host',
    host: flipBoard(localSnap.opponent),
    guest: flipBoard(localSnap.player),
    guardianZone: localSnap.guardianZone.map(flipCardOwner),
    lastMove: lastMove
      ? {
          ...lastMove,
          from: flipZoneRef(lastMove.from),
          to: flipZoneRef(lastMove.to),
        }
      : null,
    attackBeam: attackBeam
      ? {
          ...attackBeam,
          fromX: 1920 - attackBeam.fromX,
          fromY: 968 - attackBeam.fromY,
          toX: 1920 - attackBeam.toX,
          toY: 968 - attackBeam.toY,
        }
      : null,
    activeAttack: activeAttack
      ? {
          ...activeAttack,
          attackerSide: flipSide(activeAttack.attackerSide),
          boosterSide: activeAttack.boosterSide
            ? flipSide(activeAttack.boosterSide)
            : undefined,
        }
      : null,
    logs: structuredClone(logs),
  };
}

export const getRoomTransportMode = (): 'firebase' | 'local-tab' =>
  isRtdbConfigured ? 'firebase' : 'local-tab';

const pickDeckCards = (
  deck: DeckDefinition,
  catalog: Record<string, CardDefinition>
): Record<string, CardDefinition> => {
  const out: Record<string, CardDefinition> = {};
  for (const id of [...deck.rideDeck, ...deck.mainDeck.map((e) => e.cardId)]) {
    if (catalog[id]) out[id] = catalog[id];
  }
  return out;
};

let uidSeq = 1;
const makeInst = (cardId: string, ownerSide: 'player' | 'opponent'): CardInstance => ({
  instanceId: `rm_${Date.now()}_${uidSeq++}`,
  cardId,
  rested: false,
  faceDown: false,
  locked: false,
  powerMod: 0,
  critMod: 0,
  ownerSide,
});

const emptySlot = (): CircleSlotState => ({
  mainCard: null,
  stackUnder: [],
  armsLeft: null,
  armsRight: null,
  markers: [],
});

const shuffle = <T>(arr: T[]): T[] => {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
};

const buildSideBoard = (
  deck: DeckDefinition,
  ownerSide: 'player' | 'opponent'
): PlayerBoardState => {
  const [g0, ...restRide] = deck.rideDeck;
  const main: CardInstance[] = [];
  for (const entry of deck.mainDeck) {
    for (let i = 0; i < entry.count; i++) {
      main.push(makeInst(entry.cardId, ownerSide));
    }
  }
  const shuffled = shuffle(main);
  return {
    vCircle: { ...emptySlot(), mainCard: g0 ? makeInst(g0, ownerSide) : null },
    rCircles: [emptySlot(), emptySlot(), emptySlot(), emptySlot(), emptySlot()],
    orderZone: [],
    orderGauges: {},
    bindZone: [],
    damageZone: [],
    deck: shuffled.slice(5),
    rideDeck: restRide.map((id) => makeInst(id, ownerSide)),
    dropZone: [],
    triggerZone: [],
    hand: shuffled.slice(0, 5),
    energy: 0,
    personaRide: false,
    divineSkillUsed: false,
  };
};

// Local two-tab BroadcastChannel + localStorage store
const readLocalRoom = (code: string): RoomDocument | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${LS_ROOM_PREFIX}${code}`);
    return raw ? (JSON.parse(raw) as RoomDocument) : null;
  } catch {
    return null;
  }
};

const writeLocalRoom = (doc: RoomDocument) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${LS_ROOM_PREFIX}${doc.code}`, JSON.stringify(doc));
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(ROOM_CHANNEL_NAME);
      ch.postMessage(doc);
      ch.close();
    }
  } catch {
    // ignore storage errors
  }
};

export async function createOnlineRoom(
  hostDeck: DeckDefinition,
  catalog: Record<string, CardDefinition>
): Promise<RoomDocument> {
  const num = Math.floor(1000 + Math.random() * 9000);
  const code = `VG-${num}`;

  const doc: RoomDocument = {
    code,
    status: 'waiting',
    seq: 1,
    updatedBy: 'host',
    hostConnected: true,
    guestConnected: false,
    hostDeckName: hostDeck.name,
    guestDeckName: null,
    sharedCards: pickDeckCards(hostDeck, catalog),
    dice: null,
    state: {
      turn: 1,
      phase: 'MAIN',
      activeRole: 'host',
      host: buildSideBoard(hostDeck, 'player'),
      guest: {
        ...buildSideBoard(hostDeck, 'opponent'),
        hand: [],
        deck: [],
        rideDeck: [],
        vCircle: emptySlot(),
      },
      guardianZone: [],
      lastMove: null,
      attackBeam: null,
      logs: [
        {
          id: `log_${Date.now()}`,
          time: '00:00',
          text: `房間 ${code} 已建立（房主使用「${hostDeck.name}」）`,
        },
      ],
    },
    createdAt: Date.now(),
  };

  if (rtdb) {
    await set(ref(rtdb, `rooms/${code}`), stripUndefined(doc));
  } else {
    writeLocalRoom(doc);
  }
  return doc;
}

export async function joinOnlineRoom(
  rawCode: string,
  guestDeck: DeckDefinition,
  catalog: Record<string, CardDefinition>
): Promise<RoomDocument> {
  const code = rawCode.trim().toUpperCase();
  if (!code) throw new Error('請輸入房號');

  let existing: RoomDocument | null = null;
  if (rtdb) {
    const snap = await get(ref(rtdb, `rooms/${code}`));
    existing = snap.exists() ? normalizeRoomDoc(snap.val() as RoomDocument) : null;
  } else {
    existing = readLocalRoom(code);
  }

  if (!existing || !existing.state) {
    throw new Error(`找不到房間 ${code}，請確認房號是否正確`);
  }

  const nextDoc: RoomDocument = {
    ...existing,
    seq: existing.seq + 1,
    updatedBy: 'guest',
    guestConnected: true,
    guestDeckName: guestDeck.name,
    sharedCards: {
      ...existing.sharedCards,
      ...pickDeckCards(guestDeck, catalog),
    },
    state: {
      ...existing.state,
      guest: buildSideBoard(guestDeck, 'opponent'),
      logs: [
        {
          id: `log_${Date.now()}`,
          time: '00:00',
          text: `對手已加入房間（使用「${guestDeck.name}」）`,
        },
        ...(existing.state.logs ?? []),
      ],
    },
  };

  if (rtdb) {
    await set(ref(rtdb, `rooms/${code}`), stripUndefined(nextDoc));
  } else {
    writeLocalRoom(nextDoc);
  }

  return nextDoc;
}

export async function rollRoomDice(code: string): Promise<RoomDiceResult> {
  const host = 1 + Math.floor(Math.random() * 6);
  const guest = 1 + Math.floor(Math.random() * 6);
  const dice: RoomDiceResult = {
    id: Date.now(),
    host,
    guest,
    winner: host > guest ? 'host' : guest > host ? 'guest' : 'tie',
  };

  if (rtdb) {
    const snap = await get(ref(rtdb, `rooms/${code}`));
    if (snap.exists()) {
      const curr = snap.val() as RoomDocument;
      await update(ref(rtdb, `rooms/${code}`), {
        dice,
        seq: curr.seq + 1,
      });
    }
  } else {
    const curr = readLocalRoom(code);
    if (curr) {
      writeLocalRoom({ ...curr, dice, seq: curr.seq + 1 });
    }
  }
  return dice;
}

export async function startRoomMatch(code: string): Promise<void> {
  if (rtdb) {
    const snap = await get(ref(rtdb, `rooms/${code}`));
    if (snap.exists()) {
      const curr = snap.val() as RoomDocument;
      await update(ref(rtdb, `rooms/${code}`), {
        status: 'playing',
        seq: curr.seq + 1,
      });
    }
  } else {
    const curr = readLocalRoom(code);
    if (curr) {
      writeLocalRoom({ ...curr, status: 'playing', seq: curr.seq + 1 });
    }
  }
}

export async function pushRoomState(
  code: string,
  role: RoomRole,
  seq: number,
  state: RoomMatchState
): Promise<void> {
  if (rtdb) {
    await update(
      ref(rtdb, `rooms/${code}`),
      stripUndefined({
        seq,
        updatedBy: role,
        state,
      })
    );
  } else {
    const curr = readLocalRoom(code);
    if (curr) {
      writeLocalRoom({
        ...curr,
        seq,
        updatedBy: role,
        state,
      });
    }
  }
}

export function subscribeRoom(
  code: string,
  onUpdate: (doc: RoomDocument) => void
): () => void {
  if (rtdb) {
    const unsub = onValue(ref(rtdb, `rooms/${code}`), (snap) => {
      if (snap.exists()) {
        onUpdate(normalizeRoomDoc(snap.val() as RoomDocument));
      }
    });
    return unsub;
  }

  let ch: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    ch = new BroadcastChannel(ROOM_CHANNEL_NAME);
    ch.onmessage = (ev) => {
      const doc = ev.data as RoomDocument;
      if (doc && doc.code === code) onUpdate(doc);
    };
  }
  const onStorage = (ev: StorageEvent) => {
    if (ev.key === `${LS_ROOM_PREFIX}${code}` && ev.newValue) {
      onUpdate(JSON.parse(ev.newValue) as RoomDocument);
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }
  return () => {
    ch?.close();
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
    }
  };
}

export async function leaveOnlineRoom(code: string): Promise<void> {
  if (rtdb) {
    await remove(ref(rtdb, `rooms/${code}`)).catch(() => {});
  } else if (typeof window !== 'undefined') {
    window.localStorage.removeItem(`${LS_ROOM_PREFIX}${code}`);
  }
}

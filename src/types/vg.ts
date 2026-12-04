export type Nation =
  | 'dragon_empire'
  | 'dark_states'
  | 'brandt_gate'
  | 'keter_sanctuary'
  | 'stoicheia'
  | 'lyrical_monasterio';

export const NATION_LABELS_ZH: Record<Nation, string> = {
  dragon_empire: '龍族帝國',
  dark_states: '暗邦',
  brandt_gate: '布蘭特之門',
  keter_sanctuary: '王冠聖域',
  stoicheia: '基元',
  lyrical_monasterio: '聖律詩院',
};

export const NATION_LABELS_EN: Record<Nation, string> = {
  dragon_empire: 'DRAGON EMPIRE',
  dark_states: 'DARK STATES',
  brandt_gate: 'BRANDT GATE',
  keter_sanctuary: 'KETER SANCTUARY',
  stoicheia: 'STOICHEIA',
  lyrical_monasterio: 'LYRICAL MONASTERIO',
};

export type TriggerType = 'none' | 'critical' | 'draw' | 'front' | 'heal' | 'over';

export type CardCategory = 'normal' | 'trigger' | 'order' | 'token';

export type Phase = 'STAND' | 'DRAW' | 'RIDE' | 'MAIN' | 'BATTLE' | 'END';

export type AppView = 'lobby' | 'board' | 'deckbuild';

export interface CardDefinition {
  id: string;
  name: string;
  grade: number;
  power: number;
  shield: number;
  critical: number;
  nation: Nation;
  category: CardCategory;
  triggerType: TriggerType;
  isSentinel?: boolean;
  isToken?: boolean;
  skillText: string;
  imageUrl?: string;
}

export interface CardInstance {
  instanceId: string;
  cardId: string;
  rested: boolean;
  faceDown: boolean;
  locked: boolean;
  powerMod: number;
  critMod: number;
  ownerSide: 'player' | 'opponent';
}

export interface CircleSlotState {
  mainCard: CardInstance | null;
  stackUnder: CardInstance[];
  armsLeft: CardInstance | null;
  armsRight: CardInstance | null;
  markers: string[];
}

export interface PlayerBoardState {
  vCircle: CircleSlotState;
  rCircles: [
    CircleSlotState,
    CircleSlotState,
    CircleSlotState,
    CircleSlotState,
    CircleSlotState,
  ];
  orderZone: CardInstance[];
  orderGauges: Record<string, CardInstance[]>;
  bindZone: CardInstance[];
  damageZone: CardInstance[];
  deck: CardInstance[];
  rideDeck: CardInstance[];
  dropZone: CardInstance[];
  triggerZone: CardInstance[];
  hand: CardInstance[];
  energy: number;
  personaRide: boolean;
  divineSkillUsed: boolean;
}

export interface DeckEntry {
  cardId: string;
  count: number;
}

export interface DeckDefinition {
  id: string;
  name: string;
  leaderName: string;
  nation: Nation;
  mechanicTag: string;
  isPreset: boolean;
  rideDeck: string[]; // exact 4 cardIds (G0..G3)
  mainDeck: DeckEntry[]; // sum = 50
  updatedAt: number;
}

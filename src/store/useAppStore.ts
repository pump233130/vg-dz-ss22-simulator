import { create } from 'zustand';
import { CARD_CATALOG, PRESET_DECKS } from '../data/dzss22';
import { isFirebaseConfigured } from '../lib/firebase';
import {
  deleteDeckFromVault,
  saveCustomCardToVault,
  saveDeckToVault,
  subscribeVault,
} from '../services/deckVault';
import {
  AppView,
  CardDefinition,
  DeckDefinition,
  Nation,
  Phase,
} from '../types/vg';

interface AppState {
  view: AppView;
  selectedDeckId: string;
  editingDeckId: string;
  turn: number;
  phase: Phase;
  decks: DeckDefinition[];
  cards: Record<string, CardDefinition>;
  vaultMode: 'firebase' | 'local';
  vaultSynced: boolean;

  initVaultSync: () => () => void;
  setView: (view: AppView) => void;
  selectDeck: (deckId: string) => void;
  openDeckEditor: (deckId?: string) => void;
  setPhase: (phase: Phase) => void;
  nextPhase: () => void;
  adjustDeckCardCount: (deckId: string, cardId: string, delta: number) => void;
  setRideDeckSlot: (
    deckId: string,
    slotIndex: 0 | 1 | 2 | 3,
    cardId: string
  ) => void;
  renameDeck: (deckId: string, name: string) => void;
  createDeck: (name: string, nation: Nation) => string;
  duplicateDeck: (deckId: string) => string | null;
  deleteDeck: (deckId: string) => void;
  clearPresetDecks: () => void;
  restorePresetDecks: () => void;
  saveDeckNow: (deckId: string) => Promise<void>;
  saveCustomCard: (card: CardDefinition) => Promise<void>;
  importDeckBundle: (
    deck: DeckDefinition,
    extraCards?: CardDefinition[]
  ) => Promise<string>;
}

const PHASE_ORDER: Phase[] = ['STAND', 'DRAW', 'RIDE', 'MAIN', 'BATTLE', 'END'];
const DELETED_TOMBSTONE_TAG = '__DELETED__';

const makePresetTombstone = (deck: DeckDefinition): DeckDefinition => ({
  id: deck.id,
  name: deck.name,
  leaderName: '',
  nation: deck.nation,
  mechanicTag: DELETED_TOMBSTONE_TAG,
  isPreset: true,
  rideDeck: [],
  mainDeck: [],
  updatedAt: Date.now(),
});

const mergeDecks = (
  vaultDecks: Record<string, DeckDefinition>
): DeckDefinition[] => {
  const mergedPresets = PRESET_DECKS.filter(
    (p) => vaultDecks[p.id]?.mechanicTag !== DELETED_TOMBSTONE_TAG
  ).map((p) => vaultDecks[p.id] ?? p);
  const presetIds = new Set(PRESET_DECKS.map((p) => p.id));
  const customDecks = Object.values(vaultDecks)
    .filter(
      (d) => !presetIds.has(d.id) && d.mechanicTag !== DELETED_TOMBSTONE_TAG
    )
    .sort((a, b) => b.updatedAt - a.updatedAt);
  return [...customDecks, ...mergedPresets];
};

export const useAppStore = create<AppState>((set, get) => ({
  view: 'lobby',
  selectedDeckId: PRESET_DECKS[0].id,
  editingDeckId: PRESET_DECKS[0].id,
  turn: 1,
  phase: 'MAIN',
  decks: PRESET_DECKS,
  cards: CARD_CATALOG,
  vaultMode: isFirebaseConfigured ? 'firebase' : 'local',
  vaultSynced: false,

  initVaultSync: () => {
    const unsub = subscribeVault(
      (vaultDecks) => {
        set({
          decks: mergeDecks(vaultDecks),
          vaultSynced: true,
        });
      },
      (customCards) => {
        const mergedCards: Record<string, CardDefinition> = { ...CARD_CATALOG };
        for (const [id, c] of Object.entries(customCards)) {
          mergedCards[id] = {
            ...c,
            imageUrl: c.imageUrl || CARD_CATALOG[id]?.imageUrl,
          };
        }
        set({
          cards: mergedCards,
          vaultSynced: true,
        });
      }
    );
    return unsub;
  },

  setView: (view) => set({ view }),

  selectDeck: (deckId) => set({ selectedDeckId: deckId }),

  openDeckEditor: (deckId) => {
    const targetId = deckId ?? get().selectedDeckId;
    set({ editingDeckId: targetId, view: 'deckbuild' });
  },

  setPhase: (phase) => set({ phase }),

  nextPhase: () => {
    const { phase, turn } = get();
    const idx = PHASE_ORDER.indexOf(phase);
    if (idx === PHASE_ORDER.length - 1) {
      set({ phase: PHASE_ORDER[0], turn: turn + 1 });
    } else {
      set({ phase: PHASE_ORDER[idx + 1] });
    }
  },

  adjustDeckCardCount: (deckId, cardId, delta) => {
    let updatedDeck: DeckDefinition | null = null;
    set((state) => ({
      decks: state.decks.map((deck) => {
        if (deck.id !== deckId) return deck;
        const existing = deck.mainDeck.find((e) => e.cardId === cardId);
        let nextMain = deck.mainDeck;
        if (existing) {
          const nextCount = Math.max(0, existing.count + delta);
          nextMain =
            nextCount === 0
              ? deck.mainDeck.filter((e) => e.cardId !== cardId)
              : deck.mainDeck.map((e) =>
                  e.cardId === cardId ? { ...e, count: nextCount } : e
                );
        } else if (delta > 0) {
          nextMain = [...deck.mainDeck, { cardId, count: delta }];
        }
        updatedDeck = { ...deck, mainDeck: nextMain, updatedAt: Date.now() };
        return updatedDeck;
      }),
    }));
    if (updatedDeck) {
      saveDeckToVault(updatedDeck).catch(() => {});
    }
  },

  setRideDeckSlot: (deckId, slotIndex, cardId) => {
    let updatedDeck: DeckDefinition | null = null;
    set((state) => ({
      decks: state.decks.map((deck) => {
        if (deck.id !== deckId) return deck;
        const nextRide = [...deck.rideDeck];
        while (nextRide.length < 4) nextRide.push(cardId);
        nextRide[slotIndex] = cardId;
        updatedDeck = { ...deck, rideDeck: nextRide.slice(0, 4), updatedAt: Date.now() };
        return updatedDeck;
      }),
    }));
    if (updatedDeck) {
      saveDeckToVault(updatedDeck).catch(() => {});
    }
  },

  renameDeck: (deckId, name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    let updatedDeck: DeckDefinition | null = null;
    set((state) => ({
      decks: state.decks.map((d) => {
        if (d.id !== deckId) return d;
        updatedDeck = { ...d, name: trimmed, updatedAt: Date.now() };
        return updatedDeck;
      }),
    }));
    if (updatedDeck) {
      saveDeckToVault(updatedDeck).catch(() => {});
    }
  },

  createDeck: (name, nation) => {
    const id = `custom_deck_${Date.now()}`;
    const starter = PRESET_DECKS.find((d) => d.nation === nation) ?? PRESET_DECKS[0];
    const newDeck: DeckDefinition = {
      id,
      name: name.trim() || '新建自組牌組',
      leaderName: '自訂構築',
      nation,
      mechanicTag: '自訂構築',
      isPreset: false,
      rideDeck: [...starter.rideDeck],
      mainDeck: [
        { cardId: `${nation}_crit`, count: 8 },
        { cardId: `${nation}_draw`, count: 3 },
        { cardId: `${nation}_heal`, count: 4 },
        { cardId: `${nation}_over`, count: 1 },
        { cardId: `${nation}_pg`, count: 4 },
      ],
      updatedAt: Date.now(),
    };
    set((state) => ({
      decks: [newDeck, ...state.decks],
      editingDeckId: id,
      selectedDeckId: id,
    }));
    saveDeckToVault(newDeck).catch(() => {});
    return id;
  },

  duplicateDeck: (deckId) => {
    const source = get().decks.find((d) => d.id === deckId);
    if (!source) return null;
    const id = `custom_deck_${Date.now()}`;
    const copy: DeckDefinition = {
      ...structuredClone(source),
      id,
      name: `${source.name} (複本)`,
      isPreset: false,
      updatedAt: Date.now(),
    };
    set((state) => ({
      decks: [copy, ...state.decks],
      editingDeckId: id,
      selectedDeckId: id,
    }));
    saveDeckToVault(copy).catch(() => {});
    return id;
  },

  deleteDeck: (deckId) => {
    const target = get().decks.find((d) => d.id === deckId);
    if (!target) return;

    if (target.isPreset) {
      saveDeckToVault(makePresetTombstone(target)).catch(() => {});
    } else {
      deleteDeckFromVault(deckId).catch(() => {});
    }

    set((state) => {
      const remaining = state.decks.filter((d) => d.id !== deckId);
      const fallbackId = remaining[0]?.id ?? '';
      return {
        decks: remaining,
        selectedDeckId:
          state.selectedDeckId === deckId ? fallbackId : state.selectedDeckId,
        editingDeckId:
          state.editingDeckId === deckId ? fallbackId : state.editingDeckId,
        view: remaining.length === 0 && state.view === 'deckbuild' ? 'lobby' : state.view,
      };
    });
  },

  clearPresetDecks: () => {
    const presetsToDelete = get().decks.filter((d) => d.isPreset);
    if (presetsToDelete.length === 0) return;

    for (const p of presetsToDelete) {
      saveDeckToVault(makePresetTombstone(p)).catch(() => {});
    }

    set((state) => {
      const remaining = state.decks.filter((d) => !d.isPreset);
      const fallbackId = remaining[0]?.id ?? '';
      return {
        decks: remaining,
        selectedDeckId:
          remaining.some((d) => d.id === state.selectedDeckId)
            ? state.selectedDeckId
            : fallbackId,
        editingDeckId:
          remaining.some((d) => d.id === state.editingDeckId)
            ? state.editingDeckId
            : fallbackId,
      };
    });
  },

  restorePresetDecks: () => {
    const existingIds = new Set(get().decks.map((d) => d.id));
    const missingPresets = PRESET_DECKS.filter((p) => !existingIds.has(p.id));
    if (missingPresets.length === 0) return;

    for (const p of missingPresets) {
      deleteDeckFromVault(p.id).catch(() => {});
    }

    set((state) => {
      const customDecks = state.decks.filter((d) => !d.isPreset);
      const byId = new Map(state.decks.filter((d) => d.isPreset).map((d) => [d.id, d]));
      const restoredPresets = PRESET_DECKS.map((p) => byId.get(p.id) ?? p);
      const nextDecks = [...customDecks, ...restoredPresets];
      const fallbackId = nextDecks[0]?.id ?? '';
      return {
        decks: nextDecks,
        selectedDeckId: state.selectedDeckId || fallbackId,
        editingDeckId: state.editingDeckId || fallbackId,
      };
    });
  },

  saveDeckNow: async (deckId) => {
    const deck = get().decks.find((d) => d.id === deckId);
    if (!deck) return;
    const stamped = { ...deck, updatedAt: Date.now() };
    set((state) => ({
      decks: state.decks.map((d) => (d.id === deckId ? stamped : d)),
    }));
    await saveDeckToVault(stamped);
  },

  saveCustomCard: async (card) => {
    set((state) => ({
      cards: { ...state.cards, [card.id]: card },
    }));
    await saveCustomCardToVault(card);
  },

  importDeckBundle: async (deck, extraCards = []) => {
    const nextCards = { ...get().cards };
    for (const c of extraCards) {
      nextCards[c.id] = c;
    }
    set((state) => ({
      cards: nextCards,
      decks: [deck, ...state.decks],
      editingDeckId: deck.id,
      selectedDeckId: deck.id,
    }));
    await Promise.all([
      saveDeckToVault(deck),
      ...extraCards.map((c) => saveCustomCardToVault(c)),
    ]);
    return deck.id;
  },
}));

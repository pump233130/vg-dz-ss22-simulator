import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { CardDefinition, DeckDefinition } from '../types/vg';

const LS_DECKS_KEY = 'vg_dzss22_decks_v1';
const LS_CUSTOM_CARDS_KEY = 'vg_dzss22_custom_cards_v1';

const readLocalJson = <T>(key: string, fallback: T): T => {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const writeLocalJson = (key: string, value: unknown) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore localStorage quota overflow gracefully
  }
};

export const getLocalSavedDecks = (): Record<string, DeckDefinition> =>
  readLocalJson<Record<string, DeckDefinition>>(LS_DECKS_KEY, {});

export const getLocalCustomCards = (): Record<string, CardDefinition> =>
  readLocalJson<Record<string, CardDefinition>>(LS_CUSTOM_CARDS_KEY, {});

export async function saveDeckToVault(deck: DeckDefinition): Promise<void> {
  const cached = getLocalSavedDecks();
  cached[deck.id] = deck;
  writeLocalJson(LS_DECKS_KEY, cached);

  if (db) {
    await setDoc(doc(db, 'decks', deck.id), deck);
  }
}

export async function deleteDeckFromVault(deckId: string): Promise<void> {
  const cached = getLocalSavedDecks();
  delete cached[deckId];
  writeLocalJson(LS_DECKS_KEY, cached);

  if (db) {
    await deleteDoc(doc(db, 'decks', deckId));
  }
}

export async function saveCustomCardToVault(
  card: CardDefinition
): Promise<void> {
  const cached = getLocalCustomCards();
  cached[card.id] = card;
  writeLocalJson(LS_CUSTOM_CARDS_KEY, cached);

  if (db) {
    await setDoc(doc(db, 'customCards', card.id), card);
  }
}

export async function deleteCustomCardFromVault(cardId: string): Promise<void> {
  const cached = getLocalCustomCards();
  delete cached[cardId];
  writeLocalJson(LS_CUSTOM_CARDS_KEY, cached);

  if (db) {
    await deleteDoc(doc(db, 'customCards', cardId));
  }
}

export function subscribeVault(
  onDecks: (decks: Record<string, DeckDefinition>) => void,
  onCustomCards: (cards: Record<string, CardDefinition>) => void
): () => void {
  onDecks(getLocalSavedDecks());
  onCustomCards(getLocalCustomCards());

  if (!isFirebaseConfigured || !db) {
    return () => {};
  }

  const unsubDecks = onSnapshot(collection(db, 'decks'), (snap) => {
    const map: Record<string, DeckDefinition> = {};
    snap.forEach((d) => {
      map[d.id] = d.data() as DeckDefinition;
    });
    writeLocalJson(LS_DECKS_KEY, map);
    onDecks(map);
  });

  const unsubCards = onSnapshot(collection(db, 'customCards'), (snap) => {
    const map: Record<string, CardDefinition> = {};
    snap.forEach((d) => {
      map[d.id] = d.data() as CardDefinition;
    });
    writeLocalJson(LS_CUSTOM_CARDS_KEY, map);
    onCustomCards(map);
  });

  return () => {
    unsubDecks();
    unsubCards();
  };
}

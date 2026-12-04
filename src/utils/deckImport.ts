import {
  CardDefinition,
  DeckDefinition,
  DeckEntry,
  Nation,
} from '../types/vg';
import { resolveCardImageUrl } from '../data/dzss22Images';

export interface DeckExportBundle {
  version: 1;
  deck: DeckDefinition;
  customCards: CardDefinition[];
}

export function exportDeckBundle(
  deck: DeckDefinition,
  cardsCatalog: Record<string, CardDefinition>
): DeckExportBundle {
  const usedIds = new Set<string>([
    ...deck.rideDeck,
    ...deck.mainDeck.map((e) => e.cardId),
  ]);
  const customCards: CardDefinition[] = [];
  for (const id of usedIds) {
    const c = cardsCatalog[id];
    if (c && (id.startsWith('custom_') || Boolean(c.imageUrl?.startsWith('data:')))) {
      customCards.push(c);
    }
  }
  return { version: 1, deck, customCards };
}

export function parseDeckLogInput(
  rawText: string,
  catalog: Record<string, CardDefinition>,
  fallbackNation: Nation,
  deckNameInput?: string
): { deck: DeckDefinition; extraCards: CardDefinition[] } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('請貼上 Deck Log 卡表或 JSON 內容');
  }

  // Case 1: Exported JSON bundle or Deck Log API JSON
  if (trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed) as Partial<DeckExportBundle> & {
      title?: string;
      name?: string;
      list?: Array<{
        name?: string;
        num?: number;
        grade?: number | string;
        card_number?: string;
        img?: string;
        card_kind?: number;
        is_over?: boolean;
      }>;
      sub_list?: Array<{
        name?: string;
        num?: number;
        grade?: number | string;
        card_number?: string;
        img?: string;
        card_kind?: number;
        is_over?: boolean;
      }>;
      p_list?: Array<{
        name?: string;
        num?: number;
        grade?: number | string;
        card_number?: string;
        img?: string;
        card_kind?: number;
        is_over?: boolean;
      }>;
      ride_list?: Array<{
        name?: string;
        grade?: number | string;
        card_number?: string;
        img?: string;
        card_kind?: number;
        is_over?: boolean;
      }>;
    };

    if (parsed.deck && Array.isArray(parsed.deck.mainDeck)) {
      const importedDeck: DeckDefinition = {
        ...parsed.deck,
        id: `custom_deck_${Date.now()}`,
        isPreset: false,
        updatedAt: Date.now(),
      };
      return {
        deck: importedDeck,
        extraCards: Array.isArray(parsed.customCards) ? parsed.customCards : [],
      };
    }

    // Bushiroad Deck Log API view JSON shape
    if (Array.isArray(parsed.list)) {
      const extraCards: CardDefinition[] = [];
      const catalogByName = new Map<string, CardDefinition>();
      for (const c of Object.values(catalog)) {
        catalogByName.set(c.name.toLowerCase(), c);
      }

      const resolveOrCreate = (item: {
        name?: string;
        grade?: number | string;
        card_number?: string;
        img?: string;
        card_kind?: number;
        is_over?: boolean;
      }): string => {
        const name = (item.name || item.card_number || '未知卡牌').trim();
        const resolvedImg = resolveCardImageUrl(item.img);
        const existing = catalogByName.get(name.toLowerCase());
        if (existing) {
          if (resolvedImg && !existing.imageUrl) {
            const updated: CardDefinition = { ...existing, imageUrl: resolvedImg };
            extraCards.push(updated);
            catalogByName.set(name.toLowerCase(), updated);
          }
          return existing.id;
        }

        const rawGrade = Number(item.grade);
        const gradeNum = Number.isFinite(rawGrade) ? rawGrade : 0;
        const id = `custom_dl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const created: CardDefinition = {
          id,
          name,
          grade: gradeNum,
          power: gradeNum >= 3 ? 13000 : gradeNum === 2 ? 10000 : 8000,
          shield: gradeNum >= 3 ? 0 : 5000,
          critical: 1,
          nation: fallbackNation,
          category:
            item.card_kind === 3
              ? 'order'
              : item.card_kind === 2
                ? 'trigger'
                : 'normal',
          triggerType: item.is_over ? 'over' : 'none',
          skillText: `由 Deck Log 匯入 (${item.card_number ?? ''})`,
          imageUrl: resolvedImg,
        };
        extraCards.push(created);
        catalogByName.set(name.toLowerCase(), created);
        return id;
      };

      const rawRide =
        Array.isArray(parsed.p_list) && parsed.p_list.length > 0
          ? parsed.p_list
              .filter((r) => r.card_kind !== 9 && Number.isFinite(Number(r.grade)))
              .sort((a, b) => Number(a.grade) - Number(b.grade))
          : Array.isArray(parsed.sub_list) && parsed.sub_list.length > 0
            ? parsed.sub_list
            : parsed.ride_list || [];
      const rideDeck = rawRide.slice(0, 4).map(resolveOrCreate);
      const mainMap = new Map<string, number>();
      for (const row of parsed.list) {
        const cid = resolveOrCreate(row);
        mainMap.set(cid, (mainMap.get(cid) ?? 0) + Number(row.num ?? 1));
      }

      const mainDeck: DeckEntry[] = [...mainMap.entries()].map(([cardId, count]) => ({
        cardId,
        count,
      }));

      return {
        deck: {
          id: `custom_deck_${Date.now()}`,
          name: deckNameInput?.trim() || parsed.title || parsed.name || '匯入牌組',
          leaderName: 'Deck Log 匯入',
          nation: fallbackNation,
          mechanicTag: 'Deck Log 匯入',
          isPreset: false,
          rideDeck,
          mainDeck,
          updatedAt: Date.now(),
        },
        extraCards,
      };
    }
  }

  // Case 2: Plain-text Deck Log list ("4x 卡名", "卡名 ×4", "4 卡名")
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const catalogValues = Object.values(catalog);
  const extraCards: CardDefinition[] = [];
  const rideDeck: string[] = [];
  const mainCounts = new Map<string, number>();

  let section: 'ride' | 'main' = 'main';

  for (const line of lines) {
    if (/^ride\s*deck|ライドデッキ/i.test(line)) {
      section = 'ride';
      continue;
    }
    if (/^main\s*deck|メインデッキ/i.test(line)) {
      section = 'main';
      continue;
    }

    let qty = 1;
    let namePart = line;

    const prefixMatch = line.match(/^(\d+)\s*[x×*]?\s+(.+)$/i);
    const suffixMatch = line.match(/^(.+?)\s*[x×*]\s*(\d+)$/i);

    if (prefixMatch) {
      qty = Math.max(1, parseInt(prefixMatch[1], 10));
      namePart = prefixMatch[2].trim();
    } else if (suffixMatch) {
      namePart = suffixMatch[1].trim();
      qty = Math.max(1, parseInt(suffixMatch[2], 10));
    }

    if (!namePart) continue;

    const matched =
      catalogValues.find(
        (c) => c.name.toLowerCase() === namePart.toLowerCase()
      ) ??
      catalogValues.find((c) =>
        c.name.toLowerCase().includes(namePart.toLowerCase())
      );

    let cardId: string;
    if (matched) {
      cardId = matched.id;
    } else {
      const existingNew = extraCards.find(
        (c) => c.name.toLowerCase() === namePart.toLowerCase()
      );
      if (existingNew) {
        cardId = existingNew.id;
      } else {
        cardId = `custom_imp_${Date.now()}_${extraCards.length}`;
        extraCards.push({
          id: cardId,
          name: namePart,
          grade: section === 'ride' ? Math.min(3, rideDeck.length) : 2,
          power: section === 'ride' && rideDeck.length >= 3 ? 13000 : 10000,
          shield: 5000,
          critical: 1,
          nation: fallbackNation,
          category: 'normal',
          triggerType: 'none',
          skillText: '文字卡表匯入卡牌（可於卡組編輯器自訂圖與數值）。',
        });
      }
    }

    if (section === 'ride' && rideDeck.length < 4) {
      rideDeck.push(cardId);
    } else {
      mainCounts.set(cardId, (mainCounts.get(cardId) ?? 0) + qty);
    }
  }

  const mainDeck: DeckEntry[] = [...mainCounts.entries()].map(([cardId, count]) => ({
    cardId,
    count,
  }));

  if (rideDeck.length === 0 && mainDeck.length === 0) {
    throw new Error('未能識別任何卡牌行，請使用「4x 卡名」或 JSON 格式');
  }

  return {
    deck: {
      id: `custom_deck_${Date.now()}`,
      name: deckNameInput?.trim() || '匯入牌組',
      leaderName: '文字卡表匯入',
      nation: fallbackNation,
      mechanicTag: '自訂匯入',
      isPreset: false,
      rideDeck,
      mainDeck,
      updatedAt: Date.now(),
    },
    extraCards,
  };
}

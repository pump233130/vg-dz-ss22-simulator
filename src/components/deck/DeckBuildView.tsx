import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Search,
  Plus,
  Minus,
  Upload,
  Download,
  Save,
  CopyPlus,
  Trash2,
  Pencil,
  Check,
  FilePlus2,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import {
  CardDefinition,
  NATION_LABELS_EN,
  NATION_LABELS_ZH,
  Nation,
} from '../../types/vg';
import { CardHoverZoom, HoverZoomTarget } from '../ui/CardHoverZoom';
import { CustomCardModal } from './CustomCardModal';
import { DeckImportModal } from './DeckImportModal';

const ALL_NATIONS: Array<'all' | Nation> = [
  'all',
  'dragon_empire',
  'dark_states',
  'brandt_gate',
  'keter_sanctuary',
  'stoicheia',
  'lyrical_monasterio',
];

export const DeckBuildView: React.FC = () => {
  const {
    decks,
    cards,
    editingDeckId,
    setView,
    selectDeck,
    adjustDeckCardCount,
    setRideDeckSlot,
    renameDeck,
    createDeck,
    duplicateDeck,
    deleteDeck,
    saveDeckNow,
    vaultMode,
  } = useAppStore();

  const rawDeck = decks.find((d) => d.id === editingDeckId) ?? decks[0];
  const deck = rawDeck ?? {
    id: '__empty__',
    name: '目前無卡組',
    leaderName: '',
    nation: 'dragon_empire' as Nation,
    mechanicTag: '',
    isPreset: false,
    rideDeck: [],
    mainDeck: [],
    updatedAt: 0,
  };

  const [selectedCardId, setSelectedCardId] = useState<string>(
    deck.rideDeck[3] ?? deck.rideDeck[0]
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [nationFilter, setNationFilter] = useState<'all' | Nation>(deck.nation);
  const [gradeFilter, setGradeFilter] = useState<number | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(deck.name);

  const [customModalMode, setCustomModalMode] = useState<
    'closed' | 'new' | 'edit'
  >('closed');
  const [importTab, setImportTab] = useState<'decklog' | 'json' | 'export' | null>(
    null
  );
  const [hoverZoom, setHoverZoom] = useState<HoverZoomTarget | null>(null);

  const handleHoverZoom = (card: CardDefinition | null, rect?: DOMRect) => {
    setHoverZoom(card && rect ? { card, rect } : null);
  };

  const selectedCard = cards[selectedCardId] ?? cards[deck.rideDeck[3]] ?? Object.values(cards)[0];

  const mainCount = useMemo(
    () => deck.mainDeck.reduce((acc, e) => acc + e.count, 0),
    [deck.mainDeck]
  );

  const deckStats = useMemo(() => {
    const grades = [0, 0, 0, 0, 0];
    let crit = 0;
    let draw = 0;
    let front = 0;
    let heal = 0;
    let over = 0;
    let order = 0;

    for (const id of deck.rideDeck) {
      const c = cards[id];
      if (!c) continue;
      grades[Math.min(4, c.grade)] += 1;
    }
    for (const entry of deck.mainDeck) {
      const c = cards[entry.cardId];
      if (!c) continue;
      grades[Math.min(4, c.grade)] += entry.count;
      if (c.triggerType === 'critical') crit += entry.count;
      if (c.triggerType === 'draw') draw += entry.count;
      if (c.triggerType === 'front') front += entry.count;
      if (c.triggerType === 'heal') heal += entry.count;
      if (c.triggerType === 'over') over += entry.count;
      if (c.category === 'order') order += entry.count;
    }
    const maxGradeBar = Math.max(1, ...grades);
    return { grades, maxGradeBar, crit, draw, front, heal, over, order };
  }, [deck, cards]);

  const countMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of deck.mainDeck) map[e.cardId] = e.count;
    return map;
  }, [deck.mainDeck]);

  const catalogList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return Object.values(cards).filter((c) => {
      if (c.isToken) return false;
      if (nationFilter !== 'all' && c.nation !== nationFilter) return false;
      if (gradeFilter !== null && c.grade !== gradeFilter) return false;
      if (q) {
        return (
          c.name.toLowerCase().includes(q) ||
          c.skillText.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [cards, nationFilter, gradeFilter, searchQuery]);

  const flashNotice = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 2600);
  };

  const commitName = () => {
    if (nameDraft.trim()) {
      renameDeck(deck.id, nameDraft.trim());
      flashNotice('已更新牌組名稱');
    }
    setEditingName(false);
  };

  if (!rawDeck) {
    return (
      <div className="w-[1920px] h-[1080px] bg-[#111317] flex flex-col items-center justify-center gap-[18px] text-[#E6E9EF]">
        <div className="text-[20px] font-bold">目前卡組庫為空</div>
        <button
          onClick={() => setView('lobby')}
          className="vg-silver-btn px-[22px] py-[10px] rounded-[6px] text-[14px] font-bold cursor-pointer"
        >
          返回對戰大廳
        </button>
      </div>
    );
  }

  return (
    <div
      className="relative w-[1920px] h-[1080px] overflow-hidden select-none"
      style={{
        background:
          'radial-gradient(ellipse at 50% 45%, #1D1F24 0%, #141518 60%, #0D0E10 100%)',
      }}
    >
      {/* Subtle Horizontal Hairlines */}
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        fill="none"
        className="absolute inset-0 pointer-events-none"
      >
        <g opacity="0.28" stroke="#6E7480" strokeWidth="1">
          <line x1="0" y1="86" x2="1920" y2="86" />
          <path d="M1240 60 L1320 60 L1350 86" />
          <line x1="452" y1="364" x2="1236" y2="364" strokeDasharray="4 4" />
        </g>
      </svg>

      {/* Top Header Bar */}
      <header className="relative h-[86px] px-[32px] flex items-center justify-between">
        <div className="flex items-center gap-[14px]">
          <button
            onClick={() => setView('lobby')}
            className="vg-metal-btn px-[14px] py-[9px] rounded-[5px] flex items-center gap-[6px] text-[13px] font-bold text-[#E6E9EF] cursor-pointer"
          >
            <ArrowLeft className="w-[15px] h-[15px]" />
            返回大廳
          </button>

          <h1 className="font-display text-[30px] font-extrabold tracking-[0.04em] text-[#E6E9EF]">
            DECK BUILD
          </h1>

          <span className="px-[14px] py-[5px] rounded-[4px] bg-[#262930] border-[1.5px] border-[#9AA1AE] font-display text-[13px] font-bold text-[#E6E9EF]">
            Standard
          </span>

          {editingName ? (
            <div className="flex items-center gap-[6px]">
              <input
                autoFocus
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitName();
                  if (e.key === 'Escape') setEditingName(false);
                }}
                className="px-[10px] py-[5px] rounded bg-[#17191E] border border-[#D4D8DF] text-[18px] font-bold text-white outline-none"
              />
              <button
                onClick={commitName}
                className="vg-silver-btn p-[6px] rounded cursor-pointer"
              >
                <Check className="w-[14px] h-[14px]" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setNameDraft(deck.name);
                setEditingName(true);
              }}
              className="flex items-center gap-[8px] text-[20px] font-bold text-[#D4D8DF] hover:text-white pl-[4px] cursor-pointer"
              title="點擊更改牌組名稱"
            >
              <span>{deck.name}</span>
              <Pencil className="w-[14px] h-[14px] text-[#8B929E]" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-[10px]">
          {statusNotice && (
            <span className="px-[12px] py-[6px] rounded-[4px] bg-[#1E2025] border border-[#9AA1AE] text-[12px] text-[#E6E9EF]">
              {statusNotice}
            </span>
          )}
          <button
            onClick={() => {
              const nid = createDeck('新建自組牌組', deck.nation);
              flashNotice(`已建立新牌組 (${nid.slice(-4)})`);
            }}
            className="vg-metal-btn px-[12px] py-[9px] rounded-[5px] flex items-center gap-[5px] text-[12px] font-bold text-[#E6E9EF] cursor-pointer"
          >
            <FilePlus2 className="w-[14px] h-[14px]" />
            新建
          </button>
          <button
            onClick={() => {
              duplicateDeck(deck.id);
              flashNotice('已複製牌組為自訂版本');
            }}
            className="vg-metal-btn px-[12px] py-[9px] rounded-[5px] flex items-center gap-[5px] text-[12px] font-bold text-[#E6E9EF] cursor-pointer"
          >
            <CopyPlus className="w-[14px] h-[14px]" />
            複製
          </button>
          <button
            onClick={() => {
              if (window.confirm(`確定刪除卡組「${deck.name}」？`)) {
                deleteDeck(deck.id);
                flashNotice('已刪除卡組');
              }
            }}
            className="vg-metal-btn px-[12px] py-[9px] rounded-[5px] flex items-center gap-[5px] text-[12px] font-bold text-[#9AA1AE] hover:text-white cursor-pointer"
          >
            <Trash2 className="w-[14px] h-[14px]" />
            刪除
          </button>
          <button
            onClick={() => setImportTab('decklog')}
            className="vg-metal-btn px-[13px] py-[9px] rounded-[5px] flex items-center gap-[6px] text-[12px] font-bold text-[#E6E9EF] cursor-pointer"
          >
            <Upload className="w-[14px] h-[14px]" />
            匯入 Deck Log / JSON
          </button>
          <button
            onClick={() => setImportTab('export')}
            className="vg-metal-btn px-[13px] py-[9px] rounded-[5px] flex items-center gap-[6px] text-[12px] font-bold text-[#B8BFC9] cursor-pointer"
          >
            <Download className="w-[14px] h-[14px]" />
            匯出 JSON
          </button>
          <button
            onClick={async () => {
              selectDeck(deck.id);
              await saveDeckNow(deck.id);
              flashNotice(
                vaultMode === 'firebase'
                  ? `已儲存「${deck.name}」至 Firebase 共用庫`
                  : `已儲存「${deck.name}」至本機資料庫`
              );
            }}
            className="vg-metal-btn px-[15px] py-[9px] rounded-[5px] border-[#D4D8DF] flex items-center gap-[6px] text-[13px] font-bold text-white cursor-pointer"
          >
            <Save className="w-[14px] h-[14px]" />
            儲存至共用庫
          </button>
        </div>
      </header>

      {/* Main 3-Column Body */}
      <div className="px-[46px] pt-[16px] flex gap-[40px]">
        {/* Left Column: Selected Card Preview + DECK DATA */}
        <div className="w-[368px] shrink-0 flex flex-col gap-[12px]">
          <div className="vg-bevel-outer rounded-[8px] p-[6px]">
            <div className="vg-recessed-well rounded-[5px] p-[16px]">
              <div
                className="relative w-full h-[376px] rounded-[8px] border-[1.5px] border-[#9AA1AE] overflow-hidden p-[14px] flex flex-col justify-between"
                style={{
                  background:
                    'linear-gradient(150deg, #2B2F37 0%, #1B1D22 58%, #111215 100%)',
                }}
              >
                {selectedCard?.imageUrl ? (
                  <img
                    src={selectedCard.imageUrl}
                    alt={selectedCard.name}
                    onMouseEnter={(e) =>
                      handleHoverZoom(
                        selectedCard,
                        e.currentTarget.getBoundingClientRect()
                      )
                    }
                    onMouseLeave={() => handleHoverZoom(null)}
                    className="absolute inset-0 w-full h-full object-contain bg-[#111215]"
                  />
                ) : (
                  <>
                    <div className="relative flex items-start justify-between">
                      <span className="font-display text-[26px] font-extrabold text-[#E6E9EF] drop-shadow">
                        G{selectedCard?.grade ?? 0}
                      </span>
                      <span className="px-[8px] py-[3px] rounded-[4px] bg-[#121417]/85 border border-[#525866] font-display text-[10px] font-bold text-[#9AA1AE]">
                        {selectedCard?.category.toUpperCase()}
                      </span>
                    </div>

                    <div className="relative rounded-[6px] bg-[#0E1013]/92 border border-[#525866] p-[12px] flex flex-col gap-[8px]">
                      <p className="text-[11px] leading-[1.45] text-[#B8BFC9] whitespace-pre-line max-h-[82px] overflow-y-auto vg-scrollbar">
                        {selectedCard?.skillText}
                      </p>
                      <div className="text-[13px] font-bold text-white truncate">
                        {selectedCard?.name}
                      </div>
                      <div className="font-display text-[13px] font-extrabold text-[#D4D8DF] flex items-center justify-between">
                        <span>PWR {selectedCard?.power ?? 0}</span>
                        <span>
                          {selectedCard ? NATION_LABELS_EN[selectedCard.nation] : ''}
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-[6px]">
            <button
              onClick={() => setCustomModalMode('edit')}
              className="vg-metal-btn flex-1 py-[7px] rounded-[5px] text-[12px] font-bold text-[#E6E9EF] cursor-pointer"
            >
              編輯卡圖 / 資料
            </button>
            <div className="flex gap-[4px]">
              {([0, 1, 2, 3] as const).map((slotIdx) => (
                <button
                  key={slotIdx}
                  onClick={() => {
                    if (selectedCard) {
                      setRideDeckSlot(deck.id, slotIdx, selectedCard.id);
                      flashNotice(`已將「${selectedCard.name}」設為 Ride G${slotIdx}`);
                    }
                  }}
                  title={`設為 Ride Deck G${slotIdx}`}
                  className="px-[8px] py-[7px] rounded-[5px] bg-[#1B1D22] border border-[#525866] font-display text-[10px] font-bold text-[#B8BFC9] hover:border-white hover:text-white cursor-pointer"
                >
                  R{slotIdx}
                </button>
              ))}
            </div>
          </div>

          {/* DECK DATA */}
          <div className="vg-bevel-outer rounded-[8px] p-[6px] flex-1">
            <div className="vg-recessed-well rounded-[5px] p-[16px] h-[396px] flex flex-col justify-between">
              <div className="font-display text-[14px] font-bold text-[#B8BFC9]">
                DECK DATA
              </div>

              <div className="flex items-end justify-around h-[196px] px-[12px]">
                {deckStats.grades.map((gCount, gradeIdx) => {
                  const pct = Math.max(
                    4,
                    Math.round((gCount / deckStats.maxGradeBar) * 145)
                  );
                  return (
                    <div key={gradeIdx} className="flex flex-col items-center gap-[8px]">
                      <div
                        style={{
                          height: pct,
                          background:
                            'linear-gradient(180deg, #D4D8DF 0%, #484E5A 100%)',
                        }}
                        className="w-[22px] rounded-[3px] transition-all duration-300"
                      />
                      <div className="text-center font-display leading-[1.2]">
                        <div className="text-[12px] font-bold text-[#9AA1AE]">
                          G{gradeIdx}
                        </div>
                        <div className="text-[13px] font-extrabold text-[#E6E9EF]">
                          {gCount}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-6 gap-[8px]">
                {[
                  ['Crit', deckStats.crit],
                  ['Draw', deckStats.draw],
                  ['Front', deckStats.front],
                  ['Heal', deckStats.heal],
                  ['Over', deckStats.over],
                  ['Order', deckStats.order],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    className="rounded-[4px] bg-[#1A1C21] border border-[#525866] py-[5px] flex flex-col items-center"
                  >
                    <span className="font-display text-[10px] font-bold text-[#9AA1AE]">
                      {label}
                    </span>
                    <span className="font-display text-[14px] font-extrabold text-[#E6E9EF]">
                      {val}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Center Column: RIDE DECK (4) + MAIN DECK (50) */}
        <div className="w-[782px] shrink-0 flex flex-col gap-[12px]">
          <div
            className="h-[38px] px-[16px] rounded-[5px] border border-[#7A818E]/60 flex items-center justify-between"
            style={{
              background:
                'linear-gradient(90deg, #31353E 0%, #202329 65%, #15171B 100%)',
            }}
          >
            <span className="text-[15px] font-bold text-[#E6E9EF]">
              RIDE DECK 騎乘牌組
            </span>
            <span className="font-display text-[18px] font-extrabold text-white">
              {deck.rideDeck.length}
            </span>
          </div>

          <div className="vg-bevel-outer rounded-[8px] p-[6px]">
            <div className="vg-recessed-well rounded-[5px] p-[12px] grid grid-cols-4 gap-[16px]">
              {deck.rideDeck.map((cardId, idx) => {
                const c = cards[cardId];
                const isSelected = selectedCardId === cardId;
                return (
                  <button
                    key={`${cardId}-${idx}`}
                    onClick={() => setSelectedCardId(cardId)}
                    onMouseEnter={(e) => {
                      if (c) {
                        handleHoverZoom(c, e.currentTarget.getBoundingClientRect());
                      }
                    }}
                    onMouseLeave={() => handleHoverZoom(null)}
                    style={{
                      background:
                        'linear-gradient(155deg, #2B2F37 0%, #15171B 100%)',
                    }}
                    className={`relative h-[156px] rounded-[5px] overflow-hidden p-[8px] text-left flex flex-col justify-between cursor-pointer transition-all ${
                      isSelected
                        ? 'border-2 border-white shadow-[0_0_12px_rgba(255,255,255,0.22)]'
                        : 'border border-[#6E7480] hover:border-[#B8BFC9]'
                    }`}
                  >
                    {c?.imageUrl ? (
                      <>
                        <img
                          src={c.imageUrl}
                          alt={c.name}
                          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                        />
                        <div className="relative mt-auto self-end px-[6px] py-[1px] rounded bg-[#0E1013]/85 border border-[#525866] font-display text-[14px] font-extrabold text-white">
                          ×1
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="relative font-display text-[11px] font-bold text-[#B8BFC9]">
                          G{c?.grade ?? idx}
                        </div>
                        <div className="relative text-[11px] font-medium text-[#D4D8DF] line-clamp-2 leading-[1.3]">
                          {c?.name}
                        </div>
                        <div className="relative font-display text-[17px] font-extrabold text-white text-right">
                          ×1
                        </div>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="mt-[10px] h-[38px] px-[16px] rounded-[5px] border border-[#7A818E]/60 flex items-center justify-between"
            style={{
              background:
                'linear-gradient(90deg, #31353E 0%, #202329 65%, #15171B 100%)',
            }}
          >
            <span className="text-[15px] font-bold text-[#E6E9EF]">
              MAIN DECK 主牌組
            </span>
            <span className="font-display text-[18px] font-extrabold text-white">
              {mainCount}
            </span>
          </div>

          <div className="vg-bevel-outer rounded-[8px] p-[6px]">
            <div className="vg-recessed-well rounded-[5px] p-[16px] h-[592px] overflow-y-auto vg-scrollbar">
              <div className="grid grid-cols-6 gap-[12px]">
                {deck.mainDeck.map((entry) => {
                  const c = cards[entry.cardId];
                  const isSelected = selectedCardId === entry.cardId;
                  return (
                    <div
                      key={entry.cardId}
                      onClick={() => setSelectedCardId(entry.cardId)}
                      onMouseEnter={(e) => {
                        if (c) {
                          handleHoverZoom(c, e.currentTarget.getBoundingClientRect());
                        }
                      }}
                      onMouseLeave={() => handleHoverZoom(null)}
                      style={{
                        background:
                          'linear-gradient(155deg, #2B2F37 0%, #15171B 100%)',
                      }}
                      className={`group relative h-[166px] rounded-[5px] overflow-hidden p-[8px] flex flex-col justify-between cursor-pointer transition-all ${
                        isSelected
                          ? 'border-2 border-white'
                          : 'border border-[#6E7480] hover:border-[#B8BFC9]'
                      }`}
                    >
                      {c?.imageUrl ? (
                        <>
                          <img
                            src={c.imageUrl}
                            alt={c.name}
                            loading="lazy"
                            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                          />
                          <div className="relative flex justify-end">
                            <div className="opacity-0 group-hover:opacity-100 flex gap-[3px] transition-opacity">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  adjustDeckCardCount(deck.id, entry.cardId, -1);
                                }}
                                className="w-[18px] h-[18px] rounded bg-[#111214]/90 border border-[#7A818E] flex items-center justify-center text-white hover:border-white cursor-pointer"
                              >
                                <Minus className="w-[10px] h-[10px]" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  adjustDeckCardCount(deck.id, entry.cardId, 1);
                                }}
                                className="w-[18px] h-[18px] rounded bg-[#111214]/90 border border-[#7A818E] flex items-center justify-center text-white hover:border-white cursor-pointer"
                              >
                                <Plus className="w-[10px] h-[10px]" />
                              </button>
                            </div>
                          </div>
                          <div className="relative self-end px-[6px] py-[1px] rounded bg-[#0E1013]/85 border border-[#525866] font-display text-[15px] font-extrabold text-white">
                            ×{entry.count}
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="relative flex items-center justify-between">
                            <span className="font-display text-[11px] font-bold text-[#B8BFC9]">
                              G{c?.grade ?? 0}
                            </span>
                            <div className="opacity-0 group-hover:opacity-100 flex gap-[3px] transition-opacity">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  adjustDeckCardCount(deck.id, entry.cardId, -1);
                                }}
                                className="w-[18px] h-[18px] rounded bg-[#111214] border border-[#7A818E] flex items-center justify-center text-white hover:border-white cursor-pointer"
                              >
                                <Minus className="w-[10px] h-[10px]" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  adjustDeckCardCount(deck.id, entry.cardId, 1);
                                }}
                                className="w-[18px] h-[18px] rounded bg-[#111214] border border-[#7A818E] flex items-center justify-center text-white hover:border-white cursor-pointer"
                              >
                                <Plus className="w-[10px] h-[10px]" />
                              </button>
                            </div>
                          </div>

                          <div className="relative text-[11px] text-[#D4D8DF] line-clamp-2 leading-[1.25]">
                            {c?.name}
                          </div>

                          <div className="relative font-display text-[18px] font-extrabold text-white text-right">
                            ×{entry.count}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Card Catalog Panel */}
        <div className="w-[602px] shrink-0 vg-bevel-outer rounded-[8px] p-[6px]">
          <div className="vg-recessed-well rounded-[5px] p-[16px] h-[916px] flex flex-col gap-[12px]">
            <div className="flex items-center gap-[10px]">
              <div className="flex-1 h-[40px] px-[12px] rounded-[5px] bg-[#17191E] border-[1.5px] border-[#525866] flex items-center gap-[8px]">
                <Search className="w-[15px] h-[15px] text-[#7A818E]" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜尋卡名 / 卡號 / 效果..."
                  className="w-full bg-transparent outline-none text-[13px] text-[#E6E9EF] placeholder:text-[#7A818E]"
                />
              </div>
              <button
                onClick={() => setCustomModalMode('new')}
                className="vg-metal-btn h-[40px] px-[14px] rounded-[5px] text-[13px] font-bold text-white cursor-pointer"
              >
                + 自訂卡圖/卡牌
              </button>
            </div>

            <div className="flex flex-wrap gap-[6px]">
              {ALL_NATIONS.map((n) => {
                const active = nationFilter === n;
                return (
                  <button
                    key={n}
                    onClick={() => setNationFilter(n)}
                    className={`px-[10px] py-[5px] rounded-[4px] text-[11px] font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#D4D8DF] text-[#111214] border border-white'
                        : 'bg-[#1B1D22] text-[#B8BFC9] border border-[#454B57] hover:border-[#8B929E]'
                    }`}
                  >
                    {n === 'all' ? 'ALL 全部' : NATION_LABELS_ZH[n]}
                  </button>
                );
              })}

              <button
                onClick={() =>
                  setGradeFilter((prev) =>
                    prev === null ? 0 : prev >= 3 ? null : prev + 1
                  )
                }
                className="px-[10px] py-[5px] rounded-[4px] bg-[#1B1D22] border border-[#525866] text-[11px] font-bold text-[#D4D8DF] hover:border-[#9AA1AE] cursor-pointer"
              >
                {gradeFilter === null ? 'Grade: 全部' : `Grade ${gradeFilter}`}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto vg-scrollbar pr-[4px]">
              <div className="grid grid-cols-4 gap-x-[14px] gap-y-[18px] pb-[12px]">
                {catalogList.slice(0, 80).map((c) => {
                  const inDeckCount = countMap[c.id] ?? 0;
                  const isSelected = selectedCardId === c.id;
                  return (
                    <div key={c.id} className="flex flex-col items-center gap-[8px]">
                      <div
                        onClick={() => setSelectedCardId(c.id)}
                        onDoubleClick={() =>
                          adjustDeckCardCount(deck.id, c.id, 1)
                        }
                        onMouseEnter={(e) =>
                          handleHoverZoom(
                            c,
                            e.currentTarget.getBoundingClientRect()
                          )
                        }
                        onMouseLeave={() => handleHoverZoom(null)}
                        style={{
                          background:
                            'linear-gradient(155deg, #2B2F37 0%, #15171B 100%)',
                        }}
                        className={`relative w-full h-[178px] rounded-[5px] overflow-hidden p-[8px] flex flex-col justify-between cursor-pointer transition-all ${
                          isSelected
                            ? 'border-2 border-white'
                            : 'border border-[#6E7480] hover:border-[#B8BFC9]'
                        }`}
                      >
                        {c.imageUrl ? (
                          <>
                            <img
                              src={c.imageUrl}
                              alt={c.name}
                              loading="lazy"
                              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                            />
                            <div className="relative flex justify-end">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  adjustDeckCardCount(deck.id, c.id, 1);
                                }}
                                className="w-[20px] h-[20px] rounded bg-[#111214]/90 border border-[#6E7480] flex items-center justify-center text-white hover:border-white cursor-pointer"
                                title="加入 1 張"
                              >
                                <Plus className="w-[11px] h-[11px]" />
                              </button>
                            </div>
                            <div className="relative self-end px-[6px] py-[1px] rounded bg-[#0E1013]/85 border border-[#525866] font-display text-[14px] font-extrabold text-white">
                              ×{inDeckCount}
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="relative flex items-center justify-between">
                              <span className="font-display text-[11px] font-bold text-[#B8BFC9]">
                                G{c.grade}
                              </span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  adjustDeckCardCount(deck.id, c.id, 1);
                                }}
                                className="w-[20px] h-[20px] rounded bg-[#111214]/90 border border-[#6E7480] flex items-center justify-center text-white hover:border-white cursor-pointer"
                                title="加入 1 張"
                              >
                                <Plus className="w-[11px] h-[11px]" />
                              </button>
                            </div>
                            <div className="relative text-[11px] text-[#D4D8DF] line-clamp-2 leading-[1.25]">
                              {c.name}
                            </div>
                            <div className="relative font-display text-[16px] font-extrabold text-white text-right">
                              ×{inDeckCount}
                            </div>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-[8px]">
                        {[0, 1, 2, 3].map((pipIdx) => (
                          <div
                            key={pipIdx}
                            className={`w-[7px] h-[7px] rotate-45 ${
                              pipIdx < Math.min(4, inDeckCount)
                                ? 'bg-[#D4D8DF]'
                                : 'bg-[#2D3139]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Custom Card / Image Modal */}
      <CustomCardModal
        key={customModalMode === 'edit' ? selectedCard?.id : 'new'}
        open={customModalMode !== 'closed'}
        initialCard={customModalMode === 'edit' ? selectedCard : null}
        defaultNation={deck.nation}
        onClose={() => setCustomModalMode('closed')}
        onSaved={(cardId) => {
          setSelectedCardId(cardId);
          flashNotice('已儲存自訂卡牌至共用庫');
        }}
      />

      {/* Deck Log / JSON Import & Export Modal */}
      <DeckImportModal
        key={importTab ?? 'closed'}
        open={importTab !== null}
        initialTab={importTab ?? 'decklog'}
        activeDeck={deck}
        onClose={() => setImportTab(null)}
        onImported={() => flashNotice('已成功匯入並儲存牌組')}
      />
      <CardHoverZoom target={hoverZoom} />
    </div>
  );
};

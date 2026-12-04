import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  Check,
  Search,
  Dices,
  Link2,
  LogOut,
  Play,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useBattleStore } from '../../store/useBattleStore';
import { PRESET_DECKS } from '../../data/dzss22';
import { NATION_LABELS_ZH, Nation, CardDefinition } from '../../types/vg';
import { CardHoverZoom, HoverZoomTarget } from '../ui/CardHoverZoom';
import { DeckImportModal } from '../deck/DeckImportModal';
import {
  RoomDocument,
  RoomRole,
  createOnlineRoom,
  getRoomTransportMode,
  joinOnlineRoom,
  leaveOnlineRoom,
  rollRoomDice,
  startRoomMatch,
  subscribeRoom,
} from '../../services/roomSync';

const NATION_FILTERS: Array<'all' | Nation> = [
  'all',
  'dragon_empire',
  'dark_states',
  'brandt_gate',
  'keter_sanctuary',
  'stoicheia',
  'lyrical_monasterio',
];

export const RoomLobbyView: React.FC = () => {
  const {
    decks,
    cards,
    selectedDeckId,
    selectDeck,
    openDeckEditor,
    createDeck,
    deleteDeck,
    clearPresetDecks,
    restorePresetDecks,
    setView,
    vaultMode,
  } = useAppStore();
  const enterMultiplayerMatch = useBattleStore((s) => s.enterMultiplayerMatch);
  const leaveMultiplayer = useBattleStore((s) => s.leaveMultiplayer);

  const [nationFilter, setNationFilter] = useState<'all' | Nation>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [joinInput, setJoinInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [lobbyNotice, setLobbyNotice] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [activeRoom, setActiveRoom] = useState<RoomDocument | null>(null);
  const [myRole, setMyRole] = useState<RoomRole | null>(null);
  const enteredMatchRef = useRef(false);
  const [hoverZoom, setHoverZoom] = useState<HoverZoomTarget | null>(null);

  const handleHoverZoom = (card: CardDefinition | null, rect?: DOMRect) => {
    setHoverZoom(card && rect ? { card, rect } : null);
  };

  const roomTransport = getRoomTransportMode();

  const selectedDeck = useMemo(
    () => decks.find((d) => d.id === selectedDeckId) ?? decks[0],
    [decks, selectedDeckId]
  );

  const presetCountInVault = useMemo(
    () => decks.filter((d) => d.isPreset).length,
    [decks]
  );
  const hasHiddenPresets = presetCountInVault < PRESET_DECKS.length;

  // Read ?room=VG-XXXX query parameter on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam?.trim()) {
      setJoinInput(roomParam.trim().toUpperCase());
      setLobbyNotice(`已填入邀請房號 ${roomParam.trim().toUpperCase()}，請選卡組後按「加入對戰」`);
    }
  }, []);

  // Subscribe to waiting room updates & auto-enter board when playing starts
  useEffect(() => {
    if (!activeRoom || !myRole) return;
    enteredMatchRef.current = false;

    const unsubscribe = subscribeRoom(activeRoom.code, (doc) => {
      setActiveRoom(doc);
      if (doc.status === 'playing' && !enteredMatchRef.current) {
        enteredMatchRef.current = true;
        try {
          enterMultiplayerMatch(doc.code, myRole, doc, cards);
          setView('board');
        } catch (err) {
          enteredMatchRef.current = false;
          setLobbyNotice(
            err instanceof Error ? `進入盤面失敗：${err.message}` : '進入盤面失敗'
          );
        }
      }
    });

    return () => unsubscribe();
  }, [activeRoom?.code, myRole, cards, enterMultiplayerMatch, setView]);

  const filteredDecks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return decks.filter((d) => {
      if (nationFilter !== 'all' && d.nation !== nationFilter) return false;
      if (q) {
        return (
          d.name.toLowerCase().includes(q) ||
          d.leaderName.toLowerCase().includes(q) ||
          d.mechanicTag.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [decks, nationFilter, searchQuery]);

  const handleCreateRoom = async () => {
    if (!selectedDeck) {
      setLobbyNotice('請先匯入或新建至少 1 副卡組');
      return;
    }
    if (busy) return;
    setBusy(true);
    setLobbyNotice(null);
    try {
      const doc = await createOnlineRoom(selectedDeck, cards);
      setMyRole('host');
      setActiveRoom(doc);
      setLobbyNotice(
        roomTransport === 'firebase'
          ? `已建立線上房間 ${doc.code}，請複製邀請連結傳給對手`
          : `已建立本機雙分頁房間 ${doc.code}，請複製連結在另一分頁開啟`
      );
    } catch (err) {
      setLobbyNotice(err instanceof Error ? err.message : '建立房間失敗');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async () => {
    const code = joinInput.trim().toUpperCase();
    if (!code) {
      setLobbyNotice('請先輸入房號，或使用下方單人試牌模式');
      return;
    }
    if (!selectedDeck) {
      setLobbyNotice('請先匯入或新建至少 1 副卡組');
      return;
    }
    if (busy) return;
    setBusy(true);
    setLobbyNotice(null);
    try {
      const doc = await joinOnlineRoom(code, selectedDeck, cards);
      setMyRole('guest');
      setActiveRoom(doc);
      if (doc.status === 'playing') {
        enteredMatchRef.current = true;
        enterMultiplayerMatch(doc.code, 'guest', doc, cards);
        setView('board');
      } else {
        setLobbyNotice(`已加入房間 ${doc.code}，等待房主按「開始對戰」`);
      }
    } catch (err) {
      setLobbyNotice(err instanceof Error ? err.message : '加入房間失敗');
    } finally {
      setBusy(false);
    }
  };

  const handleLeaveWaitingRoom = async () => {
    if (!activeRoom || !myRole) return;
    const code = activeRoom.code;
    setActiveRoom(null);
    setMyRole(null);
    await leaveOnlineRoom(code).catch(() => {});
    setLobbyNotice(`已離開房間 ${code}`);
  };

  const handleRollDice = async () => {
    if (!activeRoom || busy) return;
    setBusy(true);
    try {
      await rollRoomDice(activeRoom.code);
    } catch (err) {
      setLobbyNotice(err instanceof Error ? err.message : '擲骰失敗');
    } finally {
      setBusy(false);
    }
  };

  const handleStartMatch = async () => {
    if (!activeRoom || busy) return;
    setBusy(true);
    try {
      await startRoomMatch(activeRoom.code);
    } catch (err) {
      setLobbyNotice(err instanceof Error ? err.message : '開始對戰失敗');
      setBusy(false);
    }
  };

  const handleCopyCode = () => {
    if (!activeRoom) return;
    navigator.clipboard?.writeText(activeRoom.code).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyInviteLink = () => {
    if (!activeRoom || typeof window === 'undefined') return;
    const url = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(
      activeRoom.code
    )}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleSoloBoard = () => {
    if (!selectedDeck) {
      setLobbyNotice('請先匯入或新建至少 1 副卡組');
      return;
    }
    leaveMultiplayer();
    setView('board');
  };

  return (
    <div
      className="relative w-[1920px] h-[1080px] overflow-hidden select-none"
      style={{
        background:
          'radial-gradient(ellipse at 50% 45%, #1D1F24 0%, #141518 60%, #0D0E10 100%)',
      }}
    >
      {/* Subtle Silver Tech Hairlines */}
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        fill="none"
        className="absolute inset-0 pointer-events-none"
      >
        <g opacity="0.3" stroke="#6E7480" strokeWidth="1">
          <line x1="0" y1="92" x2="1920" y2="92" />
          <path d="M56 1038 L620 1038 L660 1004 L1864 1004" />
        </g>
      </svg>

      {/* Top Navigation Bar */}
      <header className="relative h-[92px] px-[48px] bg-[#121418]/95 flex items-center justify-between">
        <div>
          <div className="font-display text-[23px] font-extrabold text-[#E6E9EF] tracking-[0.04em]">
            VANGUARD // DZ-SS22 SIMULATOR
          </div>
          <div className="text-[13px] font-medium text-[#8B929E]">
            隨機大師牌組「26人的先導者」雙人自由對戰模擬器
          </div>
        </div>

        <nav className="flex items-center gap-[12px]">
          <button
            onClick={() => setView('lobby')}
            className="px-[20px] py-[10px] rounded-[5px] bg-[#D4D8DF] border border-white text-[14px] font-bold text-[#111214] cursor-pointer"
          >
            對戰大廳
          </button>
          <button
            onClick={() => {
              if (!selectedDeck) {
                setLobbyNotice('請先匯入或新建至少 1 副卡組');
                return;
              }
              openDeckEditor(selectedDeckId);
            }}
            className="px-[20px] py-[10px] rounded-[5px] bg-[#1B1D22] border border-[#454B57] text-[14px] font-bold text-[#B8BFC9] hover:border-[#8B929E] cursor-pointer"
          >
            卡組編輯器
          </button>
          <button
            onClick={handleSoloBoard}
            className="px-[20px] py-[10px] rounded-[5px] bg-[#1B1D22] border border-[#454B57] text-[14px] font-bold text-[#B8BFC9] hover:border-[#8B929E] cursor-pointer"
          >
            進入對戰盤面
          </button>
        </nav>

        <div className="flex items-center gap-[8px]">
          <div className="px-[14px] py-[8px] rounded-full bg-[#1A1D22] border-[1.5px] border-[#7A818E] text-[12px] font-bold text-[#D4D8DF]">
            {roomTransport === 'firebase'
              ? '● Firebase 即時連線'
              : '● 本機雙分頁連線模式（開兩個分頁即連）'}
          </div>
          <div className="px-[12px] py-[8px] rounded-full bg-[#15171C] border border-[#454B57] text-[11px] font-bold text-[#9AA1AE]">
            {vaultMode === 'firebase' ? '共用牌庫:雲端' : '牌庫:本機'}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="px-[56px] pt-[34px] flex gap-[32px]">
        {/* Left Column */}
        <div className="w-[520px] shrink-0 flex flex-col gap-[26px]">
          <div className="vg-bevel-outer rounded-[8px] p-[7px]">
            <div className="vg-recessed-well rounded-[5px] p-[24px] flex flex-col gap-[16px]">
              {!activeRoom ? (
                <>
                  <h2 className="text-[19px] font-bold text-[#E6E9EF]">
                    建立或加入對戰房間
                  </h2>

                  <button
                    onClick={handleCreateRoom}
                    disabled={busy}
                    className="vg-silver-btn w-full py-[15px] rounded-[6px] text-[17px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    {busy ? '處理中...' : '建立雙人對戰房間 (開房)'}
                  </button>

                  <div className="flex gap-[10px]">
                    <input
                      value={joinInput}
                      onChange={(e) => setJoinInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleJoinRoom();
                      }}
                      placeholder="輸入房號 (例如 VG-8492)..."
                      className="flex-1 px-[14px] py-[12px] rounded-[6px] bg-[#17191E] border-[1.5px] border-[#454B57] text-[14px] text-white placeholder:text-[#7A818E] outline-none focus:border-[#9AA1AE]"
                    />
                    <button
                      onClick={handleJoinRoom}
                      disabled={busy}
                      className="vg-metal-btn px-[20px] py-[12px] rounded-[6px] text-[14px] font-bold text-white cursor-pointer disabled:opacity-50"
                    >
                      加入對戰
                    </button>
                  </div>

                  <button
                    onClick={handleSoloBoard}
                    className="vg-metal-btn w-full py-[14px] rounded-[6px] border-[#8B929E] text-[15px] font-bold text-[#E6E9EF] cursor-pointer"
                  >
                    單人試牌模式 (Solo Test)
                  </button>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <h2 className="text-[19px] font-bold text-[#E6E9EF]">
                      等候室 ({myRole === 'host' ? '房主 Host' : '挑戰者 Guest'})
                    </h2>
                    <button
                      onClick={handleLeaveWaitingRoom}
                      className="px-[10px] py-[5px] rounded-[4px] bg-[#1A1C21] border border-[#454B57] text-[12px] font-bold text-[#B8BFC9] hover:border-[#8B929E] flex items-center gap-[5px] cursor-pointer"
                    >
                      <LogOut className="w-[13px] h-[13px]" />
                      取消房間
                    </button>
                  </div>

                  {/* Room Code + Copy Actions */}
                  <div className="px-[16px] py-[13px] rounded-[6px] bg-[#181A1F] border-[1.5px] border-[#525866] flex items-center justify-between gap-[10px]">
                    <span className="font-display text-[22px] font-extrabold text-white tracking-[0.04em]">
                      {activeRoom.code}
                    </span>
                    <div className="flex items-center gap-[10px]">
                      <button
                        onClick={handleCopyCode}
                        className="flex items-center gap-[5px] px-[10px] py-[5px] rounded-[4px] bg-[#22252D] border border-[#4E5462] text-[12px] font-bold text-[#D4D8DF] hover:border-white cursor-pointer"
                      >
                        {copiedCode ? (
                          <>
                            <Check className="w-[13px] h-[13px]" />
                            已複製
                          </>
                        ) : (
                          <>
                            <Copy className="w-[13px] h-[13px]" />
                            複製房號
                          </>
                        )}
                      </button>
                      <button
                        onClick={handleCopyInviteLink}
                        className="flex items-center gap-[5px] px-[10px] py-[5px] rounded-[4px] bg-[#22252D] border border-[#4E5462] text-[12px] font-bold text-[#D4D8DF] hover:border-white cursor-pointer"
                      >
                        {copiedLink ? (
                          <>
                            <Check className="w-[13px] h-[13px]" />
                            已複製連結
                          </>
                        ) : (
                          <>
                            <Link2 className="w-[13px] h-[13px]" />
                            複製邀請連結
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Player Connection Status */}
                  <div className="rounded-[6px] bg-[#16181D] border border-[#3E434E] p-[12px] flex flex-col gap-[8px] text-[13px]">
                    <div className="flex items-center justify-between">
                      <span className="text-[#8B929E] font-bold">房主 (Host)</span>
                      <span className="text-[#E6E9EF] font-bold">
                        ● {activeRoom.hostDeckName}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#8B929E] font-bold">對手 (Guest)</span>
                      {activeRoom.guestConnected && activeRoom.guestDeckName ? (
                        <span className="text-[#E6E9EF] font-bold">
                          ● 對手已加入 ({activeRoom.guestDeckName})
                        </span>
                      ) : (
                        <span className="text-[#7A818E]">等待朋友加入...</span>
                      )}
                    </div>
                  </div>

                  {/* Dice Roll Row */}
                  <div className="flex items-center justify-between gap-[10px] rounded-[6px] bg-[#16181D] border border-[#3E434E] px-[12px] py-[10px]">
                    <div className="text-[13px] text-[#D4D8DF]">
                      {activeRoom.dice ? (
                        <span>
                          🎲 房主 <b>{activeRoom.dice.host}</b> vs 對手{' '}
                          <b>{activeRoom.dice.guest}</b> —{' '}
                          <b>
                            {activeRoom.dice.winner === 'tie'
                              ? '平手 (可重擲)'
                              : activeRoom.dice.winner === 'host'
                                ? '房主大 (可選先攻)'
                                : '對手大 (可選先攻)'}
                          </b>
                        </span>
                      ) : (
                        <span className="text-[#8B929E]">先後攻尚未擲骰</span>
                      )}
                    </div>
                    <button
                      onClick={handleRollDice}
                      disabled={busy}
                      className="vg-metal-btn px-[12px] py-[7px] rounded-[5px] text-[12px] font-bold text-white flex items-center gap-[5px] cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      <Dices className="w-[14px] h-[14px]" />
                      擲骰決定先後攻
                    </button>
                  </div>

                  {/* Start Match */}
                  {myRole === 'host' ? (
                    <button
                      onClick={handleStartMatch}
                      disabled={busy || !activeRoom.guestConnected}
                      className="vg-silver-btn w-full py-[14px] rounded-[6px] text-[16px] font-bold flex items-center justify-center gap-[8px] cursor-pointer disabled:opacity-40"
                    >
                      <Play className="w-[16px] h-[16px]" />
                      {activeRoom.guestConnected
                        ? '開始對戰 (雙方同步進入盤面)'
                        : '等待對手加入後方可開始'}
                    </button>
                  ) : (
                    <div className="px-[14px] py-[12px] rounded-[6px] bg-[#1A1D24] border border-[#525866] text-center text-[13px] font-bold text-[#D4D8DF]">
                      已就緒，等待房主按「開始對戰」自動進入盤面...
                    </div>
                  )}
                </>
              )}

              {lobbyNotice && (
                <div className="px-[12px] py-[8px] rounded-[4px] bg-[#1A1D24] border border-[#525866] text-[12px] text-[#D4D8DF]">
                  {lobbyNotice}
                </div>
              )}
            </div>
          </div>

          <div className="vg-bevel-outer rounded-[8px] p-[7px] flex-1">
            <div className="vg-recessed-well rounded-[5px] p-[24px] h-[274px] flex flex-col gap-[14px]">
              <h3 className="text-[16px] font-bold text-[#D4D8DF]">
                模擬器設定與操作說明
              </h3>
              <ul className="space-y-[10px] text-[13px] leading-[1.6] text-[#9AA1AE]">
                <li>
                  • 雙人即時同步：開房後複製邀請連結；設定 Firebase 即跨網對戰，未設定則支援本機雙分頁測試。
                </li>
                <li>
                  • 攻擊與物理堆疊：拖拉單位至敵方圓環發動攻擊；傷害區横排格位對齊，疊卡點 `+N` 拖出。
                </li>
                <li>
                  • 手牌隱私與轉向：雙方視角自動 180° 鏡像於己方下方，對手手牌與裏側束縛自動遮蔽。
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Right Column: Shared Deck Vault */}
        <div className="w-[1256px] shrink-0 vg-bevel-outer rounded-[8px] p-[7px]">
          <div className="vg-recessed-well rounded-[5px] p-[26px] h-[846px] flex flex-col gap-[18px]">
            <div className="flex items-center justify-between">
              <h2 className="text-[19px] font-bold text-[#E6E9EF]">
                共用卡組庫 — VG-DZ-SS22「26人的先導者」& 自組卡組
              </h2>

              <div className="flex items-center gap-[10px]">
                <div className="w-[240px] h-[36px] px-[10px] rounded-[5px] bg-[#17191E] border border-[#454B57] flex items-center gap-[6px]">
                  <Search className="w-[14px] h-[14px] text-[#7A818E]" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="搜尋先導者 / 機制..."
                    className="w-full bg-transparent outline-none text-[12px] text-[#E6E9EF] placeholder:text-[#7A818E]"
                  />
                </div>
                <button
                  onClick={() => setImportOpen(true)}
                  className="vg-metal-btn px-[16px] py-[8px] rounded-[5px] text-[13px] font-bold text-white cursor-pointer"
                >
                  + 匯入 Deck Log / JSON
                </button>
                {presetCountInVault > 0 && (
                  <button
                    onClick={() => {
                      if (
                        window.confirm(
                          '確定清空所有預設卡組？（之後可隨時按「還原預設」恢復，不影響自訂/匯入卡組）'
                        )
                      ) {
                        clearPresetDecks();
                        setLobbyNotice('已清空所有預設卡組，你可自由匯入自己的 Deck Log 卡組');
                      }
                    }}
                    className="px-[12px] py-[8px] rounded-[5px] bg-[#17191E] border border-[#525866] text-[12px] font-bold text-[#B8BFC9] hover:text-white hover:border-[#9AA1AE] flex items-center gap-[5px] cursor-pointer"
                  >
                    <Trash2 className="w-[13px] h-[13px]" />
                    清空預設 ({presetCountInVault})
                  </button>
                )}
                {hasHiddenPresets && (
                  <button
                    onClick={() => {
                      restorePresetDecks();
                      setLobbyNotice('已還原 VG-DZ-SS22 預設卡組');
                    }}
                    className="px-[12px] py-[8px] rounded-[5px] bg-[#17191E] border border-[#525866] text-[12px] font-bold text-[#D4D8DF] hover:border-white flex items-center gap-[5px] cursor-pointer"
                  >
                    <RotateCcw className="w-[13px] h-[13px]" />
                    還原預設
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-[8px]">
              {NATION_FILTERS.map((n) => {
                const active = nationFilter === n;
                const count =
                  n === 'all'
                    ? decks.length
                    : decks.filter((d) => d.nation === n).length;
                return (
                  <button
                    key={n}
                    onClick={() => setNationFilter(n)}
                    className={`px-[14px] py-[7px] rounded-[5px] text-[12px] font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#D4D8DF] text-[#111214] border border-white'
                        : 'bg-[#1A1C21] text-[#B8BFC9] border border-[#454B57] hover:border-[#8B929E]'
                    }`}
                  >
                    {n === 'all'
                      ? `全部 (${count})`
                      : `${NATION_LABELS_ZH[n]} (${count})`}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto vg-scrollbar pr-[6px]">
              {filteredDecks.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center gap-[16px] text-center">
                  <div className="text-[16px] font-bold text-[#D4D8DF]">
                    {decks.length === 0
                      ? '目前卡組庫為空，請匯入或新建你的卡組'
                      : '找不到符合條件的卡組'}
                  </div>
                  <div className="flex items-center gap-[10px]">
                    <button
                      onClick={() => setImportOpen(true)}
                      className="vg-silver-btn px-[18px] py-[9px] rounded-[5px] text-[13px] font-bold cursor-pointer"
                    >
                      + 匯入 Deck Log / JSON
                    </button>
                    <button
                      onClick={() => {
                        const nid = createDeck('我的自訂卡組', 'dragon_empire');
                        openDeckEditor(nid);
                      }}
                      className="vg-metal-btn px-[16px] py-[9px] rounded-[5px] text-[13px] font-bold text-white cursor-pointer"
                    >
                      新建空白牌組
                    </button>
                    {hasHiddenPresets && (
                      <button
                        onClick={() => restorePresetDecks()}
                        className="px-[14px] py-[9px] rounded-[5px] bg-[#17191E] border border-[#525866] text-[13px] font-bold text-[#D4D8DF] hover:border-white cursor-pointer"
                      >
                        還原預設卡組
                      </button>
                    )}
                  </div>
                </div>
              ) : (
              <div className="grid grid-cols-3 gap-[22px] pb-[12px]">
                {filteredDecks.map((d) => {
                  const isSelected = d.id === selectedDeckId;
                  const mainTotal = d.mainDeck.reduce((s, e) => s + e.count, 0);
                  return (
                    <div
                      key={d.id}
                      onClick={() => selectDeck(d.id)}
                      style={{
                        background: isSelected
                          ? 'linear-gradient(155deg, #2C3039 0%, #14161A 100%)'
                          : 'linear-gradient(155deg, #22252C 0%, #14161A 100%)',
                      }}
                      className={`relative rounded-[8px] overflow-hidden p-[20px] flex flex-col gap-[14px] cursor-pointer transition-all ${
                        isSelected
                          ? 'border-2 border-[#E6E9EF] shadow-[0_8px_24px_rgba(0,0,0,0.65)]'
                          : 'border-[1.5px] border-[#4E5461] hover:border-[#8B929E]'
                      }`}
                    >
                      <div
                        className={`absolute inset-x-0 top-0 h-[4px] ${
                          isSelected ? 'bg-white' : 'bg-[#6E7480]'
                        }`}
                      />

                      <div className="grid grid-cols-4 gap-[10px] pt-[4px]">
                        {d.rideDeck.map((cid, rIdx) => {
                          const rc = cards[cid];
                          return (
                            <div
                              key={`${cid}-${rIdx}`}
                              onMouseEnter={(e) => {
                                if (rc) {
                                  handleHoverZoom(
                                    rc,
                                    e.currentTarget.getBoundingClientRect()
                                  );
                                }
                              }}
                              onMouseLeave={() => handleHoverZoom(null)}
                              className={`relative h-[104px] rounded-[4px] overflow-hidden bg-[#121418] p-[6px] flex flex-col justify-between ${
                                rIdx === 3 && isSelected
                                  ? 'border border-[#D4D8DF]'
                                  : 'border border-[#4A505C]'
                              }`}
                            >
                              {rc?.imageUrl ? (
                                <img
                                  src={rc.imageUrl}
                                  alt={rc.name}
                                  className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                                />
                              ) : (
                                <>
                                  <span className="relative font-display text-[11px] font-bold text-[#9AA1AE]">
                                    G{rc?.grade ?? rIdx}
                                  </span>
                                  <span className="relative text-[10px] text-[#D4D8DF] line-clamp-2 leading-[1.2]">
                                    {rc?.name}
                                  </span>
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div>
                        <div className="text-[17px] font-bold text-white truncate">
                          {d.name}
                        </div>
                        <div className="text-[12px] font-medium text-[#8B929E] mt-[3px]">
                          {NATION_LABELS_ZH[d.nation]} · {d.mechanicTag}
                        </div>
                        <div className="font-display text-[11px] font-bold text-[#B8BFC9] mt-[8px]">
                          RIDE {d.rideDeck.length} + MAIN {mainTotal} |{' '}
                          {d.isPreset ? 'DZ-SS22' : 'SHARED CUSTOM'}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-[4px] gap-[8px]">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            selectDeck(d.id);
                          }}
                          className={`px-[14px] py-[8px] rounded-[5px] text-[13px] font-bold cursor-pointer ${
                            isSelected
                              ? 'bg-[#D4D8DF] text-[#111214] border border-white'
                              : 'bg-[#22252C] text-[#E6E9EF] border border-[#525866] hover:border-[#9AA1AE]'
                          }`}
                        >
                          {isSelected ? '✓ 已選用此牌組' : '選用此牌組'}
                        </button>
                        <div className="flex items-center gap-[6px]">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openDeckEditor(d.id);
                            }}
                            className="px-[14px] py-[8px] rounded-[5px] bg-[#17191E] border border-[#6E7480] text-[13px] font-bold text-[#B8BFC9] hover:text-white hover:border-[#D4D8DF] cursor-pointer"
                          >
                            編輯卡表
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (window.confirm(`確定刪除卡組「${d.name}」？`)) {
                                deleteDeck(d.id);
                                setLobbyNotice(`已刪除卡組「${d.name}」`);
                              }
                            }}
                            title="刪除此卡組"
                            className="p-[8px] rounded-[5px] bg-[#17191E] border border-[#525866] text-[#9AA1AE] hover:text-white hover:border-[#E6E9EF] cursor-pointer"
                          >
                            <Trash2 className="w-[15px] h-[15px]" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <DeckImportModal
        open={importOpen}
        initialTab="decklog"
        activeDeck={selectedDeck}
        onClose={() => setImportOpen(false)}
        onImported={(id) => {
          openDeckEditor(id);
        }}
      />
      <CardHoverZoom target={hoverZoom} />
    </div>
  );
};

import React, { useState } from 'react';
import { X, Upload, Download, Copy, Check } from 'lucide-react';
import { DeckDefinition, NATION_LABELS_ZH, Nation } from '../../types/vg';
import { useAppStore } from '../../store/useAppStore';
import { exportDeckBundle, parseDeckLogInput } from '../../utils/deckImport';

interface DeckImportModalProps {
  open: boolean;
  initialTab?: 'decklog' | 'json' | 'export';
  activeDeck: DeckDefinition;
  onClose: () => void;
  onImported: (deckId: string) => void;
}

const LS_PROXY_KEY = 'vg_decklog_proxy_url';
const DEFAULT_PROXY_URL = (
  (import.meta.env.VITE_DECKLOG_PROXY_URL as string) ||
  'https://vg-decklog-proxy.vg-dz-ss22-simulator.workers.dev'
).replace(/\/+$/, '');

const loadSafeProxyUrl = (): string => {
  if (typeof window === 'undefined') return DEFAULT_PROXY_URL;
  const saved = (window.localStorage.getItem(LS_PROXY_KEY) || '').trim();
  if (!saved || saved.includes('bushiroad.com')) {
    if (saved) window.localStorage.removeItem(LS_PROXY_KEY);
    return DEFAULT_PROXY_URL;
  }
  return saved.replace(/\/+$/, '');
};

const extractDeckLogCode = (input: string): string => {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/\/view\/([A-Za-z0-9]+)/i);
  return (urlMatch ? urlMatch[1] : trimmed).toUpperCase();
};

export const DeckImportModal: React.FC<DeckImportModalProps> = ({
  open,
  initialTab = 'decklog',
  activeDeck,
  onClose,
  onImported,
}) => {
  const { cards, importDeckBundle } = useAppStore();

  const [tab, setTab] = useState<'decklog' | 'json' | 'export'>(initialTab);
  const [deckName, setDeckName] = useState('');
  const [nation, setNation] = useState<Nation>(activeDeck.nation);
  const [deckLogCode, setDeckLogCode] = useState('');
  const [proxyUrl, setProxyUrl] = useState(loadSafeProxyUrl);
  const [showAdvancedProxy, setShowAdvancedProxy] = useState(false);
  const [fetchSummary, setFetchSummary] = useState<string | null>(null);
  const [rawText, setRawText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const exportedJson = JSON.stringify(
    exportDeckBundle(activeDeck, cards),
    null,
    2
  );

  const handleFetchCode = async () => {
    const code = extractDeckLogCode(deckLogCode);
    if (!/^[A-Z0-9]{4,10}$/.test(code)) {
      setError('請輸入有效 Deck Log 代碼（例如 1FEDVA）或完整 decklog.bushiroad.com/view/... 網址');
      return;
    }

    const activeProxy =
      !proxyUrl.trim() || proxyUrl.includes('bushiroad.com')
        ? DEFAULT_PROXY_URL
        : proxyUrl.trim().replace(/\/+$/, '');
    if (activeProxy !== proxyUrl) setProxyUrl(activeProxy);

    setBusy(true);
    setError(null);
    setFetchSummary(null);
    try {
      if (typeof window !== 'undefined') {
        if (activeProxy === DEFAULT_PROXY_URL) {
          window.localStorage.removeItem(LS_PROXY_KEY);
        } else {
          window.localStorage.setItem(LS_PROXY_KEY, activeProxy);
        }
      }
      const url = `${activeProxy}?code=${encodeURIComponent(code)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      if (text.trim() === '[]' || !text.trim()) {
        throw new Error('找不到此 Deck Log 代碼，請確認代碼是否正確或已公開');
      }
      const parsed = JSON.parse(text) as {
        title?: string;
        list?: Array<{ num?: number }>;
        p_list?: Array<{ card_kind?: number; grade?: number | string }>;
      };
      const mainCount = (parsed.list || []).reduce(
        (s, r) => s + Number(r.num ?? 1),
        0
      );
      const rideCount = (parsed.p_list || []).filter(
        (r) => r.card_kind !== 9 && Number.isFinite(Number(r.grade))
      ).length;
      if (!deckName.trim() && parsed.title) {
        setDeckName(parsed.title);
      }
      setRawText(text);
      setFetchSummary(
        `已抓取「${parsed.title || code}」（騎乘 ${rideCount} + 主牌組 ${mainCount}），按下方「匯入並儲存至共用庫」即可完成！`
      );
    } catch (err) {
      setError(`抓取失敗：${err instanceof Error ? err.message : '未知錯誤'}`);
    } finally {
      setBusy(false);
    }
  };

  const handleImportSubmit = async () => {
    setError(null);
    setBusy(true);
    try {
      const { deck, extraCards } = parseDeckLogInput(
        rawText,
        cards,
        nation,
        deckName
      );
      const id = await importDeckBundle(deck, extraCards);
      onImported(id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '匯入格式錯誤');
    } finally {
      setBusy(false);
    }
  };

  const handleJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawText(text);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([exportedJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDeck.name.replace(/[^\w\u4e00-\u9fff-]+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-[740px] rounded-[8px] vg-bevel-outer p-[7px]"
      >
        <div className="vg-recessed-well rounded-[5px] p-[22px] flex flex-col gap-[16px]">
          <div className="flex items-center justify-between border-b border-[#3E434D] pb-[12px]">
            <h3 className="text-[18px] font-bold text-[#E6E9EF]">
              匯入 / 匯出卡組（Deck Log & JSON）
            </h3>
            <button
              onClick={onClose}
              className="p-[6px] rounded bg-[#1E2025] border border-[#454B57] text-[#9AA1AE] hover:text-white cursor-pointer"
            >
              <X className="w-[16px] h-[16px]" />
            </button>
          </div>

          <div className="flex gap-[8px]">
            {(
              [
                ['decklog', 'Deck Log / 文字卡表匯入'],
                ['json', 'JSON 檔匯入'],
                ['export', '匯出當前牌組 JSON'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                onClick={() => {
                  setTab(k);
                  setError(null);
                }}
                className={`px-[14px] py-[7px] rounded-[5px] text-[12px] font-bold cursor-pointer ${
                  tab === k
                    ? 'bg-[#D4D8DF] text-[#111214] border border-white'
                    : 'bg-[#181A1F] text-[#B8BFC9] border border-[#454B57]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {tab === 'export' ? (
            <div className="flex flex-col gap-[12px]">
              <textarea
                readOnly
                rows={12}
                value={exportedJson}
                className="w-full p-[12px] rounded-[5px] bg-[#16181D] border border-[#454B57] font-mono text-[11px] text-[#D4D8DF] outline-none"
              />
              <div className="flex justify-end gap-[10px]">
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(exportedJson).catch(() => {});
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }}
                  className="vg-metal-btn px-[16px] py-[8px] rounded-[5px] text-[13px] font-bold text-white flex items-center gap-[6px] cursor-pointer"
                >
                  {copied ? <Check className="w-[14px] h-[14px]" /> : <Copy className="w-[14px] h-[14px]" />}
                  {copied ? '已複製 JSON' : '複製 JSON'}
                </button>
                <button
                  onClick={handleDownloadJson}
                  className="vg-silver-btn px-[16px] py-[8px] rounded-[5px] text-[13px] font-bold flex items-center gap-[6px] cursor-pointer"
                >
                  <Download className="w-[14px] h-[14px]" />
                  下載 .json 備份檔
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-[12px]">
              <div className="grid grid-cols-2 gap-[10px]">
                <input
                  value={deckName}
                  onChange={(e) => setDeckName(e.target.value)}
                  placeholder="新牌組名稱（可留空自動命名）"
                  className="px-[12px] py-[8px] rounded-[5px] bg-[#17191E] border border-[#525866] text-[13px] text-white outline-none"
                />
                <select
                  value={nation}
                  onChange={(e) => setNation(e.target.value as Nation)}
                  className="px-[10px] py-[8px] rounded-[5px] bg-[#17191E] border border-[#525866] text-[12px] text-white outline-none"
                >
                  {(Object.keys(NATION_LABELS_ZH) as Nation[]).map((n) => (
                    <option key={n} value={n}>
                      {NATION_LABELS_ZH[n]}
                    </option>
                  ))}
                </select>
              </div>

              {tab === 'decklog' && (
                <div className="p-[10px] rounded-[5px] bg-[#16181D] border border-[#3E434D] flex flex-col gap-[8px]">
                  <div className="flex gap-[8px]">
                    <input
                      value={deckLogCode}
                      onChange={(e) => setDeckLogCode(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleFetchCode();
                      }}
                      placeholder="輸入 Deck Log 代碼或完整網址（例如 1FEDVA 或 https://decklog.bushiroad.com/view/1FEDVA）"
                      className="flex-1 px-[12px] py-[8px] rounded bg-[#121417] border border-[#454B57] font-display text-[12px] text-white placeholder:text-[#6E7480] outline-none focus:border-[#9AA1AE]"
                    />
                    <button
                      disabled={busy || !deckLogCode.trim()}
                      onClick={handleFetchCode}
                      className="vg-silver-btn px-[16px] py-[8px] rounded text-[12px] font-bold disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      {busy ? '抓取中...' : '一鍵抓取代碼'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#7A818E]">
                    <span>已內建免費 Cloudflare 代理，直接輸入代碼或網址即可抓取卡表與圖片</span>
                    <button
                      type="button"
                      onClick={() => setShowAdvancedProxy((v) => !v)}
                      className="text-[#9AA1AE] hover:text-white underline cursor-pointer"
                    >
                      {showAdvancedProxy ? '隱藏代理設定' : '進階：代理網址設定'}
                    </button>
                  </div>
                  {showAdvancedProxy && (
                    <div className="flex gap-[8px]">
                      <input
                        value={proxyUrl}
                        onChange={(e) => setProxyUrl(e.target.value)}
                        placeholder="Cloudflare Worker 代理網址"
                        className="flex-1 px-[10px] py-[6px] rounded bg-[#121417] border border-[#454B57] text-[11px] text-[#D4D8DF] outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setProxyUrl(DEFAULT_PROXY_URL);
                          if (typeof window !== 'undefined') {
                            window.localStorage.removeItem(LS_PROXY_KEY);
                          }
                        }}
                        className="px-[10px] py-[6px] rounded bg-[#1B1D22] border border-[#454B57] text-[11px] text-[#D4D8DF] hover:border-white cursor-pointer"
                      >
                        恢復預設
                      </button>
                    </div>
                  )}
                </div>
              )}

              {tab === 'json' && (
                <label className="vg-metal-btn py-[10px] px-[14px] rounded-[5px] text-[13px] font-bold text-white flex items-center justify-center gap-[8px] cursor-pointer">
                  <Upload className="w-[14px] h-[14px]" />
                  從電腦選擇 .json 卡組檔案
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleJsonFile}
                    className="hidden"
                  />
                </label>
              )}

              <textarea
                rows={9}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={
                  tab === 'decklog'
                    ? '可直接貼上文字卡表（例如：\nRide Deck\n1x 熱血の竜少年 ヴァルガ\nMain Deck\n3x 無雙之運命者 ヴァルガ・ドラグレス\n4x 龍族帝國・爆擊觸發）或 Deck Log JSON...'
                    : '或貼上匯出的 JSON 內容...'
                }
                className="w-full p-[12px] rounded-[5px] bg-[#16181D] border border-[#454B57] text-[12px] text-[#E6E9EF] placeholder:text-[#6E7480] outline-none"
              />

              {fetchSummary && (
                <div className="px-[12px] py-[8px] rounded bg-[#1B221E] border border-[#8B929E] text-[12px] text-[#E6E9EF]">
                  {fetchSummary}
                </div>
              )}

              {error && (
                <div className="px-[12px] py-[8px] rounded bg-[#261B1D] border border-[#8B929E] text-[12px] text-[#E6E9EF]">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-[10px]">
                <button
                  onClick={onClose}
                  className="vg-metal-btn px-[16px] py-[8px] rounded-[5px] text-[13px] font-bold text-[#B8BFC9] cursor-pointer"
                >
                  取消
                </button>
                <button
                  disabled={busy || !rawText.trim()}
                  onClick={handleImportSubmit}
                  className="vg-silver-btn px-[18px] py-[8px] rounded-[5px] text-[13px] font-bold disabled:opacity-40 cursor-pointer"
                >
                  匯入並儲存至共用庫
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

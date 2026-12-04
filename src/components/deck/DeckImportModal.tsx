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
  const [proxyUrl, setProxyUrl] = useState(() => {
    const envProxy = (import.meta.env.VITE_DECKLOG_PROXY_URL as string) || '';
    if (typeof window === 'undefined') return envProxy;
    return window.localStorage.getItem(LS_PROXY_KEY) || envProxy;
  });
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
    const code = deckLogCode.trim().toUpperCase();
    if (!code) return;
    if (!proxyUrl.trim()) {
      setError(
        '需要設定免費 Cloudflare Worker 代理網址（專案 cloudflare-worker/decklog-proxy.js）先可直接抓 5 位碼，否則可直接喺下方貼上卡表或 JSON。'
      );
      return;
    }
    setBusy(true);
    setError(null);
    try {
      window.localStorage.setItem(LS_PROXY_KEY, proxyUrl.trim());
      const url = `${proxyUrl.trim().replace(/\/$/, '')}?code=${encodeURIComponent(
        code
      )}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      setRawText(text);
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
                      placeholder="Deck Log 代碼（例如 3A9BC）"
                      className="w-[220px] px-[10px] py-[7px] rounded bg-[#121417] border border-[#454B57] font-display text-[12px] text-white outline-none"
                    />
                    <input
                      value={proxyUrl}
                      onChange={(e) => setProxyUrl(e.target.value)}
                      placeholder="選配 Cloudflare Worker 代理網址 (https://...)"
                      className="flex-1 px-[10px] py-[7px] rounded bg-[#121417] border border-[#454B57] text-[12px] text-[#D4D8DF] outline-none"
                    />
                    <button
                      disabled={busy || !deckLogCode.trim()}
                      onClick={handleFetchCode}
                      className="vg-metal-btn px-[12px] py-[7px] rounded text-[12px] font-bold text-white disabled:opacity-40 cursor-pointer"
                    >
                      抓取代碼
                    </button>
                  </div>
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

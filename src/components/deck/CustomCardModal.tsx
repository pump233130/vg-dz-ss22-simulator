import React, { useState } from 'react';
import { X, Upload, Image as ImageIcon } from 'lucide-react';
import {
  CardCategory,
  CardDefinition,
  NATION_LABELS_ZH,
  Nation,
  TriggerType,
} from '../../types/vg';
import { compressCardImage } from '../../utils/imageCompress';
import { useAppStore } from '../../store/useAppStore';

interface CustomCardModalProps {
  open: boolean;
  initialCard?: CardDefinition | null;
  defaultNation: Nation;
  onClose: () => void;
  onSaved: (cardId: string) => void;
}

const NATIONS: Nation[] = [
  'dragon_empire',
  'dark_states',
  'brandt_gate',
  'keter_sanctuary',
  'stoicheia',
  'lyrical_monasterio',
];

export const CustomCardModal: React.FC<CustomCardModalProps> = ({
  open,
  initialCard,
  defaultNation,
  onClose,
  onSaved,
}) => {
  const { saveCustomCard } = useAppStore();

  const [name, setName] = useState(initialCard?.name ?? '');
  const [grade, setGrade] = useState(initialCard?.grade ?? 2);
  const [power, setPower] = useState(initialCard?.power ?? 10000);
  const [shield, setShield] = useState(initialCard?.shield ?? 5000);
  const [critical, setCritical] = useState(initialCard?.critical ?? 1);
  const [nation, setNation] = useState<Nation>(
    initialCard?.nation ?? defaultNation
  );
  const [category, setCategory] = useState<CardCategory>(
    initialCard?.category ?? 'normal'
  );
  const [triggerType, setTriggerType] = useState<TriggerType>(
    initialCard?.triggerType ?? 'none'
  );
  const [isSentinel, setIsSentinel] = useState(
    Boolean(initialCard?.isSentinel)
  );
  const [skillText, setSkillText] = useState(initialCard?.skillText ?? '');
  const [imageUrl, setImageUrl] = useState(initialCard?.imageUrl ?? '');
  const [compressInfo, setCompressInfo] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { dataUrl, kb } = await compressCardImage(file);
      setImageUrl(dataUrl);
      setCompressInfo(`已壓縮為 WebP (${kb} KB)`);
    } catch {
      setCompressInfo('圖片壓縮失敗，請改貼外部圖片連結');
    }
  };

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      const id =
        initialCard?.id ?? `custom_card_${Date.now()}`;
      const card: CardDefinition = {
        id,
        name: trimmed,
        grade: Number(grade),
        power: Number(power),
        shield: Number(shield),
        critical: Number(critical),
        nation,
        category,
        triggerType,
        isSentinel,
        skillText: skillText.trim() || '自訂卡牌',
        imageUrl: imageUrl.trim() || undefined,
      };
      await saveCustomCard(card);
      onSaved(card.id);
      onClose();
    } finally {
      setSaving(false);
    }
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
              {initialCard ? `編輯卡牌：${initialCard.name}` : '新增自訂卡牌與卡圖'}
            </h3>
            <button
              onClick={onClose}
              className="p-[6px] rounded bg-[#1E2025] border border-[#454B57] text-[#9AA1AE] hover:text-white cursor-pointer"
            >
              <X className="w-[16px] h-[16px]" />
            </button>
          </div>

          <div className="grid grid-cols-[220px_1fr] gap-[20px]">
            {/* Image Upload & Preview */}
            <div className="flex flex-col gap-[10px]">
              <div className="w-full h-[300px] rounded-[6px] bg-[#16181D] border border-[#525866] overflow-hidden flex items-center justify-center">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt="Card preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-[8px] text-[#6E7480] text-[12px]">
                    <ImageIcon className="w-[28px] h-[28px]" />
                    <span>尚未設定卡圖</span>
                  </div>
                )}
              </div>

              <label className="vg-metal-btn py-[8px] px-[12px] rounded-[5px] text-[12px] font-bold text-white flex items-center justify-center gap-[6px] cursor-pointer">
                <Upload className="w-[13px] h-[13px]" />
                上載本地卡圖（自動壓縮）
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFilePick}
                  className="hidden"
                />
              </label>

              <input
                value={imageUrl.startsWith('data:') ? '' : imageUrl}
                onChange={(e) => {
                  setImageUrl(e.target.value);
                  setCompressInfo(null);
                }}
                placeholder="或貼上 https:// 卡圖連結..."
                className="px-[10px] py-[7px] rounded-[5px] bg-[#17191E] border border-[#454B57] text-[11px] text-[#E6E9EF] placeholder:text-[#6E7480] outline-none"
              />

              {compressInfo && (
                <div className="text-[11px] text-[#B8BFC9] text-center">
                  {compressInfo}
                </div>
              )}
            </div>

            {/* Metadata Form */}
            <div className="flex flex-col gap-[10px]">
              <div>
                <label className="block text-[11px] font-bold text-[#9AA1AE] mb-[4px]">
                  卡牌名稱
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="輸入卡名..."
                  className="w-full px-[12px] py-[8px] rounded-[5px] bg-[#17191E] border border-[#525866] text-[13px] text-white outline-none focus:border-[#D4D8DF]"
                />
              </div>

              <div className="grid grid-cols-4 gap-[8px]">
                <div>
                  <label className="block text-[11px] font-bold text-[#9AA1AE] mb-[4px]">
                    Grade
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={grade}
                    onChange={(e) => setGrade(Number(e.target.value))}
                    className="w-full px-[10px] py-[7px] rounded-[5px] bg-[#17191E] border border-[#525866] font-display text-[13px] text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#9AA1AE] mb-[4px]">
                    力量 Power
                  </label>
                  <input
                    type="number"
                    step={1000}
                    min={0}
                    max={200000}
                    value={power}
                    onChange={(e) => setPower(Number(e.target.value))}
                    className="w-full px-[10px] py-[7px] rounded-[5px] bg-[#17191E] border border-[#525866] font-display text-[13px] text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#9AA1AE] mb-[4px]">
                    護盾 Shield
                  </label>
                  <input
                    type="number"
                    step={5000}
                    min={0}
                    max={100000}
                    value={shield}
                    onChange={(e) => setShield(Number(e.target.value))}
                    className="w-full px-[10px] py-[7px] rounded-[5px] bg-[#17191E] border border-[#525866] font-display text-[13px] text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#9AA1AE] mb-[4px]">
                    爆擊 Crit
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={critical}
                    onChange={(e) => setCritical(Number(e.target.value))}
                    className="w-full px-[10px] py-[7px] rounded-[5px] bg-[#17191E] border border-[#525866] font-display text-[13px] text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-[8px]">
                <div>
                  <label className="block text-[11px] font-bold text-[#9AA1AE] mb-[4px]">
                    國家
                  </label>
                  <select
                    value={nation}
                    onChange={(e) => setNation(e.target.value as Nation)}
                    className="w-full px-[8px] py-[7px] rounded-[5px] bg-[#17191E] border border-[#525866] text-[12px] text-white outline-none"
                  >
                    {NATIONS.map((n) => (
                      <option key={n} value={n}>
                        {NATION_LABELS_ZH[n]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#9AA1AE] mb-[4px]">
                    類型
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as CardCategory)
                    }
                    className="w-full px-[8px] py-[7px] rounded-[5px] bg-[#17191E] border border-[#525866] text-[12px] text-white outline-none"
                  >
                    <option value="normal">Normal 單位</option>
                    <option value="trigger">Trigger 觸發</option>
                    <option value="order">Order 指令</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#9AA1AE] mb-[4px]">
                    觸發圖示
                  </label>
                  <select
                    value={triggerType}
                    onChange={(e) =>
                      setTriggerType(e.target.value as TriggerType)
                    }
                    className="w-full px-[8px] py-[7px] rounded-[5px] bg-[#17191E] border border-[#525866] text-[12px] text-white outline-none"
                  >
                    <option value="none">無</option>
                    <option value="critical">Critical</option>
                    <option value="draw">Draw</option>
                    <option value="front">Front</option>
                    <option value="heal">Heal</option>
                    <option value="over">OverTrigger</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-[8px] text-[12px] text-[#D4D8DF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isSentinel}
                  onChange={(e) => setIsSentinel(e.target.checked)}
                />
                標記為守護者 (Sentinel / PG)
              </label>

              <div>
                <label className="block text-[11px] font-bold text-[#9AA1AE] mb-[4px]">
                  效果備註文字
                </label>
                <textarea
                  rows={4}
                  value={skillText}
                  onChange={(e) => setSkillText(e.target.value)}
                  placeholder="填寫效果文字或備註..."
                  className="w-full px-[12px] py-[8px] rounded-[5px] bg-[#17191E] border border-[#525866] text-[12px] text-white outline-none resize-none"
                />
              </div>

              <div className="flex justify-end gap-[10px] pt-[4px]">
                <button
                  onClick={onClose}
                  className="vg-metal-btn px-[16px] py-[8px] rounded-[5px] text-[13px] font-bold text-[#B8BFC9] cursor-pointer"
                >
                  取消
                </button>
                <button
                  disabled={!name.trim() || saving}
                  onClick={handleSave}
                  className="vg-silver-btn px-[18px] py-[8px] rounded-[5px] text-[13px] font-bold disabled:opacity-40 cursor-pointer"
                >
                  {saving ? '儲存中...' : '儲存至共用卡庫'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

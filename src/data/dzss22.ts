import {
  CardDefinition,
  DeckDefinition,
  DeckEntry,
  Nation,
  NATION_LABELS_ZH,
} from '../types/vg';
import { DZSS22_IMAGE_PATHS, resolveCardImageUrl } from './dzss22Images';

interface RideLineBlueprint {
  slug: string;
  deckName: string;
  leaderName: string;
  nation: Nation;
  mechanicTag: string;
  g0Name: string;
  g1Name: string;
  g2Name: string;
  g3Name: string;
  g3Skill: string;
  orderName: string;
  orderSkill: string;
  tokenName?: string;
}

const RIDE_LINE_BLUEPRINTS: RideLineBlueprint[] = [
  // === 龍族帝國 (5) ===
  {
    slug: 'varga',
    deckName: '無雙之運命者 ヴァルガ',
    leaderName: '無雙之運命者 ヴァルガ・ドラグレス',
    nation: 'dragon_empire',
    mechanicTag: '神聖技能 / 雙重攻擊',
    g0Name: '熱血の竜少年 ヴァルガ',
    g1Name: '焔の剣士 ヴァルガ',
    g2Name: '無雙の竜戦士 ヴァルガ',
    g3Name: '無雙之運命者 ヴァルガ・ドラグレス',
    g3Skill: '【自動】【V】：攻擊時支付【CB1】，退卻雙方前排後衛並力量+10000。\n【神聖技能】【V】：每場遊戲限1次，重置此單位並獲得Drive-2。',
    orderName: '紅蓮に燃ゆる双刃',
    orderSkill: '【普通指令】：查看牌組頂端並檢索「ヴァルガ」相關支援卡。',
  },
  {
    slug: 'algrebra',
    deckName: '秤之宿命者 アルグリーヴラ',
    leaderName: '秤之宿命者 アルグリーヴラ',
    nation: 'dragon_empire',
    mechanicTag: '宿命技能 / 尺度雙攻',
    g0Name: '天秤の卵 アルグリーヴラ',
    g1Name: '均衡の火竜 アルグリーヴラ',
    g2Name: '裁定の炎竜 アルグリーヴラ',
    g3Name: '秤之宿命者 アルグリーヴラ',
    g3Skill: '【起動】【V】：檢視牌組頂並將卡片放置進靈魂或封鎖區。\n【宿命技能】【V】：調整前排攻擊力平衡並追加重置。',
    orderName: '宿命の均衡儀',
    orderSkill: '【普通指令】：【EB3】抽1張卡，本回合前排單位力量+5000。',
  },
  {
    slug: 'nirvana',
    deckName: '天輪鳳竜 ニルヴァーナ・ジーヴァ',
    leaderName: '天輪鳳竜 ニルヴァーナ・ジーヴァ',
    nation: 'dragon_empire',
    mechanicTag: 'X-overDress / 疊卡',
    g0Name: 'サンライズ・エッグ',
    g1Name: 'ヴェルリーナ・エルガー',
    g2Name: 'ブレイズメイデン・リノ',
    g3Name: '天輪鳳竜 ニルヴァーナ・ジーヴァ',
    g3Skill: '【起】【V】：從棄牌區呼喚「プレアドラゴン」並與「ヴェルリーナ」進行X-overDress疊卡。',
    orderName: '天輪聖紀の祈り',
    orderSkill: '【普通指令】：檢索「ヴェルリーナ」或「プレアドラゴン」加入手牌。',
  },
  {
    slug: 'bavsargra',
    deckName: '調停之封焔 バヴサーガラ・アークシャイア',
    leaderName: '調停之封焔 バヴサーガラ・アークシャイア',
    nation: 'dragon_empire',
    mechanicTag: '左/右武裝裝備 (Arms)',
    g0Name: '封焔の巫女 バヴサーガラ',
    g1Name: '封焔の導き手 アプサラ',
    g2Name: '封焔の槍 アーディティヤ',
    g3Name: '調停之封焔 バヴサーガラ・アークシャイア',
    g3Skill: '【永】【V】：左右武裝槽位皆有「武裝」卡時，獲得Crit+1與力量+10000。',
    orderName: '封焔の銃 チャンドラ',
    orderSkill: '【武裝指令】：裝備於【V】左或右武裝位（Arms Slot）。',
  },
  {
    slug: 'zephylorgila',
    deckName: '龍樹之落胤 ゼフィロギィラ',
    leaderName: 'ゼフィロギィラ',
    nation: 'dragon_empire',
    mechanicTag: '龍樹標記 (Dragontree Marker)',
    g0Name: '災厄の苗木',
    g1Name: '龍樹の眷属 ゾロル',
    g2Name: '龍樹の騎士 ゼフィロ',
    g3Name: '龍樹の落胤 ゼフィロギィラ',
    g3Skill: '【起】【V】：於我方後衛圓環放置「龍樹標記」，依標記數量獲得強化。',
    orderName: '滅尽の龍樹儀式',
    orderSkill: '【普通指令】：放置龍樹標記並【CC1】。',
    tokenName: '龍樹標記',
  },

  // === 暗邦 (4) ===
  {
    slug: 'greedon',
    deckName: '強欲魔竜 貪婪之王 グリードン',
    leaderName: '強欲魔竜 グリードン',
    nation: 'dark_states',
    mechanicTag: '7傷勝敗 / 魂量疊加',
    g0Name: 'デザイアデビル インケーン',
    g1Name: 'デザイアデビル ゴージョー',
    g2Name: 'デザイアデビル ブーケ',
    g3Name: '強欲魔竜 グリードン',
    g3Skill: '【永】【V】：自身傷害區到達7張才敗北；攻擊時吸納後衛進靈魂並重置。',
    orderName: '強欲の晩餐会',
    orderSkill: '【普通指令】：將棄牌區「デザイアデビル」放入靈魂。',
  },
  {
    slug: 'drajeweled',
    deckName: '魔寶竜 ドラジュエルド',
    leaderName: '魔寶竜 ドラジュエルド',
    nation: 'dark_states',
    mechanicTag: '四色Grade靈魂 / 降力',
    g0Name: 'ジュエルコア・ドラゴン',
    g1Name: 'ジュエリアス・ドラコキッド',
    g2Name: 'ジュエルニール・ドラゴン',
    g3Name: '魔寶竜 ドラジュエルド',
    g3Skill: '【自】【V】：從靈魂送4張不同Grade的卡進棄牌區，使對手先導者力量變為1並Crit+1。',
    orderName: '魔宝の輝き',
    orderSkill: '【普通指令】：【SC2】並從靈魂呼喚1名單位。',
  },
  {
    slug: 'liael_odium',
    deckName: '時之宿命者 リィエル＝オディウム',
    leaderName: '時之宿命者 リィエル＝オディウム',
    nation: 'dark_states',
    mechanicTag: '歪曲時間 / 表側封鎖',
    g0Name: '刻の幼子 リィエル',
    g1Name: '刻を辿る者 アナクロノス',
    g2Name: '因果の紡ぎ手 リィエル',
    g3Name: '時之宿命者 リィエル＝オディウム',
    g3Skill: '【宿命技能】【V】：將特定卡片封鎖（Bind）並於Battle Phase後追加額外回合攻擊。',
    orderName: '歪曲した時間の檻',
    orderSkill: '【設置指令】：儲存「ディストーション」計數以發動額外效果。',
  },
  {
    slug: 'blangdmire',
    deckName: '零之運命者 ブラグドマイヤー',
    leaderName: '零之運命者 ブラグドマイヤー',
    nation: 'dark_states',
    mechanicTag: '裏側封鎖 / 封鎖先導技能',
    g0Name: '無の幼子 ブラグドマイヤー',
    g1Name: '虚無の使徒 ヴェドローク',
    g2Name: '零の騎士 ザムーグ',
    g3Name: '零之運命者 ブラグドマイヤー',
    g3Skill: '【自】【V】：將手牌或靈魂裏側封鎖（Face-down Bind）。\n【神聖技能】：對手全部先導者失去所有能力且無法從手牌呼喚守護者。',
    orderName: '零へと帰す虚無',
    orderSkill: '【普通指令】：裏側封鎖牌組卡並抽1張。',
  },

  // === 布蘭特之門 (5) ===
  {
    slug: 'impauldio',
    deckName: '凌駕之宿命者 インバルディオ',
    leaderName: '凌駕之宿命者 インバルディオ',
    nation: 'brandt_gate',
    mechanicTag: '計量器 (Gauge) / 宿命技能',
    g0Name: '試作機兵 インバルディオ',
    g1Name: '機動兵装 ヴィンスター',
    g2Name: '重装機兵 ネビュラインヴォーク',
    g3Name: '凌駕之宿命者 インバルディオ',
    g3Skill: '【自】【V】：依指令區「自動計量器」數量提升力量。\n【宿命技能】：從計量呼喚單位並進行高打點連擊。',
    orderName: '自動計量モジュール',
    orderSkill: '【設置指令】：放置於Order區並疊放計量卡（Gauge）。',
  },
  {
    slug: 'welstra',
    deckName: '標之運命者 ヴェルストラ',
    leaderName: '標之運命者 ヴェルストラ',
    nation: 'brandt_gate',
    mechanicTag: 'プロダクト / 稼動指令',
    g0Name: 'ブリッツ社員 ヴェルストラ',
    g1Name: 'ブリッツ主任 フライハイツ',
    g2Name: 'ブリッツ設計者 マキシム',
    g3Name: '標之運命者 ヴェルストラ',
    g3Skill: '【起】【V】：稼動（Operate）Order區的プロダクト設置指令，進行退卻與減力。',
    orderName: '殲滅機動要塞 フライシュッツ',
    orderSkill: '【設置指令】：放置於Order區，受「稼動」效果時橫置或觸發效果。',
  },
  {
    slug: 'galaxys',
    deckName: '銀河英勇 ユナイト・ディアノス',
    leaderName: '銀河英勇 ユナイト・ディアノス',
    nation: 'brandt_gate',
    mechanicTag: '銀河基地 / 偵察 (Scout)',
    g0Name: '銀河英勇 サイドキック・ロジャー',
    g1Name: '銀河英勇 ブロード・フェルヴィス',
    g2Name: '銀河英勇 ストラガル・マーシャ',
    g3Name: '銀河英勇 ユナイト・ディアノス',
    g3Skill: '【自】【V】：將Order區「基地」內的偵察卡（Scout）呼喚上R位展開進攻。',
    orderName: '銀河中央指令基地 ギャラクシー',
    orderSkill: '【設置指令】：可將「銀河英勇」卡裏/表側偵察收納於此基地下方。',
  },
  {
    slug: 'seraph',
    deckName: '極光戰姬 セラス・ピュアライト',
    leaderName: '極光戰姬 セラス・ピュアライト',
    nation: 'brandt_gate',
    mechanicTag: '銀河監獄 / 收押對手',
    g0Name: '極光戰姬 キラ・メイ',
    g1Name: '極光戰姬 ルビー・レッド',
    g2Name: '極光戰姬 リサ・ピュア',
    g3Name: '極光戰姬 セラス・ピュアライト',
    g3Skill: '【永】【V】：依Order區「極光監獄」內收押的對手卡片數量強化前排力量與爆擊。',
    orderName: '極光監獄 ギャラクシー・セントラル',
    orderSkill: '【設置指令】：放置於Order區，可將對手場上/手牌卡片收押（Prison）至此。',
  },
  {
    slug: 'veissrugr',
    deckName: '月之門番 ヴェイズルーグ',
    leaderName: '月之門番 ヴェイズルーグ',
    nation: 'brandt_gate',
    mechanicTag: '月門指令 / 幻真獸',
    g0Name: '月の門番 ヴェイズルーグ',
    g1Name: '幻真獣 ロズトニル',
    g2Name: '幻真獣 ガルズオルムス',
    g3Name: '月之門番 ヴェイズルーグ',
    g3Skill: '【起】【V】：從Order區「月の門」呼喚「幻真獸」單位並追加判定。',
    orderName: '月の門 烏輪の扉',
    orderSkill: '【設置指令】：放置於Order區，儲存並呼喚幻真獸支援部隊。',
  },

  // === 王冠聖域 (4) ===
  {
    slug: 'youthberk',
    deckName: '破天騎士 ユースベルク',
    leaderName: 'ユースベルク “反抗黎騎・閃煌”',
    nation: 'keter_sanctuary',
    mechanicTag: '反抗形態 (RevolDress)',
    g0Name: 'ユースベルク “生誕”',
    g1Name: 'ユースベルク “破天”',
    g2Name: 'ユースベルク “疾風”',
    g3Name: 'ユースベルク “反抗黎騎・閃煌”',
    g3Skill: '【自】【V】：攻擊結束時可從手牌將不同「反抗形態」騎乘上V進行連戰，回合結束退回原G3。',
    orderName: '黎明への決意',
    orderSkill: '【普通指令】：檢索卡名含「ユースベルク」或「レヴォルフォーム」的卡片。',
  },
  {
    slug: 'liael_draconis',
    deckName: '聖龍之騎士 リィエル＝ドラコニス',
    leaderName: 'リィエル＝ドラコニス',
    nation: 'keter_sanctuary',
    mechanicTag: '表側封鎖 / 時空連結',
    g0Name: '聖剣の幼子 リィエル',
    g1Name: '聖龍の従者 ガブリエル',
    g2Name: '聖龍騎士 リィエル',
    g3Name: 'リィエル＝ドラコニス',
    g3Skill: '【自】【V】：將卡片表側封鎖（Bind）並從封鎖區呼喚同名支援者強化列。',
    orderName: '聖龍の時空陣',
    orderSkill: '【普通指令】：將棄牌區卡片表側封鎖並抽1張卡。',
  },
  {
    slug: 'rezael',
    deckName: '奇跡之運命者 レザエル',
    leaderName: '奇跡之運命者 レザエル',
    nation: 'keter_sanctuary',
    mechanicTag: '神聖技能 / 蘇生回血',
    g0Name: '奇跡の幼竜 レザエル',
    g1Name: '導きの天使 ノーヴィア',
    g2Name: '奇跡の騎士 レザエル',
    g3Name: '奇跡之運命者 レザエル',
    g3Skill: '【自】【V】：【CB1】從棄牌區呼喚最多為傷害區張數的單位。\n【神聖技能】：將棄牌區全部Crit觸發洗回牌組並獲得特殊防禦。',
    orderName: '奇跡の聖杯',
    orderSkill: '【普通指令】：【EB3】檢視牌組頂並支援手牌。',
  },
  {
    slug: 'alden',
    deckName: '守護之騎士 オールデン',
    leaderName: 'オールデン',
    nation: 'keter_sanctuary',
    mechanicTag: '手牌補充 / 堅守反擊',
    g0Name: '騎士見習い オールデン',
    g1Name: '忠義の騎士 オールデン',
    g2Name: '精鋭の騎士 オールデン',
    g3Name: '天命の騎士 オールデン',
    g3Skill: '【自】【V】：登場或攻擊時【CB1】從手牌或棄牌區展開單位並抽1張卡。',
    orderName: '王冠聖域の誓い',
    orderSkill: '【普通指令】：查看牌組頂5張並呼喚1名騎士單位。',
  },

  // === 基元 (5) ===
  {
    slug: 'levidras',
    deckName: '無限之宿命者 レヴィドラス',
    leaderName: '無限之宿命者 レヴィドラス',
    nation: 'stoicheia',
    mechanicTag: '無限眼標記 (Infinity Eyes)',
    g0Name: '無限の種 レヴィドラス',
    g1Name: '無限の芽 フォクシル',
    g2Name: '無限の使徒 オンフォール',
    g3Name: '無限之宿命者 レヴィドラス',
    g3Skill: '【起】【V】：於我方或對手R圓環放置「無限眼標記」，我方單位+10000或使對手單位-10000。',
    orderName: '無限なる視界',
    orderSkill: '【普通指令】：額外放置1個無限眼標記並抽1張卡。',
    tokenName: '無限眼標記',
  },
  {
    slug: 'zorga',
    deckName: '禁忌之運命者 ゾルガ',
    leaderName: '禁忌之運命者 ゾルガ・ネイダール',
    nation: 'stoicheia',
    mechanicTag: '魔合成 (Alchemagic)',
    g0Name: '怨念の幼生 ゾルガ',
    g1Name: '深淵の魔導師 ゾルガ',
    g2Name: '冥界の錬金術師 ゾルガ',
    g3Name: '禁忌之運命者 ゾルガ・ネイダール',
    g3Skill: '【起】【V】：透過「魔合成」同時發動手牌與棄牌區普通指令並將棄牌區指令封鎖。',
    orderName: '禁忌の詠唱 嘆きの亡霊',
    orderSkill: '【普通指令】：蘇生棄牌區單位並賦予力量加成（可魔合成）。',
  },
  {
    slug: 'magnolia',
    deckName: '樹角獸王 マグノリア',
    leaderName: '樹角獸王 マグノリア',
    nation: 'stoicheia',
    mechanicTag: '後排攻擊 / 6連擊',
    g0Name: '樹角獸 ロータス',
    g1Name: '樹角獸 カリス',
    g2Name: '樹角獸 ラティス',
    g3Name: '樹角獸王 マグノリア',
    g3Skill: '【自】【V】：讓後排R位「樹角獸」也能直接從後排進行攻擊並獲得+5000。',
    orderName: '深緑の進軍号令',
    orderSkill: '【普通指令】：賦予全部後衛本回合後排可攻擊能力。',
  },
  {
    slug: 'lianorn',
    deckName: '滿開之大行進 リアノーン',
    leaderName: '万化の運命者 リアノーン',
    nation: 'stoicheia',
    mechanicTag: '三體齊奏 Boost',
    g0Name: '花咲く乙女 リアノーン',
    g1Name: '響く旋律 リアノーン',
    g2Name: '奏でる花姫 リアノーン',
    g3Name: '満開の大行進 リアノーン',
    g3Skill: '【自】【V】：攻擊時可讓後排3名單位同時進行支援（Boost）合計力量並重置前衛。',
    orderName: '祝祭の演奏会',
    orderSkill: '【普通指令】：從牌組檢索支援樂團單位並呼喚。',
  },
  {
    slug: 'nanaclir',
    deckName: '翠綠之守護者 ナナクリル',
    leaderName: 'ナナクリル',
    nation: 'stoicheia',
    mechanicTag: '花精靈支援 / 回收',
    g0Name: '森の精霊 ナナクリル',
    g1Name: '芽吹きの妖精 ナナクリル',
    g2Name: '翠風の精霊 ナナクリル',
    g3Name: '翠緑の守護者 ナナクリル',
    g3Skill: '【自】【V】：從棄牌區與牌組頂展開單位，提升後衛連結支援力。',
    orderName: '森羅万象の恵み',
    orderSkill: '【普通指令】：回復1點能量或從棄牌區回收1張卡。',
  },

  // === 聖律詩院 (3) ===
  {
    slug: 'lisciafael',
    deckName: '至高之宿命者 リシアフェール',
    leaderName: '至高之宿命者 リシアフェール',
    nation: 'lyrical_monasterio',
    mechanicTag: '多樣卡名靈魂 / 宿命技能',
    g0Name: '憧れの舞台 リシアフェール',
    g1Name: '輝きの一歩 リシアフェール',
    g2Name: '極上の旋律 リシアフェール',
    g3Name: '至高之宿命者 リシアフェール',
    g3Skill: '【宿命技能】【V】：依靈魂與場上不同卡名種類，全面強化前排並進行重置連擊。',
    orderName: '至高のアンコール',
    orderSkill: '【普通指令】：將單位放入靈魂並抽1張卡。',
  },
  {
    slug: 'krysrain',
    deckName: '萬能之運命者 クリスレイン',
    leaderName: '萬能之運命者 クリスレイン',
    nation: 'lyrical_monasterio',
    mechanicTag: '神聖技能 / 單體多樣強化',
    g0Name: '雪の歌姫 クリスレイン',
    g1Name: '銀盤の妖精 クリスレイン',
    g2Name: '煌めく氷姫 クリスレイン',
    g3Name: '萬能之運命者 クリスレイン',
    g3Skill: '【神聖技能】【V】：場上全為不同卡名單位時，回手並重呼單位造成連續攻擊。',
    orderName: 'クリスタル・ステージ',
    orderSkill: '【普通指令】：【EB3】抽1張卡並回收1張不同卡名的單位。',
  },
  {
    slug: 'artisaria',
    deckName: '夜影之歌姬 アルティサリア',
    leaderName: 'アルティサリア',
    nation: 'lyrical_monasterio',
    mechanicTag: '影軍 Token / 咒縛 (Lock)',
    g0Name: '影の歌姫 アルティサリア',
    g1Name: '夜響の奏者 アルティサリア',
    g2Name: 'シャドウ・シンガー アルティサリア',
    g3Name: '夜影の歌姫 アルティサリア',
    g3Skill: '【起】【V】：生成「影軍 Token」並依Order區音響指令將對手後衛咒縛（Lock）。',
    orderName: '夜影の音響指令 ノクターン',
    orderSkill: '【設置指令】：放置於Order區，觸發影軍Token強化與對手咒縛。',
    tokenName: '影軍 Token',
  },
];

const buildNationGenericTriggers = (nation: Nation): CardDefinition[] => {
  const nLabel = NATION_LABELS_ZH[nation];
  return [
    {
      id: `${nation}_crit`,
      name: `${nLabel}・爆擊觸發`,
      grade: 0,
      power: 5000,
      shield: 15000,
      critical: 1,
      nation,
      category: 'trigger',
      triggerType: 'critical',
      skillText: '【觸發】：Critical +1 / 力量 +10000。',
    },
    {
      id: `${nation}_draw`,
      name: `${nLabel}・抽牌觸發`,
      grade: 0,
      power: 5000,
      shield: 5000,
      critical: 1,
      nation,
      category: 'trigger',
      triggerType: 'draw',
      skillText: '【觸發】：抽 1 張卡 / 力量 +10000。',
    },
    {
      id: `${nation}_front`,
      name: `${nLabel}・前排觸發`,
      grade: 0,
      power: 5000,
      shield: 15000,
      critical: 1,
      nation,
      category: 'trigger',
      triggerType: 'front',
      skillText: '【觸發】：我方前排全部單位力量 +10000。',
    },
    {
      id: `${nation}_heal`,
      name: `${nLabel}・治癒觸發`,
      grade: 0,
      power: 5000,
      shield: 15000,
      critical: 1,
      nation,
      category: 'trigger',
      triggerType: 'heal',
      skillText: '【觸發】：傷害張數大於等於對手時回復 1 點傷害 / 力量 +10000。',
    },
    {
      id: `${nation}_over`,
      name: `${nLabel}・超觸發（國家）`,
      grade: 0,
      power: 5000,
      shield: 50000,
      critical: 1,
      nation,
      category: 'trigger',
      triggerType: 'over',
      skillText: '【超觸發】：除外此卡、抽 1 張卡並賦予 1 名單位力量 +1億！',
    },
    {
      id: `${nation}_pg`,
      name: `四精織り成す清浄の盾 (${nLabel})`,
      grade: 1,
      power: 6000,
      shield: 0,
      critical: 1,
      nation,
      category: 'normal',
      triggerType: 'none',
      isSentinel: true,
      skillText: '【守護者】【完全防禦】：捨棄 1 張手牌使被攻擊單位本戰不會被擊中。',
    },
  ];
};

const ALL_NATIONS: Nation[] = [
  'dragon_empire',
  'dark_states',
  'brandt_gate',
  'keter_sanctuary',
  'stoicheia',
  'lyrical_monasterio',
];

const cardsMap: Record<string, CardDefinition> = {};

for (const nation of ALL_NATIONS) {
  for (const c of buildNationGenericTriggers(nation)) {
    cardsMap[c.id] = c;
  }
}

export const PRESET_DECKS: DeckDefinition[] = RIDE_LINE_BLUEPRINTS.map((bp, index) => {
  const g0Id = `${bp.slug}_g0`;
  const g1Id = `${bp.slug}_g1`;
  const g2Id = `${bp.slug}_g2`;
  const g3Id = `${bp.slug}_g3`;

  const supG1A = `${bp.slug}_sup_g1a`;
  const supG1B = `${bp.slug}_sup_g1b`;
  const supG2A = `${bp.slug}_sup_g2a`;
  const supG2B = `${bp.slug}_sup_g2b`;
  const flexG2 = `${bp.slug}_flex_g2`;
  const flexG3 = `${bp.slug}_flex_g3`;
  const ordId = `${bp.slug}_order`;

  cardsMap[g0Id] = {
    id: g0Id,
    name: bp.g0Name,
    grade: 0,
    power: 6000,
    shield: 5000,
    critical: 1,
    nation: bp.nation,
    category: 'normal',
    triggerType: 'none',
    skillText: '【自】：被騎乘且為後攻時，抽 1 張卡。',
  };
  cardsMap[g1Id] = {
    id: g1Id,
    name: bp.g1Name,
    grade: 1,
    power: 8000,
    shield: 5000,
    critical: 1,
    nation: bp.nation,
    category: 'normal',
    triggerType: 'none',
    skillText: `【自】：被「${bp.g2Name}」騎乘時，支援展開或抽取能源。`,
  };
  cardsMap[g2Id] = {
    id: g2Id,
    name: bp.g2Name,
    grade: 2,
    power: 10000,
    shield: 5000,
    critical: 1,
    nation: bp.nation,
    category: 'normal',
    triggerType: 'none',
    skillText: `【自】：被「${bp.g3Name}」騎乘時，支援牌組核心檢索/資源補充。`,
  };
  cardsMap[g3Id] = {
    id: g3Id,
    name: bp.g3Name,
    grade: 3,
    power: 13000,
    shield: 0,
    critical: 1,
    nation: bp.nation,
    category: 'normal',
    triggerType: 'none',
    skillText: bp.g3Skill,
  };
  cardsMap[supG1A] = {
    id: supG1A,
    name: `${bp.leaderName.split(' ')[0]}・先鋒支援者`,
    grade: 1,
    power: 8000,
    shield: 5000,
    critical: 1,
    nation: bp.nation,
    category: 'normal',
    triggerType: 'none',
    skillText: `【自】【R】：支援先導者時，本戰力量 +2000 並協助「${bp.mechanicTag}」。`,
  };
  cardsMap[supG1B] = {
    id: supG1B,
    name: `${bp.leaderName.split(' ')[0]}・能源調律者`,
    grade: 1,
    power: 8000,
    shield: 5000,
    critical: 1,
    nation: bp.nation,
    category: 'normal',
    triggerType: 'none',
    skillText: '【起】【R】：【EB3】抽 1 張卡或回復 1 張核心組件。',
  };
  cardsMap[supG2A] = {
    id: supG2A,
    name: `${bp.leaderName.split(' ')[0]}・前衛主攻手`,
    grade: 2,
    power: 10000,
    shield: 5000,
    critical: 1,
    nation: bp.nation,
    category: 'normal',
    triggerType: 'none',
    skillText: `【自】【R】：攻擊先導者時力量 +5000（配合 ${bp.mechanicTag}）。`,
  };
  cardsMap[supG2B] = {
    id: supG2B,
    name: `${bp.leaderName.split(' ')[0]}・戰術連攜者`,
    grade: 2,
    power: 10000,
    shield: 5000,
    critical: 1,
    nation: bp.nation,
    category: 'normal',
    triggerType: 'none',
    skillText: '【自】【R】：登場時檢視牌組頂並觸發連攜資源。',
  };
  cardsMap[flexG2] = {
    id: flexG2,
    name: `${NATION_LABELS_ZH[bp.nation]}・汎用強襲騎兵`,
    grade: 2,
    power: 10000,
    shield: 5000,
    critical: 1,
    nation: bp.nation,
    category: 'normal',
    triggerType: 'none',
    skillText: '【永】【R】：我方回合中，滿足條件時力量 +5000。',
  };
  cardsMap[flexG3] = {
    id: flexG3,
    name: `${NATION_LABELS_ZH[bp.nation]}・重裝突擊者`,
    grade: 3,
    power: 13000,
    shield: 0,
    critical: 1,
    nation: bp.nation,
    category: 'normal',
    triggerType: 'none',
    skillText: '【自】【R】：支援 Persona Ride 回合爆發輸出。',
  };
  cardsMap[ordId] = {
    id: ordId,
    name: bp.orderName,
    grade: 2,
    power: 0,
    shield: 0,
    critical: 0,
    nation: bp.nation,
    category: 'order',
    triggerType: 'none',
    skillText: bp.orderSkill,
  };

  if (bp.tokenName) {
    const tokId = `${bp.slug}_token`;
    cardsMap[tokId] = {
      id: tokId,
      name: bp.tokenName,
      grade: 0,
      power: 5000,
      shield: 0,
      critical: 1,
      nation: bp.nation,
      category: 'token',
      triggerType: 'none',
      isToken: true,
      skillText: `【Token / 標記】：由「${bp.leaderName}」機制生成，離場自動消滅。`,
    };
  }

  // Exact 50 Main Deck composition: 34 non-triggers + 16 triggers = 50
  const mainDeck: DeckEntry[] = [
    { cardId: g3Id, count: 3 },
    { cardId: supG2A, count: 4 },
    { cardId: supG2B, count: 4 },
    { cardId: flexG2, count: 4 },
    { cardId: supG1A, count: 4 },
    { cardId: supG1B, count: 4 },
    { cardId: `${bp.nation}_pg`, count: 4 },
    { cardId: ordId, count: 4 },
    { cardId: flexG3, count: 3 },
    { cardId: `${bp.nation}_crit`, count: 8 },
    { cardId: `${bp.nation}_draw`, count: 3 },
    { cardId: `${bp.nation}_heal`, count: 4 },
    { cardId: `${bp.nation}_over`, count: 1 },
  ];

  return {
    id: `dz_ss22_${bp.slug}`,
    name: bp.deckName,
    leaderName: bp.leaderName,
    nation: bp.nation,
    mechanicTag: bp.mechanicTag,
    isPreset: true,
    rideDeck: [g0Id, g1Id, g2Id, g3Id],
    mainDeck,
    updatedAt: 1733300000000 + index * 1000,
  };
});

cardsMap['token_shadow_army'] = {
  id: 'token_shadow_army',
  name: '影軍 Token',
  grade: 1,
  power: 10000,
  shield: 0,
  critical: 1,
  nation: 'lyrical_monasterio',
  category: 'token',
  triggerType: 'none',
  isToken: true,
  skillText: '【Token】：アルティサリア生成的影軍 Token（10000），離場時自動消滅。',
};

cardsMap['token_plant'] = {
  id: 'token_plant',
  name: '植物 Token',
  grade: 0,
  power: 5000,
  shield: 0,
  critical: 1,
  nation: 'stoicheia',
  category: 'token',
  triggerType: 'none',
  isToken: true,
  skillText: '【Token】：基元生成的植物 Token（5000 / Boost），離場時自動消滅。',
};

cardsMap['token_generic'] = {
  id: 'token_generic',
  name: '通用 Token',
  grade: 0,
  power: 5000,
  shield: 0,
  critical: 1,
  nation: 'brandt_gate',
  category: 'token',
  triggerType: 'none',
  isToken: true,
  skillText: '【Token】：通用代幣（5000），離場時自動消滅。',
};

for (const [id, card] of Object.entries(cardsMap)) {
  if (!card.imageUrl && DZSS22_IMAGE_PATHS[id]) {
    card.imageUrl = resolveCardImageUrl(DZSS22_IMAGE_PATHS[id]);
  }
}

export const CARD_CATALOG: Record<string, CardDefinition> = cardsMap;

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Locale } from '../config/site';
import { exact } from '../lib/locale-text';

export interface CoffeeTierData {
  id: string;
  price_monthly: number;
  price_annual: number;
  coffee_pass: { paid_cups: number; free_cups: number; months: number };
  checkout: { monthly: string; annual: string };
  polar_product_id: { monthly: string | null; annual: string | null };
}
export const coffeeTiers = (): CoffeeTierData[] =>
  (JSON.parse(readFileSync(join(process.cwd(), 'data', 'coffee.json'), 'utf8')) as { tiers: CoffeeTierData[] }).tiers;

export const usd = (n: number): string => `US$${n}`;

type L = { en: string; 'zh-tw': string; ja: string };
const pick = (o: L, lang: Locale): string => exact(o, lang, 'coffee');

/** Version A, approved by Lman: one coffee a month, one pack of files back. Wording rules are in DESIGN.md section 7. */
const COPY = {
  brand: { en: 'HarborClaw', 'zh-tw': 'HarborClaw', ja: 'HarborClaw' },
  title: { en: 'One coffee a month. Something useful back.', 'zh-tw': '每月一杯咖啡，換一包能直接用的東西。', ja: '毎月コーヒー1杯で、そのまま使えるツール一式を。' },
  sub: { en: 'Pick a cup. Each one comes with files you can open, edit and use. Everything in them today is listed below, file by file.', 'zh-tw': '挑一杯。每杯都附上可以打開、修改、直接用的檔案。目前有哪些，下面一個一個列給你看。', ja: 'カップを選んでください。どれも、開いて直してそのまま使えるファイルが付きます。今入っているものは、下に1つずつ書いてあります。' },
  kicker: { en: 'Coffee · pick a cup', 'zh-tw': '咖啡 · 挑一杯', ja: 'コーヒー · カップを選ぶ' },
  monthly: { en: 'Monthly', 'zh-tw': '每月', ja: '月額' },
  annual: { en: 'Annual', 'zh-tw': '每年', ja: '年額' },
  billing: { en: 'Pay by the month or by the year', 'zh-tw': '按月或按年', ja: '月払いか年払いか' },
  perMo: { en: '/mo', 'zh-tw': '/月', ja: '/月' },
  perYear: { en: '/yr', 'zh-tw': '/年', ja: '/年' },
  passTitle: { en: '10-cup Coffee Pass · 12 months', 'zh-tw': '10 杯咖啡卡 · 12 個月', ja: '10杯のコーヒーパス · 12か月' },
  passSub: { en: 'Pay for 10 cups, drink for 12 months.', 'zh-tw': '買 10 杯的價錢，喝滿 12 個月。', ja: '10杯分の支払いで、12か月分。' },
  passFree: { en: '2 on the house', 'zh-tw': '贈 2 杯', ja: '2杯分は店から' },
  passAria: { en: '10 cups plus 2 free cups', 'zh-tw': '10 杯，另贈 2 杯', ja: '10杯に、2杯を追加' },
  passNote: { en: 'Annual is a 10-cup Coffee Pass: pay for 10 months, get 12.', 'zh-tw': '年繳是「10 杯咖啡卡」：付 10 個月的錢，用滿 12 個月。', ja: '年額は「10杯のコーヒーパス」です。10か月分を払って、12か月使えます。' },
  whatsIn: { en: 'What is in this cup', 'zh-tw': '這一杯裡有什麼', ja: 'このカップの中身' },
  selected: { en: 'Selected', 'zh-tw': '已選擇', ja: '選択中' },
  yourCup: { en: 'Your cup', 'zh-tw': '你的杯型', ja: 'あなたのカップ' },
  cta: { en: 'Get this cup, {price}/{period}', 'zh-tw': '就這杯，{period} {price}', ja: 'このカップにする、{period} {price}' },
  month: { en: 'month', 'zh-tw': '每月', ja: '月額' },
  year: { en: 'year', 'zh-tw': '每年', ja: '年額' },
  renew: { en: 'Your cup renews automatically every month, or every year on the annual pass, until you cancel. Cancel any time in the Polar customer portal. Full refund within 14 days of your first purchase.', 'zh-tw': '每月自動續訂，年繳則每年自動續訂，直到你取消。隨時可以在 Polar 客戶入口取消。首次購買後 14 天內可以全額退款。', ja: '月額は毎月、年額のコーヒーパスは毎年、キャンセルするまで自動で更新されます。Polar の顧客ポータルから、いつでもキャンセルできます。初回の購入から14日以内なら、全額返金します。' },
  renewShort: { en: 'Renews automatically. Cancel any time. 14-day refund.', 'zh-tw': '自動續訂，隨時取消，14 天內可退款。', ja: '自動で更新。いつでもキャンセル。14日以内は返金。' },
  filesTitle: { en: 'What is in the pack right now', 'zh-tw': '公開檔案目錄（目前實際上架檔案）', ja: '今入っているファイル' },
  filesIntro: { en: 'These are the files that are uploaded today. Bigger cups include everything in the smaller ones.', 'zh-tw': '這些是目前已經上架的檔案。大杯包含小杯的全部。', ja: '今日アップロード済みのファイルです。大きいカップには、小さいカップの全部が含まれます。' },
  filesCols: { en: 'File|Format|Count', 'zh-tw': '檔案|格式|數量', ja: 'ファイル|形式|数' },
  roastScale: { en: 'Roast scale: light to dark', 'zh-tw': '烘焙度：淺焙到深焙', ja: '焙煎：浅煎りから深煎り' },
  roast1: { en: 'Light roast', 'zh-tw': '淺焙', ja: '浅煎り' },
  roast2: { en: 'Medium roast', 'zh-tw': '中焙', ja: '中煎り' },
  roast3: { en: 'Dark roast', 'zh-tw': '深焙', ja: '深煎り' },
  note: { en: 'The prices on the cups are monthly. Switch to Annual to see the 10-cup pass.', 'zh-tw': '杯子上是每月的價格。切到「每年」可以看 10 杯咖啡卡。', ja: 'カップに書いてあるのは月額です。「年額」に切り替えると、10杯のコーヒーパスが出ます。' },
  delivery: { en: 'Delivery: the repo invite comes through Polar\'s GitHub repository access benefit. Files are Polar file downloads, available in the Polar customer portal after purchase.', 'zh-tw': '交付方式：repo 邀請透過 Polar 的 GitHub repository access 權益發送。檔案是 Polar 的檔案下載權益，購買後在 Polar 客戶入口下載。', ja: '届け方：repo の招待は Polar の GitHub repository access で届きます。ファイルは Polar のファイルダウンロードで、購入後に顧客ポータルから取得します。' },
  legalLead: { en: 'By getting a cup you agree to the', 'zh-tw': '購買即表示你同意', ja: '購入すると、次に同意したことになります' },
  legalAnd: { en: 'and', 'zh-tw': '與', ja: 'および' },
  pageTitle: { en: 'Coffee', 'zh-tw': '咖啡', ja: 'コーヒー' },
  pageDescription: { en: 'One coffee a month, and a pack of files you can use in return. Every file is listed.', 'zh-tw': '每月一杯咖啡，換一包能直接用的東西。每個檔案都列出來。', ja: '毎月コーヒー1杯で、そのまま使えるツール一式を。ファイルはすべて公開しています。' },
} satisfies Record<string, L>;

interface TierCopy { name: L; nameEn: string; size: L; roast: 'roast1' | 'roast2' | 'roast3'; tag: L; features: L[] }
const TIERS: Record<string, TierCopy> = {
  drip: { name: { en: 'Drip', 'zh-tw': '滴濾 Drip', ja: 'ドリップ Drip' }, nameEn: 'Drip', size: { en: 'Small', 'zh-tw': '小杯', ja: '小' }, roast: 'roast1',
    tag: { en: 'The house cup.', 'zh-tw': '店裡的固定杯。', ja: '店の定番です。' },
    features: [{ en: 'Read access to the private GitHub repo harborclaw/harborclaw-pro: a blank exec role-card template and its JSON Schema, updated every month. The invite comes through Polar.', 'zh-tw': '私有 GitHub repo harborclaw/harborclaw-pro 的讀取權：一套空白高管角色卡模板，附 JSON Schema，每月更新。邀請透過 Polar 發送。', ja: '非公開 GitHub repo harborclaw/harborclaw-pro の読み取り。空白の役職カードテンプレートと JSON Schema で、毎月更新します。招待は Polar から届きます。' }] },
  americano: { name: { en: 'Americano', 'zh-tw': '美式 Americano', ja: 'アメリカーノ Americano' }, nameEn: 'Americano', size: { en: 'Medium', 'zh-tw': '中杯', ja: '中' }, roast: 'roast2',
    tag: { en: 'A longer pull.', 'zh-tw': '多萃一輪。', ja: 'もう一抽出。' },
    features: [
      { en: 'Everything in Drip.', 'zh-tw': '含滴濾的全部。', ja: 'ドリップの全部。' },
      { en: 'A monthly cross-model cost report, calculated from list prices, as Markdown in English and Traditional Chinese. Download it from the Polar customer portal.', 'zh-tw': '每月一份跨模型成本試算，用公開牌價計算，英文與繁體中文 Markdown，從 Polar 客戶入口下載。', ja: '月次のクロスモデルコスト試算。リスト価格から計算し、英語と繁体字中国語の Markdown です。Polar の顧客ポータルからダウンロードします。' },
      { en: 'New exec role cards before they are released on the open site, delivered as a Polar file download, the same way as the monthly report.', 'zh-tw': '新的高管 AI 崗位卡，公開頁上架前先給，和每月報告一樣以 Polar 檔案下載提供。', ja: '公開サイトに出る前の新しい役職カード。月次レポートと同じく、Polar のファイルダウンロードで届きます。' }] },
  pourover: { name: { en: 'Pour Over', 'zh-tw': '手沖 Pour Over', ja: 'プアオーバー Pour Over' }, nameEn: 'Pour Over', size: { en: 'Large', 'zh-tw': '大杯', ja: '大' }, roast: 'roast3',
    tag: { en: 'You taste the difference.', 'zh-tw': '你喝得出差別。', ja: '違いがわかります。' },
    features: [
      { en: 'Everything in Americano.', 'zh-tw': '含美式的全部。', ja: 'アメリカーノの全部。' },
      { en: 'A license key for team and commercial use, up to 5 people.', 'zh-tw': '團隊與商用的 License Key，最多 5 人。', ja: 'チームと商用のライセンスキー。最大5人。' },
      { en: 'Workflow JSON files for the role cards, three so far, downloaded from the Polar customer portal.', 'zh-tw': '角色卡的 Workflow JSON，目前三份，從 Polar 客戶入口下載。', ja: '役職カードの Workflow JSON。今は3つ。Polar の顧客ポータルからダウンロードします。' }] },
};

/** What is actually uploaded, per cup. Change this only after the file is live in the repo or on Polar. */
interface PackFile { name: L; format: string; count: number }
const PACK: Record<string, { where: L; files: PackFile[]; extra?: L }> = {
  drip: { where: { en: 'In the private repo harborclaw/harborclaw-pro', 'zh-tw': '放在私有 repo harborclaw/harborclaw-pro', ja: '非公開 repo harborclaw/harborclaw-pro にあります' },
    files: [
      { name: { en: 'Blank exec role card, role-card.template.md', 'zh-tw': '空白高管角色卡，role-card.template.md', ja: '空白の役職カード、role-card.template.md' }, format: 'Markdown', count: 1 },
      { name: { en: 'Its schema, role-card.schema.json', 'zh-tw': '對應的 schema，role-card.schema.json', ja: 'その schema、role-card.schema.json' }, format: 'JSON Schema', count: 1 },
    ] },
  americano: { where: { en: 'Everything in Drip, plus these Polar downloads', 'zh-tw': '含滴濾的全部，另加這些 Polar 下載', ja: 'ドリップの全部に、これらの Polar ダウンロード' },
    files: [
      { name: { en: 'Cross-model cost report, 2026-12, in English and Traditional Chinese', 'zh-tw': '2026-12 跨模型成本試算月報，英文與繁體中文', ja: '2026-12 のクロスモデルコスト試算。英語と繁体字中国語' }, format: 'Markdown', count: 2 },
      { name: { en: 'Early role card #02, Personal social, in both languages', 'zh-tw': '搶先看崗位卡 #02 個人社群，兩種語言', ja: '先行の役職カード #02 Personal social。英語と繁体字中国語' }, format: 'Markdown', count: 2 },
      { name: { en: 'Early role card #03, Intelligence officer, in both languages', 'zh-tw': '搶先看崗位卡 #03 情報官，兩種語言', ja: '先行の役職カード #03 Intelligence officer。英語と繁体字中国語' }, format: 'Markdown', count: 2 },
    ] },
  pourover: { where: { en: 'Everything in Americano, plus these Polar downloads', 'zh-tw': '含美式的全部，另加這些 Polar 下載', ja: 'アメリカーノの全部に、これらの Polar ダウンロード' },
    files: [
      { name: { en: 'Workflow #01, Chief of Staff', 'zh-tw': 'Workflow #01 幕僚長', ja: 'Workflow #01 Chief of Staff' }, format: 'JSON', count: 1 },
      { name: { en: 'Workflow #02, Personal social', 'zh-tw': 'Workflow #02 個人社群', ja: 'Workflow #02 Personal social' }, format: 'JSON', count: 1 },
      { name: { en: 'Workflow #03, Intelligence officer', 'zh-tw': 'Workflow #03 情報官', ja: 'Workflow #03 Intelligence officer' }, format: 'JSON', count: 1 },
    ],
    extra: { en: 'Also a license key for team and commercial use, up to 5 people.', 'zh-tw': '還有團隊與商用授權的 License Key，最多 5 人。', ja: 'ほかに、チームと商用のライセンスキー。最大5人。' } },
};

export interface CoffeeView {
  t: (k: keyof typeof COPY) => string;
  /** Button text with price and period, so nobody has to guess what the click costs. */
  cta: (price: number, period: 'month' | 'year') => string;
  packs: { id: string; name: string; price: string; where: string; files: { name: string; format: string; count: number }[]; extra?: string }[];
  tiers: { data: CoffeeTierData; name: string; nameEn: string; size: string; roast: string; tag: string; features: string[] }[];
}

export function coffeeView(lang: Locale): CoffeeView {
  return {
    t: (k) => pick(COPY[k], lang),
    cta: (price, period) => pick(COPY.cta, lang).replace('{price}', usd(price)).replace('{period}', pick(COPY[period], lang)),
    packs: coffeeTiers().map((d) => {
      const p = PACK[d.id];
      return { id: d.id, name: pick(TIERS[d.id].name, lang), price: usd(d.price_monthly), where: pick(p.where, lang), files: p.files.map((f) => ({ ...f, name: pick(f.name, lang) })), extra: p.extra && pick(p.extra, lang) };
    }),
    tiers: coffeeTiers().map((data) => {
      const c = TIERS[data.id];
      if (!c) throw new Error(`no copy for tier ${data.id}`);
      return { data, name: pick(c.name, lang), nameEn: c.nameEn, size: pick(c.size, lang), roast: pick(COPY[c.roast], lang), tag: pick(c.tag, lang), features: c.features.map((f) => pick(f, lang)) };
    }),
  };
}

export const coffeeTitle = (lang: Locale) => pick(COPY.pageTitle, lang);
export const coffeeDescription = (lang: Locale) => pick(COPY.pageDescription, lang);

export function coffeeMarkdown(lang: Locale): string {
  const v = coffeeView(lang);
  const lines = [`${v.t('title')} ${v.t('sub')}`, '', v.t('renew'), ''];
  for (const t of v.tiers) {
    lines.push(`## ${t.name} (${t.size})`, '', `${t.tag}`, '',
      `- ${usd(t.data.price_monthly)}${v.t('perMo')}`,
      `- ${v.t('passTitle')}: ${usd(t.data.price_annual)}${v.t('perYear')} (${v.t('passSub')} ${v.t('passFree')})`, '',
      `${v.t('whatsIn')}:`, '', ...t.features.map((f) => `- ${f}`), '');
  }
  lines.push(`## ${v.t('filesTitle')}`, '', v.t('filesIntro'), '');
  const [file, format, count] = v.t('filesCols').split('|');
  for (const p of v.packs) {
    lines.push(`### ${p.name} (${p.price}${v.t('perMo')})`, '', p.where, '', `| ${file} | ${format} | ${count} |`, '| --- | --- | --- |',
      ...p.files.map((f) => `| ${f.name} | ${f.format} | ${f.count} |`), '', ...(p.extra ? [p.extra, ''] : []));
  }
  lines.push(v.t('note'), '', v.t('passNote'), '', v.t('delivery'));
  return lines.join('\n');
}

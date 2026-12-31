import { t } from '../i18n';

// Handcrafted SVG tactical arena schematics for Li Sifu / Gilded Lament (白裳歿天狼・離思賦)

const HEX_CANDLES = [
  { id: 1, label: '1', x: 184, y: 66, side: 'right' },
  { id: 2, label: '2', x: 214, y: 120, side: 'right' },
  { id: 3, label: '3', x: 184, y: 174, side: 'right' },
  { id: 4, label: '4', x: 116, y: 174, side: 'left' },
  { id: 5, label: '5', x: 86, y: 120, side: 'left' },
  { id: 6, label: '6', x: 116, y: 66, side: 'left' },
] as const;

function arenaBase(title = '', width = 300, height = 230): string {
  return `
    <rect x="0" y="0" width="${width}" height="${height}" fill="#eae5da" rx="4" />
    <!-- Arena water circle -->
    <circle cx="150" cy="120" r="88" fill="#17384d" stroke="#5d8da6" stroke-width="1.5" />
    <circle cx="150" cy="120" r="82" fill="none" stroke="rgba(160,220,240,0.2)" stroke-dasharray="3 3" />
    <!-- North Painting Screen -->
    <rect x="108" y="18" width="84" height="12" fill="#f5f2ea" stroke="#3c352d" stroke-width="1.5" />
    <text x="150" y="27" text-anchor="middle" font-size="8.5" font-weight="700" fill="#2c2924">${t('北方畫屏', 'North Screen')}</text>
    ${title ? `<text x="150" y="220" text-anchor="middle" font-size="11" font-weight="700" fill="#36322b">${title}</text>` : ''}
  `;
}

function drawCandleNode(
  x: number,
  y: number,
  num: string,
  lit: boolean,
  mark?: 'ok' | 'bad' | null
): string {
  const fill = lit ? '#4be8ff' : '#2f3840';
  const stroke = lit ? '#e8ffff' : '#73828d';
  let markSvg = '';
  if (mark === 'ok') {
    markSvg = `<path d="M${x + 6} ${y + 6} l3.5 4 l7 -8" fill="none" stroke="#52f2a8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else if (mark === 'bad') {
    markSvg = `<path d="M${x + 7} ${y + 2} l8 8 M${x + 15} ${y + 2} l-8 8" fill="none" stroke="#ff5252" stroke-width="2.4" stroke-linecap="round"/>`;
  }
  return `
    <circle cx="${x}" cy="${y}" r="11" fill="#0d1720" stroke="${stroke}" stroke-width="1.4" />
    <circle cx="${x}" cy="${y}" r="5.5" fill="${fill}" />
    <text x="${x - 14}" y="${y - 8}" font-size="9" font-weight="700" fill="#cfe6f2">${num}</text>
    ${markSvg}
  `;
}

export function getGuideDiagramSvg(sectionId: string): string {
  switch (sectionId) {
    case 'basics':
      return `
        <svg viewBox="0 0 600 235" class="tactical-svg" role="img" aria-label="${t('離思賦六邊形場地與屬性相剋圖', 'Gilded Lament arena layout and element rules')}">
          ${arenaBase(t('六邊形場地與畫屏對應（面向畫屏）', 'Hex Arena Layout (Facing North Screen)'), 300, 235)}
          <!-- Left / Right divider -->
          <line x1="150" y1="36" x2="150" y2="204" stroke="rgba(255,255,255,0.22)" stroke-dasharray="4 4" />
          <text x="48" y="34" text-anchor="middle" font-size="10" font-weight="700" fill="#175c73">${t('左半場 4/5/6', 'Left 4/5/6')}</text>
          <text x="252" y="34" text-anchor="middle" font-size="10" font-weight="700" fill="#a85914">${t('右半場 1/2/3', 'Right 1/2/3')}</text>
          <!-- Boss -->
          <circle cx="150" cy="120" r="10" fill="#f0f4f7" stroke="#b83a36" stroke-width="2" />
          <text x="150" y="123" text-anchor="middle" font-size="8" font-weight="700" fill="#1a1d20">${t('王', 'B')}</text>
          <!-- 6 Candles -->
          ${drawCandleNode(184, 66, '1', true, 'ok')}
          ${drawCandleNode(214, 120, '2', false, 'bad')}
          ${drawCandleNode(184, 174, '3', true, 'ok')}
          ${drawCandleNode(116, 174, '4', true, 'bad')}
          ${drawCandleNode(86, 120, '5', false, 'ok')}
          ${drawCandleNode(116, 66, '6', false, 'ok')}

          <!-- Right panel: Element Interaction Legend -->
          <rect x="316" y="0" width="284" height="235" fill="#eae5da" rx="4" />
          <text x="330" y="28" font-size="12" font-weight="700" fill="#23201b">${t('屬性相剋圖解（按 F 互動，單次消耗）', 'Element Rules (Press F · 1-Time Charge)')}</text>
          <line x1="330" y1="38" x2="586" y2="38" stroke="#c8bfb0" />

          <!-- Fire -> Unlit = OK -->
          <circle cx="356" cy="68" r="15" fill="#e68a2e" />
          <text x="356" y="72" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">${t('螢火', 'Fire')}</text>
          <text x="380" y="72" font-size="11" fill="#5a5348">＋</text>
          <circle cx="408" cy="68" r="10" fill="#2f3840" stroke="#6c7882" stroke-width="1.5" />
          <text x="426" y="72" font-size="10" fill="#23201b">${t('已熄滅燭台 →', 'Unlit Stand →')}</text>
          <text x="518" y="72" font-size="10.5" font-weight="700" fill="#1a7d5c">${t('安全點燃', 'Ignite')}</text>

          <!-- Ice -> Lit = OK -->
          <circle cx="356" cy="108" r="15" fill="#2aa8cc" />
          <text x="356" y="112" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">${t('冰晶', 'Ice')}</text>
          <text x="380" y="112" font-size="11" fill="#5a5348">＋</text>
          <circle cx="408" cy="108" r="10" fill="#4be8ff" stroke="#165a70" stroke-width="1.5" />
          <text x="426" y="112" font-size="10" fill="#23201b">${t('燃燒中燭台 →', 'Lit Stand →')}</text>
          <text x="518" y="112" font-size="10.5" font-weight="700" fill="#1a7d5c">${t('安全熄滅', 'Extinguish')}</text>

          <line x1="330" y1="134" x2="586" y2="134" stroke="#c8bfb0" stroke-dasharray="3 3" />

          <!-- Same element = BOOM -->
          <rect x="330" y="146" width="256" height="74" fill="#f2dede" stroke="#c74742" rx="3" />
          <text x="342" y="168" font-size="11" font-weight="700" fill="#9c2622">${t('同屬性相撞 ＝ 全團爆炸', 'Same Element = Raid Explosion')}</text>
          <text x="342" y="189" font-size="9.5" fill="#4a2322">${t('• 火觸燃燭、冰觸滅燭均會引發爆炸', '• Fire on Lit / Ice on Unlit explodes raid')}</text>
          <text x="342" y="208" font-size="9.5" fill="#4a2322">${t('• 畫屏印證結算時 ≥ 3 座 ✗ 直接團滅', '• ≥ 3 mismatched (✗) on Check = Wipe')}</text>
        </svg>
      `;

    case 'scream':
      return `
        <svg viewBox="0 0 600 230" class="tactical-svg" role="img" aria-label="${t('螢火與尖嘯跑位圖', 'Firefly and Shriek positioning')}">
          ${arenaBase(t('步驟 1：進場中央金圈取螢火（6 秒）', 'Step 1: Enter Center Firefly Ring (6s)'), 300, 230)}
          <circle cx="192" cy="84" r="9" fill="#f0f4f7" stroke="#b83a36" stroke-width="2" />
          <text x="192" y="87" text-anchor="middle" font-size="8" font-weight="700" fill="#111">${t('王', 'B')}</text>
          <circle cx="150" cy="120" r="28" fill="rgba(255,152,54,0.3)" stroke="#f0b949" stroke-width="2.5" />
          <circle cx="150" cy="120" r="6" fill="#ffe19c" />
          <text x="150" y="140" text-anchor="middle" font-size="9" font-weight="700" fill="#ffecc2">${t('場中螢火圈', 'Firefly Ring')}</text>
          ${HEX_CANDLES.map((c) => drawCandleNode(c.x, c.y, c.label, false)).join('')}

          <g transform="translate(300, 0)">
            ${arenaBase(t('步驟 2：分散按 F 點燃 6 座燭台（18 秒）', 'Step 2: Fan Out & Light All 6 Stands'), 300, 230)}
            ${HEX_CANDLES.map(
              (c) => `
              <line x1="150" y1="120" x2="${c.x}" y2="${c.y}" stroke="#f0b949" stroke-width="1.6" stroke-dasharray="4 3" />
              ${drawCandleNode(c.x, c.y, c.label, true)}
            `
            ).join('')}
            <circle cx="150" cy="120" r="10" fill="#e68a2e" />
            <text x="150" y="123" text-anchor="middle" font-size="7.5" font-weight="700" fill="#fff">${t('散開', 'Fan')}</text>
          </g>
        </svg>
      `;

    case 'moon':
      return `
        <svg viewBox="0 0 600 230" class="tactical-svg" role="img" aria-label="${t('冰瑩月左滅右燃與操作燭台對照圖', 'Icefly Moon Left Unlit Right Lit')}">
          ${arenaBase(t('階段 A：冰瑩·月（無視 ✓/✗，左滅右燃！）', 'Step A: Icefly - Moon (Left Off / Right On)'), 300, 230)}
          <path d="M150 32 A88 88 0 0 0 150 208 Z" fill="rgba(235,128,45,0.22)" />
          <path d="M150 32 A88 88 0 0 1 150 208 Z" fill="rgba(64,205,240,0.2)" />
          <line x1="150" y1="32" x2="150" y2="208" stroke="#f0d28b" stroke-width="1.4" stroke-dasharray="4 3" />
          <text x="114" y="114" text-anchor="middle" font-size="8.8" font-weight="700" fill="#ffd9a8">${t('1 隊持冰', 'P1 Ice')}</text>
          <text x="114" y="128" text-anchor="middle" font-size="8.2" fill="#fff">${t('左 3 全滅', 'Left 3 Off')}</text>
          <text x="186" y="114" text-anchor="middle" font-size="8.8" font-weight="700" fill="#b3f2ff">${t('2 隊持火', 'P2 Fire')}</text>
          <text x="186" y="128" text-anchor="middle" font-size="8.2" fill="#fff">${t('右 3 全燃', 'Right 3 On')}</text>
          ${drawCandleNode(184, 66, '1', true)}
          ${drawCandleNode(214, 120, '2', true)}
          ${drawCandleNode(184, 174, '3', true)}
          ${drawCandleNode(116, 174, '4', false)}
          ${drawCandleNode(86, 120, '5', false)}
          ${drawCandleNode(116, 66, '6', false)}

          <g transform="translate(300, 0)">
            ${arenaBase(t('階段 B：月波後補發「左火右冰」交叉修 ✗', 'Step B: Post-Wave (L=Fire, R=Ice → Cross Fix ✗)'), 300, 230)}
            <line x1="150" y1="32" x2="150" y2="208" stroke="rgba(255,255,255,0.22)" stroke-dasharray="4 3" />
            <text x="114" y="114" text-anchor="middle" font-size="8.8" font-weight="700" fill="#b3f2ff">${t('左全燃', 'Left Lit')}</text>
            <text x="114" y="128" text-anchor="middle" font-size="8" fill="#e6f7ff">${t('持冰滅 ✗', 'Ice → ✗')}</text>
            <text x="186" y="114" text-anchor="middle" font-size="8.8" font-weight="700" fill="#ffd9a8">${t('右全滅', 'Right Off')}</text>
            <text x="186" y="128" text-anchor="middle" font-size="8" fill="#fff2db">${t('持火點 ✗', 'Fire → ✗')}</text>
            ${drawCandleNode(184, 66, '1', false, 'ok')}
            ${drawCandleNode(214, 120, '2', false, 'bad')}
            ${drawCandleNode(184, 174, '3', false, 'ok')}
            ${drawCandleNode(116, 174, '4', true, 'ok')}
            ${drawCandleNode(86, 120, '5', true, 'bad')}
            ${drawCandleNode(116, 66, '6', true, 'ok')}
          </g>
        </svg>
      `;

    case 'star':
      return `
        <svg viewBox="0 0 600 205" class="tactical-svg" role="img" aria-label="${t('冰瑩星三情境走位圖', 'Icefly Star 3 cases')}">
          <rect x="0" y="0" width="192" height="205" fill="#eae5da" rx="4" />
          <circle cx="96" cy="96" r="68" fill="#17384d" />
          <circle cx="96" cy="96" r="34" fill="rgba(72,229,255,0.26)" stroke="#f0b949" stroke-width="2.2" />
          ${drawCandleNode(96, 96, '', true, 'bad')}
          <text x="96" y="182" text-anchor="middle" font-size="10.5" font-weight="700" fill="#126882">${t('腳下冰圈 → 罩「燃燒 ✗」', 'Ice Ring → Lit ✗ Stand')}</text>
          <text x="96" y="197" text-anchor="middle" font-size="9.2" fill="#524d45">${t('結算將其熄滅轉為 ✓', 'Extinguishes into ✓')}</text>

          <rect x="204" y="0" width="192" height="205" fill="#eae5da" rx="4" />
          <circle cx="300" cy="96" r="68" fill="#17384d" />
          <circle cx="300" cy="96" r="34" fill="rgba(255,148,46,0.28)" stroke="#f0b949" stroke-width="2.2" />
          ${drawCandleNode(300, 96, '', false, 'bad')}
          <text x="300" y="182" text-anchor="middle" font-size="10.5" font-weight="700" fill="#b35c12">${t('腳下火圈 → 罩「熄滅 ✗」', 'Fire Ring → Unlit ✗ Stand')}</text>
          <text x="300" y="197" text-anchor="middle" font-size="9.2" fill="#524d45">${t('結算將其點燃轉為 ✓', 'Ignites into ✓')}</text>

          <rect x="408" y="0" width="192" height="205" fill="#eae5da" rx="4" />
          <circle cx="504" cy="96" r="68" fill="#17384d" />
          ${drawCandleNode(468, 66, '', true, 'ok')}
          ${drawCandleNode(542, 66, '', false, 'ok')}
          <circle cx="504" cy="128" r="24" fill="rgba(200,220,235,0.22)" stroke="#f0b949" stroke-width="2" />
          <text x="504" y="131" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fff">${t('空地', 'Open')}</text>
          <text x="504" y="182" text-anchor="middle" font-size="10.5" font-weight="700" fill="#9c2622">${t('無符合目標 → 遠離燭台', 'No Match → Open Water')}</text>
          <text x="504" y="197" text-anchor="middle" font-size="9.2" fill="#524d45">${t('避開所有燭台以免引爆', 'Stay clear of all stands')}</text>
        </svg>
      `;

    case 'orb':
      return `
        <svg viewBox="0 0 600 230" class="tactical-svg" role="img" aria-label="${t('冰瑩珠全擋與只擋正確對照圖', 'Icefly Orb Wave 1 vs Wave 2')}">
          ${arenaBase(t('第一波：「阻擋攻擊燭台的彈道」→ 6 線全擋', 'Wave 1: Block ALL 6 Beams'), 300, 230)}
          ${HEX_CANDLES.map((c) => {
            const mx = 150 + (c.x - 150) * 0.56;
            const my = 120 + (c.y - 120) * 0.56;
            return `
              <line x1="150" y1="120" x2="${mx}" y2="${my}" stroke="#4de8b8" stroke-width="2.5" />
              <circle cx="${mx}" cy="${my}" r="5.5" fill="#ffe07d" stroke="#10202b" stroke-width="1.2" />
              ${drawCandleNode(c.x, c.y, c.label, c.id % 2 === 1)}
            `;
          }).join('')}
          <circle cx="150" cy="120" r="9" fill="#f0f4f7" stroke="#b83a36" stroke-width="2" />

          <g transform="translate(300, 0)">
            ${arenaBase(t('第二波：「為狀態正確的燭台阻擋」→ 僅擋 ✓', 'Wave 2: Block ✓ ONLY (Let ✗ Flip)'), 300, 230)}
            ${HEX_CANDLES.map((c) => {
              const isOk = c.id !== 2 && c.id !== 5;
              const mx = 150 + (c.x - 150) * 0.56;
              const my = 120 + (c.y - 120) * 0.56;
              return isOk
                ? `
                  <line x1="150" y1="120" x2="${mx}" y2="${my}" stroke="#4de8b8" stroke-width="2.5" />
                  <circle cx="${mx}" cy="${my}" r="5.5" fill="#ffe07d" stroke="#10202b" stroke-width="1.2" />
                  ${drawCandleNode(c.x, c.y, c.label, true, 'ok')}
                `
                : `
                  <line x1="150" y1="120" x2="${c.x}" y2="${c.y}" stroke="#ff4d52" stroke-width="2.4" stroke-dasharray="5 3" />
                  <text x="${mx}" y="${my - 6}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#ffb8b8">${t('放行', 'Pass')}</text>
                  ${drawCandleNode(c.x, c.y, c.label, false, 'bad')}
                `;
            }).join('')}
            <circle cx="150" cy="120" r="9" fill="#f0f4f7" stroke="#b83a36" stroke-width="2" />
          </g>
        </svg>
      `;

    case 'poem':
      return `
        <svg viewBox="0 0 600 230" class="tactical-svg" role="img" aria-label="${t('畫屏印證詩文俯視站位圖', 'Painted Screen Poem Overhead')}">
          ${arenaBase(t('上帝俯視視角：右列上句、左列下句（直排由上而下）', 'Overhead View: Right Col Line 1 · Left Col Line 2'), 300, 230)}
          <rect x="92" y="42" width="32" height="156" fill="rgba(244,240,230,0.82)" rx="2" />
          <rect x="176" y="42" width="32" height="156" fill="rgba(244,240,230,0.82)" rx="2" />
          ${['天', '階', '夜', '色', '涼', '如', '水']
            .map((ch, i) => {
              const blank = i === 1 || i === 3 || i === 5;
              const y = 57 + i * 21.5;
              return blank
                ? `<rect x="180" y="${y - 12}" width="24" height="18" fill="#1a4e68" stroke="#fff" stroke-width="1.4" rx="2"/><text x="192" y="${y + 1}" text-anchor="middle" font-size="11" font-weight="700" fill="#ffffff">${ch}</text>`
                : `<text x="192" y="${y + 1}" text-anchor="middle" font-size="11" font-weight="700" fill="#9c7218">${ch}</text>`;
            })
            .join('')}
          ${['臥', '看', '牽', '牛', '織', '女', '星']
            .map((ch, i) => {
              const blank = i === 1 || i === 3 || i === 6;
              const y = 57 + i * 21.5;
              return blank
                ? `<rect x="96" y="${y - 12}" width="24" height="18" fill="#1a4e68" stroke="#fff" stroke-width="1.4" rx="2"/><text x="108" y="${y + 1}" text-anchor="middle" font-size="11" font-weight="700" fill="#ffffff">${ch}</text>`
                : `<text x="108" y="${y + 1}" text-anchor="middle" font-size="11" font-weight="700" fill="#9c7218">${ch}</text>`;
            })
            .join('')}

          <rect x="316" y="0" width="284" height="230" fill="#eae5da" rx="4" />
          <text x="330" y="28" font-size="12" font-weight="700" fill="#23201b">${t('杜牧《秋夕》兩組詩文隨機出題', 'Du Mu "Autumn Eve" Couplets')}</text>
          <line x1="330" y1="38" x2="586" y2="38" stroke="#c8bfb0" />

          <text x="330" y="66" font-size="11" font-weight="700" fill="#6b5220">${t('上聯題庫', 'Couplet A')}</text>
          <text x="330" y="88" font-size="13.5" font-weight="700" fill="#1c242b">${t('右列：', 'Right: ')}銀燭秋光冷畫屏</text>
          <text x="330" y="109" font-size="13.5" font-weight="700" fill="#1c242b">${t('左列：', 'Left:  ')}輕羅小扇撲流螢</text>

          <line x1="330" y1="125" x2="586" y2="125" stroke="#c8bfb0" stroke-dasharray="3 3" />

          <text x="330" y="150" font-size="11" font-weight="700" fill="#6b5220">${t('下聯題庫', 'Couplet B')}</text>
          <text x="330" y="172" font-size="13.5" font-weight="700" fill="#1c242b">${t('右列：', 'Right: ')}天階夜色涼如水</text>
          <text x="330" y="193" font-size="13.5" font-weight="700" fill="#1c242b">${t('左列：', 'Left:  ')}臥看牽牛織女星</text>

          <text x="330" y="218" font-size="9.2" fill="#4f4a41">${t('實戰比對頭頂單字，站入地面白光同字格即可。', 'Match your overhead glyph to the glowing white tile.')}</text>
        </svg>
      `;

    case 'leader':
      return `
        <svg viewBox="0 0 600 225" class="tactical-svg" role="img" aria-label="${t('十人團一隊二隊標準分區圖', '10-player Party 1 / Party 2 split')}">
          ${arenaBase(t('10 人標準分邊：1 隊顧左（4/5/6）、2 隊顧右（1/2/3）', 'Standard Split: P1 Left (4/5/6) · P2 Right (1/2/3)'), 300, 225)}
          <path d="M150 32 A88 88 0 0 0 150 208 Z" fill="rgba(72,205,235,0.22)" />
          <path d="M150 32 A88 88 0 0 1 150 208 Z" fill="rgba(235,148,54,0.22)" />
          <line x1="150" y1="32" x2="150" y2="208" stroke="#fff" stroke-width="1.3" stroke-dasharray="4 3" />
          <text x="112" y="114" text-anchor="middle" font-size="9.5" font-weight="700" fill="#dcf8ff">${t('一隊 5 人', 'Party 1 (5)')}</text>
          <text x="112" y="129" text-anchor="middle" font-size="8.2" fill="#b4ecf7">${t('冰組・顧左', 'Ice · Left')}</text>
          <text x="188" y="114" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fff0d4">${t('二隊 5 人', 'Party 2 (5)')}</text>
          <text x="188" y="129" text-anchor="middle" font-size="8.2" fill="#ffd9a8">${t('火組・顧右', 'Fire · Right')}</text>
          ${HEX_CANDLES.map((c) => drawCandleNode(c.x, c.y, c.label, c.side === 'right')).join('')}

          <rect x="316" y="0" width="284" height="225" fill="#eae5da" rx="4" />
          <text x="330" y="28" font-size="12" font-weight="700" fill="#23201b">${t('一套分隊打到底（全機制適用）', 'One Split for the Entire Fight')}</text>
          <line x1="330" y1="38" x2="586" y2="38" stroke="#c8bfb0" />
          <text x="330" y="64" font-size="10.5" font-weight="700" fill="#175c73">${t('• 螢火尖嘯／詩文取字', '• Shriek & Poem Glyphs')}</text>
          <text x="340" y="81" font-size="9.4" fill="#3a362f">${t('1 隊前 3 人點左 4/5/6，2 隊前 3 人點右 1/2/3', 'P1 top 3 light 4/5/6; P2 top 3 light 1/2/3')}</text>
          <text x="330" y="109" font-size="10.5" font-weight="700" fill="#175c73">${t('• 冰瑩·月 ＋ 操作燭台', '• Icefly - Moon + Screen Check')}</text>
          <text x="340" y="126" font-size="9.4" fill="#3a362f">${t('1 隊踩冰顧左、2 隊踩火顧右（無須換邊）', 'P1 Ice on Left, P2 Fire on Right (no swap)')}</text>
          <text x="330" y="154" font-size="10.5" font-weight="700" fill="#175c73">${t('• 冰瑩·珠（兩波擋線）', '• Icefly - Orb (Both Waves)')}</text>
          <text x="340" y="171" font-size="9.4" fill="#3a362f">${t('1 隊顧左 3 線、2 隊顧右 3 線，每線 1 人', 'P1 covers Left 3 beams, P2 covers Right 3')}</text>
          <text x="330" y="199" font-size="10" font-weight="700" fill="#9c2622">${t('• 標點順序：面向畫屏順時針 1 → 6 號', '• Markers: 1 → 6 clockwise facing Screen')}</text>
        </svg>
      `;

    default:
      return '';
  }
}

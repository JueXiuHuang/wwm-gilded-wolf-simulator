import { t } from '../i18n';

// Handcrafted SVG tactical arena schematics for Boss 2: 蕭翰 (Xiao Han)

// Sleek rearing warhorse silhouette facing left-upward (faithful to real-game G icon)
const REARING_HORSE_SVG = `
  <path
    d="M27.5 29.5
       L29.5 32.5 C32 32.5 35.5 34.5 37.5 38
       C39.5 41.5 41 45 43.5 49.5
       C45.5 52.5 46.8 55.5 47.2 59.5
       L48.4 69.5 L46.2 70.5 L44.4 62.5
       L42.8 63.5 L40.5 73.5 L37.8 73.5 L40 62
       C37.5 60.5 35 58.2 33 56.2
       L26.5 59.2 L22.2 64.5 L20 63 L24.2 56.5 L30.2 53.2
       L29 51.4 L23 49.8 L18.2 53.5 L16.4 51.6 L21.6 46.6 L28.5 47.8
       C28.8 45.2 28.4 42.6 26.8 41.2
       L21.5 42.2 L19.8 40.4 L20.4 38.4 L24.5 35.2 L25.6 32.2 L27.5 29.5 Z"
    fill="#15100d"
  />
  <!-- Flowing mane tufts along arched neck -->
  <path
    d="M31.5 33.2 C34.8 33 38.2 35.8 39.8 39.5 C38 38.5 36.8 39.2 38.4 41.6 C36.2 40.2 35.2 40.5 34 38.2 Z"
    fill="#15100d"
  />
  <!-- Flowing warhorse tail -->
  <path
    d="M45 52.5 C48.2 54.5 49.4 58.5 48.2 63.8 C47.2 60.5 46.2 58 44.6 56 Z"
    fill="#15100d"
  />
`;

// Heraldic split kite shield silhouette (faithful to real-game G icon)
const KITE_SHIELD_SVG = `
  <path d="M53.5 33.5 L72.5 38.5 L71.4 53 C70.4 62.2 63.2 69.5 53.5 73.5 Z" fill="#18120e" />
  <path d="M54.5 37.5 L68.5 41.5 L67.6 52.2 C66.8 59.2 61.5 65 54.5 68.2 Z" fill="none" stroke="#f5db93" stroke-width="1.6" />
  <line x1="60" y1="39.5" x2="60" y2="65.2" stroke="#f5db93" stroke-width="1.4" />
  <line x1="54.5" y1="51" x2="67.5" y2="51" stroke="#f5db93" stroke-width="1.3" />
`;

/**
 * Pixel-faithful Where Winds Meet (燕雲十六聲) Boss 2 G-key split-diamond icon:
 * Left half = coral-orange gradient + black rearing warhorse silhouette (長按 G【疾】)
 * Right half = warm champagne-gold gradient + black heraldic kite shield silhouette (點按 G【御】)
 */
export function getYuJiDiamondSvg(highlight: 'both' | 'yu' | 'ji' = 'both', cls = 'yuji-diamond-svg'): string {
  const leftOpacity = highlight === 'yu' ? '0.32' : '1';
  const rightOpacity = highlight === 'ji' ? '0.32' : '1';
  const uid = `yj_${highlight}`;
  return `
    <svg viewBox="0 0 100 100" class="${cls}" aria-hidden="true">
      <defs>
        <linearGradient id="${uid}_l" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#f28352" />
          <stop offset="55%" stop-color="#df5b38" />
          <stop offset="100%" stop-color="#b83823" />
        </linearGradient>
        <linearGradient id="${uid}_r" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fff5cc" />
          <stop offset="60%" stop-color="#edd080" />
          <stop offset="100%" stop-color="#cfa349" />
        </linearGradient>
        <clipPath id="${uid}_cl">
          <polygon points="49,6 6,50 49,94" />
        </clipPath>
        <clipPath id="${uid}_cr">
          <polygon points="51,6 94,50 51,94" />
        </clipPath>
      </defs>

      <!-- Outer subtle diamond glow frame -->
      <polygon points="50,3 97,50 50,97 3,50" fill="rgba(12,8,6,0.55)" stroke="rgba(255,232,168,0.72)" stroke-width="1.8" />

      <!-- Left half: Fiery coral-orange + rearing black warhorse silhouette (疾) -->
      <g opacity="${leftOpacity}" clip-path="url(#${uid}_cl)">
        <polygon points="49,6 6,50 49,94" fill="url(#${uid}_l)" />
        ${REARING_HORSE_SVG}
      </g>

      <!-- Right half: Champagne-gold + black heraldic kite-shield silhouette (御) -->
      <g opacity="${rightOpacity}" clip-path="url(#${uid}_cr)">
        <polygon points="51,6 94,50 51,94" fill="url(#${uid}_r)" />
        ${KITE_SHIELD_SVG}
      </g>

      <!-- Center luminous vertical split seam -->
      <line x1="50" y1="5" x2="50" y2="95" stroke="#fff3cf" stroke-width="1.6" />
    </svg>
  `;
}

function desertBase(title = '', width = 300, height = 230): string {
  return `
    <rect x="0" y="0" width="${width}" height="${height}" fill="#eae5da" rx="4" />
    <!-- Scorched desert battlefield circle with fiery perimeter -->
    <circle cx="150" cy="118" r="86" fill="#47281a" stroke="#d95b2b" stroke-width="3" />
    <circle cx="150" cy="118" r="80" fill="none" stroke="rgba(255,180,90,0.28)" stroke-dasharray="4 3" />
    <text x="150" y="25" text-anchor="middle" font-size="8.5" font-weight="700" fill="#6b5642">${t('北側', 'North')}</text>
    ${title ? `<text x="150" y="218" text-anchor="middle" font-size="11" font-weight="700" fill="#36322b">${title}</text>` : ''}
  `;
}

export function getXiaoHanDiagramSvg(sectionId: string): string {
  switch (sectionId) {
    case 'xh_basics':
      return `
        <svg viewBox="0 0 600 225" class="tactical-svg" role="img" aria-label="${t('蕭翰專屬技御與疾實機圖標圖解', 'Xiao Han Guard and Dash split-diamond skill')}">
          <!-- Left card: Hold G = Dash -->
          <rect x="0" y="0" width="292" height="225" fill="#eae5da" rx="4" />
          <g transform="translate(14, 24) scale(0.86)">
            <polygon points="50,3 97,50 50,97 3,50" fill="#211610" stroke="#c89e4e" stroke-width="2" />
            <polygon points="49,6 6,50 49,94" fill="#df5b38" />
            ${REARING_HORSE_SVG}
            <g opacity="0.28">
              <polygon points="51,6 94,50 51,94" fill="#edd080" />
              ${KITE_SHIELD_SVG}
            </g>
            <line x1="50" y1="5" x2="50" y2="95" stroke="#fff3cf" stroke-width="1.6" />
            <text x="50" y="114" text-anchor="middle" font-size="13" font-weight="900" font-style="italic" fill="#3a2c1e">${t('G（長按）', 'Hold G')}</text>
          </g>
          <text x="106" y="48" font-size="11.5" font-weight="700" fill="#a83b1e">${t('左半菱形・長按 G【疾】', 'Hold G [Dash] · Left')}</text>
          <text x="106" y="70" font-size="9.5" fill="#4f483e">${t('• 橘紅底＋奔馬剪影', '• Orange horse icon')}</text>
          <text x="106" y="89" font-size="9.5" fill="#4f483e">${t('• 按住 ≥ 0.2 秒喚馬衝刺', '• Hold ≥0.2s to mount')}</text>
          <text x="106" y="108" font-size="9.5" fill="#4f483e">${t('• 高速前衝＋免疫火海灼燒', '• Fast + fire immune')}</text>
          <line x1="18" y1="136" x2="274" y2="136" stroke="#cfc6b6" />
          <text x="18" y="158" font-size="10.5" font-weight="700" fill="#a8431b">${t('適用機制（與御共用 10s 冷卻）', 'Use For (10s shared CD)')}</text>
          <text x="18" y="178" font-size="9.2" fill="#2e2a24">${t('1. 浴火行：騎馬穿火越金線繞至王身後', '1. Blazing Path: Cross fire behind boss')}</text>
          <text x="18" y="197" font-size="9.2" fill="#2e2a24">${t('2. 爆岩衝擊：騎馬把滾石撞飛出場外', '2. Boulder Impact: Deflect rocks out')}</text>
          <text x="18" y="216" font-size="9.2" fill="#2e2a24">${t('3. 鎖魂：朝隊友反方向衝刺拉斷鎖鏈', '3. Soul Shackles: Dash opposite to snap')}</text>

          <!-- Right card: Tap G = Guard -->
          <rect x="308" y="0" width="292" height="225" fill="#eae5da" rx="4" />
          <g transform="translate(322, 24) scale(0.86)">
            <polygon points="50,3 97,50 50,97 3,50" fill="#211610" stroke="#c89e4e" stroke-width="2" />
            <g opacity="0.28">
              <polygon points="49,6 6,50 49,94" fill="#df5b38" />
              ${REARING_HORSE_SVG}
            </g>
            <polygon points="51,6 94,50 51,94" fill="#edd080" />
            ${KITE_SHIELD_SVG}
            <line x1="50" y1="5" x2="50" y2="95" stroke="#fff3cf" stroke-width="1.6" />
            <text x="50" y="114" text-anchor="middle" font-size="13" font-weight="900" font-style="italic" fill="#3a2c1e">${t('G（點按）', 'Tap G')}</text>
          </g>
          <text x="414" y="48" font-size="11.5" font-weight="700" fill="#8c5c12">${t('右半菱形・點按 G【御】', 'Tap G [Guard] · Right')}</text>
          <text x="414" y="70" font-size="9.5" fill="#4f483e">${t('• 淡金底＋盾牌剪影', '• Gold shield icon')}</text>
          <text x="414" y="89" font-size="9.5" fill="#4f483e">${t('• 輕點即放展開金色氣盾', '• Tap for hex barrier')}</text>
          <text x="414" y="108" font-size="9.5" fill="#4f483e">${t('• 高額減傷＋免疫強制牽引', '• DMG cut + pull immune')}</text>
          <line x1="326" y1="136" x2="582" y2="136" stroke="#cfc6b6" />
          <text x="326" y="158" font-size="10.5" font-weight="700" fill="#8c5c12">${t('適用機制', 'Use For')}</text>
          <text x="326" y="178" font-size="9.2" fill="#2e2a24">${t('1. 沙暴：出黃圈後點按【御】抗吸', '1. Sandstorm: Exit ring & Tap Guard')}</text>
          <text x="326" y="197" font-size="9.2" fill="#2e2a24">${t('2. 分攤：進金圈點按【御】分傷', '2. Damage Share: Stack & Tap Guard')}</text>
          <text x="326" y="216" font-size="9.2" fill="#2e2a24">${t('3. 長虹貫日：站紅道點按【御】擋箭', '3. Sun Piercer: Block red arrow lane')}</text>
        </svg>
      `;

    case 'xh_sandstorm':
      return `
        <svg viewBox="0 0 600 230" class="tactical-svg" role="img" aria-label="${t('箭雨放邊緣與沙暴出圈開御圖', 'Arrow Rain and Sandstorm')}">
          ${desertBase(t('箭雨：被點名者移至最外緣放火', 'Arrow Rain: Bait Fire Pools at Edge'), 300, 230)}
          <circle cx="150" cy="118" r="10" fill="#291a14" stroke="#e05842" stroke-width="2" />
          <text x="150" y="121" text-anchor="middle" font-size="8" font-weight="700" fill="#ffd9c4">${t('王', 'B')}</text>
          <circle cx="88" cy="158" r="18" fill="rgba(255,108,36,0.45)" stroke="#ffba49" stroke-width="2" />
          <circle cx="212" cy="158" r="18" fill="rgba(255,108,36,0.45)" stroke="#ffba49" stroke-width="2" />
          <line x1="138" y1="126" x2="102" y2="148" stroke="#ffd166" stroke-width="1.6" stroke-dasharray="4 3" />
          <line x1="162" y1="126" x2="198" y2="148" stroke="#ffd166" stroke-width="1.6" stroke-dasharray="4 3" />
          <text x="88" y="161" text-anchor="middle" font-size="8" font-weight="700" fill="#fff">${t('火池', 'Fire')}</text>
          <text x="212" y="161" text-anchor="middle" font-size="8" font-weight="700" fill="#fff">${t('火池', 'Fire')}</text>

          <g transform="translate(300, 0)">
            ${desertBase(t('沙暴：閃出大黃圈 → 點按 G【御】', 'Sandstorm: Exit Ring → Tap G [Guard]'), 300, 230)}
            <circle cx="150" cy="118" r="52" fill="rgba(240,178,56,0.28)" stroke="#f5c249" stroke-width="2.2" />
            <circle cx="150" cy="118" r="10" fill="#291a14" stroke="#e05842" stroke-width="2" />
            <text x="150" y="121" text-anchor="middle" font-size="8" font-weight="700" fill="#ffd9c4">${t('王', 'B')}</text>
            <circle cx="150" cy="184" r="9" fill="#f0c85a" stroke="#1b140d" stroke-width="1.5" />
            <text x="150" y="187" text-anchor="middle" font-size="8" font-weight="900" fill="#1b140d">${t('御', 'G')}</text>
            <circle cx="88" cy="118" r="9" fill="#f0c85a" stroke="#1b140d" stroke-width="1.5" />
            <text x="88" y="121" text-anchor="middle" font-size="8" font-weight="900" fill="#1b140d">${t('御', 'G')}</text>
            <circle cx="212" cy="118" r="9" fill="#f0c85a" stroke="#1b140d" stroke-width="1.5" />
            <text x="212" y="121" text-anchor="middle" font-size="8" font-weight="900" fill="#1b140d">${t('御', 'G')}</text>
          </g>
        </svg>
      `;

    case 'xh_slash':
      return `
        <svg viewBox="0 0 600 235" class="tactical-svg" role="img" aria-label="${t('狂煞滅斬、浴火行與毀天滅地三步圖解', 'Frenzy Slash, Blazing Path, and Cataclysm 3-step schematic')}">
          <defs>
            <clipPath id="xh_s1_clip"><circle cx="96" cy="116" r="64" /></clipPath>
            <clipPath id="xh_s2_clip"><circle cx="300" cy="116" r="64" /></clipPath>
            <clipPath id="xh_s3_clip"><circle cx="504" cy="116" r="64" /></clipPath>
            <marker id="xh_arr_gold" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 1 L9 5 L0 9 Z" fill="#ffe17d" />
            </marker>
            <marker id="xh_arr_fire" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M0 1 L9 5 L0 9 Z" fill="#ff9e66" />
            </marker>
            <marker id="xh_arr_atk" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M0 1 L9 5 L0 9 Z" fill="#7ff2c4" />
            </marker>
          </defs>

          <!-- STEP 1: 狂煞滅斬 — Massive golden circle over Boss; ONLY South-center crescent is safe! -->
          <rect x="0" y="0" width="192" height="235" fill="#eae5da" rx="4" />
          <rect x="10" y="10" width="172" height="22" rx="3" fill="#8f3018" />
          <text x="96" y="25" text-anchor="middle" font-size="10.2" font-weight="700" fill="#fff0d9">${t('① 狂煞滅斬：退南側中路', '1. Frenzy Slash: South Safe')}</text>

          <circle cx="96" cy="116" r="64" fill="#47281a" stroke="#d95b2b" stroke-width="2.5" />
          <g clip-path="url(#xh_s1_clip)">
            <!-- Giant golden kill circle centered near Boss (96, 94), r=56 -> leaves clean sand crescent far South! -->
            <circle cx="96" cy="94" r="56" fill="rgba(242,168,42,0.42)" stroke="#ffe066" stroke-width="2.2" />
            <!-- Left & Right creeping fire walls -->
            <rect x="30" y="114" width="44" height="68" fill="rgba(235,64,28,0.68)" />
            <rect x="118" y="114" width="44" height="68" fill="rgba(235,64,28,0.68)" />
            <line x1="74" y1="114" x2="74" y2="182" stroke="#ff944d" stroke-width="1.4" stroke-dasharray="3 2" />
            <line x1="118" y1="114" x2="118" y2="182" stroke="#ff944d" stroke-width="1.4" stroke-dasharray="3 2" />
            <!-- Inward fire arrows -->
            <line x1="52" y1="152" x2="70" y2="152" stroke="#ff9e66" stroke-width="1.8" marker-end="url(#xh_arr_fire)" />
            <line x1="140" y1="152" x2="122" y2="152" stroke="#ff9e66" stroke-width="1.8" marker-end="url(#xh_arr_fire)" />
            <text x="96" y="122" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fff0bd">${t('超大金圈秒殺', 'Giant Gold Kill')}</text>
            <text x="50" y="140" text-anchor="middle" font-size="8.5" font-weight="700" fill="#ffd9c2">${t('火', 'Fire')}</text>
            <text x="142" y="140" text-anchor="middle" font-size="8.5" font-weight="700" fill="#ffd9c2">${t('火', 'Fire')}</text>
          </g>
          <text x="96" y="47" text-anchor="middle" font-size="8" font-weight="700" fill="#6b5642">${t('北', 'N')}</text>
          <circle cx="96" cy="94" r="8.5" fill="#291a14" stroke="#e05842" stroke-width="2" />
          <text x="96" y="97" text-anchor="middle" font-size="7.5" font-weight="700" fill="#ffd9c4">${t('王', 'B')}</text>
          <circle cx="96" cy="164" r="8.5" fill="#f0d47a" stroke="#1b140d" stroke-width="1.6" />
          <text x="96" y="167" text-anchor="middle" font-size="8" font-weight="900" fill="#1b140d">${t('你', 'U')}</text>
          <text x="96" y="198" text-anchor="middle" font-size="9.2" font-weight="700" fill="#2e2922">${t('退至金圈外南側中路空地', 'Hide outside South gold ring')}</text>
          <text x="96" y="216" text-anchor="middle" font-size="8.8" fill="#8f2b1e">${t('站正中避火・等大金圈炸完', 'Wait for circle to explode!')}</text>

          <!-- Flow chevron 1 -> 2 -->
          <polygon points="195,109 202,116 195,123" fill="#b3823d" />

          <!-- STEP 2: 浴火行 — Immediately after circle pops, bright gold boundary line separates front fire from clean Boss back! -->
          <rect x="204" y="0" width="192" height="235" fill="#eae5da" rx="4" />
          <rect x="214" y="10" width="172" height="22" rx="3" fill="#b84a16" />
          <text x="300" y="25" text-anchor="middle" font-size="10.2" font-weight="700" fill="#fff0d9">${t('② 浴火行：長按 G 衝背後', '2. Blazing Path: Hold G')}</text>

          <circle cx="300" cy="116" r="64" fill="#47281a" stroke="#d95b2b" stroke-width="2.5" />
          <g clip-path="url(#xh_s2_clip)">
            <!-- Entire front engulfed by flames, razor-sharp gold boundary line at Boss -->
            <rect x="234" y="82" width="132" height="100" fill="rgba(235,68,28,0.58)" />
            <line x1="234" y1="82" x2="366" y2="82" stroke="#ffe47a" stroke-width="2.6" />
            <text x="300" y="69" text-anchor="middle" font-size="8.5" font-weight="900" fill="#fff4d6">${t('王身後無火區', 'FIRE-FREE BEHIND')}</text>
            <text x="276" y="138" text-anchor="middle" font-size="8.5" font-weight="700" fill="#ffe1c4">${t('王前方火海', 'Front Fire')}</text>
          </g>
          <circle cx="300" cy="84" r="8.5" fill="#291a14" stroke="#e05842" stroke-width="2" />
          <text x="300" y="87" text-anchor="middle" font-size="7.5" font-weight="700" fill="#ffd9c4">${t('王', 'B')}</text>
          <!-- Ride arrow from South crescent through fire behind Boss -->
          <circle cx="300" cy="162" r="5" fill="#ffd154" />
          <path d="M302 160 Q342 124 322 72" fill="none" stroke="#ffe17d" stroke-width="3" stroke-dasharray="5 3" marker-end="url(#xh_arr_gold)" />
          <text x="300" y="198" text-anchor="middle" font-size="9.2" font-weight="700" fill="#9c3818">${t('金圈一炸立刻長按 G【疾】', 'Circle pops → Hold G [Dash]')}</text>
          <text x="300" y="216" text-anchor="middle" font-size="8.8" fill="#615649">${t('上馬免火傷直衝北側王身後', 'Ride through fire behind Boss')}</text>

          <!-- Flow chevron 2 -> 3 -->
          <polygon points="399,109 406,116 399,123" fill="#b3823d" />

          <!-- STEP 3: 毀天滅地 — Break Boss Shield -->
          <rect x="408" y="0" width="192" height="235" fill="#eae5da" rx="4" />
          <rect x="418" y="10" width="172" height="22" rx="3" fill="#824d12" />
          <text x="504" y="25" text-anchor="middle" font-size="10.2" font-weight="700" fill="#fff2cc">${t('③ 毀天滅地：集火破盾', '3. Cataclysm: Break Shield')}</text>

          <circle cx="504" cy="116" r="64" fill="#47281a" stroke="#d95b2b" stroke-width="2.5" />
          <circle cx="504" cy="112" r="26" fill="rgba(235,74,54,0.28)" stroke="#ff8b66" stroke-width="2.4" stroke-dasharray="5 3" />
          <circle cx="504" cy="112" r="18" fill="rgba(255,194,76,0.22)" stroke="#ffd670" stroke-width="1.6" />
          <circle cx="504" cy="112" r="9" fill="#291a14" stroke="#e05842" stroke-width="2" />
          <text x="504" y="115" text-anchor="middle" font-size="7.5" font-weight="700" fill="#ffd9c4">${t('王', 'B')}</text>
          <rect x="470" y="68" width="68" height="7" rx="2" fill="#241612" stroke="#ffd27d" stroke-width="1" />
          <rect x="472" y="70" width="46" height="3" fill="#ff7648" />
          <text x="504" y="64" text-anchor="middle" font-size="8" font-weight="700" fill="#ffdf9e">${t('護盾（12 秒）', 'Shield (12s)')}</text>
          <circle cx="468" cy="138" r="6.5" fill="#3ad99a" stroke="#0f291f" stroke-width="1.2" />
          <circle cx="540" cy="138" r="6.5" fill="#82cfff" stroke="#0f291f" stroke-width="1.2" />
          <circle cx="504" cy="154" r="6.5" fill="#82cfff" stroke="#0f291f" stroke-width="1.2" />
          <line x1="474" y1="133" x2="486" y2="124" stroke="#7ff2c4" stroke-width="1.8" marker-end="url(#xh_arr_atk)" />
          <line x1="534" y1="133" x2="522" y2="124" stroke="#7ff2c4" stroke-width="1.8" marker-end="url(#xh_arr_atk)" />
          <line x1="504" y1="146" x2="504" y2="136" stroke="#7ff2c4" stroke-width="1.8" marker-end="url(#xh_arr_atk)" />
          <text x="504" y="198" text-anchor="middle" font-size="9.2" font-weight="700" fill="#2e2922">${t('到王身後立刻左鍵集火', 'Spam LMB once behind Boss')}</text>
          <text x="504" y="216" text-anchor="middle" font-size="8.8" font-weight="700" fill="#a82a24">${t('12 秒內沒破盾＝全團滅', 'Unbroken in 12s = Wipe')}</text>
        </svg>
      `;

    case 'xh_boulder':
      return `
        <svg viewBox="0 0 600 230" class="tactical-svg" role="img" aria-label="${t('爆岩衝擊騎馬撞石圖', 'Boulder Impact')}">
          ${desertBase(t('爆岩衝擊：騎馬將 4 顆滾石撞飛出場外並出圈', 'Boulder Impact: Deflect 4 Boulders Out & Exit'), 300, 230)}
          <circle cx="150" cy="118" r="54" fill="rgba(240,178,56,0.3)" stroke="#f5c249" stroke-width="2.2" />
          <circle cx="150" cy="118" r="10" fill="#291a14" stroke="#e05842" stroke-width="2" />
          <text x="150" y="121" text-anchor="middle" font-size="8" font-weight="700" fill="#ffd9c4">${t('王', 'B')}</text>
          ${[
            [92, 68],
            [208, 68],
            [92, 168],
            [208, 168],
          ]
            .map(
              ([bx, by]) => `
              <circle cx="${bx}" cy="${by}" r="11" fill="#c95b2a" stroke="#ffd27d" stroke-width="2" />
              <text x="${bx}" y="${by + 3}" text-anchor="middle" font-size="7.5" font-weight="700" fill="#fff">${t('石', 'R')}</text>
              <line x1="150" y1="118" x2="${bx}" y2="${by}" stroke="#ffe07d" stroke-width="1.6" stroke-dasharray="4 3" />
            `
            )
            .join('')}

          <rect x="316" y="0" width="284" height="230" fill="#eae5da" rx="4" />
          <text x="330" y="30" font-size="12.5" font-weight="700" fill="#23201b">${t('操作重點', 'Key Execution')}</text>
          <line x1="330" y1="40" x2="586" y2="40" stroke="#c8bfb0" />
          <text x="330" y="68" font-size="11" font-weight="700" fill="#a8431b">${t('1. 長按 G 喚出戰馬【疾】', '1. Hold G to Mount [Dash]')}</text>
          <text x="340" y="87" font-size="10" fill="#3a362f">${t('騎馬撞擊滾石可改變方向撞出場外', 'Mounted Dash deflects boulders out of arena')}</text>
          <text x="330" y="116" font-size="11" font-weight="700" fill="#a8431b">${t('2. 撞開後停在中央大金圈外', '2. Finish Outside Center Ring')}</text>
          <text x="340" y="135" font-size="10" fill="#3a362f">${t('倒數結束時中央金圈內為秒殺傷害', 'Center gold ring is lethal on resolve')}</text>
          <text x="330" y="166" font-size="11" font-weight="700" fill="#175c73">${t('3. 建議分區', '3. Party Split')}</text>
          <text x="340" y="185" font-size="10" fill="#3a362f">${t('1 隊撞左半場兩石、2 隊撞右半場兩石', 'P1 deflects Left 2 · P2 deflects Right 2')}</text>
        </svg>
      `;

    case 'xh_share':
      return `
        <svg viewBox="0 0 600 230" class="tactical-svg" role="img" aria-label="${t('分攤雙金圈開御圖', 'Damage Share')}">
          ${desertBase(t('雙分攤金圈分站左右，進圈點按 G【御】', 'Damage Share: Split L/R & Tap G [Guard]'), 300, 230)}
          <circle cx="150" cy="86" r="9" fill="#291a14" stroke="#e05842" stroke-width="2" />
          <text x="150" y="89" text-anchor="middle" font-size="8" font-weight="700" fill="#ffd9c4">${t('王', 'B')}</text>
          <circle cx="104" cy="140" r="28" fill="rgba(245,194,73,0.3)" stroke="#ffd666" stroke-width="2.4" />
          <text x="104" y="137" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fff5d4">${t('1 隊分攤', 'P1 Share')}</text>
          <text x="104" y="151" text-anchor="middle" font-size="8.5" font-weight="700" fill="#ffe17d">${t('開【御】', '[Guard]')}</text>
          <circle cx="196" cy="140" r="28" fill="rgba(245,194,73,0.3)" stroke="#ffd666" stroke-width="2.4" />
          <text x="196" y="137" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fff5d4">${t('2 隊分攤', 'P2 Share')}</text>
          <text x="196" y="151" text-anchor="middle" font-size="8.5" font-weight="700" fill="#ffe17d">${t('開【御】', '[Guard]')}</text>

          <rect x="316" y="0" width="284" height="230" fill="#eae5da" rx="4" />
          <text x="330" y="30" font-size="12.5" font-weight="700" fill="#23201b">${t('分攤規則', 'Share Rules')}</text>
          <line x1="330" y1="40" x2="586" y2="40" stroke="#c8bfb0" />
          <text x="330" y="68" font-size="11" font-weight="700" fill="#1a6e5c">${t('• 兩名點名者務必分開站位', '• Separate Marked Rings L/R')}</text>
          <text x="340" y="87" font-size="10" fill="#3a362f">${t('兩個金圈重疊將承受雙倍傷害導致減員', 'Overlapping circles cause lethal double hits')}</text>
          <text x="330" y="118" font-size="11" font-weight="700" fill="#1a6e5c">${t('• 進圈後點按 G 開【御】', '• Tap G [Guard] Inside Circle')}</text>
          <text x="340" y="137" font-size="10" fill="#3a362f">${t('倒數結束須同時位於圈內且處於舉盾狀態', 'Must hold Guard inside circle at resolve')}</text>
          <text x="330" y="168" font-size="11" font-weight="700" fill="#8c5c12">${t('• 野團默契：一左一右分組', '• Standard Split: P1 L / P2 R')}</text>
          <text x="340" y="187" font-size="10" fill="#3a362f">${t('1 隊固定進左圈、2 隊固定進右圈最穩', 'Party 1 Left circle · Party 2 Right circle')}</text>
        </svg>
      `;

    case 'xh_chain':
      return `
        <svg viewBox="0 0 600 230" class="tactical-svg" role="img" aria-label="${t('鎖魂騎馬反方向拉斷圖', 'Soul Shackles')}">
          ${desertBase(t('鎖魂：長按 G【疾】朝相反方向衝出大金圈', 'Soul Shackles: Hold G Opposite to Snap'), 300, 230)}
          <circle cx="150" cy="118" r="56" fill="rgba(240,178,56,0.28)" stroke="#f5c249" stroke-width="2.2" />
          <circle cx="150" cy="118" r="10" fill="#291a14" stroke="#e05842" stroke-width="2" />
          <line x1="126" y1="138" x2="174" y2="138" stroke="#ff5252" stroke-width="3" stroke-dasharray="4 2" />
          <line x1="120" y1="138" x2="78" y2="152" stroke="#ffe17d" stroke-width="2.2" stroke-dasharray="4 3" />
          <line x1="180" y1="138" x2="222" y2="152" stroke="#ffe17d" stroke-width="2.2" stroke-dasharray="4 3" />
          <circle cx="78" cy="152" r="9" fill="#52e8a8" stroke="#10201a" stroke-width="1.4" />
          <text x="78" y="155" text-anchor="middle" font-size="7.5" font-weight="700" fill="#10201a">${t('疾', 'D')}</text>
          <circle cx="222" cy="152" r="9" fill="#52e8a8" stroke="#10201a" stroke-width="1.4" />
          <text x="222" y="155" text-anchor="middle" font-size="7.5" font-weight="700" fill="#10201a">${t('疾', 'D')}</text>

          <rect x="316" y="0" width="284" height="230" fill="#eae5da" rx="4" />
          <text x="330" y="30" font-size="12.5" font-weight="700" fill="#23201b">${t('脫困流程', 'Breakout Steps')}</text>
          <line x1="330" y1="40" x2="586" y2="40" stroke="#c8bfb0" />
          <text x="330" y="68" font-size="11" font-weight="700" fill="#9c2622">${t('• 徒步遭大幅減速，無法走脫', '• Heavy Slow on Foot')}</text>
          <text x="340" y="87" font-size="10" fill="#3a362f">${t('見身上出現赤金鎖鏈立刻長按 G 上馬', 'Hold G [Dash] immediately when chained')}</text>
          <text x="330" y="118" font-size="11" font-weight="700" fill="#1a6e5c">${t('• 朝隊友相反方向場邊衝刺', '• Dash Opposite Partner')}</text>
          <text x="340" y="137" font-size="10" fill="#3a362f">${t('距離拉遠鎖鏈即刻斷裂並順勢離開大金圈', 'Stretch past threshold to snap & exit ring')}</text>
          <text x="330" y="168" font-size="10.5" font-weight="700" fill="#8c5c12">${t('• 斷鏈後停留於金圈外等待爆發結束', '• Stay outside gold ring until resolve')}</text>
        </svg>
      `;

    case 'xh_arrow':
      return `
        <svg viewBox="0 0 600 230" class="tactical-svg" role="img" aria-label="${t('長虹貫日四方擋箭破盾圖', 'Sun Piercer')}">
          ${desertBase(t('長虹貫日：四方箭道點按 G【御】＋集火破盾', 'Sun Piercer: Guard 4 Lanes + Break Shield'), 300, 230)}
          <rect x="142" y="34" width="16" height="84" fill="rgba(235,64,54,0.38)" />
          <rect x="142" y="118" width="16" height="84" fill="rgba(235,64,54,0.38)" />
          <rect x="66" y="110" width="84" height="16" fill="rgba(235,64,54,0.38)" />
          <rect x="150" y="110" width="84" height="16" fill="rgba(235,64,54,0.38)" />
          ${[
            [150, 62],
            [150, 174],
            [94, 118],
            [206, 118],
          ]
            .map(
              ([sx, sy]) => `
              <circle cx="${sx}" cy="${sy}" r="9" fill="#f0c85a" stroke="#1b140d" stroke-width="1.4" />
              <text x="${sx}" y="${sy + 3}" text-anchor="middle" font-size="8" font-weight="900" fill="#1b140d">${t('御', 'G')}</text>
            `
            )
            .join('')}
          <circle cx="150" cy="118" r="18" fill="rgba(255,210,110,0.28)" stroke="#ffd666" stroke-width="2" />
          <circle cx="150" cy="118" r="9" fill="#291a14" stroke="#e05842" stroke-width="2" />
          <text x="150" y="121" text-anchor="middle" font-size="7.5" font-weight="700" fill="#ffd9c4">${t('盾', 'S')}</text>

          <rect x="316" y="0" width="284" height="230" fill="#eae5da" rx="4" />
          <text x="330" y="30" font-size="12.5" font-weight="700" fill="#23201b">${t('雙目標同時達成', 'Dual Objectives')}</text>
          <line x1="330" y1="40" x2="586" y2="40" stroke="#c8bfb0" />
          <text x="330" y="68" font-size="11" font-weight="700" fill="#9c2622">${t('1. 四條紅光箭道正面開【御】', '1. Front-Guard 4 Red Arrow Lanes')}</text>
          <text x="340" y="87" font-size="9.8" fill="#3a362f">${t('1 隊西／北、2 隊東／南（實機漏 3 箭滅）', 'P1 W/N · P2 E/S (3 hits = wipe)')}</text>
          <text x="330" y="118" font-size="11" font-weight="700" fill="#175c73">${t('2. 16 秒內擊破場中蕭翰護盾', '2. Shatter Boss Shield in 16s')}</text>
          <text x="340" y="137" font-size="9.8" fill="#3a362f">${t('其餘 6 人破盾，擋完箭立刻回中補傷', '6 DPS burn shield; blockers join right after')}</text>
          <text x="330" y="168" font-size="10" font-weight="700" fill="#8c5c12">${t('3. 面朝弓箭手點按 G 舉盾才能攔截', '3. Face archer & Tap G to truncate beam')}</text>
        </svg>
      `;

    case 'xh_leader':
      return `
        <svg viewBox="0 0 600 220" class="tactical-svg" role="img" aria-label="${t('蕭翰十人分工方位圖', 'Xiao Han 10-player split')}">
          ${desertBase(t('1 隊（左／北）vs 2 隊（右／南）標準分區', 'Standard Split: P1 (L/NW) · P2 (R/SE)'), 300, 220)}
          <path d="M150 32 A86 86 0 0 0 150 204 Z" fill="rgba(72,205,235,0.18)" />
          <path d="M150 32 A86 86 0 0 1 150 204 Z" fill="rgba(235,148,54,0.18)" />
          <line x1="150" y1="32" x2="150" y2="204" stroke="#fff" stroke-dasharray="4 3" />
          <text x="108" y="106" text-anchor="middle" font-size="10" font-weight="700" fill="#d6f8ff">${t('一隊 5 人', 'Party 1 (5)')}</text>
          <text x="108" y="123" text-anchor="middle" font-size="8.5" fill="#b4ecf7">${t('左圈・左石', 'Left Share/Rock')}</text>
          <text x="108" y="137" text-anchor="middle" font-size="8.5" fill="#b4ecf7">${t('西北兩箭道', 'W & N Lanes')}</text>
          <text x="192" y="106" text-anchor="middle" font-size="10" font-weight="700" fill="#fff0d4">${t('二隊 5 人', 'Party 2 (5)')}</text>
          <text x="192" y="123" text-anchor="middle" font-size="8.5" fill="#ffd9a8">${t('右圈・右石', 'Right Share/Rock')}</text>
          <text x="192" y="137" text-anchor="middle" font-size="8.5" fill="#ffd9a8">${t('東南兩箭道', 'E & S Lanes')}</text>

          <rect x="316" y="0" width="284" height="220" fill="#eae5da" rx="4" />
          <text x="330" y="28" font-size="12" font-weight="700" fill="#23201b">${t('全場統一分工對照', 'Unified Fight Assignments')}</text>
          <line x1="330" y1="38" x2="586" y2="38" stroke="#c8bfb0" />
          <text x="330" y="65" font-size="10.5" font-weight="700" fill="#8c5c12">${t('• 沙暴／分攤', '• Sandstorm & Damage Share')}</text>
          <text x="340" y="82" font-size="9.5" fill="#3a362f">${t('1 隊左分攤、2 隊右分攤，統一開【御】', 'P1 Left ring, P2 Right ring — Tap G [Guard]')}</text>
          <text x="330" y="110" font-size="10.5" font-weight="700" fill="#8c5c12">${t('• 爆岩衝擊', '• Boulder Impact')}</text>
          <text x="340" y="127" font-size="9.5" fill="#3a362f">${t('1 隊撞左兩石、2 隊撞右兩石（長按 G）', 'P1 Left boulders, P2 Right (Hold G [Dash])')}</text>
          <text x="330" y="155" font-size="10.5" font-weight="700" fill="#8c5c12">${t('• 長虹貫日', '• Sun Piercer')}</text>
          <text x="340" y="172" font-size="9.5" fill="#3a362f">${t('1 隊擋西北、2 隊擋東南，其餘全力破盾', 'P1 W/N lanes, P2 E/S lanes; 6 burn shield')}</text>
          <text x="330" y="198" font-size="10" font-weight="700" fill="#9c2622">${t('• 狂煞→浴火：退南中路躲圈，炸完長按 G 繞背', '• Slash→Fire: South safe → pop → Hold G behind!')}</text>
        </svg>
      `;

    default:
      return '';
  }
}

import { getLang } from '../i18n';

const EXACT_MAP: Record<string, string> = {
  // Chapters — Boss 1 (Gilded Lament)
  '階段一・冰舞與尖嘯': 'Phase 1 · Ice Dance & Shriek',
  '階段二・冰瑩·月（左滅右燃陷阱）': 'Phase 2 · Icefly - Moon (Trap)',
  '階段三・冰瑩·星與冰瑩·扇': 'Phase 3 · Icefly - Star & Fan',
  '階段四・冰瑩·珠雙邏輯': 'Phase 4 · Icefly - Orb (Dual Rules)',
  '階段五・水袖舞與畫屏印證·詩文': 'Phase 5 · Watersleeve & Poem Check',

  // Chapters — Boss 2 (Xiao Han)
  '階段一・箭雨與沙暴': 'Phase 1 · Arrow Rain & Sandstorm',
  '階段二・狂煞滅斬 → 浴火行 → 毀天滅地': 'Phase 2 · Frenzy Slash → Blazing Path → Cataclysm',
  '階段三・爆岩衝擊': 'Phase 3 · Boulder Impact',
  '階段四・雙組分攤': 'Phase 4 · Damage Share',
  '階段五・鎖魂斷鏈': 'Phase 5 · Soul Shackles',
  '階段六・長虹貫日': 'Phase 6 · Sun Piercer',

  // Skill Names — Boss 1
  '冰舞': 'Ice Dance',
  '螢火': 'Firefly',
  '點燃燭台': 'Light Candlestand',
  '尖嘯': 'Shriek',
  '畫屏操縱': 'Painted Screen Shift',
  '冰晶 / 螢火': 'Ice Crystal / Firefly',
  '冰瑩·月': 'Icefly - Moon',
  '操作燭台': 'Adjust Candlestands',
  '畫屏印證・燭台': 'Painted Screen Check - Candlestand',
  '冰瑩·星（第一波）': 'Icefly - Star (Wave 1)',
  '冰瑩·扇': 'Icefly - Fan',
  '冰瑩·星（第二波）': 'Icefly - Star (Wave 2)',
  '冰瑩·珠（全擋）': 'Icefly - Orb (Block All)',
  '冰瑩·珠（只擋正確）': 'Icefly - Orb (Block ✓ Only)',
  '水袖舞': 'Watersleeve Dance',
  '獲取文字': 'Claim Poem Glyphs',
  '畫屏印證・詩文': 'Painted Screen Check - Poem',

  // Skill Names — Boss 2
  '箭雨': 'Arrow Rain',
  '沙暴': 'Sandstorm',
  '狂煞滅斬': 'Frenzy Slash',
  '浴火行': 'Blazing Path',
  '毀天滅地': 'Cataclysm',
  '爆岩衝擊': 'Boulder Impact',
  '分攤': 'Damage Share',
  '鎖魂': 'Soul Shackles',
  '長虹貫日': 'Sun Piercer',

  // Prompts — Boss 1
  '離思賦熄滅全場 6 座燭台': 'Gilded Lament extinguishes all 6 candlestands',
  '進入光圈獲取螢火狀態！': 'Enter the center golden ring to gain Firefly status!',
  '在尖嘯前點燃所有燭台！': 'Light all 6 candlestands before Shriek! (Press F)',
  '根據熄滅燭台數量造成全場傷害！': 'Deals raid-wide damage scaled to unlit candlestands!',
  '畫屏已更新目標狀態（注意：下一個機制是冰瑩·月！）': 'Painted Screen shifted — Icefly - Moon is next!',
  '進入攻擊範圍獲取對應屬性狀態！': 'Enter the Ice Crystal or Firefly ring to claim your element!',
  '熄滅左側燭台，點燃右側燭台！': 'Extinguish Left candlestands, light Right candlestands!',
  '在檢測前操作燭台狀態！': 'Adjust candlestands to match ✓/✗ before the check!',
  '即將檢測燭台狀態是否有誤！': 'Painted Screen Check resolving soon!',
  '畫屏更新目標狀態，準備應對【冰瑩·星】點名圈！': 'Screen updated—prepare for [Icefly - Star] marked rings!',
  '點名玩家靠近燭台改變燭台狀態！': 'Marked players: approach a matching ✗ stand to flip it!',
  '部分燭台狀態改變！': 'Icefly - Fan alters candlestand states!',
  '第二波點名！檢查場上有沒有符合條件的 ✗ 燭台': 'Wave 2 marks! Check for a matching ✗ stand (or step clear)',
  '準備應對【冰瑩·珠】—— 務必看清楚螢幕提示字眼！': 'Prepare for [Icefly - Orb] — read the rule prompt carefully!',
  '阻擋攻擊燭台的彈道！': 'Block ALL projectiles targeting candlestands!',
  '離思賦施放冰瑩·扇，改變部分燭台狀態！': 'Gilded Lament casts Icefly - Fan, altering candlestands!',
  '為狀態正確的燭台阻擋彈道！': 'Block projectiles ONLY for correct (✓) candlestands!',
  '離思賦熄滅全場燭台，進入壓軸詩文階段！': 'All stands extinguished—entering Watersleeve & Poem finale!',
  '擊破首領護盾阻止燭台被纏繞！': 'Break Boss shield to stop candlestands from being bound!',
  '點亮熄滅的燭台 [F] 獲取頭頂詩文文字！': 'Light an unlit candlestand [F] to claim a poem glyph!',
  '持有文字站到正確位置！': 'Stand on the matching glowing white glyph tile!',

  // Sub-prompts — Boss 1
  '準備前往場地正中央獲取螢火': 'Move toward arena center for the upcoming Firefly circle',
  '倒數結束時位於圈內即可獲得螢火（可用 1 次）': 'Stay inside the ring at 0s to gain Firefly (1 charge)',
  '靠近熄滅燭台按 [F] 點燃｜未燃 ≥ 2 座將團滅': 'Press [F] on unlit stands | 2+ unlit on Shriek = Wipe',
  '最後 4 秒補點機會（2 座以上未燃將直接團滅）': 'Final 4s to light remaining stands (2+ unlit = Wipe)',
  '場上燭台與畫屏狀態已變更': 'Candlestands and Painted Screen targets have shifted',
  '藍霜為冰晶（熄滅）｜暖火為螢火（點燃）；取得後請先保留': 'Blue = Ice (extinguish) | Orange = Firefly (light) — hold charge',
  '勿看 ✓/✗！面向畫屏：左 3 座熄滅、右 3 座點燃': 'IGNORE ✓/✗! Facing screen: Left 3 Unlit, Right 3 Lit',
  '月波已補發「左火右冰」｜交叉修正：持火點右側 ✗、持冰滅左側 ✗': 'Moon wave refreshed (L=Fire, R=Ice) | Cross-fix: Fire→Right ✗, Ice→Left ✗',
  '3 座以上為 ✗ 將直接團滅': '3 or more ✗ stands triggers an instant wipe',
  '錯誤燭台數 ≥ 3 將直接團滅': '3 or more ✗ stands triggers an instant wipe',
  '結算全場燭台狀態！': 'Resolving Painted Screen Check!',
  '看清腳下是冰晶（藍）還是螢火（橘）': 'Check your ring color: Blue (Ice) or Orange (Firefly)',
  '藍圈（冰）滅燃燒 ✗｜橘圈（火）點熄滅 ✗｜無目標就遠離所有燭台': 'Blue → Lit ✗ | Orange → Unlit ✗ | No match → Stand in open water',
  '閃開紅光扇形，並留意命中後的最新 ✓/✗': 'Dodge red cones and check the updated ✓/✗ states',
  '若無符合目標，務必遠離所有燭台避免全團爆炸！': 'No valid target? Stay clear of all stands to avoid exploding!',
  '「全擋」與「只幫 ✓ 擋」是兩種相反邏輯！': 'Block All vs Block ✓ Only — watch for the wording swap!',
  '每條紅線都須有 1 人站在線上擋住（站著就能擋，按右鍵 / E 卸勢可免傷）': 'Stand on every red beam to intercept (RMB / E deflects self-damage)',
  '留意哪些燭台變成 ✓、哪些變成 ✗': 'Note which stands become ✓ vs ✗ for Wave 2',
  '只站在連向 ✓ 燭台的紅線上｜千萬別擋 ✗ 燭台，讓飛彈把 ✗ 翻成 ✓！': 'Block ONLY ✓ beams | Step off ✗ beams so orbs flip them to ✓!',
  '準備破盾與清理白綾': 'Prepare to shatter shield and cut silk ribbons',
  '限時 20 秒｜先左鍵破盾，再靠近被白綾纏繞的燭台按 F / 左鍵清理': '20s | Left-Click boss shield FIRST, then cut white silk on stands [F / LMB]',
  '讀條 6 秒結束時站在圈內即可拿到螢火': 'Remain inside center ring at 0s to gain Firefly',
  '6 座燭台皆點亮後立即進入俯視詩文站位': 'Overhead Poem Check begins once all 6 stands are lit',
  '上帝視角：右列上句・左列下句（站進對應白色發光字格）': 'Overhead view: Right Col Line 1 · Left Col Line 2 (match glowing white glyph)',

  // Prompts — Boss 2
  '引導箭雨放場邊！': 'Lure Arrow Rain fire circles to the outer edge!',
  '使用【御】抵抗沙暴吸引！': 'Use [Guard] (Tap G) to resist the Sandstorm pull!',
  '遠離！躲避傷害！': 'Move away! Dodge the giant gold kill circle!',
  '使用【疾】穿過火海！': 'Use [Dash] (Hold G) to ride through the flames!',
  '打破護盾！': 'Break Xiao Han’s Cataclysm shield!',
  '使用【疾】撞飛滾石！': 'Use [Dash] (Hold G) to knock boulders out of the arena!',
  '使用【御】分攤傷害！': 'Use [Guard] (Tap G) inside a circle to share damage!',
  '使用【疾】扯斷鐵鏈！': 'Use [Dash] (Hold G) to snap the Soul Shackles!',
  '使用【御】抵擋箭矢！': 'Use [Guard] (Tap G) facing archers to block arrows!',

  // Sub-prompts — Boss 2
  '被點名隊員請移至場地最外緣，倒數結束將留下燃燒火池': 'Marked players move to the outer rim before fire pools land',
  '先跑出大黃圈，再點按 G 開【御】原地舉盾抗牽引': 'Exit the yellow ring first, then Tap G [Guard] to resist the pull',
  '退至南側中路金圈外避開左右火海，金圈炸完前不可衝去王身後': 'Stay centered far South outside the gold ring; wait for detonation before dashing',
  '長按 G 喚馬穿火越過金黃分界線，抵達北側蕭翰身後無火區': 'Hold G to mount through fire across the gold line behind Xiao Han',
  '貼近蕭翰按住左鍵集火，倒數歸零前擊破紅金護盾': 'Hold Left-Click near Xiao Han to shatter his red-gold shield in time',
  '長按 G 騎馬把滾石撞偏出場外，並停留在中央大金圈外圍': 'Hold G to deflect boulders off the arena & stop outside the center ring',
  '雙金圈分開站位，站入左圈或右圈並點按 G【御】舉盾': 'Split L/R circles—stack inside either ring & Tap G [Guard]',
  '長按 G 騎馬朝隊友反方向衝至場邊拉斷鐵鏈，並撤出中央大金圈': 'Hold G opposite your partner to snap the chain & exit the center ring',
  '站入正南紅道並「面朝南方弓箭手」點按 G【御】撐 2.8 秒，再回中破盾': 'Stand in South lane FACING the South archer & Tap G [Guard] 2.8s, then break shield',

  // Coach Hints — Boss 1
  '開場全場熄火，請先向場中央靠攏，準備進入即將出現的螢火金圈。': 'All stands go out at pull—move toward center for the Firefly ring.',
  '請進入場地正中央的螢火金圈，倒數結束時位於圈內即可獲得「螢火」（可用 1 次）。': 'Stay inside the center golden Firefly circle until the timer finishes (1 charge).',
  '持有「螢火」（可用 1 次）後，請前往尚未點燃的燭台旁按 F 將其點亮。': 'Run to any unlit candlestand and press F to ignite it.',
  '尖嘯 4 秒讀條結算中！若還有沒點亮的燭台趁現在補點！': 'Shriek resolving in 4s! Light any remaining dark candlestands now.',
  '小心！畫屏與燭台上的 ✓/✗ 是給「畫屏印證」用的，等下「冰瑩·月」千萬別照勾叉做！': 'Trap alert: ✓/✗ are for the Screen Check AFTER Moon. Ignore them during Icefly - Moon!',
  '建議分工：負責左半場請進冰晶圈（藍霜），負責右半場請進螢火圈（暖火），取得後先觀察勿急著互動。': 'Tip: Take Ice (blue) for Left side or Firefly (orange) for Right side—save your charge!',
  '冰瑩·月請勿看 ✓/✗：持冰者熄滅左側燃燒燭台，持火者點燃右側熄滅燭台；若本側狀態皆對請保留屬性。': 'Ignore ✓/✗! Extinguish Lit Left stands (Ice) & light Unlit Right stands (Fire). Save spare charges.',
  '月波結束已自動補發屬性（左半場拿螢火、右半場拿冰晶）！依 ✗ 交叉修正：持火點燃右側 ✗，持冰熄滅左側 ✗。': 'Moon wave refreshed buffs (Left = Firefly, Right = Ice)! Cross-fix ✗: Firefly lights Right ✗, Ice extinguishes Left ✗.',
  '畫屏印證 4 秒結算中！錯誤燭台少於 3 座即可過關。': 'Screen Check resolving! Fewer than 3 ✗ stands passes safely.',
  '背好口訣：藍圈（冰）找「打叉且燃燒」、橘圈（火）找「打叉且熄滅」，沒目標就遠離所有燭台！': 'Rule: Blue (Ice) → Lit ✗, Orange (Fire) → Unlit ✗; no valid target → stand in open water!',
  '扇形攻擊會隨機翻轉幾個燭台的燃滅狀態，先躲開扇形紅光並觀察最新 ✓/✗。': 'Dodge the cones and re-check the updated ✓/✗ icons for Wave 2.',
  '結算中！只要全場 ✗ 燭台少於 3 座就能安全過關！': 'Resolving! Fewer than 3 ✗ candlestands passes cleanly.',
  '注意看提示：「阻擋攻擊燭台的彈道」＝全擋；「為狀態正確的燭台阻擋彈道」＝只擋 ✓、不擋 ✗！': 'Watch the prompt: Wave 1 = Block ALL beams; Wave 2 = Block ✓ ONLY, let ✗ pass!',
  '提示是「阻擋攻擊燭台的彈道」！找沒人擋的「紅色光線」站上去（線變青綠色即攔截成功），實戰可順手按 E 卸勢免傷。': 'Wave 1: Stand on any unblocked RED beam (turns teal to intercept). Optionally press RMB/E to deflect for zero self-damage.',
  '觀察接下來的 ✓ 和 ✗ 分布，下一波【冰瑩·珠】只幫 ✓ 擋線！': 'Watch which stands become ✓ vs ✗—next wave blocks ✓ ONLY!',
  '注意文字變了！「為狀態正確的燭台阻擋彈道」：只去擋連向「綠色 ✓」且沒人擋的紅線；「紅色 ✗」的紅線不要去擋！': 'Rule flipped! Stand ONLY on beams aiming at GREEN ✓ stands—step off RED ✗ beams!',
  '結算中！只要正確擋住 ✓ 並放生 ✗，全場就會完美全對！': 'Resolving! Blocking ✓ and passing ✗ flips everything to ✓.',
  '最後大機制！等下先幫打 Boss 護盾、清掉燭台上的白色水袖，再拿螢火點燭拿文字！': 'Finale: Break boss shield & cut silk ribbons on stands, then grab Firefly to claim a poem glyph.',
  '照實戰順序：先貼近離思賦按住左鍵破護盾（否則會不斷多纏燭台），破盾後再去清被白綾纏繞的燭台！': 'Real-game order: Hold Left-Click on Gilded Lament to break her shield FIRST (stops new binds), then clear silk-bound stands!',
  '先走進場中央的「螢火金圈」（6 秒），拿到螢火後再去點亮燭台領詩文字！': 'Stand in the center Firefly circle (6s), then light any stand to receive a poem glyph.',
  '有 16 秒！跑去任意還沒點亮的燭台旁邊按 F，就能獲得頭頂詩文文字！': 'Run to any unlit candlestand and press F to receive your overhead poem glyph!',

  // Coach Hints — Boss 2
  '腳下有黃圈時請立刻往場地最外圈邊緣移動，避免火池留在場中央干擾大團走位。': 'Move to the outer fire perimeter while marked so fire pools stay out of center.',
  '先靠奔跑或 Shift 閃避離開大黃圈，出圈後「點按 G」原地舉盾【御】（持續 4 秒）抵擋沙暴牽引！': 'Run or Shift-dodge out of the yellow ring, then TAP G [Guard] (4s rooted) to resist the Sandstorm pull!',
  '先跑到南側金圈外最遠處的正中央空地，避開左右火海並撐完超大金圈，炸完再立刻上馬！': 'Retreat to the center of the open ground outside the giant gold circle, dodge side fire, and wait for it to pop!',
  '狂煞滅斬已結束！現在「長按 G【疾】」上馬穿火衝過金黃分界線，抵達北側蕭翰身後無火安全區！': 'Frenzy Slash ended! HOLD G [Dash] across the bright gold line into the fire-free area behind Xiao Han!',
  '快貼近蕭翰按住滑鼠左鍵全力輸出，倒數歸零前打掉血條上的護盾即可過關！': 'Get close to Xiao Han and hold Left-Click to shatter his Cataclysm shield!',
  '長按 G【疾】上馬衝撞滾石把牠撞飛出場外，撞完順勢停在中央大金圈外圍！': 'HOLD G [Dash] to knock rolling boulders out of the arena, then stop outside the center ring!',
  '快跑進左側或右側任一個金色圓圈內，倒數結束前「點按 G」開【御】舉起金盾！': 'Stack inside either golden circle and TAP G [Guard] before the timer hits 0!',
  '看到身上的紅金鎖鏈了嗎？快「長按 G」上馬往鎖鏈隊友的反方向場邊狂奔，拉斷鎖鏈並出金圈！': 'HOLD G [Dash] immediately and ride opposite your chained partner toward the edge to snap the chain!',
  '站到正南紅光箭道上，鏡頭面向南方弓箭手「點按 G【御】」撐過 2.8 秒擋箭，完成後按 Shift 收盾衝回場中破盾！': 'Stand in South lane, aim camera at South archer & TAP G [Guard] for 2.8s; Shift-cancel & rush center to break shield!',

  // Victory messages
  '恭喜通關！已熟練掌握離思賦全部核心機制！': 'Clear! You have mastered all Gilded Lament raid mechanics!',
  '恭喜通關！已熟練掌握蕭翰全部核心機制與【御／疾】節奏！': 'Clear! You have mastered all Xiao Han mechanics and Guard/Dash timing!',
};

export function trEngine(zh: string): string {
  if (getLang() !== 'en' || !zh) return zh;
  if (EXACT_MAP[zh]) return EXACT_MAP[zh];
  // Dynamic Star / Poem coach hints
  if (zh.includes('冰晶藍圈') || zh.includes('你被點名【冰晶】')) {
    return zh.includes('沒有')
      ? 'You have BLUE [Ice] Star, and NO Lit ✗ stand exists! Stay in open water away from all stands!'
      : 'You have BLUE [Ice] Star! Cover a Lit ✗ stand to extinguish it (avoid Unlit stands)!';
  }
  if (zh.includes('螢火橘圈') || zh.includes('你被點名【螢火】')) {
    return zh.includes('沒有')
      ? 'You have ORANGE [Firefly] Star, and NO Unlit ✗ stand exists! Stay in open water away from all stands!'
      : 'You have ORANGE [Firefly] Star! Cover an Unlit ✗ stand to light it (avoid Lit stands)!';
  }
  if (zh.includes('頭頂的字是') || zh.includes('頭頂文字是')) {
    const m = zh.match(/「(.)」/);
    return m
      ? `Your glyph is "${m[1]}" — stand on the glowing white "${m[1]}" tile (Right Col: Line 1, Left Col: Line 2)!`
      : 'Stand on the glowing white tile matching your overhead glyph!';
  }
  return zh;
}

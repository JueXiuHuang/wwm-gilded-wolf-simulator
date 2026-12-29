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
  '階段二・狂煞浴火與毀天滅地': 'Phase 2 · Frenzy Slash & Cataclysm',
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
  '狂煞滅斬 ＋ 浴火行': 'Frenzy Slash + Blazing Path',
  '毀天滅地': 'Cataclysm',
  '爆岩衝擊': 'Boulder Impact',
  '分攤': 'Damage Share',
  '鎖魂': 'Soul Shackles',
  '長虹貫日': 'Sun Piercer',

  // Prompts — Boss 1
  '離思賦熄滅全場 6 座燭台': 'Gilded Lament extinguishes all 6 candlestands',
  '進入場中央【螢火金圈】獲取螢火狀態': 'Enter the center [Firefly Ring] to gain Firefly status',
  '靠近熄滅中的燭台按 [F] 點燃所有燭台': 'Approach unlit candlestands and press [F] to light them',
  '根據熄滅燭台數量造成全場傷害！': 'Deals raid-wide damage scaled to unlit candlestands!',
  '畫屏已更新目標狀態（注意：下一個機制是冰瑩·月！）': 'Painted Screen shifted — Icefly - Moon is next!',
  '進入【冰晶圈】或【螢火圈】獲取對應屬性': 'Enter [Ice Crystal] or [Firefly] ring to claim element',
  '熄滅左側燭台，點燃右側燭台！（勿看 ✓/✗）': 'Extinguish Left stands, light Right stands! (Ignore ✓/✗)',
  '在檢測前操作燭台狀態！（依 ✓/✗ 修正）': 'Adjust candlestands to match ✓/✗ before the check!',
  '畫屏即將檢驗全場燭台狀態！': 'Painted Screen Check resolving soon!',
  '畫屏更新目標狀態，準備應對【冰瑩·星】點名圈！': 'Screen updated—prepare for [Icefly - Star] marked rings!',
  '點名玩家靠近燭台改變燭台狀態！': 'Marked players: approach matching ✗ candlestand to flip it!',
  '部分燭台狀態改變！': 'Icefly - Fan alters candlestand states!',
  '第二波點名！檢查場上有沒有符合條件的 ✗ 燭台': 'Wave 2 marks! Check for a matching ✗ stand (or step clear)',
  '結算全場燭台狀態！': 'Resolving Painted Screen Check!',
  '準備應對【冰瑩·珠】—— 務必看清楚螢幕提示字眼！': 'Prepare for [Icefly - Orb] — read the rule prompt carefully!',
  '阻擋攻擊燭台的彈道！': 'Block ALL projectiles targeting candlestands!',
  '離思賦施放冰瑩·扇，改變部分燭台狀態！': 'Gilded Lament casts Icefly - Fan, altering candlestands!',
  '為狀態正確（✓）的燭台阻擋彈道！': 'Block projectiles ONLY for correct (✓) candlestands!',
  '離思賦熄滅全場燭台，進入壓軸詩文階段！': 'All stands extinguished—entering Watersleeve & Poem finale!',
  '擊破首領護盾阻止燭台被纏繞！（限時 20 秒）': 'Break Boss shield and clear stand ribbons! (20s)',
  '進入場中央【螢火金圈】獲取螢火狀態！': 'Enter center [Firefly Ring] to claim Firefly!',
  '點亮熄滅的燭台 [F] 獲取頭頂詩文文字！': 'Light an unlit candlestand [F] to claim a poem glyph!',
  '持有文字站到正確位置！（上帝視角）': 'Stand on the matching glowing white glyph tile! (Overhead)',

  // Prompts — Boss 2
  '被點名隊員請將黃圈移至場地邊緣放火': 'Marked players: lure Arrow Rain yellow rings to the outer edge',
  '脫離中央大黃圈並點按 G【御】舉盾抵抗牽引！': 'Exit the yellow Sandstorm ring and Tap G [Guard] to resist pull!',
  '先站中路避火，後半段長按 G【疾】穿火繞至蕭翰身後！': 'Hold center, then Hold G [Dash] through flames behind Xiao Han!',
  '全員左鍵集火擊破蕭翰紅金護盾！': 'All DPS Left-Click to break Xiao Han’s Cataclysm shield!',
  '長按 G【疾】騎馬撞碎四周滾石，並撤出中央大金圈！': 'Hold G [Dash] to smash all rolling boulders & exit center ring!',
  '進入左側或右側金色分攤圈，並點按 G【御】舉盾分傷！': 'Stack inside Left or Right gold share ring & Tap G [Guard]!',
  '長按 G【疾】朝鎖鏈隊友反方向衝至場邊，拉斷鎖鏈並出金圈！': 'Hold G [Dash] opposite your chained partner to snap chain & exit!',
  '站入正南無人紅光箭道點按 G【御】擋箭，隨即回中破盾！': 'Block South red lane with Tap G [Guard], then break shield!',

  // Coach Hints — Boss 1
  '開場全場熄火，請先向場中央靠攏，準備進入即將出現的螢火金圈。': 'All stands go out at pull—move toward center for the Firefly ring.',
  '請進入場地正中央的螢火金圈，倒數結束時位於圈內即可獲得「螢火」（可用 1 次）。': 'Stay inside the center golden Firefly circle until the timer finishes (1 charge).',
  '持有「螢火」（可用 1 次）後，請前往尚未點燃的燭台旁按 F 將其點亮。': 'Run to any unlit candlestand and press F to ignite it.',
  '尖嘯 4 秒讀條結算中！若還有沒點亮的燭台趁現在補點！': 'Shriek resolving in 4s! Light any remaining dark candlestands now.',
  '小心！畫屏與燭台上的 ✓/✗ 是給「畫屏印證」用的，等下「冰瑩·月」千萬別照勾叉做！': 'Trap alert: ✓/✗ are for the Screen Check AFTER Moon. Ignore them during Icefly - Moon!',
  '建議分工：負責左半場請進冰晶圈（藍霜），負責右半場請進螢火圈（暖火），取得後先觀察勿急著互動。': 'Tip: Take Ice (blue) for Left side or Firefly (orange) for Right side—save your charge!',
  '冰瑩·月請勿看 ✓/✗：持冰者熄滅左側燃燒燭台，持火者點燃右側熄滅燭台；若本側狀態皆對請保留屬性。': 'Ignore ✓/✗! Extinguish Lit Left stands (Ice) & light Unlit Right stands (Fire). Save spare charges.',
  '月波後左側全燃、右側全滅，此時依 ✗ 修正：仍持冰者熄滅左側 ✗，仍持火者點燃右側 ✗。': 'Moon wave flipped sides! Now follow ✗: Ice extinguishes Left ✗, Fire lights Right ✗.',
  '畫屏印證 4 秒結算中！錯誤燭台少於 3 座即可過關。': 'Screen Check resolving! Fewer than 3 ✗ stands passes safely.',
  '背好口訣：藍圈（冰）找「打叉且燃燒」、橘圈（火）找「打叉且熄滅」，沒目標就遠離所有燭台！': 'Rule: Blue (Ice) → Lit ✗, Orange (Fire) → Unlit ✗; no valid target → stand in open water!',
  '扇形攻擊會隨機翻轉幾個燭台的燃滅狀態，先躲開扇形紅光並觀察最新 ✓/✗。': 'Dodge the cones and re-check the updated ✓/✗ icons for Wave 2.',
  '結算中！只要全場 ✗ 燭台少於 3 座就能安全過關！': 'Resolving! Fewer than 3 ✗ candlestands passes cleanly.',
  '注意看提示：「阻擋攻擊燭台的彈道」＝全擋；「為狀態正確的燭台阻擋彈道」＝只擋 ✓、不擋 ✗！': 'Watch the prompt: Wave 1 = Block ALL beams; Wave 2 = Block ✓ ONLY, let ✗ pass!',
  '提示是「阻擋攻擊燭台的彈道」！快找沒人擋的「紅色光線」站上去（線變青綠色代表已擋住），可按 E/G 卸勢！': 'Wave 1: Step into any unblocked RED beam (turns teal when blocked). Right-Click/E to parry!',
  '觀察接下來的 ✓ 和 ✗ 分布，下一波【冰瑩·珠】只幫 ✓ 擋線！': 'Watch which stands become ✓ vs ✗—next wave blocks ✓ ONLY!',
  '注意文字變了！「為狀態正確的燭台阻擋彈道」：只去擋連向「綠色 ✓」且沒人擋的紅線；「紅色 ✗」的紅線不要去擋！': 'Rule flipped! Stand ONLY on beams aiming at GREEN ✓ stands—step off RED ✗ beams!',
  '結算中！只要正確擋住 ✓ 並放生 ✗，全場就會完美全對！': 'Resolving! Blocking ✓ and passing ✗ flips everything to ✓.',
  '最後大機制！等下先幫打 Boss 護盾、清掉燭台上的綠色藤蔓，再拿螢火點燭拿文字！': 'Finale: Break boss shield & cut silk ribbons on stands, then grab Firefly to claim a poem glyph.',
  '有 20 秒！先清掉綠色藤蔓燭台（按 F / 左鍵），再靠近離思賦狂點左鍵破盾，完成會自動進下一段！': 'Cut green silk ribbons (F / Left-Click) and spam Left-Click on Gilded Lament to break her shield!',
  '先走進場中央的「螢火金圈」（6 秒），拿到螢火後再去點亮燭台領詩文字！': 'Stand in the center Firefly circle (6s), then light any stand to receive a poem glyph.',
  '有 16 秒！跑去任意還沒點亮的燭台旁邊按 F，就能獲得頭頂詩文文字！': 'Run to any unlit candlestand and press F to receive your overhead poem glyph!',

  // Coach Hints — Boss 2
  '腳下有黃圈時請立刻往場地最外圈邊緣移動，避免火池留在場中央干擾大團走位。': 'Move to the outer fire perimeter while marked so fire pools stay out of center.',
  '立刻用 Shift 閃避或奔跑出大黃圈，出圈後「點按 G」開【御】舉盾即可免疫牽引！': 'Dash/run outside the yellow ring, then TAP G [Guard] to become pull-immune!',
  '先待在正中央躲開左右蔓延的火海，讀條過半時「長按 G」上馬沿右側穿火衝到蕭翰身後！': 'Hold center first, then HOLD G [Dash] on horseback along the right flank behind Xiao Han!',
  '快貼近蕭翰按滑鼠左鍵全力輸出，倒數歸零前打掉血條上的護盾即可過關！': 'Get close to Xiao Han and spam Left-Click to shatter his Cataclysm shield!',
  '長按 G【疾】上馬直接去撞碎場邊滾出的巨石，撞碎後順勢停在中央大金圈外圍！': 'HOLD G [Dash] to smash rolling magma boulders on horseback, then stop outside the center ring!',
  '快跑進左側或右側任一個金色圓圈內，倒數結束前「點按 G」開【御】舉起金盾！': 'Stack inside either golden circle and TAP G [Guard] before the timer hits 0!',
  '看到身上的紅金鎖鏈了嗎？快「長按 G」上馬往鎖鏈隊友的反方向場邊狂奔，拉斷鎖鏈並出金圈！': 'HOLD G [Dash] immediately and ride opposite your chained partner toward the edge to snap the chain!',
  '先站到場地正南方的紅光箭道上「點按 G」開【御】擋箭，箭道變綠攔截成功後立刻衝回場中左鍵破盾！': 'Stand in South red lane & TAP G [Guard]; once green, rush center to break shield!',

  // Victory messages
  '恭喜通關！已熟練掌握離思賦全部核心機制！': 'Clear! You have mastered all Gilded Lament raid mechanics!',
  '恭喜通關！已熟練掌握蕭翰全部核心機制與【御／疾】節奏！': 'Clear! You have mastered all Xiao Han mechanics and Guard/Dash timing!',
};

export function trEngine(zh: string): string {
  if (getLang() !== 'en' || !zh) return zh;
  if (EXACT_MAP[zh]) return EXACT_MAP[zh];
  // Dynamic Star / Poem coach hints
  if (zh.includes('你被點名【冰晶】')) {
    return 'You have BLUE [Ice] Star! Cover a Lit ✗ stand to extinguish it—if none exists, stay clear of all stands!';
  }
  if (zh.includes('你被點名【螢火】')) {
    return 'You have ORANGE [Firefly] Star! Cover an Unlit ✗ stand to light it—if none exists, stay clear of all stands!';
  }
  if (zh.includes('頭頂文字是')) {
    const m = zh.match(/「(.)」/);
    return m
      ? `Your glyph is "${m[1]}" — stand on the glowing white "${m[1]}" tile (Right Col: Line 1, Left Col: Line 2)!`
      : 'Stand on the glowing white tile matching your overhead glyph!';
  }
  return zh;
}

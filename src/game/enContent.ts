import { GuideSection, ModeOption, RaidLeaderPhasePlan } from './constants';

// ==================== BOSS 1: GILDED LAMENT (離思賦) — ENGLISH ====================

export const EN_LSF_MODES: ModeOption[] = [
  {
    id: 'full_raid',
    title: 'Full Raid Simulation (All 5 Phases)',
    tag: 'Full Run',
    tagTone: 'gold',
    oneLiner: 'Practice every Gilded Lament mechanic in sequence with real combat timings.',
    actionFlow: 'Firefly & Shriek → Icefly - Moon → Star & Fan → Icefly - Orb → Watersleeve & Poem',
  },
  {
    id: 'drill_scream',
    title: '1. Firefly + Shriek',
    tag: 'Basics',
    tagTone: 'fire',
    oneLiner: 'Enter the center golden circle for Firefly buff, then light all 6 candlestands before Shriek.',
    actionFlow: 'Step into center Firefly circle → Press F on unlit candlestands',
  },
  {
    id: 'drill_moon',
    title: '2. Icefly - Moon',
    tag: 'Wipe Trap',
    tagTone: 'danger',
    oneLiner: 'Ignore ✓/✗ during Icefly - Moon: extinguish Left 3, light Right 3, then fix ✗ after the wave.',
    actionFlow: 'Ice extinguishes Left / Fire lights Right → Fix ✗ after Moon wave',
  },
  {
    id: 'drill_star',
    title: '3. Icefly - Star & Fan',
    tag: 'Marked',
    tagTone: 'ice',
    oneLiner: 'Bring Ice circles to Lit ✗ stands and Fire circles to Unlit ✗ stands; step away if no valid target.',
    actionFlow: 'Ice → Lit ✗ / Fire → Unlit ✗ / No match → Stay clear of stands',
  },
  {
    id: 'drill_orb',
    title: '4. Icefly - Orb (Dual)',
    tag: 'Rule Flip',
    tagTone: 'danger',
    oneLiner: 'Read the prompt carefully: Wave 1 blocks all 6 beams; Wave 2 blocks ONLY ✓ candlestands.',
    actionFlow: 'Wave 1: Block all 6 beams → Wave 2: Block ✓ only, let ✗ flip',
  },
  {
    id: 'drill_poem',
    title: '5. Watersleeve & Poem',
    tag: 'Finale',
    tagTone: 'gold',
    oneLiner: 'Break the shield, clear entangled ribbons, light a stand for a glyph, then stand on its glowing tile.',
    actionFlow: 'Break shield & ribbons → Light stand for glyph → Stand on matching tile',
  },
];

export const EN_LSF_GUIDE: GuideSection[] = [
  {
    id: 'basics',
    tabLabel: '0. Basics & Rules',
    title: 'Gilded Lament Core Rules: Candlestands, Screen & Elements',
    tag: 'Must Read',
    tldr: 'Every mechanic revolves around 6 Candlestands (1–6 clockwise) and two single-use buffs: Firefly (lights unlit stands) and Ice Crystal (extinguishes lit stands). Same-element hits trigger a raid explosion.',
    visualCue:
      'Facing the North Painted Screen, stands 1/2/3 sit on the Right and 4/5/6 on the Left. Each stand displays its current Lit/Unlit icon and a ✓ (matches Painted Screen) or ✗ (mismatch).',
    whyItWipes:
      'Using Firefly on a lit stand or Ice on an unlit stand explodes the raid. During Painted Screen Check, having 3 or more ✗ candlestands wipes the raid immediately.',
    steps: [
      'Facing North (Painted Screen): Right side = 1/2/3, Left side = 4/5/6.',
      'Firefly (Orange) lights an Unlit candlestand (1-time use). Ice Crystal (Blue) extinguishes a Lit candlestand (1-time use).',
      'Always check the candlestand flame before pressing F—never collide the same element.',
      'Only during Icefly - Moon do you ignore ✓/✗ and force Left Unlit / Right Lit; in every other check, match the Painted Screen.',
    ],
    leaderTip:
      'Split the 10-player raid cleanly before pull: Party 1 handles Left (4/5/6, Ice), Party 2 handles Right (1/2/3, Fire). Place markers 1–6 clockwise.',
    calloutRule: {
      good: [
        'Firefly → Unlit stand (Press F to light)',
        'Ice Crystal → Lit stand (Press F to extinguish)',
      ],
      bad: [
        'Firefly on a Lit stand / Ice on an Unlit stand → Raid Explosion',
        '≥ 3 mismatched (✗) stands on Painted Screen Check → Instant Wipe',
      ],
    },
  },
  {
    id: 'scream',
    tabLabel: '1. Firefly & Shriek',
    title: 'Ice Dance → Firefly → Shriek',
    tag: 'Opener',
    tldr: 'All 6 stands go out at pull. Step into the center golden Firefly circle, then fan out and press F to light every candlestand before Shriek.',
    visualCue:
      'Gilded Lament extinguishes all 6 stands, then spawns a golden Firefly circle at arena center (6s) followed by Light Candlestand (14s) and Shriek (4s).',
    whyItWipes:
      'Shriek deals damage scaled to unlit candlestands: 0 unlit = safe, 1 unlit = heavy raid damage, 2+ unlit = instant raid wipe.',
    steps: [
      'Stack near center after all 6 stands extinguish.',
      'Stay inside the center golden Firefly circle until the 6s timer resolves to gain Firefly (1 charge).',
      'Run to an unlit candlestand and press F to ignite it (Party 1 lights 4/5/6, Party 2 lights 1/2/3).',
      'Confirm all 6 stands are burning before Shriek finishes.',
    ],
    leaderTip:
      'Assign 6 dedicated lighters (top 3 of each party) and 4 flex backups to fill any missed stand.',
  },
  {
    id: 'moon',
    tabLabel: '2. Icefly - Moon',
    title: 'Ice Crystal / Firefly → Icefly - Moon → Painted Screen Check',
    tag: 'Wipe Trap',
    tldr: 'The #1 raid trap: during Icefly - Moon DO NOT follow ✓/✗! Force Left 3 Unlit & Right 3 Lit so the sweeping wave flips them safely, then fix ✗ afterward.',
    visualCue:
      'Two golden pickup circles (Ice Crystal & Firefly) appear first. During Icefly - Moon, the left half receives a Firefly wave (lights unlit stands) and the right half receives an Ice wave (extinguishes lit stands).',
    whyItWipes:
      'If a Left stand is still lit when the Firefly wave hits—or a Right stand is unlit when the Ice wave hits—it triggers massive same-element explosions (3+ errors = wipe).',
    steps: [
      'Party 1 enters the Ice Crystal circle; Party 2 enters the Firefly circle. Hold your buff!',
      'During Icefly - Moon (ignore ✓/✗!): Party 1 extinguishes any Lit stands on Left (4/5/6); Party 2 lights any Unlit stands on Right (1/2/3).',
      'Players whose side is already correct MUST save their buff charge for the next step.',
      'After the Moon wave flips Left to all-Lit and Right to all-Unlit, follow ✗ markers: remaining Ice extinguishes Left ✗, remaining Fire lights Right ✗.',
    ],
    leaderTip:
      'Because Party 1 always takes Ice for Left and Party 2 always takes Fire for Right, nobody ever needs to cross sides between Moon and the Screen Check.',
    calloutRule: {
      good: [
        'Icefly - Moon: Ignore ✓/✗ → Left 3 Unlit, Right 3 Lit',
        'After Moon wave: Follow ✗ markers using leftover buffs',
      ],
      bad: [
        'Following ✓/✗ during Icefly - Moon (causes guaranteed explosions)',
        'Wasting extra buffs early so none remain for the post-Moon Screen Check',
      ],
    },
  },
  {
    id: 'star',
    tabLabel: '3. Star & Fan',
    title: 'Icefly - Star + Icefly - Fan',
    tag: 'Positioning',
    tldr: 'Marked players carry a personal Ice or Fire circle: Ice extinguishes a Lit ✗ stand, Fire lights an Unlit ✗ stand, and if no matching ✗ exists, stand in open water.',
    visualCue:
      'Four players receive a golden telegraph circle glowing blue (Ice) or orange (Fire). Between the two Star waves, Icefly - Fan sweeps 3 cones across random stands and flips their states.',
    whyItWipes:
      'Detonating a circle on a same-element stand explodes the raid; failing to reduce mismatches below 3 before the Screen Check wipes the raid.',
    steps: [
      'Check your circle color: Blue (Ice) hunts a Lit ✗ stand; Orange (Fire) hunts an Unlit ✗ stand.',
      'If two marked players share the same element, pick separate ✗ stands so you do not double-hit one stand.',
      'If there is NO valid ✗ target for your element, move into empty space away from all candlestands.',
      'After Icefly - Fan changes stand states, re-check the updated ✓/✗ icons before Wave 2.',
    ],
    leaderTip:
      'Call out "No target = stand in open water!"—avoiding accidental explosions is always safer than forcing a risky clip.',
  },
  {
    id: 'orb',
    tabLabel: '4. Icefly - Orb',
    title: 'Icefly - Orb (Block All vs Block Correct Only)',
    tag: 'Rule Flip',
    tldr: 'Wave 1 says "Block projectiles targeting candlestands" → block all 6 beams. Wave 2 says "Block for candlestands in the correct state" → block ✓ ONLY and let ✗ get hit to flip!',
    visualCue:
      'Six crimson tether lines connect Gilded Lament to every candlestand. Standing in a beam turns it teal-green (intercepted).',
    whyItWipes:
      'Unblocked beams in Wave 1 detonate stands for lethal raid damage. Blocking an ✗ beam in Wave 2 prevents it from flipping to ✓, causing a Painted Screen Check wipe.',
    steps: [
      'Wave 1 (Block All): Stand on all 6 beams (Party 1 Left 3, Party 2 Right 3) and press Right-Click/E to deflect.',
      'Mid-phase Icefly - Fan alters stand states—immediately check new ✓/✗ markers.',
      'Wave 2 (Block ✓ Only): Intercept beams aimed at ✓ stands; step completely clear of ✗ beams so the orb flips them to ✓.',
    ],
    leaderTip:
      'Warn melee DPS 2 seconds before Wave 2 to step off any ✗ beam line so they do not accidentally block a stand that needs to flip.',
    calloutRule: {
      good: [
        'Wave 1: Intercept all 6 red lines',
        'Wave 2: Intercept ✓ lines only, leave ✗ lines open',
      ],
      bad: [
        'Standing in melee right on top of an ✗ beam during Wave 2',
      ],
    },
  },
  {
    id: 'poem',
    tabLabel: '5. Watersleeve & Poem',
    title: 'Watersleeve Dance → Painted Screen Check - Poem',
    tag: 'Finale',
    tldr: 'Break Gilded Lament’s shield and cut entangled ribbons off stands, then 6 players light 1 stand each to claim a glyph and stand on its glowing white tile in top-down view.',
    visualCue:
      'Boss gains an ice-crystal shield while silk ribbons bind candlestands (if unbroken, boss heals on Finale). Next, the camera switches to overhead view with two vertical poem columns on the water.',
    whyItWipes:
      'Failing to break Watersleeve shield triggers Finale HP recovery / raid burst. Failing Painted Screen Check - Poem inflicts a −30% Damage Down debuff (30s) and heavy raid damage.',
    steps: [
      'Watersleeve Dance (20s): DPS burns the boss shield (Left-Click) while 2 flex players cut silk ribbons off candlestands (Press F / Left-Click).',
      'Firefly Pickup: 6 assigned players enter center gold circle, then light 1 candlestand each to receive a floating poem glyph.',
      'Poem Check (Overhead View): Match the glyph above your head to the glowing white square on the floor (Right column = Line 1, Left column = Line 2) and hold until locked.',
    ],
    leaderTip:
      'Remind everyone they do not need to memorize Chinese poetry—the glowing floor tiles display the exact matching glyph directly!',
  },
];

export const EN_LSF_LEADER_PREPULL = {
  title: 'Gilded Lament 10-Player Standard Split & Pre-Pull Setup',
  partySplit: [
    'Party 1 (5 players — Left / Ice Group): Owns stands 4, 5, 6 (Left of Painted Screen). Always takes Ice Crystal during dual circles.',
    'Party 2 (5 players — Right / Fire Group): Owns stands 1, 2, 3 (Right of Painted Screen). Always takes Firefly during dual circles.',
    'Flex Roles: Top 3 per party handle dedicated lighting & Poem glyphs; remaining 4 handle backups and Watersleeve ribbon clearing.',
  ],
  markers:
    'Place markers 1–6 clockwise facing the North Painted Screen: Right = 1 (NE), 2 (E), 3 (SE); Left = 4 (SW), 5 (W), 6 (NW).',
  copyAnnouncement: `[Gilded Wolf — Gilded Lament Raid Plan]
1. Fixed Split (facing Painted Screen): Party 1 = Left (4/5/6, Ice) | Party 2 = Right (1/2/3, Fire).
2. Opener Shriek: Stack center Firefly circle -> P1 lights 4/5/6, P2 lights 1/2/3.
3. Icefly - Moon: P1 takes Ice, P2 takes Fire. IGNORE ✓/✗ during Moon -> Left 3 Unlit, Right 3 Lit! Save unused buffs to fix ✗ after the wave.
4. Icefly - Star: Ice -> Lit ✗, Fire -> Unlit ✗, no target -> stand in open water away from stands.
5. Icefly - Orb: Wave 1 block ALL 6 beams (P1 Left / P2 Right). Wave 2 block ONLY ✓ beams and let ✗ beams hit to flip!
6. Watersleeve & Poem: Burn boss shield + clear stand ribbons -> 6 assigned players grab Firefly & light 1 stand each -> match glyph to glowing floor tile.`,
};

export const EN_LSF_LEADER_PHASES: RaidLeaderPhasePlan[] = [
  {
    phase: 'Phase 1: Ice Dance → Firefly → Shriek',
    tag: 'Opener',
    assignment: [
      'Party 1 top 3 light Left stands 4/5/6; Party 2 top 3 light Right stands 1/2/3.',
      'Remaining 4 players grab Firefly as backup lighters.',
    ],
    voiceCallouts: [
      '"All stands out—stack center for Firefly circle."',
      '"Spread out and light all 6 stands! Flex players cover any missed stand."',
    ],
    rescueTip: '1 unlit stand is survivable with healer cooldowns; 2+ unlit is a wipe.',
  },
  {
    phase: 'Phase 2: Dual Circles → Icefly - Moon → Screen Check',
    tag: 'Core Callout',
    assignment: [
      'Party 1 takes Ice Crystal circle; Party 2 takes Firefly circle.',
      'Moon: P1 extinguishes Lit Left stands, P2 lights Unlit Right stands; extras save buffs.',
      'Post-Moon: P1 leftover Ice fixes Left ✗; P2 leftover Fire fixes Right ✗.',
    ],
    voiceCallouts: [
      '"Dual circles! Party 1 Ice, Party 2 Fire—hold buffs."',
      '"Icefly Moon! IGNORE checks—Left Unlit, Right Lit! Save spare charges."',
      '"Wave done! Now look at red ✗: P1 extinguish Left ✗, P2 light Right ✗."',
    ],
    rescueTip: 'Getting mismatches down to ≤ 2 guarantees surviving Painted Screen Check.',
  },
  {
    phase: 'Phase 3: Icefly - Star + Icefly - Fan',
    tag: 'Marked Moves',
    assignment: [
      '4 marked players move to distinct matching ✗ stands; avoid stacking two circles on one stand.',
      'Unmarked 6 stay center to keep sightlines clean.',
    ],
    voiceCallouts: [
      '"Icefly Star! Blue on Lit ✗, Orange on Unlit ✗—no match, stay out in open water!"',
      '"Fan flipped stands—re-check ✓/✗ before Wave 2."',
    ],
    rescueTip: 'Call off any duplicate player heading to the same stand to prevent a same-element explosion.',
  },
  {
    phase: 'Phase 4: Icefly - Orb (All vs Selective)',
    tag: 'Rule Flip',
    assignment: [
      'P1 covers Left 3 beams, P2 covers Right 3 beams (1 player per beam).',
      'Pre-call rule reversal 2s before Wave 2.',
    ],
    voiceCallouts: [
      '"Wave 1 Orbs—BLOCK ALL 6 beams! P1 Left, P2 Right."',
      '"Wave 2 FLIPPED! Block GREEN ✓ only—step off RED ✗ lines!"',
    ],
    rescueTip: 'Remind melee DPS to step off ✗ beams near boss so orbs can flip broken stands.',
  },
  {
    phase: 'Phase 5: Watersleeve Dance → Poem Check',
    tag: 'Finale',
    assignment: [
      'DPS burns boss shield while 2 flex players cut ribbons off candlestands.',
      '6 assigned players take Firefly, light 1 stand each, then match glyph on overhead grid.',
    ],
    voiceCallouts: [
      '"Burn Watersleeve shield! Flex clear stand ribbons."',
      '"Center Firefly—6 assigned players light 1 stand each for glyphs."',
      '"Poem Check! Match your overhead glyph to the glowing white square."',
    ],
    rescueTip: 'Failing Poem applies a 30s −30% Damage Down debuff; prioritize filling all 6 glowing tiles.',
  },
];

// ==================== BOSS 2: XIAO HAN (蕭翰) — ENGLISH ====================

export const EN_XH_MODES: ModeOption[] = [
  {
    id: 'xh_full_raid',
    title: 'Full Raid Simulation (All 6 Phases)',
    tag: 'Full Run',
    tagTone: 'gold',
    oneLiner: 'Chain all Xiao Han mechanics with real-combat timings and Guard / Dash mastery.',
    actionFlow: 'Arrow Rain & Sandstorm → Frenzy Slash & Cataclysm → Boulder → Share → Shackles → Sun Piercer',
  },
  {
    id: 'xh_drill_sandstorm',
    title: '1. Arrow Rain + Sandstorm',
    tag: 'Opener',
    tagTone: 'fire',
    oneLiner: 'Drop Arrow Rain fire pools at the outer edge; exit Sandstorm yellow ring and Tap G [Guard].',
    actionFlow: 'Bait fire at edge → Exit yellow ring & Tap G [Guard]',
  },
  {
    id: 'xh_drill_slash',
    title: '2. Frenzy Slash & Shield',
    tag: 'Wipe Combo',
    tagTone: 'danger',
    oneLiner: 'Hold center against creeping flames, Hold G [Dash] on horseback behind boss, then break shield.',
    actionFlow: 'Center lane → Hold G [Dash] behind boss → Break Cataclysm shield',
  },
  {
    id: 'xh_drill_boulder',
    title: '3. Boulder Impact',
    tag: 'Mounted',
    tagTone: 'ice',
    oneLiner: 'Hold G [Dash] to summon warhorse, smash all rolling magma boulders, and exit the center kill ring.',
    actionFlow: 'Hold G [Dash] smash boulders → Stay outside center gold ring',
  },
  {
    id: 'xh_drill_share',
    title: '4. Damage Share',
    tag: 'Guard',
    tagTone: 'fire',
    oneLiner: 'Split the two golden share circles Left/Right; stack into either circle and Tap G [Guard].',
    actionFlow: 'Split circles L/R → Stack inside & Tap G [Guard]',
  },
  {
    id: 'xh_drill_chain',
    title: '5. Soul Shackles',
    tag: 'Dash',
    tagTone: 'danger',
    oneLiner: 'Chained players suffer heavy slow on foot—Hold G [Dash] in opposite directions to snap chains & exit ring.',
    actionFlow: 'Hold G [Dash] opposite partner → Snap chain & exit center ring',
  },
  {
    id: 'xh_drill_arrow',
    title: '6. Sun Piercer',
    tag: 'Block/Burn',
    tagTone: 'gold',
    oneLiner: 'Block all 4 red arrow lanes with Tap G [Guard], then rush center to shatter Xiao Han’s shield.',
    actionFlow: 'Stand in red lane & Tap G [Guard] → Rush center to break shield',
  },
];

export const EN_XH_GUIDE: GuideSection[] = [
  {
    id: 'xh_basics',
    tabLabel: '0. Guard/Dash',
    title: 'Xiao Han Core Skill: Split-Diamond [G] — Guard & Dash',
    tag: 'Must Read',
    tldr: 'Xiao Han centers on the split-diamond [G] special skill: Tap G = [Guard] (right gold shield half) to resist pull/share/arrows; Hold G ≥ 0.25s = [Dash] (left orange horse half) to cross fire, smash boulders, and snap chains.',
    visualCue:
      'Watch the bottom-right split-diamond [G] icon: left coral-orange rearing horse = Hold G [Dash]; right champagne-gold kite shield = Tap G [Guard].',
    whyItWipes:
      'Most Xiao Han mechanics are lethal if you use the wrong stance—never walk on foot during Soul Shackles or Blazing Path, and never skip Guard during Sandstorm, Damage Share, or Sun Piercer.',
    steps: [
      'Tap G = [Guard] (Golden Hexagonal Barrier): Used for Sandstorm pull immunity, Damage Share mitigation, and Sun Piercer arrow blocking.',
      'Hold G ≥ 0.25s = [Dash] (Spectral Warhorse): Used for Blazing Path fire crossing, Boulder Impact smashing, and Soul Shackles chain breaking.',
      'Practice the rhythm: crisp tap raises Guard immediately; holding past 0.25s fills the orange gauge and mounts your fiery warhorse.',
      'Bait Arrow Rain fire pools along the very outer perimeter so center lanes remain open.',
    ],
    leaderTip:
      'Have everyone test one Guard tap and one Dash hold before pull, and assign Party 1 (Left/NW) vs Party 2 (Right/SE).',
    calloutRule: {
      good: [
        'Pull immunity, Damage Share, Sun Piercer arrows → Tap G [Guard]',
        'Cross fire, smash boulders, break chains → Hold G [Dash]',
      ],
      bad: [
        'Forgetting Guard on Sandstorm and getting pulled into the kill ring',
        'Trying to walk out of Soul Shackles on foot while heavily slowed',
      ],
    },
  },
  {
    id: 'xh_sandstorm',
    tabLabel: '1. Sandstorm',
    title: 'Arrow Rain (Edge Bait) + Sandstorm (Exit & Guard)',
    tag: 'Opener',
    tldr: 'Move marked Arrow Rain circles to the arena rim; when Sandstorm starts pulling inward, dodge out of the yellow ring and Tap G [Guard].',
    visualCue:
      'Arrow Rain places glowing yellow circles on 2 players that leave burning magma pools. Sandstorm creates a huge yellow ring around Xiao Han with swirling inward wind funnels.',
    whyItWipes:
      'Dropping fire pools in center traps the raid; failing to exit Sandstorm and activate Guard pulls you back into lethal damage.',
    steps: [
      'Arrow Rain (5.5s): If marked with a yellow ring, sprint to the outer fire perimeter before it lands.',
      'Sandstorm (8s): Immediately dash/run outside the central yellow circle.',
      'Once outside the circle, Tap G [Guard] to become completely immune to the inward sandstorm pull.',
    ],
    leaderTip: 'Call "Out of yellow ring and Tap G Guard!" the instant Sandstorm begins.',
  },
  {
    id: 'xh_slash',
    tabLabel: '2. Slash/Shield',
    title: 'Frenzy Slash + Blazing Path → Cataclysm',
    tag: 'Wipe Combo',
    tldr: 'Stand center while side flame walls creep inward, Hold G [Dash] along the right flank through fire to Xiao Han’s back, then burn down the Cataclysm shield.',
    visualCue:
      'Xiao Han leaps North charging a massive forward golden cleave (12s) while blazing flame walls close in from Left & Right. Immediately afterward he channels a glowing shield for Cataclysm (12s).',
    whyItWipes:
      'Getting caught in front of Frenzy Slash deals lethal cleave damage; failing to break the Cataclysm shield wipes the raid.',
    steps: [
      'Stand in the south-center safe corridor while Left & Right fire walls close in.',
      'Halfway through the cast, Hold G [Dash] to mount your warhorse (fire-immune) and ride along the right flank behind Xiao Han (green safe zone).',
      'Immediately Left-Click burst Xiao Han’s shield during Cataclysm (12s) before the timer expires.',
    ],
    leaderTip: 'Note: In high-difficulty Hero’s Realm, also remember to lure Arrow Tower cleave attacks toward the watchtowers when prompted.',
    calloutRule: {
      good: [
        'Center lane → Hold G [Dash] right flank behind boss',
        'Immediate all-out DPS on Cataclysm shield',
      ],
      bad: [
        'Running through fire on foot or failing to reach behind Xiao Han',
      ],
    },
  },
  {
    id: 'xh_boulder',
    tabLabel: '3. Boulders',
    title: 'Boulder Impact (Mounted Smash & Exit Ring)',
    tag: 'Horse Drill',
    tldr: 'Hold G [Dash] to ride your warhorse directly into all 4 rolling magma boulders to shatter them, then finish outside the giant center gold ring.',
    visualCue:
      'Xiao Han jumps center charging a giant golden kill circle (10s) while 4 molten boulders roll inward along crimson lanes from the outer corners.',
    whyItWipes:
      'Remaining inside the center gold ring is lethal; unsmashed boulders detonate for heavy raid-wide shockwaves.',
    steps: [
      'Hold G [Dash] as soon as Boulder Impact starts.',
      'Ride straight through the glowing magma boulders to knock/shatter them.',
      'Confirm you are standing outside the central golden kill circle before detonation.',
    ],
    leaderTip: 'Party 1 smashes Left boulders, Party 2 smashes Right boulders, then everyone parks outside the gold ring.',
  },
  {
    id: 'xh_share',
    tabLabel: '4. Share',
    title: 'Damage Share (Split Circles & Guard)',
    tag: 'Team Stack',
    tldr: 'The 2 marked players separate Left & Right; the raid splits evenly into both golden circles and Taps G [Guard] to mitigate.',
    visualCue:
      'Two glowing golden circles with inward-pointing chevron arrows and tall vertical light beacons appear on the field (8s).',
    whyItWipes:
      'Overlapping the two circles deals lethal double damage; standing inside without Guard or missing players causes deaths.',
    steps: [
      'Marked players separate Left and Right—never overlap circles.',
      'Party 1 stacks in Left circle, Party 2 stacks in Right circle.',
      'Tap G [Guard] 2–3 seconds before resolution to raise the golden hex shield.',
    ],
    leaderTip: 'Keep it automatic: Party 1 always Left circle, Party 2 always Right circle, everyone Tap G Guard.',
  },
  {
    id: 'xh_chain',
    tabLabel: '5. Shackles',
    title: 'Soul Shackles (Mounted Opposite-Edge Pull)',
    tag: 'Escape',
    tldr: 'Red-gold chains severely slow movement on foot—Hold G [Dash] immediately and ride opposite your chained partner toward the edge to snap the chain and exit the kill ring.',
    visualCue:
      'Xiao Han charges a huge center kill ring (10s) while linking pairs of players with glowing crimson-gold articulated chains.',
    whyItWipes:
      'Unbroken chains or remaining inside the giant center kill ring when the timer ends are lethal.',
    steps: [
      'Spot the teammate linked to you by the crimson-gold chain.',
      'Immediately Hold G [Dash] to summon your warhorse (ignores chain slow).',
      'Ride directly opposite your partner toward the outer rim until the chain snaps, then stay outside the center ring.',
    ],
    leaderTip: 'Remind everyone: never walk on foot with chains—1.5s of mounted Dash snaps it effortlessly.',
  },
  {
    id: 'xh_arrow',
    tabLabel: '6. Sun Piercer',
    title: 'Sun Piercer (Guard 4 Arrow Lanes + Break Shield)',
    tag: 'Finale',
    tldr: '4 Khitan archer squads fire wide crimson arrow lanes at Xiao Han: 4 players stand in each lane and Tap G [Guard] to truncate the arrows, then everyone burns Xiao Han’s shield!',
    visualCue:
      'Xiao Han gains a shield at center (14s) while 4 archer squads at N/S/E/W aim streaming crimson arrow corridors toward him.',
    whyItWipes:
      'Any unblocked arrow lane pierces the raid for lethal damage, and failing to break Xiao Han’s shield before 14s wipes the raid.',
    steps: [
      'Check the 4 crimson arrow corridors (N/S/E/W); jump into any open lane (South in solo drill).',
      'Stand inside the lane facing the archers and Tap G [Guard]—the red beam will physically truncate at your golden hex shield.',
      'Once your lane turns locked teal-green, rush straight to center and Left-Click to help break Xiao Han’s shield!',
    ],
    leaderTip: 'Pre-assign 4 blockers (P1 blocks W/N, P2 blocks E/S) while the other 6 burn boss shield nonstop.',
  },
];

export const EN_XH_LEADER_PREPULL = {
  title: 'Xiao Han 10-Player Standard Split & Pre-Pull Setup',
  partySplit: [
    'Party 1 (5 players — Left / NW Group): Left Damage Share, Left Boulders, Sun Piercer West & North arrow lanes.',
    'Party 2 (5 players — Right / SE Group): Right Damage Share, Right Boulders, Sun Piercer East & South arrow lanes.',
    'Mandatory Warmup: Have every player test Tap G [Guard] and Hold G [Dash] before pulling.',
  ],
  markers:
    'No ground light-pillar markers are needed in real Xiao Han clears—react directly to dynamic arena telegraphs and call Left/Right or compass lanes.',
  copyAnnouncement: `[Gilded Wolf — Xiao Han Raid Plan]
1. Special Key [G]: Tap = [Guard] (Sandstorm / Share / Sun Piercer) | Hold >=0.25s = [Dash] (Blazing Path / Boulders / Shackles).
2. Arrow Rain & Sandstorm: Bait fire at outer rim; exit Sandstorm yellow ring and Tap G [Guard].
3. Frenzy Slash & Cataclysm: Stand center lane -> Hold G [Dash] right flank behind boss -> burn Cataclysm shield!
4. Boulder Impact: P1 smashes Left boulders, P2 smashes Right boulders with Hold G [Dash], stay outside center ring.
5. Damage Share: Separate L/R -> P1 Left circle, P2 Right circle, Tap G [Guard].
6. Soul Shackles: Hold G [Dash] opposite your chained partner to outer edge to snap chain & exit ring.
7. Sun Piercer: P1 blocks W/N lanes, P2 blocks E/S lanes with Tap G [Guard]; everyone else burns boss shield!`,
};

export const EN_XH_LEADER_PHASES: RaidLeaderPhasePlan[] = [
  {
    phase: 'Phase 1: Arrow Rain + Sandstorm',
    tag: 'Edge Bait & Guard',
    assignment: [
      '2 Arrow Rain targets drop fire at the outer perimeter.',
      'Everyone exits Sandstorm yellow circle and Taps G [Guard].',
    ],
    voiceCallouts: [
      '"Arrow Rain targets take fire to the outer rim!"',
      '"Sandstorm! Exit yellow ring and Tap G Guard!"',
    ],
    rescueTip: 'If fire lands near center, players can Hold G [Dash] through it immune to burn damage.',
  },
  {
    phase: 'Phase 2: Frenzy Slash + Blazing Path → Cataclysm',
    tag: 'Dash & Burn',
    assignment: [
      'Raid holds center lane, then Holds G [Dash] along right flank to Xiao Han’s back.',
      'Pop burst cooldowns immediately to shatter Cataclysm shield.',
    ],
    voiceCallouts: [
      '"Frenzy Slash! Hold center... now Hold G Dash right side behind boss!"',
      '"Behind boss—burn Cataclysm shield immediately!"',
    ],
    rescueTip: 'Do not turn back for late mounts; breaking Cataclysm shield is top priority.',
  },
  {
    phase: 'Phase 3: Boulder Impact',
    tag: 'Mounted Smash',
    assignment: [
      'P1 smashes Left boulders, P2 smashes Right boulders on warhorse, then stops outside center ring.',
    ],
    voiceCallouts: [
      '"Boulder Impact! Hold G mount—P1 Left rocks, P2 Right rocks, stay outside gold ring!"',
    ],
    rescueTip: 'Call out any lone unsmashed boulder for the nearest mounted player to finish.',
  },
  {
    phase: 'Phase 4: Damage Share',
    tag: 'Dual Guard',
    assignment: [
      'Marked targets split Left/Right; P1 stacks Left, P2 stacks Right, Tap G [Guard] at 2s left.',
    ],
    voiceCallouts: [
      '"Damage Share! Split Left/Right—P1 Left, P2 Right, Tap G Guard!"',
    ],
    rescueTip: 'If two circles are too close, call one marked player to step outward immediately.',
  },
  {
    phase: 'Phase 5: Soul Shackles',
    tag: 'Opposite Dash',
    assignment: [
      'Chained pairs Hold G [Dash] directly away from each other toward the outer edge.',
    ],
    voiceCallouts: [
      '"Soul Shackles! Hold G mount and dash opposite your partner to snap chains and exit ring!"',
    ],
    rescueTip: 'Never try to walk chains on foot—mounted speed overrides the shackle slow.',
  },
  {
    phase: 'Phase 6: Sun Piercer',
    tag: 'Block & Burn',
    assignment: [
      'P1 assigns 2 blockers for W/N lanes, P2 assigns 2 blockers for E/S lanes (Tap G Guard).',
      'Other 6 burn shield nonstop; blockers return center right after intercepting.',
    ],
    voiceCallouts: [
      '"Sun Piercer! Blockers into N/S/E/W red lanes with Tap G Guard—DPS burn shield!"',
      '"Arrows blocked—blockers rush center to finish the shield!"',
    ],
    rescueTip: 'Covering an empty arrow lane always beats greeding DPS—a missed lane wipes the raid.',
  },
];

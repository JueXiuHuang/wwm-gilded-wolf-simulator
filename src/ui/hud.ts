import { BossId, GameMode, RaidSnapshot } from '../types';
import {
  ARENA_RADIUS,
  GUIDE_SECTIONS,
  MODE_OPTIONS,
  RAID_LEADER_PHASES,
  RAID_LEADER_PREPULL,
} from '../game/constants';
import {
  XH_GUIDE_SECTIONS,
  XH_LEADER_PHASES,
  XH_LEADER_PREPULL,
  XH_MODE_OPTIONS,
} from '../game/xiaohanConstants';
import {
  EN_LSF_GUIDE,
  EN_LSF_LEADER_PHASES,
  EN_LSF_LEADER_PREPULL,
  EN_LSF_MODES,
  EN_XH_GUIDE,
  EN_XH_LEADER_PHASES,
  EN_XH_LEADER_PREPULL,
  EN_XH_MODES,
} from '../game/enContent';
import { getLang, onLangChange, setLang, t } from '../i18n';
import { ToastMessage } from '../game/raidEngine';
import { getGuideDiagramSvg } from './diagrams';
import { getXiaoHanDiagramSvg, getYuJiDiamondSvg } from './xiaohanDiagrams';

export interface HudCallbacks {
  onSelectBoss: (boss: BossId) => void;
  onStartMode: (mode: GameMode) => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnToMenu: () => void;
  onToggleCoaching: (enabled: boolean) => void;
  onToggleMute: () => void;
  onLockPointer: () => void;
  onSetPaused: (paused: boolean) => void;
}

type OverlayScreen = 'none' | 'title' | 'guide' | 'leader';

const GLOBE_SVG = `<svg class="globe-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M2.8 12h18.4"/><path d="M12 2.5a14 14 0 0 1 0 19"/><path d="M12 2.5a14 14 0 0 0 0 19"/></svg>`;

function renderLangDropdown(idPrefix: string, extraClass = ''): string {
  const isEn = getLang() === 'en';
  return `
    <div class="dropdown-wrap ${extraClass}" data-dd="${idPrefix}-lang">
      <button type="button" class="dd-trigger lang-dd-btn" data-dd-toggle="${idPrefix}-lang" title="Switch Language / 切換語言" aria-label="Switch Language">
        ${GLOBE_SVG}<span>${isEn ? 'EN' : '繁中'}</span><span class="dd-caret">▾</span>
      </button>
      <div class="dd-menu" data-dd-menu="${idPrefix}-lang">
        <button type="button" class="dd-item ${!isEn ? 'selected' : ''}" data-set-lang="zh">
          <span>繁體中文</span><span class="dd-meta">${!isEn ? '✓' : ''}</span>
        </button>
        <button type="button" class="dd-item ${isEn ? 'selected' : ''}" data-set-lang="en">
          <span>English</span><span class="dd-meta">${isEn ? '✓' : ''}</span>
        </button>
      </div>
    </div>
  `;
}

export class RaidHud {
  private root: HTMLElement;
  private cb: HudCallbacks;

  private screen: OverlayScreen = 'title';
  private activeBoss: BossId = 'lisifu';
  private activeGuideTab = 'basics';
  private drillsExpanded = false;
  private lastSnap: RaidSnapshot | null = null;
  private lastEndState = false;

  // Live HUD element refs
  private hudLayer!: HTMLElement;
  private modalLayer!: HTMLElement;
  private toastLayer!: HTMLElement;
  private radarCanvas!: HTMLCanvasElement;
  private radarCtx!: CanvasRenderingContext2D;
  private radarTitleEl!: HTMLElement;

  private bossNameEl!: HTMLElement;
  private bossChapterEl!: HTMLElement;
  private bossHpFill!: HTMLElement;
  private bossShieldFill!: HTMLElement;
  private castBanner!: HTMLElement;
  private castNameEl!: HTMLElement;
  private castTimerEl!: HTMLElement;
  private castPromptEl!: HTMLElement;
  private castSubPromptEl!: HTMLElement;
  private castFillEl!: HTMLElement;
  private coachPillEl!: HTMLElement;

  private raidHpTextEl!: HTMLElement;
  private raidHpFillEl!: HTMLElement;
  private statsMiniEl!: HTMLElement;

  private interactEl!: HTMLElement;
  private lockBannerEl!: HTMLElement;
  private offscreenLayerEl!: HTMLElement;
  private buffBannerEl!: HTMLElement;
  private specialHoldEl!: HTMLElement;
  private specialHoldFillEl!: HTMLElement;
  private yujiHudWidgetEl!: HTMLElement;
  private yujiHudIconEl!: HTMLElement;
  private yujiHudCdEl!: HTMLElement;
  private yujiHudStateEl!: HTMLElement;
  private yuDurationBarEl!: HTMLElement;
  private yuDurationLabelEl!: HTMLElement;
  private yuDurationFillEl!: HTMLElement;
  private lastYuJiStateKey = '';
  private keyDashEl!: HTMLElement;
  private keyParryEl!: HTMLElement;
  private keySpecialEl!: HTMLElement;
  private hudMenuBtnEl!: HTMLButtonElement;
  private hudLangSlotEl!: HTMLElement;
  private hudCoachItemEl!: HTMLButtonElement;
  private hudRadarItemEl!: HTMLButtonElement;
  private hudMuteItemEl!: HTMLButtonElement;
  private radarBoxEl!: HTMLElement;
  private radarVisible = false;

  constructor(root: HTMLElement, cb: HudCallbacks) {
    this.root = root;
    this.cb = cb;
    this.buildShell();
    this.bindGlobalDropdownClose();
    this.renderOverlay();
    onLangChange(() => {
      this.syncStaticHudLabels();
      this.renderOverlay();
      if (this.lastSnap) this.update(this.lastSnap);
    });
  }

  private bindGlobalDropdownClose() {
    document.addEventListener('click', (e) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const setLangBtn = target.closest<HTMLButtonElement>('[data-set-lang]');
      if (setLangBtn) {
        const lang = setLangBtn.dataset.setLang as 'zh' | 'en';
        this.closeAllDropdowns();
        setLang(lang);
        return;
      }

      const toggleBtn = target.closest<HTMLElement>('[data-dd-toggle]');
      if (toggleBtn) {
        const key = toggleBtn.dataset.ddToggle!;
        const wrap = toggleBtn.closest('.dropdown-wrap');
        const wasOpen = wrap?.classList.contains('open');
        this.closeAllDropdowns();
        if (!wasOpen && wrap) wrap.classList.add('open');
        e.stopPropagation();
        return;
      }

      if (!target.closest('.dropdown-wrap')) {
        this.closeAllDropdowns();
      }
    });
  }

  private closeAllDropdowns() {
    this.root.querySelectorAll('.dropdown-wrap.open').forEach((el) => el.classList.remove('open'));
  }

  private syncStaticHudLabels() {
    const raidLabel = this.root.querySelector('#raid-label');
    if (raidLabel) raidLabel.textContent = t('團隊', 'Raid');
    const lockEl = this.lockBannerEl;
    if (lockEl) {
      lockEl.textContent = t(
        '點擊畫面開啟滑鼠自由視角（Esc / Alt 釋放游標）',
        'Click arena for free mouse-look (Esc / Alt to release cursor)'
      );
    }
    const holdLabel = this.root.querySelector('#special-hold-label');
    if (holdLabel) holdLabel.textContent = t('長按 G 喚出戰馬【疾】', 'Hold G to Mount [Dash]');
    this.hudMenuBtnEl.innerHTML = `${t('選單', 'Menu')} <span class="dd-caret">▾</span>`;
    this.hudLangSlotEl.innerHTML = renderLangDropdown('hud', 'hud-dd');
    this.updateHudDropdownStates();

    const cheatBtn = this.root.querySelector('#btn-cheat');
    if (cheatBtn) cheatBtn.innerHTML = `<span>${t('機制圖解', 'Mechanics Guide')}</span><span class="dd-meta">Tab</span>`;
    const restartBtn = this.root.querySelector('#btn-restart');
    if (restartBtn) restartBtn.innerHTML = `<span>${t('重新開始', 'Restart Run')}</span><span class="dd-meta">R</span>`;
    const menuBtn = this.root.querySelector('#btn-menu');
    if (menuBtn) menuBtn.innerHTML = `<span>${t('返回主畫面', 'Main Menu')}</span><span class="dd-meta">Esc</span>`;

    const skillBar = this.root.querySelector('#skill-bar-row');
    if (skillBar) {
      const isXh = this.activeBoss === 'xiaohan';
      skillBar.innerHTML = `
        <span class="key-slot"><b>WASD</b> ${t('移動', 'Move')}</span>
        <span class="key-slot"><b>Space</b> ${t('跳', 'Jump')}</span>
        <span id="slot-dash" class="key-slot"><b>Shift</b> ${t('閃避', 'Dodge')}</span>
        <span class="key-slot"><b>F</b> ${t('互動', 'Interact')}</span>
        <span class="key-slot"><b>${t('左鍵', 'LMB')}</b> ${t('攻擊', 'Attack')}</span>
        <span id="slot-parry" class="key-slot"><b>${t('右鍵/E', 'RMB/E')}</b> ${t('卸勢', 'Deflect')}</span>
        <span id="slot-special" class="key-slot" style="display:${isXh ? 'inline' : 'none'};"><b>G</b> ${t('點按御／長按疾', 'Tap Guard / Hold Dash')}</span>
      `;
      this.keyDashEl = this.root.querySelector('#slot-dash')!;
      this.keyParryEl = this.root.querySelector('#slot-parry')!;
      this.keySpecialEl = this.root.querySelector('#slot-special')!;
    }
    this.lastYuJiStateKey = '';
  }

  private updateHudDropdownStates() {
    const coachOn = this.lastSnap?.coachingEnabled ?? true;
    const muted = this.lastSnap?.muted ?? false;
    this.hudCoachItemEl.innerHTML = `<span>${t('口訣提示', 'Coach Hints')} (H)</span><span class="dd-meta ${coachOn ? 'on' : ''}">${coachOn ? t('開', 'ON') : t('關', 'OFF')}</span>`;
    this.hudRadarItemEl.innerHTML = `<span>${t('小地圖', 'Minimap')} (M)</span><span class="dd-meta ${this.radarVisible ? 'on' : ''}">${this.radarVisible ? t('開', 'ON') : t('關', 'OFF')}</span>`;
    this.hudMuteItemEl.innerHTML = `<span>${t('音效', 'Sound FX')}</span><span class="dd-meta ${!muted ? 'on' : ''}">${muted ? t('關', 'OFF') : t('開', 'ON')}</span>`;
  }

  private buildShell() {
    this.root.innerHTML = `
      <div id="live-hud" style="display:none;">
        <div class="hud-top-bar">
          <div class="top-left">
            <div class="raid-strip">
              <div class="raid-hp-head">
                <span id="raid-label">${t('團隊', 'Raid')}</span>
                <strong id="raid-hp-text">100%</strong>
              </div>
              <div class="bar-track">
                <div id="raid-hp-fill" class="raid-hp-fill" style="width:100%"></div>
              </div>
              <div id="stats-mini" class="stats-mini">
                <span>完美 <strong>0</strong></span>
                <span>失誤 <strong>0</strong></span>
              </div>
            </div>
          </div>

          <div class="top-center">
            <div class="boss-bar-wrap">
              <div class="boss-header">
                <span id="boss-name" class="boss-name">離思賦</span>
                <span id="boss-chapter" class="boss-chapter">階段 1/5</span>
              </div>
              <div class="bar-track">
                <div id="boss-hp-fill" class="bar-fill-boss" style="width:100%"></div>
                <div id="boss-shield-fill" class="bar-fill-shield" style="width:0%"></div>
              </div>
            </div>

            <div id="cast-banner" class="cast-banner">
              <div class="cast-top-row">
                <span id="cast-name" class="cast-name">準備開戰</span>
                <span id="cast-timer" class="cast-timer">0.0s</span>
              </div>
              <div id="cast-prompt" class="cast-prompt"></div>
              <div id="cast-subprompt" class="cast-subprompt" style="display:none;"></div>
              <div class="cast-progress-track">
                <div id="cast-fill" class="cast-progress-fill" style="width:0%"></div>
              </div>
            </div>

            <div id="lock-banner" class="lock-banner" style="display:none;">${t('點擊畫面開啟滑鼠自由視角（Esc / Alt 釋放游標）', 'Click arena for free mouse-look (Esc / Alt to release cursor)')}</div>
          </div>

          <div class="top-right interactive">
            <div class="toolbar-row">
              <div class="dropdown-wrap hud-dd" data-dd="hud-menu">
                <button id="btn-hud-menu" type="button" class="dd-trigger hud-btn" data-dd-toggle="hud-menu">${t('選單', 'Menu')} <span class="dd-caret">▾</span></button>
                <div class="dd-menu dd-menu-wide" data-dd-menu="hud-menu">
                  <button id="btn-coach" type="button" class="dd-item"></button>
                  <button id="btn-radar" type="button" class="dd-item"></button>
                  <button id="btn-mute" type="button" class="dd-item"></button>
                  <div class="dd-sep"></div>
                  <button id="btn-cheat" type="button" class="dd-item"><span>${t('機制圖解', 'Mechanics Guide')}</span><span class="dd-meta">Tab</span></button>
                  <button id="btn-restart" type="button" class="dd-item"><span>${t('重新開始', 'Restart Run')}</span><span class="dd-meta">R</span></button>
                  <button id="btn-menu" type="button" class="dd-item"><span>${t('返回主畫面', 'Main Menu')}</span><span class="dd-meta">Esc</span></button>
                </div>
              </div>
              <div id="hud-lang-slot">${renderLangDropdown('hud', 'hud-dd')}</div>
            </div>
            <div id="radar-box" class="radar-box" style="display:none;">
              <div id="radar-title" class="radar-title">北・畫屏</div>
              <canvas id="radar-canvas" width="120" height="120"></canvas>
            </div>
          </div>
        </div>

        <div id="offscreen-layer"></div>

        <div id="yuji-hud-widget" class="yuji-hud-widget" style="display:none;">
          <div class="yuji-hud-icon-wrap">
            <div id="yuji-hud-icon" class="yuji-hud-icon">${getYuJiDiamondSvg('both')}</div>
            <div id="yuji-hud-cd" class="yuji-hud-cd" style="display:none;"></div>
          </div>
          <div class="yuji-hud-key">G</div>
          <div id="yuji-hud-state" class="yuji-hud-state">點按御／長按疾</div>
        </div>

        <div class="bottom-dock">
          <div id="interact-prompt" class="interact-prompt" style="display:none;"></div>
          <div id="yu-duration-bar" class="yu-duration-bar" style="display:none;">
            <span id="yu-duration-label">${t('御', 'Guard')}</span>
            <div class="yu-duration-track"><div id="yu-duration-fill" class="yu-duration-fill"></div></div>
          </div>
          <div id="special-hold-bar" class="special-hold-bar" style="display:none;">
            <span id="special-hold-label">${t('長按 G 喚出戰馬【疾】', 'Hold G to Mount [Dash]')}</span>
            <div class="special-hold-track"><div id="special-hold-fill" class="special-hold-fill"></div></div>
          </div>
          <div id="player-buff-banner" class="player-buff-banner" style="display:none;"></div>
          <div id="coach-pill" class="coach-pill" style="display:none;"></div>
          <div id="skill-bar-row" class="skill-bar">
            <span class="key-slot"><b>WASD</b> ${t('移動', 'Move')}</span>
            <span class="key-slot"><b>Space</b> ${t('跳', 'Jump')}</span>
            <span id="slot-dash" class="key-slot"><b>Shift</b> ${t('閃避', 'Dodge')}</span>
            <span class="key-slot"><b>F</b> ${t('互動', 'Interact')}</span>
            <span class="key-slot"><b>${t('左鍵', 'LMB')}</b> ${t('攻擊', 'Attack')}</span>
            <span id="slot-parry" class="key-slot"><b>${t('右鍵/E', 'RMB/E')}</b> ${t('卸勢', 'Deflect')}</span>
            <span id="slot-special" class="key-slot" style="display:none;"><b>G</b> ${t('點按御／長按疾', 'Tap Guard / Hold Dash')}</span>
          </div>
        </div>
      </div>

      <div id="toast-stack" class="toast-stack"></div>
      <div id="modal-layer"></div>
    `;

    this.hudLayer = this.root.querySelector('#live-hud')!;
    this.modalLayer = this.root.querySelector('#modal-layer')!;
    this.toastLayer = this.root.querySelector('#toast-stack')!;
    this.radarCanvas = this.root.querySelector('#radar-canvas')!;
    this.radarCtx = this.radarCanvas.getContext('2d')!;
    this.radarBoxEl = this.root.querySelector('#radar-box')!;
    this.radarTitleEl = this.root.querySelector('#radar-title')!;

    this.bossNameEl = this.root.querySelector('#boss-name')!;
    this.bossChapterEl = this.root.querySelector('#boss-chapter')!;
    this.bossHpFill = this.root.querySelector('#boss-hp-fill')!;
    this.bossShieldFill = this.root.querySelector('#boss-shield-fill')!;
    this.castBanner = this.root.querySelector('#cast-banner')!;
    this.castNameEl = this.root.querySelector('#cast-name')!;
    this.castTimerEl = this.root.querySelector('#cast-timer')!;
    this.castPromptEl = this.root.querySelector('#cast-prompt')!;
    this.castSubPromptEl = this.root.querySelector('#cast-subprompt')!;
    this.castFillEl = this.root.querySelector('#cast-fill')!;
    this.coachPillEl = this.root.querySelector('#coach-pill')!;

    this.raidHpTextEl = this.root.querySelector('#raid-hp-text')!;
    this.raidHpFillEl = this.root.querySelector('#raid-hp-fill')!;
    this.statsMiniEl = this.root.querySelector('#stats-mini')!;

    this.interactEl = this.root.querySelector('#interact-prompt')!;
    this.lockBannerEl = this.root.querySelector('#lock-banner')!;
    this.offscreenLayerEl = this.root.querySelector('#offscreen-layer')!;
    this.buffBannerEl = this.root.querySelector('#player-buff-banner')!;
    this.specialHoldEl = this.root.querySelector('#special-hold-bar')!;
    this.specialHoldFillEl = this.root.querySelector('#special-hold-fill')!;
    this.yujiHudWidgetEl = this.root.querySelector('#yuji-hud-widget')!;
    this.yujiHudIconEl = this.root.querySelector('#yuji-hud-icon')!;
    this.yujiHudCdEl = this.root.querySelector('#yuji-hud-cd')!;
    this.yujiHudStateEl = this.root.querySelector('#yuji-hud-state')!;
    this.yuDurationBarEl = this.root.querySelector('#yu-duration-bar')!;
    this.yuDurationLabelEl = this.root.querySelector('#yu-duration-label')!;
    this.yuDurationFillEl = this.root.querySelector('#yu-duration-fill')!;
    this.keyDashEl = this.root.querySelector('#slot-dash')!;
    this.keyParryEl = this.root.querySelector('#slot-parry')!;
    this.keySpecialEl = this.root.querySelector('#slot-special')!;
    this.hudMenuBtnEl = this.root.querySelector('#btn-hud-menu')!;
    this.hudLangSlotEl = this.root.querySelector('#hud-lang-slot')!;
    this.hudCoachItemEl = this.root.querySelector('#btn-coach')!;
    this.hudRadarItemEl = this.root.querySelector('#btn-radar')!;
    this.hudMuteItemEl = this.root.querySelector('#btn-mute')!;
    this.updateHudDropdownStates();

    this.hudCoachItemEl.addEventListener('click', () => {
      const next = !(this.lastSnap?.coachingEnabled ?? true);
      this.cb.onToggleCoaching(next);
      this.updateHudDropdownStates();
    });
    this.hudRadarItemEl.addEventListener('click', () => {
      this.toggleRadar();
      this.updateHudDropdownStates();
    });
    this.hudMuteItemEl.addEventListener('click', () => {
      this.cb.onToggleMute();
      this.updateHudDropdownStates();
    });
    this.root.querySelector('#btn-cheat')!.addEventListener('click', () => {
      this.closeAllDropdowns();
      this.toggleCheatSheet();
    });
    this.root.querySelector('#btn-restart')!.addEventListener('click', () => {
      this.closeAllDropdowns();
      this.screen = 'none';
      this.renderOverlay();
      this.cb.onRestart();
    });
    this.root.querySelector('#btn-menu')!.addEventListener('click', () => {
      this.closeAllDropdowns();
      this.toggleMenu();
    });
  }

  public selectBoss(boss: BossId) {
    this.activeBoss = boss;
    this.activeGuideTab = boss === 'xiaohan' ? 'xh_basics' : 'basics';
    this.cb.onSelectBoss(boss);
    this.renderOverlay();
  }

  public closeModals() {
    this.screen = 'none';
    this.renderOverlay();
  }

  public openTab(tab: 'play' | 'guide' | 'leader') {
    this.screen = tab === 'play' ? 'title' : tab;
    this.renderOverlay();
  }

  public toggleRadar() {
    this.radarVisible = !this.radarVisible;
    this.radarBoxEl.style.display = this.radarVisible ? 'flex' : 'none';
    this.updateHudDropdownStates();
    this.pushToast({
      text: t(
        `小地圖已${this.radarVisible ? '開啟' : '關閉'}（按 M 切換）`,
        `Minimap ${this.radarVisible ? 'ON' : 'OFF'} (Press M to toggle)`
      ),
      tone: 'info',
    });
    if (this.screen !== 'none') this.renderOverlay();
  }

  public toggleCheatSheet() {
    if (this.lastSnap?.ended) return;
    if (this.screen === 'guide' || this.screen === 'leader') {
      if (this.lastSnap?.running || this.lastSnap?.paused) {
        this.screen = 'none';
        this.cb.onSetPaused(false);
        this.cb.onLockPointer();
      } else {
        this.screen = 'title';
      }
    } else {
      this.screen = 'guide';
      this.cb.onSetPaused(true);
    }
    this.renderOverlay();
  }

  public toggleMenu() {
    if (this.lastSnap?.ended) return;
    if (this.screen !== 'none') {
      if (this.lastSnap?.running || this.lastSnap?.paused) {
        this.screen = 'none';
        this.cb.onSetPaused(false);
        this.cb.onLockPointer();
      } else {
        this.screen = 'title';
      }
    } else {
      this.screen = 'title';
      this.cb.onSetPaused(true);
    }
    this.renderOverlay();
  }

  public pushToast(toast: ToastMessage) {
    const el = document.createElement('div');
    el.className = `toast-item ${toast.tone}`;
    el.textContent = toast.text;
    this.toastLayer.appendChild(el);
    while (this.toastLayer.children.length > 4) {
      this.toastLayer.removeChild(this.toastLayer.firstChild!);
    }
    window.setTimeout(() => el.remove(), 3600);
  }

  public update(snap: RaidSnapshot) {
    this.lastSnap = snap;
    if (snap.bossId !== this.activeBoss) {
      this.activeBoss = snap.bossId;
      this.activeGuideTab = snap.bossId === 'xiaohan' ? 'xh_basics' : 'basics';
      if (this.screen !== 'none') this.renderOverlay();
    }

    if (snap.ended && !this.lastEndState) {
      this.lastEndState = true;
      this.screen = 'none';
      this.renderOverlay();
    } else if (!snap.ended && this.lastEndState) {
      this.lastEndState = false;
      this.renderOverlay();
    }

    const showLiveHud = (snap.running || snap.paused) && this.screen === 'none';
    this.hudLayer.style.display = showLiveHud ? 'block' : 'none';
    if (!showLiveHud) return;

    const isXh = snap.bossId === 'xiaohan';
    this.bossNameEl.textContent = snap.bossName;
    this.radarTitleEl.textContent = isXh ? t('北・沙場', 'N · Arena') : t('北・畫屏', 'N · Screen');
    this.keySpecialEl.style.display = isXh ? 'inline' : 'none';
    const cleanTitle = snap.chapterTitle.replace(/^(階段[一二三四五六]・|Phase \d+ · )/, '');
    this.bossChapterEl.textContent =
      snap.chapterTotal > 1
        ? t(
            `階段 ${snap.chapterIndex}/${snap.chapterTotal}・${cleanTitle}`,
            `Phase ${snap.chapterIndex}/${snap.chapterTotal} · ${cleanTitle}`
          )
        : cleanTitle;
    this.bossHpFill.style.width = `${(snap.bossHp / snap.bossMaxHp) * 100}%`;
    this.bossShieldFill.style.width = `${(snap.bossShield / snap.bossMaxShield) * 100}%`;

    this.castBanner.className = `cast-banner accent-${snap.mechanicAccent}`;
    this.castNameEl.textContent = snap.mechanicName;
    this.castTimerEl.textContent = `${snap.castRemaining.toFixed(1)}s`;
    this.castPromptEl.textContent = snap.mechanicPrompt;
    if (snap.mechanicSubPrompt) {
      this.castSubPromptEl.style.display = 'block';
      this.castSubPromptEl.textContent = snap.mechanicSubPrompt;
    } else {
      this.castSubPromptEl.style.display = 'none';
    }
    this.castFillEl.style.width = `${snap.castProgress * 100}%`;

    if (snap.coachingEnabled && snap.coachHint) {
      this.coachPillEl.style.display = 'block';
      this.coachPillEl.textContent = snap.coachHint;
    } else {
      this.coachPillEl.style.display = 'none';
    }

    this.updateHudDropdownStates();

    const hpPct = Math.round((snap.raidHp / snap.raidMaxHp) * 100);
    this.raidHpTextEl.textContent = `${hpPct}%`;
    this.raidHpTextEl.className = hpPct <= 35 ? 'low' : '';
    this.raidHpFillEl.style.width = `${hpPct}%`;
    this.raidHpFillEl.className = `raid-hp-fill ${hpPct <= 35 ? 'low' : hpPct <= 65 ? 'warn' : ''}`;

    this.statsMiniEl.innerHTML = `
      <span>${t('完美', 'Perfect')} <strong>${snap.perfectCount}</strong></span>
      <span>${t('失誤', 'Errors')} <strong>${snap.mistakes.length}</strong></span>
    `;

    // Live contextual status hint (interact prompt or Xiao Han live mechanic progress)
    let liveHint = snap.interactHint;
    if (!liveHint && isXh && snap.running && !snap.paused && !snap.ended) {
      if (snap.mechanicId === 'xh_rainbow_arrow' && snap.arrowBlockProgress !== undefined) {
        if (snap.arrowBlockProgress >= 1) {
          liveHint = t(
            '✓ 正南箭道擋箭完成！按 Shift 收盾衝回場中左鍵破盾！',
            '✓ South lane blocked! Press Shift to cancel & rush center to break shield!'
          );
        } else if (snap.arrowBlockProgress > 0.01) {
          const sec = (snap.arrowBlockProgress * 2.8).toFixed(1);
          liveHint = t(
            `正面【御】擋箭中… ${sec} / 2.8s（請勿移動）`,
            `Front [Guard] blocking arrows… ${sec} / 2.8s (hold steady)`
          );
        }
      } else if (snap.mechanicId === 'xh_boulder' && (snap.bouldersRemaining ?? 0) > 0) {
        liveHint = t(
          `剩餘滾石：${snap.bouldersRemaining} 顆｜長按 G【疾】把滾石撞飛出場外並出金圈`,
          `Boulders left: ${snap.bouldersRemaining} | Hold G [Dash] to knock them out & exit ring`
        );
      } else if (snap.mechanicId === 'xh_chain') {
        liveHint = snap.chainBroken
          ? t(
              '✓ 赤金鎖鏈已拉斷！請停留在中央超大金圈外圍',
              '✓ Soul Shackle snapped! Stay outside the center gold ring'
            )
          : t(
              '赤金鎖鏈束縛中｜長按 G【疾】朝隊友反方向場邊衝刺拉斷！',
              'Chained & slowed | Hold G [Dash] opposite your partner to snap!'
            );
      }
    }

    if (liveHint) {
      this.interactEl.style.display = 'block';
      this.interactEl.textContent = liveHint;
    } else {
      this.interactEl.style.display = 'none';
    }

    const showLockHint =
      snap.running && !snap.paused && !snap.ended && !snap.pointerLocked && !snap.overheadCamera;
    this.lockBannerEl.style.display = showLockHint ? 'block' : 'none';

    if (isXh && snap.specialHoldProgress > 0.02) {
      this.specialHoldEl.style.display = 'flex';
      this.specialHoldFillEl.style.width = `${Math.round(snap.specialHoldProgress * 100)}%`;
    } else {
      this.specialHoldEl.style.display = 'none';
    }

    // Authentic split-diamond G skill widget (matches real-game bottom-right skill icon + shared 10s CD!)
    this.yujiHudWidgetEl.style.display = isXh ? 'flex' : 'none';
    if (isXh) {
      const mode: 'both' | 'yu' | 'ji' = snap.jiActive || snap.specialHoldProgress > 0.05
        ? 'ji'
        : snap.yuActive
        ? 'yu'
        : 'both';
      const sharedCd = Math.max(snap.yuCooldown, snap.jiCooldown);
      const cdSec = sharedCd > 0.05 ? Math.ceil(sharedCd) : 0;
      const stateKey = `${mode}_${cdSec > 0 ? 1 : 0}`;
      if (stateKey !== this.lastYuJiStateKey) {
        this.lastYuJiStateKey = stateKey;
        this.yujiHudIconEl.innerHTML = getYuJiDiamondSvg(mode);
        this.yujiHudWidgetEl.className = `yuji-hud-widget state-${mode}${cdSec > 0 && mode === 'both' ? ' on-cd' : ''}`;
        this.yujiHudStateEl.textContent =
          mode === 'ji'
            ? t('【疾】馳騁', '[Dash] Mounted')
            : mode === 'yu'
            ? t('【御】原地舉盾', '[Guard] Planted')
            : cdSec > 0
            ? t(`【御／疾】冷卻 ${cdSec}s`, `[Guard/Dash] CD ${cdSec}s`)
            : t('疾 ｜ 御', 'Dash | Guard');
      } else if (cdSec > 0 && mode === 'both') {
        this.yujiHudStateEl.textContent = t(`【御／疾】冷卻 ${cdSec}s`, `[Guard/Dash] CD ${cdSec}s`);
      }

      if (cdSec > 0 && mode === 'both') {
        this.yujiHudCdEl.style.display = 'flex';
        this.yujiHudCdEl.textContent = `${cdSec}`;
      } else {
        this.yujiHudCdEl.style.display = 'none';
      }
    }

    // Authentic in-game 4.0s 【御】 stance duration bar (like real-game bar under feet)
    if (isXh && snap.yuActive && snap.yuDuration > 0) {
      this.yuDurationBarEl.style.display = 'flex';
      const pct = Math.max(0, Math.min(100, (snap.yuRemaining / snap.yuDuration) * 100));
      this.yuDurationFillEl.style.width = `${pct.toFixed(1)}%`;
      this.yuDurationLabelEl.textContent = t(
        `【御】${snap.yuRemaining.toFixed(1)}s`,
        `[Guard] ${snap.yuRemaining.toFixed(1)}s`
      );
    } else {
      this.yuDurationBarEl.style.display = 'none';
    }

    if (isXh && snap.jiActive) {
      this.buffBannerEl.style.display = 'block';
      this.buffBannerEl.className = 'player-buff-banner fire';
      this.buffBannerEl.textContent = t(
        '【疾】烈焰戰馬馳騁中｜免疫火海・撞飛滾石・高速斷鏈（不按方向鍵即依視角前衝）',
        '[Dash] Warhorse Active | Fire Immune · Deflect Boulders · Snap Chains (Auto-gallops along aim)'
      );
    } else if (isXh && snap.yuActive) {
      this.buffBannerEl.style.display = 'block';
      this.buffBannerEl.className = 'player-buff-banner poem';
      this.buffBannerEl.textContent = t(
        '【御】原地舉盾中（不可移動）｜免疫牽引・分攤減傷・擋箭（按 Shift 閃避可提早收盾）',
        '[Guard] Planted in Place (Rooted) | Pull Immune · Share · Block Arrows (Shift to Cancel)'
      );
    } else if (snap.player.poemChar) {
      this.buffBannerEl.style.display = 'block';
      this.buffBannerEl.className = 'player-buff-banner poem';
      this.buffBannerEl.textContent = t(
        `持有詩文：「${snap.player.poemChar}」｜站入地面對應白光字格`,
        `Holding Glyph: "${snap.player.poemChar}" | Stand on matching glowing white tile`
      );
    } else if (snap.playerStarElement === 'fire') {
      this.buffBannerEl.style.display = 'block';
      this.buffBannerEl.className = 'player-buff-banner fire';
      this.buffBannerEl.textContent = t(
        '冰瑩·星點名【螢火】｜導引至「熄滅 ✗」燭台，無目標則遠離',
        'Icefly - Star [Firefly] | Cover an UNLIT ✗ stand (or stand in open water)'
      );
    } else if (snap.playerStarElement === 'ice') {
      this.buffBannerEl.style.display = 'block';
      this.buffBannerEl.className = 'player-buff-banner ice';
      this.buffBannerEl.textContent = t(
        '冰瑩·星點名【冰晶】｜導引至「燃燒 ✗」燭台，無目標則遠離',
        'Icefly - Star [Ice] | Cover a LIT ✗ stand (or stand in open water)'
      );
    } else if (snap.player.buff === 'fire') {
      this.buffBannerEl.style.display = 'block';
      this.buffBannerEl.className = 'player-buff-banner fire';
      this.buffBannerEl.textContent = t(
        '持有【螢火】（可用 1 次）｜靠近熄滅燭台按 F 點燃',
        'Holding [Firefly] (1 charge) | Press F on an Unlit candlestand to light'
      );
    } else if (snap.player.buff === 'ice') {
      this.buffBannerEl.style.display = 'block';
      this.buffBannerEl.className = 'player-buff-banner ice';
      this.buffBannerEl.textContent = t(
        '持有【冰晶】（可用 1 次）｜靠近燃燒燭台按 F 熄滅',
        'Holding [Ice Crystal] (1 charge) | Press F on a Lit candlestand to extinguish'
      );
    } else {
      this.buffBannerEl.style.display = 'none';
    }

    if (snap.offscreenWrongs.length > 0) {
      this.offscreenLayerEl.innerHTML = snap.offscreenWrongs
        .map(
          (m) => `
          <div class="offscreen-x" style="left:${(m.screenX * 100).toFixed(1)}%; top:${(m.screenY * 100).toFixed(1)}%;">
            <span class="offscreen-x-mark">✕</span>
            <span class="offscreen-x-arrow" style="transform:translate(-50%,-50%) rotate(${m.angleDeg.toFixed(1)}deg) translateX(20px);">▸</span>
          </div>`
        )
        .join('');
    } else if (this.offscreenLayerEl.childElementCount > 0) {
      this.offscreenLayerEl.innerHTML = '';
    }

    this.keyDashEl.classList.toggle('cooldown', snap.dashCooldown > 0.05);
    this.keyParryEl.classList.toggle('cooldown', snap.parryCooldown > 0.05);

    if (this.radarVisible) {
      this.drawRadar(snap);
    }
  }

  private drawRadar(snap: RaidSnapshot) {
    const ctx = this.radarCtx;
    const size = this.radarCanvas.width;
    const half = size / 2;
    const scale = (half - 10) / ARENA_RADIUS;

    ctx.clearRect(0, 0, size, size);

    const isXh = snap.bossId === 'xiaohan';
    ctx.fillStyle = isXh ? '#24120a' : '#091f30';
    ctx.beginPath();
    ctx.arc(half, half, half - 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isXh ? 'rgba(245, 146, 72, 0.5)' : 'rgba(130, 210, 235, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.beginPath();
    ctx.moveTo(half, 10);
    ctx.lineTo(half, size - 10);
    ctx.stroke();

    if (!isXh) {
      ctx.fillStyle = '#eae5da';
      ctx.fillRect(half - 20, 6, 40, 4);

      for (const p of snap.pickups) {
        const px = half + p.x * scale;
        const py = half + p.z * scale;
        const pr = Math.max(7, p.radius * scale);
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fillStyle = p.element === 'fire' ? 'rgba(255, 156, 56, 0.28)' : 'rgba(72, 229, 255, 0.28)';
        ctx.fill();
        ctx.strokeStyle = '#ffd15c';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      const markerColors = ['#ffe28a', '#7cf2c0', '#78d2ff', '#d49cff', '#ff8080', '#7bf5a8'];
      for (const c of snap.candles) {
        const cx = half + c.x * scale;
        const cy = half + c.z * scale;
        ctx.beginPath();
        ctx.arc(cx, cy, 6.2, 0, Math.PI * 2);
        ctx.fillStyle = c.lit ? '#2aaec4' : '#323e47';
        ctx.fill();

        if (c.hasVines) {
          ctx.strokeStyle = '#68d4b8';
          ctx.lineWidth = 2.2;
          ctx.stroke();
        } else if (c.showCheck) {
          ctx.strokeStyle = c.lit === c.targetLit ? '#52e8a4' : '#e85252';
          ctx.lineWidth = 2.2;
          ctx.stroke();
        } else {
          ctx.strokeStyle = markerColors[c.id] ?? '#ffe28a';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        ctx.fillStyle = markerColors[c.id] ?? '#ffffff';
        ctx.font = 'bold 8.5px "Noto Sans Mono CJK TC", "Noto Sans Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(c.id + 1), cx, cy + 0.5);
      }
    }

    ctx.fillStyle = '#e05860';
    ctx.beginPath();
    ctx.arc(half + snap.bossX * scale, half + snap.bossZ * scale, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(180, 225, 245, 0.65)';
    for (const m of snap.party) {
      if (m.isPlayer) continue;
      ctx.beginPath();
      ctx.arc(half + m.x * scale, half + m.z * scale, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    const px = half + snap.player.x * scale;
    const py = half + snap.player.z * scale;
    ctx.fillStyle = '#f0d47a';
    ctx.beginPath();
    ctx.arc(px, py, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  private renderOverlay() {
    const snap = this.lastSnap;

    // 1. End-of-Run Paper Sheet Summary
    if (snap?.ended) {
      const mistakes = snap.mistakes;
      const grade = !snap.victory
        ? t('敗', 'F')
        : mistakes.length === 0
        ? t('甲上', 'S')
        : mistakes.length <= 2
        ? t('甲', 'A')
        : t('乙', 'B');

      this.modalLayer.innerHTML = `
        <div class="sheet-backdrop">
          <div class="paper-sheet result-sheet">
            <div class="sheet-top">
              <div>
                <div class="sheet-kicker">${t(`白裳歿天狼・${snap.bossName}`, `Gilded Wolf · ${snap.bossName}`)}</div>
                <h2 class="sheet-title">${snap.victory ? t('演練通關', 'Drill Cleared') : t('團隊覆滅', 'Raid Wiped')}</h2>
              </div>
              <div class="seal-stamp ${snap.victory ? '' : 'fail'}">${grade}</div>
            </div>

            <p class="sheet-lead">${snap.endReason}</p>
            <div class="result-meta-line">
              <span>${t('團隊剩餘血量', 'Raid HP')} <strong>${Math.round(snap.raidHp)}%</strong></span>
              <span>${t('完美應對', 'Perfect')} <strong>${snap.perfectCount}</strong></span>
              <span>${t('失誤', 'Errors')} <strong>${mistakes.length}</strong></span>
              <span>${t('耗時', 'Time')} <strong>${snap.elapsedTime.toFixed(1)}s</strong></span>
            </div>

            ${
              mistakes.length > 0
                ? `<div class="review-list">
                    ${mistakes
                      .map(
                        (m) => `
                        <div class="review-row">
                          <div class="review-title">${m.phase}：${m.reason}</div>
                          <div class="review-tip">${m.tip}</div>
                        </div>`
                      )
                      .join('')}
                   </div>`
                : `<p class="review-perfect">${t(
                    '全場無失誤通關。可嘗試關閉底部口訣提示，以實機視野再次驗證。',
                    'Flawless clear! Try turning off Coach Hints for a blind real-raid run.'
                  )}</p>`
            }

            <div class="sheet-actions">
              <button id="end-retry" class="ink-btn primary">${t('再練一次 (R)', 'Retry (R)')}</button>
              <button id="end-blind" class="ink-btn">${t('關提示再試', 'Retry Blind')}</button>
              <button id="end-menu" class="ink-btn">${t('返回主畫面', 'Main Menu')}</button>
            </div>
          </div>
        </div>
      `;

      this.modalLayer.querySelector('#end-retry')!.addEventListener('click', () => {
        this.cb.onStartMode(snap.mode);
      });
      this.modalLayer.querySelector('#end-blind')!.addEventListener('click', () => {
        this.cb.onToggleCoaching(false);
        this.cb.onStartMode(snap.mode);
      });
      this.modalLayer.querySelector('#end-menu')!.addEventListener('click', () => {
        this.screen = 'title';
        this.lastEndState = false;
        this.cb.onReturnToMenu();
        this.renderOverlay();
      });
      return;
    }

    if (this.screen === 'none') {
      this.modalLayer.innerHTML = '';
      return;
    }

    const coachingOn = snap?.coachingEnabled ?? true;
    const muted = snap?.muted ?? false;
    const inProgress = Boolean(snap && (snap.running || snap.paused) && !snap.ended);
    const isXh = this.activeBoss === 'xiaohan';
    const isEn = getLang() === 'en';
    const bossTitle = isXh ? t('蕭翰', 'Xiao Han') : t('離思賦', 'Gilded Lament');
    const modeList = isXh
      ? isEn
        ? EN_XH_MODES
        : XH_MODE_OPTIONS
      : isEn
      ? EN_LSF_MODES
      : MODE_OPTIONS;
    const guideList = isXh
      ? isEn
        ? EN_XH_GUIDE
        : XH_GUIDE_SECTIONS
      : isEn
      ? EN_LSF_GUIDE
      : GUIDE_SECTIONS;
    const leaderPrepull = isXh
      ? isEn
        ? EN_XH_LEADER_PREPULL
        : XH_LEADER_PREPULL
      : isEn
      ? EN_LSF_LEADER_PREPULL
      : RAID_LEADER_PREPULL;
    const leaderPhases = isXh
      ? isEn
        ? EN_XH_LEADER_PHASES
        : XH_LEADER_PHASES
      : isEn
      ? EN_LSF_LEADER_PHASES
      : RAID_LEADER_PHASES;

    // 2. Frameless PC-Game Title Rail (Minimalist + Collapsible Drill & Settings Dropdowns!)
    if (this.screen === 'title') {
      const fullMode = modeList[0];
      const drills = modeList.slice(1);
      this.modalLayer.innerHTML = `
        <div class="title-top-right">
          <div class="dropdown-wrap" data-dd="title-settings">
            <button type="button" class="dd-trigger global-pill-btn" data-dd-toggle="title-settings">${t('設定', 'Options')} <span class="dd-caret">▾</span></button>
            <div class="dd-menu dd-menu-wide" data-dd-menu="title-settings">
              <button id="t-coach" type="button" class="dd-item">
                <span>${t('口訣提示', 'Coach Hints')} (H)</span>
                <span class="dd-meta ${coachingOn ? 'on' : ''}">${coachingOn ? t('開', 'ON') : t('關', 'OFF')}</span>
              </button>
              <button id="t-radar" type="button" class="dd-item">
                <span>${t('小地圖', 'Minimap')} (M)</span>
                <span class="dd-meta ${this.radarVisible ? 'on' : ''}">${this.radarVisible ? t('開', 'ON') : t('關', 'OFF')}</span>
              </button>
              <button id="t-mute" type="button" class="dd-item">
                <span>${t('音效', 'Sound FX')}</span>
                <span class="dd-meta ${!muted ? 'on' : ''}">${muted ? t('關', 'OFF') : t('開', 'ON')}</span>
              </button>
            </div>
          </div>
          ${renderLangDropdown('title', 'global-dd')}
        </div>

        <div class="title-rail">
          <div class="title-brand">
            <div class="boss-switcher ${isEn ? 'en-switch' : ''}">
              <button class="boss-switch-btn ${!isXh ? 'active' : ''}" data-select-boss="lisifu">${t('老一・離思賦', '1. Gilded Lament')}</button>
              <span class="boss-switch-sep">｜</span>
              <button class="boss-switch-btn ${isXh ? 'active' : ''}" data-select-boss="xiaohan">${t('老二・蕭翰', '2. Xiao Han')}</button>
            </div>
            <div class="title-sub">${t('燕雲十六聲・白裳歿天狼', "Where Winds Meet · Gilded Wolf")}</div>
            <h1 class="title-main ${isEn ? 'en-title' : ''}">${bossTitle}</h1>
            <div class="title-caption">${
              isXh
                ? t('十人本沙場【御／疾】實戰演練', "10-Player Hero's Realm · Guard & Dash Trainer")
                : t('十人本水鏡燭台 3D 實戰演練', "10-Player Hero's Realm · 3D Candlestand Trainer")
            }</div>
          </div>

          <div class="title-menu">
            ${
              inProgress
                ? `<button class="menu-item resume-item" id="title-resume">${t('繼續當前進度', 'Resume Current Run')}</button>`
                : ''
            }
            <button class="menu-item primary-item" data-start-mode="${fullMode.id}">
              <span class="mi-name">${t('開始完整實戰', 'Start Full Simulation')}</span>
              <span class="mi-meta">${isXh ? t('全 6 階段連打', 'All 6 Phases') : t('全 5 階段連打', 'All 5 Phases')}</span>
            </button>

            <button class="menu-item drill-toggle-item ${this.drillsExpanded ? 'expanded' : ''}" id="toggle-drills">
              <span class="mi-name">${t('單項機制演練', 'Single Mechanic Drills')}</span>
              <span class="mi-meta">${drills.length} ${t('項', 'Drills')} ${this.drillsExpanded ? '▴' : '▾'}</span>
            </button>

            ${
              this.drillsExpanded
                ? `<div class="drill-drawer">
                    ${drills
                      .map(
                        (d) => `
                        <button class="menu-item sub-drill-item" data-start-mode="${d.id}">
                          <span class="mi-name">${d.title}</span>
                          <span class="mi-meta">${d.tag}</span>
                        </button>`
                      )
                      .join('')}
                  </div>`
                : ''
            }

            <div class="menu-divider">${t('攻略與指揮', 'Guides & Raid Lead')}</div>
            <button class="menu-item doc-item" id="open-guide">
              <span class="mi-name">${t('機制圖解手冊', 'Mechanics Visual Guide')}</span>
              <span class="mi-meta">${t('附俯視站位圖', 'SVG Schematics')}</span>
            </button>
            <button class="menu-item doc-item" id="open-leader">
              <span class="mi-name">${t('團長分工與口令', 'Raid Leader Playbook')}</span>
              <span class="mi-meta">${t('附一鍵複製公告', '1-Click Macro')}</span>
            </button>
          </div>

          <div class="title-bottom">
            <div class="title-keys">${
              isXh
                ? t(
                    'WASD 移動・空白 跳・Shift 閃避・左鍵 攻・G 點按御／長按疾',
                    'WASD Move · Space Jump · Shift Dodge · LMB Attack · G Guard/Dash'
                  )
                : t(
                    'WASD 移動・空白 跳・Shift 閃避・F 互動・左鍵 攻・右鍵 卸勢',
                    'WASD Move · Space Jump · Shift Dodge · F Interact · LMB Attack · RMB Deflect'
                  )
            }</div>
          </div>
        </div>
      `;

      this.modalLayer.querySelector('#toggle-drills')!.addEventListener('click', () => {
        this.drillsExpanded = !this.drillsExpanded;
        this.renderOverlay();
      });
      this.modalLayer.querySelectorAll<HTMLButtonElement>('[data-select-boss]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const boss = btn.dataset.selectBoss as BossId;
          this.selectBoss(boss);
        });
      });
      this.modalLayer.querySelector('#title-resume')?.addEventListener('click', () => {
        this.screen = 'none';
        this.cb.onSetPaused(false);
        this.renderOverlay();
        this.cb.onResume();
        this.cb.onLockPointer();
      });
      this.modalLayer.querySelectorAll<HTMLButtonElement>('[data-start-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mode = btn.dataset.startMode as GameMode;
          this.screen = 'none';
          this.renderOverlay();
          this.cb.onStartMode(mode);
        });
      });
      this.modalLayer.querySelector('#open-guide')!.addEventListener('click', () => {
        this.screen = 'guide';
        this.renderOverlay();
      });
      this.modalLayer.querySelector('#open-leader')!.addEventListener('click', () => {
        this.screen = 'leader';
        this.renderOverlay();
      });
      this.modalLayer.querySelector('#t-coach')!.addEventListener('click', () => {
        this.cb.onToggleCoaching(!coachingOn);
        this.renderOverlay();
      });
      this.modalLayer.querySelector('#t-radar')!.addEventListener('click', () => this.toggleRadar());
      this.modalLayer.querySelector('#t-mute')!.addEventListener('click', () => {
        this.cb.onToggleMute();
        this.renderOverlay();
      });
      return;
    }

    // 3. Light Paper Tactical Guide Sheet (Big SVG Diagrams First, Zero Nested Boxes!)
    if (this.screen === 'guide') {
      const current = guideList.find((s) => s.id === this.activeGuideTab) ?? guideList[0];
      const tabToDrill: Record<string, GameMode | undefined> = {
        scream: 'drill_scream',
        moon: 'drill_moon',
        star: 'drill_star',
        orb: 'drill_orb',
        poem: 'drill_poem',
        xh_sandstorm: 'xh_drill_sandstorm',
        xh_slash: 'xh_drill_slash',
        xh_boulder: 'xh_drill_boulder',
        xh_share: 'xh_drill_share',
        xh_chain: 'xh_drill_chain',
        xh_arrow: 'xh_drill_arrow',
      };
      const drillMode = tabToDrill[current.id];
      const diagramSvg = isXh ? getXiaoHanDiagramSvg(current.id) : getGuideDiagramSvg(current.id);

      this.modalLayer.innerHTML = `
        <div class="sheet-backdrop">
          <div class="paper-sheet">
            <div class="sheet-header">
              <div class="sheet-nav-left">
                <button class="sheet-back" id="sheet-back-title">${t('← 返回主畫面', '← Main Menu')}</button>
                <span class="sheet-sep">/</span>
                <button class="sheet-mode-tab active" id="switch-to-guide">${bossTitle}・${t('機制圖解', 'Guide')}</button>
                <button class="sheet-mode-tab" id="switch-to-leader">${t('團長分工', 'Raid Lead')}</button>
              </div>
              <div class="sheet-nav-right">
                ${
                  drillMode
                    ? `<button class="ink-btn primary" data-start-mode="${drillMode}">${t('直接演練這招', 'Drill This Now')}</button>`
                    : `<button class="ink-btn primary" data-start-mode="${modeList[0].id}">${t('開始完整實戰', 'Start Full Run')}</button>`
                }
                ${inProgress ? `<button class="ink-btn" id="sheet-resume">${t('返回戰局', 'Resume')}</button>` : ''}
                ${renderLangDropdown('sheet', 'paper-dd')}
              </div>
            </div>

            <div class="sheet-subtabs">
              ${guideList.map(
                (s) =>
                  `<button class="subtab-btn ${s.id === current.id ? 'active' : ''}" data-guide-tab="${s.id}">${s.tabLabel}</button>`
              ).join('')}
            </div>

            <div class="sheet-body">
              <h2 class="article-title">${current.title}</h2>
              <p class="article-tldr">${current.tldr}</p>

              <!-- BIG VISUAL TACTICAL DIAGRAM -->
              <div class="diagram-frame">
                ${diagramSvg}
              </div>

              <div class="article-two-col">
                <div>
                  <h4 class="article-h">${t('場上徵兆', 'Visual Cue')}</h4>
                  <p class="article-p">${current.visualCue}</p>
                </div>
                <div>
                  <h4 class="article-h danger">${t('滅團條件', 'Wipe Condition')}</h4>
                  <p class="article-p">${current.whyItWipes}</p>
                </div>
              </div>

              <h4 class="article-h">${t('處理步驟', 'Execution Steps')}</h4>
              <ol class="article-ol">
                ${current.steps.map((st) => `<li>${st}</li>`).join('')}
              </ol>

              ${
                current.calloutRule
                  ? `<div class="article-two-col rule-divider">
                      <div>
                        <h4 class="article-h good">${t('正確做法', 'Do')}</h4>
                        <ul class="article-ul">${current.calloutRule.good.map((g) => `<li>${g}</li>`).join('')}</ul>
                      </div>
                      <div>
                        <h4 class="article-h danger">${t('常見失誤', 'Avoid')}</h4>
                        <ul class="article-ul">${current.calloutRule.bad.map((b) => `<li>${b}</li>`).join('')}</ul>
                      </div>
                    </div>`
                  : ''
              }

              <div class="article-footnote">
                <strong>${t('團長備忘：', 'Raid Leader Note: ')}</strong>${current.leaderTip}
              </div>
            </div>
          </div>
        </div>
      `;

      this.bindSheetNav(inProgress);
      this.modalLayer.querySelectorAll<HTMLButtonElement>('[data-guide-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.activeGuideTab = btn.dataset.guideTab || (isXh ? 'xh_basics' : 'basics');
          this.renderOverlay();
        });
      });
      return;
    }

    // 4. Light Paper Raid Leader Playbook (10-man diagram + Clean Playbook + Copy Announcement)
    if (this.screen === 'leader') {
      const leaderSvg = isXh ? getXiaoHanDiagramSvg('xh_leader') : getGuideDiagramSvg('leader');
      this.modalLayer.innerHTML = `
        <div class="sheet-backdrop">
          <div class="paper-sheet">
            <div class="sheet-header">
              <div class="sheet-nav-left">
                <button class="sheet-back" id="sheet-back-title">${t('← 返回主畫面', '← Main Menu')}</button>
                <span class="sheet-sep">/</span>
                <button class="sheet-mode-tab" id="switch-to-guide">${t('機制圖解', 'Guide')}</button>
                <button class="sheet-mode-tab active" id="switch-to-leader">${bossTitle}・${t('團長分工', 'Raid Lead')}</button>
              </div>
              <div class="sheet-nav-right">
                <button id="btn-copy-macro" class="ink-btn primary">${t('複製開戰前公告', 'Copy Pre-Pull Macro')}</button>
                ${inProgress ? `<button class="ink-btn" id="sheet-resume">${t('返回戰局', 'Resume')}</button>` : ''}
                ${renderLangDropdown('leader', 'paper-dd')}
              </div>
            </div>

            <div class="sheet-body">
              <h2 class="article-title">${leaderPrepull.title}</h2>
              <p class="article-tldr">${leaderPrepull.markers}</p>

              <div class="diagram-frame">
                ${leaderSvg}
              </div>

              <ul class="article-ul" style="margin-bottom:22px;">
                ${leaderPrepull.partySplit.map((line) => `<li>${line}</li>`).join('')}
              </ul>

              ${leaderPhases.map(
                (p) => `
                <section class="playbook-section">
                  <div class="playbook-head">
                    <h3>${p.phase}</h3>
                    <span class="playbook-tag">${p.tag}</span>
                  </div>
                  <div class="article-two-col">
                    <div>
                      <h4 class="article-h">${t('人員分工', 'Assignments')}</h4>
                      <ul class="article-ul">${p.assignment.map((a) => `<li>${a}</li>`).join('')}</ul>
                    </div>
                    <div>
                      <h4 class="article-h">${t('指揮口令（開麥參考）', 'Voice Callouts')}</h4>
                      ${p.voiceCallouts.map((v) => `<blockquote class="callout-quote">${v}</blockquote>`).join('')}
                    </div>
                  </div>
                  <p class="playbook-rescue"><strong>${t('應急處置：', 'Recovery: ')}</strong>${p.rescueTip}</p>
                </section>`
              ).join('')}
            </div>
          </div>
        </div>
      `;

      this.bindSheetNav(inProgress);
      this.modalLayer.querySelector('#btn-copy-macro')!.addEventListener('click', () => {
        navigator.clipboard
          ?.writeText(leaderPrepull.copyAnnouncement)
          .then(() =>
            this.pushToast({
              text: t(
                '已複製開戰前公告，可直接貼進團隊頻道。',
                'Pre-pull raid macro copied to clipboard!'
              ),
              tone: 'good',
            })
          )
          .catch(() =>
            this.pushToast({
              text: t(
                '瀏覽器限制剪貼簿存取，請手動選取複製。',
                'Clipboard access blocked—please copy manually.'
              ),
              tone: 'warn',
            })
          );
      });
    }
  }

  private bindSheetNav(inProgress: boolean) {
    this.modalLayer.querySelector('#sheet-back-title')?.addEventListener('click', () => {
      this.screen = 'title';
      this.renderOverlay();
    });
    this.modalLayer.querySelector('#switch-to-guide')?.addEventListener('click', () => {
      this.screen = 'guide';
      this.renderOverlay();
    });
    this.modalLayer.querySelector('#switch-to-leader')?.addEventListener('click', () => {
      this.screen = 'leader';
      this.renderOverlay();
    });
    if (inProgress) {
      this.modalLayer.querySelector('#sheet-resume')?.addEventListener('click', () => {
        this.screen = 'none';
        this.cb.onSetPaused(false);
        this.renderOverlay();
        this.cb.onResume();
        this.cb.onLockPointer();
      });
    }
    this.modalLayer.querySelectorAll<HTMLButtonElement>('[data-start-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.startMode as GameMode;
        this.screen = 'none';
        this.renderOverlay();
        this.cb.onStartMode(mode);
      });
    });
  }
}

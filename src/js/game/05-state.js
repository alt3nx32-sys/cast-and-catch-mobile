      function xpForNextLevel(lvl) {
        const l = Math.max(1, Number(lvl) || 1);
        return Math.round(140 * Math.pow(1.42, l - 1) + (l - 1) * 45);
      }

      function defaultState() {
        return {
          lang: 'pl',
          cash: 0,
          totalEarned: 0,
          level: 1,
          xp: 0,
          nick: 'alt3n',
          accountName: 'alt3n',
          skin: { color: '#38bdf8', hat: 'cap', aura: 'none', outfit: 'jacket' },
          rodId: 'field',
          ownedRods: ['field'],
          essence: 0,
          rodEnchants: {},
          ownedBoats: [],
          boat: null,
          ownedTools: [],
          ownedLicenses: [],
          pos: { x: 9.2 * TILE, y: 16.5 * TILE },
          baits: { worm: 5 },
          activeBait: 'worm',
          activeEvent: 'clear',
          grantedTitles: {},
          levels: { cargo: 1, speed: 1 },
          cargo: {},
          bestiary: {},
          questIndex: 0,
          questProgress: 0,
          isleQuest: 0,
          isleQuestProgress: 0,
          npcQuests: {},
          selectedSlot: 0,
          tilt25d: false,
          keepPlayerCenter: true,
          dayTime: 0.35,
          soundOn: true,
          unlockedTitles: ['novice'],
          activeTitle: 'novice'
        };
      }

      function sanitizeGameState(raw) {
        const b = defaultState();
        if (!raw || typeof raw !== 'object') return b;
        const cleanNick = typeof raw.nick === 'string' && raw.nick.trim() ? raw.nick.trim().slice(0, 16) : b.nick;
        const cleanAcc = typeof raw.accountName === 'string' && raw.accountName.trim() ? raw.accountName.trim().slice(0, 16) : cleanNick;
        let lvl = Math.max(1, Math.min(999, Number(raw.level) || 1));
        let xp = Math.max(0, Number(raw.xp) || 0);
        while (xp >= xpForNextLevel(lvl) && lvl < 999) {
          xp -= xpForNextLevel(lvl);
          lvl += 1;
        }
        return {
          ...b,
          ...raw,
          lang: raw.lang === 'en' ? 'en' : 'pl',
          cash: Math.max(0, Number(raw.cash) || 0),
          totalEarned: Math.max(0, Number(raw.totalEarned) || 0),
          level: lvl,
          xp,
          nick: cleanNick,
          accountName: cleanAcc,
          skin: {
            color: SKIN_COLORS.includes(raw.skin?.color) ? raw.skin.color : b.skin.color,
            hat: SKIN_HATS.includes(raw.skin?.hat) ? raw.skin.hat : b.skin.hat,
            aura: SKIN_AURAS.includes(raw.skin?.aura) ? raw.skin.aura : b.skin.aura,
            outfit: SKIN_OUTFITS.includes(raw.skin?.outfit) ? raw.skin.outfit : b.skin.outfit
          },
          rodId: RODS[raw.rodId] ? raw.rodId : 'field',
          ownedRods: Array.isArray(raw.ownedRods) && raw.ownedRods.length ? raw.ownedRods.filter((id) => RODS[id]) : ['field'],
          essence: Math.max(0, Math.min(1e9, Math.floor(Number(raw.essence) || 0))),
          ownedBoats: (() => {
            const ids = Array.isArray(raw.ownedBoats) ? raw.ownedBoats.filter((id) => PLAYER_BOATS[id]) : [];
            return Array.from(new Set(ids));
          })(),
          boat: sanitizeBoatState(raw.boat, Array.isArray(raw.ownedBoats) ? raw.ownedBoats : []),
          rodEnchants: sanitizeRodEnchants(raw.rodEnchants),
          ownedTools: Array.isArray(raw.ownedTools) ? raw.ownedTools.filter((id) => TOOLS[id]) : [],
          ownedLicenses: Array.isArray(raw.ownedLicenses) ? raw.ownedLicenses.filter((id) => LICENSES[id]) : [],
          baits: (() => {
            const b = { worm: 5 };
            if (raw.baits && typeof raw.baits === 'object') {
              for (const [k, v] of Object.entries(raw.baits)) {
                if (BAITS[k] && Number.isFinite(Number(v)) && Number(v) > 0) b[k] = Math.floor(Number(v));
              }
            }
            return b;
          })(),
          pos: {
            x: Number.isFinite(Number(raw.pos?.x)) ? Math.max(TILE, Math.min((COLS - 1) * TILE, Number(raw.pos.x))) : b.pos.x,
            y: Number.isFinite(Number(raw.pos?.y)) ? Math.max(TILE, Math.min((ROWS - 1) * TILE, Number(raw.pos.y))) : b.pos.y
          },
          activeBait: raw.activeBait && BAITS[raw.activeBait] ? raw.activeBait : 'worm',
          activeEvent: raw.activeEvent && WEATHER_EVENTS[raw.activeEvent] ? raw.activeEvent : 'clear',
          grantedTitles: (raw.grantedTitles && typeof raw.grantedTitles === 'object') ? raw.grantedTitles : {},
          levels: {
            cargo: Math.max(1, Number(raw.levels?.cargo) || 1),
            speed: Math.max(1, Number(raw.levels?.speed) || 1)
          },
          cargo: (() => {
            if (!raw.cargo || typeof raw.cargo !== 'object') return {};
            const clean = {};
            for (const [k, v] of Object.entries(raw.cargo)) {
              const num = Number(v);
              if (Number.isFinite(num) && num > 0) clean[k] = Math.floor(num);
            }
            return clean;
          })(),
          bestiary: raw.bestiary && typeof raw.bestiary === 'object' ? raw.bestiary : {},
          questIndex: Math.max(0, Number(raw.questIndex) || 0),
          questProgress: Math.max(0, Number(raw.questProgress) || 0),
          npcQuests: sanitizeNpcQuests(raw.npcQuests),
          isleQuest: Math.max(0, Math.min(2, Math.floor(Number(raw.isleQuest) || 0))),
          isleQuestProgress: Math.max(0, Math.min(ISLE_QUEST.target, Math.floor(Number(raw.isleQuestProgress) || 0))),
          tilt25d: Boolean(raw.tilt25d),
          keepPlayerCenter: raw.keepPlayerCenter !== false,
          dayTime: typeof raw.dayTime === 'number' && Number.isFinite(raw.dayTime) ? ((raw.dayTime % 1) + 1) % 1 : b.dayTime,
          soundOn: raw.soundOn !== false,
          unlockedTitles: Array.isArray(raw.unlockedTitles) && raw.unlockedTitles.length ? raw.unlockedTitles : ['novice'],
          activeTitle: typeof raw.activeTitle === 'string' ? raw.activeTitle : 'novice'
        };
      }

      function loadState() {
        try {
          const lsRaw = localStorage.getItem(SAVE_KEY);
          if (lsRaw) return sanitizeGameState(JSON.parse(lsRaw));
          if (typeof window.name === 'string' && window.name.startsWith('CC_SAVE:')) {
            return sanitizeGameState(JSON.parse(window.name.slice(8)));
          }
          return defaultState();
        } catch {
          return defaultState();
        }
      }

      function loadAccounts() {
        try {
          const parsed = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '{}');
          return parsed && typeof parsed === 'object' ? parsed : {};
        } catch {
          return {};
        }
      }

      function saveAccounts(accObj) {
        try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accObj)); } catch {}
      }

      function getSavedWsUrl() {
        try { return localStorage.getItem(WS_URL_KEY) || ''; } catch { return ''; }
      }

      function setSavedWsUrl(url) {
        try {
          if (url) localStorage.setItem(WS_URL_KEY, url);
          else localStorage.removeItem(WS_URL_KEY);
        } catch {}
      }

      let state = loadState();

      function syncCurrentAccountStorage() {
        if (!state.accountName) return;
        const allAcc = loadAccounts();
        const prevPin = allAcc[state.accountName]?.pin || '';
        allAcc[state.accountName] = {
          pin: prevPin,
          data: sanitizeGameState(state),
          updatedAt: Date.now()
        };
        saveAccounts(allAcc);
      }

      let sendAccountSyncFn = () => {};

      function saveState() {
        state.pos = {
          x: Math.round(player.x * 10) / 10,
          y: Math.round(player.y * 10) / 10
        };
        const clean = sanitizeGameState(state);
        state = clean;
        try {
          localStorage.setItem(SAVE_KEY, JSON.stringify(clean));
          window.name = 'CC_SAVE:' + JSON.stringify(clean);
        } catch {}
        syncCurrentAccountStorage();
        sendAccountSyncFn();
      }


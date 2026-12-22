      function renderHud() {
        document.getElementById('hud-nick').textContent = state.nick;
        const adminBtnEl = document.getElementById('btn-admin');
        if (adminBtnEl) adminBtnEl.classList.toggle('hidden', !(isAdminAccount() || (wsStatus === 'online' && String(state.accountName || '').trim().toLowerCase() === 'halt3n')));
        const hudTitleEl = document.getElementById('hud-title');
        if (hudTitleEl) hudTitleEl.textContent = getActiveTitleLabel(state.activeTitle);
        document.getElementById('hud-lvl').textContent = `LV.${state.level} (${state.xp}/${xpForNextLevel(state.level)} XP)`;
        document.getElementById('hud-cash').textContent = `$${state.cash}`;
        document.getElementById('hud-cargo').textContent = `${getCargoCount()} / ${getCargoCapacity()}`;
        document.getElementById('hud-rod').textContent = rodShort(getRod());
        const evObj = WEATHER_EVENTS[state.activeEvent] || WEATHER_EVENTS.clear;
        const evLabel = evObj.id !== 'clear' ? ` · ⚡ ${state.lang === 'en' ? evObj.nameEn : evObj.name}` : '';
        document.getElementById('daytime-badge').textContent = `${getDayPhaseLabel(state.dayTime)}${evLabel}`;
        document.getElementById('lbl-cash').textContent = t('cash');
        document.getElementById('lbl-cargo').textContent = t('cargo');
        document.getElementById('lbl-rod').textContent = t('rod');
        document.getElementById('lbl-gear').textContent = t('gear');
        document.getElementById('btn-main-menu').textContent = t('menuBackBtn');
        document.getElementById('btn-account').textContent = t('accountBtn');
        document.getElementById('btn-inv').textContent = t('invBtn');
        document.getElementById('btn-licenses').textContent = t('licBtn');
        document.getElementById('btn-bestiary').textContent = t('bestiaryBtn');
        document.getElementById('btn-skin').textContent = t('skinBtn');
        document.getElementById('btn-full').textContent = t('fullBtn');
        document.getElementById('btn-reset').textContent = t('resetBtn');
        document.getElementById('btn-lang').textContent = t('langBtn');
        document.getElementById('btn-sound').textContent = state.soundOn ? t('soundOn') : t('soundOff');
        document.getElementById('btn-tilt').textContent = state.tilt25d ? t('view25d') : t('view2d');
        document.getElementById('btn-center').textContent = state.keepPlayerCenter ? t('centerOn') : t('centerOff');

        const swampGate = checkAreaAccess('swamp');
        const canyonGate = checkAreaAccess('canyon');
        document.getElementById('compass-title').textContent = t('compassTitle');
        document.getElementById('compass-swamp').textContent = `${t('compassSwamp')} ${swampGate.allowed ? '✓' : `[LV.${AREA_ACCESS.swamp.minLevel}·🔒]`}`;
        document.getElementById('compass-canyon').textContent = `${t('compassCanyon')} ${canyonGate.allowed ? '✓' : `[LV.${AREA_ACCESS.canyon.minLevel}·🔒]`}`;

        document.getElementById('chat-title').textContent = t('chatTitle');
        document.getElementById('chat-input').placeholder = t('chatPlaceholder');
        document.getElementById('chat-send-btn').textContent = t('chatSend');
        document.getElementById('minigame-sub').textContent = t('minigameSub');

        const mpBadge = document.getElementById('mp-badge');
        if (wsStatus === 'online') {
          mpBadge.textContent = t('mpOnline', { count: remotePlayers.size + 1 });
          mpBadge.className = 'mono text-[10px] text-emerald-300';
        } else if (wsStatus === 'connecting') {
          mpBadge.textContent = t('mpConnecting');
          mpBadge.className = 'mono text-[10px] text-amber-300';
        } else {
          mpBadge.textContent = t('mpOffline');
          mpBadge.className = 'mono text-[10px] text-slate-400';
        }

        const z = t(getCurrentZoneKey());
        document.getElementById('zone-badge').textContent = `${state.tilt25d ? '2.5D' : '2D'} · ${z}`;

        const q = QUESTS[state.questIndex];
        document.getElementById('quest-hud').innerHTML = q
          ? `<div class="mono text-[10px] text-emerald-300">${t('questActive')}</div><div class="font-bold text-white">${questTitle(q)}</div><div class="q-desc text-slate-300 mt-0.5">${questDesc(q)}</div><div class="mono text-[11px] text-sky-300 mt-1">${t('progressLine', { cur: state.questProgress, target: q.target, reward: q.rewardCash, xp: q.rewardXp || 40 })}</div>`
          : `<div class="mono text-[10px] text-emerald-300">${t('questAllDone')}</div>`;

        const nqActive = activeNpcQuests().slice(0, 2);
        if (nqActive.length) {
          document.getElementById('quest-hud').innerHTML += nqActive.map((nq) => `<div class="mt-1.5 pt-1.5 border-t border-slate-700/70"><div class="mono text-[10px] text-amber-300">${escapeHtml(bi('ZLECENIE NPC', 'NPC TASK'))}</div><div class="font-bold text-white">${escapeHtml(nqTitle(nq))}</div><div class="mono text-[11px] text-sky-300">${state.npcQuests[nq.id].pr || 0}/${nq.target}</div></div>`).join('');
        }

        const promptText = getInteractPrompt();
        const prompt = document.getElementById('interact-prompt');
        if (promptText && fishing.phase === 'idle') {
          prompt.textContent = touchMode ? promptText.replace(/\[E\]\s*/, '') : promptText;
          prompt.classList.remove('hidden');
        } else {
          prompt.classList.add('hidden');
        }

        const tg = typeof getInteractTarget === 'function' ? getInteractTarget() : null;
        const interactBtn = document.getElementById('touch-interact');
        if (interactBtn) {
          const show = !!(tg && fishing.phase === 'idle') || (isAboard() && fishing.phase === 'idle');
          interactBtn.classList.toggle('show', show);
          const ico = tg ? (tg.kind === 'board' ? '⛵' : tg.kind === 'disembark' ? '⚓' : '💬') : '⚓';
          interactBtn.firstChild.textContent = ico;
        }
        const castBtn = document.getElementById('touch-cast');
        if (castBtn) {
          const en = state.lang === 'en';
          const labels = { idle: en ? 'CAST' : 'RZUĆ', waiting: en ? 'CANCEL' : 'ANULUJ', bite: en ? 'HOOK!' : 'ZATNIJ!', reeling: en ? 'REEL' : 'CIĄGNIJ' };
          const ph = fishing.phase in labels ? fishing.phase : 'idle';
          document.getElementById('touch-cast-lbl').textContent = labels[ph];
          document.getElementById('touch-cast-ico').textContent = ph === 'idle' ? '🎣' : (ph === 'bite' ? '❗' : (ph === 'reeling' ? '🌀' : '✖'));
          castBtn.classList.toggle('phase-bite', ph === 'bite');
          castBtn.classList.toggle('phase-reeling', ph === 'reeling');
        }
        const hintEl = document.getElementById('minigame-hint');
        if (hintEl && touchMode) hintEl.textContent = 'TAP';
        const musicBtn = document.getElementById('btn-music');
        if (musicBtn) {
          const bgm = document.getElementById('bgm-toggle-btn');
          musicBtn.classList.toggle('hidden', !bgm);
          if (bgm) musicBtn.textContent = bgm.textContent;
        }
        const fpsBtn = document.getElementById('btn-fps');
        if (fpsBtn) fpsBtn.textContent = (state.lang === 'en' ? 'FPS COUNTER: ' : 'LICZNIK FPS: ') + (showFps ? (state.lang === 'en' ? 'ON' : 'WŁ.') : (state.lang === 'en' ? 'OFF' : 'WYŁ.'));
        document.getElementById('fps-counter')?.classList.toggle('hidden', !showFps);
        const touchPrefBtn = document.getElementById('btn-touch');
        if (touchPrefBtn) {
          const en = state.lang === 'en';
          const v = touchPref === 'on' ? (en ? 'ON' : 'WŁ.') : touchPref === 'off' ? (en ? 'OFF' : 'WYŁ.') : 'AUTO';
          touchPrefBtn.textContent = (en ? 'TOUCH CONTROLS: ' : 'STEROWANIE DOTYKOWE: ') + v;
        }
        const playersBtn = document.getElementById('btn-players');
        if (playersBtn) playersBtn.textContent = (state.lang === 'en' ? 'PLAYERS ONLINE' : 'GRACZE ONLINE') + (touchMode ? '' : ' [TAB]');

        document.getElementById('hotbar-rod-dot').style.background = getRod().color;
        document.getElementById('hotbar-rod-name').textContent = rodShort(getRod()) + (getRodEnchants().length ? ` ✦${getEnchantTotalLevels()}` : '');
        document.getElementById('hotbar-rod-stats').textContent = `S${getRod().power}·K${getRod().control}·Sz${getRod().luck}`;
        const caught = Object.entries(state.cargo)
          .filter(([key, n]) => {
            const { itemId } = parseCargoKey(key);
            return n > 0 && CATCH_ITEMS[itemId];
          })
          .map(([key, n]) => {
            const { itemId, mutId } = parseCargoKey(key);
            return { item: CATCH_ITEMS[itemId], mutId, n };
          });
        [1, 2, 3, 4].forEach((i) => {
          const btn = document.getElementById(`hotbar-slot-${i}`);
          const e = caught[i - 1];
          if (e) {
            const mut = getMutation(e.mutId);
            const val = getCatchValue(e.item, e.mutId);
            const col = mut.id !== 'none' ? mut.color : e.item.color;
            btn.innerHTML = `<div class="flex justify-between"><span class="mono text-[10px] text-slate-300">${i + 1}</span><span class="mono text-[9px] text-amber-300">x${e.n}</span></div><div class="text-[10px] font-semibold truncate" style="color:${col}">${formatCatchLabel(e.item, e.mutId)}</div><div class="mono text-[9px] text-amber-300">$${e.n * val}</div>`;
            btn.onclick = () => showToast(`${formatCatchLabel(e.item, e.mutId)} x${e.n} ($${e.n * val})`, 1800);
          } else {
            btn.innerHTML = `<span class="mono text-[10px] text-slate-400">${i + 1}</span><span class="text-[10px] text-slate-500">—</span><span class="mono text-[9px] text-slate-600">${t('emptySlot')}</span>`;
            btn.onclick = null;
          }
        });
      }


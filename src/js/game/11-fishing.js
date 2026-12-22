      // Poboczne zlecenie Kapitana Salwy (odblokowuje Wyspę Zgasłej Latarni). Niezależne od głównego łańcucha zleceń.
      function addIsleQuestProgress(zone) {
        if ((Number(state.isleQuest) || 0) !== 1) return;
        if (zone !== 'sea' && zone !== 'deep') return;
        state.isleQuestProgress = Math.min(ISLE_QUEST.target, (Number(state.isleQuestProgress) || 0) + 1);
        if (state.isleQuestProgress >= ISLE_QUEST.target) {
          state.isleQuest = 2;
          state.cash += ISLE_QUEST.rewardCash;
          state.totalEarned += ISLE_QUEST.rewardCash;
          showToast(t('isleQuestDoneToast', { reward: ISLE_QUEST.rewardCash, xp: ISLE_QUEST.rewardXp }), 3600);
          playTone(660, 0.16, 'triangle', 0.08);
          grantXp(ISLE_QUEST.rewardXp, false);
        }
        saveState();
      }

      function isleQuestBlockHtml() {
        const q = ISLE_QUEST;
        const title = state.lang === 'en' ? q.titleEn : q.title;
        const desc = state.lang === 'en' ? q.descEn : q.desc;
        const st = Number(state.isleQuest) || 0;
        let body;
        if (st === 0) {
          body = `<button id="isle-quest-accept" type="button" class="btn-pill w-full mt-2 px-3 py-2 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 mono text-[11px] font-semibold">${escapeHtml(t('isleQuestAccept'))}</button>`;
        } else if (st === 1) {
          body = `<div class="mono text-sky-300 mt-1">${escapeHtml(t('progressLine', { cur: state.isleQuestProgress, target: q.target, reward: q.rewardCash, xp: q.rewardXp }))}</div>`;
        } else {
          body = `<div class="mono text-emerald-300 mt-1">${escapeHtml(t('isleQuestDoneLine'))}</div>`;
        }
        return `<div class="rounded-xl bg-slate-800/75 border border-slate-700/75 p-3.5 mt-3"><div class="mono text-[10px] text-amber-300">${escapeHtml(t('isleQuestTag'))}</div><div class="font-bold text-white">${escapeHtml(title)}</div><div class="text-slate-300 mt-0.5">${escapeHtml(desc)}</div>${body}</div>`;
      }

      function addQuestProgress(type, amount) {
        const q = QUESTS[state.questIndex];
        if (!q || q.type !== type) return;
        state.questProgress = Math.min(q.target, state.questProgress + amount);
        if (state.questProgress >= q.target) {
          state.cash += q.rewardCash;
          state.totalEarned += q.rewardCash;
          const xpGain = q.rewardXp || 40;
          showToast(t('questDoneToast', { title: questTitle(q), reward: q.rewardCash, xp: xpGain }), 3200);
          playTone(660, 0.16, 'triangle', 0.08);
          state.questIndex += 1;
          state.questProgress = 0;
          grantXp(xpGain, false);
        }
        saveState();
      }

      function rollCatchItem(zone) {
        const rod = getRod();
        const open = zone === 'sea' || zone === 'deep';
        const pool = open
          ? Object.values(CATCH_ITEMS).filter((it) => it.zone === 'sea' || it.zone === 'both' || (zone === 'deep' && it.zone === 'deep'))
          : Object.values(CATCH_ITEMS).filter((it) => it.zone === zone || (it.zone === 'both' && zone === 'lake'));
        const filtered = open ? pool : pool.filter((it) => it.value <= rod.maxFishValue);
        const finalPool = filtered.length ? filtered : pool;
        const activeBait = getActiveBait();
        const lureBonus = (hasTool('herb_lure') ? 0.15 : 0) + (activeBait ? activeBait.rarityBoost : 0) + getEnchantLevel('fortune') * 0.08;
        const levelLuckBonus = Math.min(0.25, (state.level - 1) * 0.015);
        const seaRarityBoost = open ? 0.45 + getBoatSeaRarity() : 0;
        const weighted = finalPool.map((item) => {
          let w = item.weight;
          if (open && item.id === 'boot') w *= zone === 'deep' ? 0.1 : 0.25;
          if (zone === 'deep' && item.zone === 'sea') w *= 0.35;
          if (item.value >= 50) w *= 1 + rod.rarityBonus + lureBonus + levelLuckBonus + seaRarityBoost;
          return { item, w };
        });
        const totalW = weighted.reduce((s, x) => s + x.w, 0);
        let r = Math.random() * totalW;
        for (const entry of weighted) {
          r -= entry.w;
          if (r <= 0) return entry.item;
        }
        return weighted[0].item;
      }

      function startCastAt(tx, ty) {
        if (fishing.phase !== 'idle') return;
        if (performance.now() < antiCheatBlockedUntil) {
          showToast(t('antiCheatCooldown'), 1400);
          return;
        }
        if (getCargoCount() >= getCargoCapacity()) {
          showToast(t('noSpace'));
          return;
        }
        const rod = getRod();
        const ang = Math.atan2(ty - player.y, tx - player.x);
        const dist = Math.min(rod.castRange, Math.max(34, Math.hypot(tx - player.x, ty - player.y)));
        const bx = player.x + Math.cos(ang) * dist;
        const by = player.y + Math.sin(ang) * dist;
        if (isCastPathBlocked(player.x, player.y, bx, by)) {
          showToast(t('castBlocked'));
          return;
        }
        const water = getWaterAt(bx, by);
        if (!water) {
          showToast(t('aimWater'));
          return;
        }
        if (water === 'sea' || water === 'swamp' || water === 'canyon') {
          const acc = checkAreaAccess(water);
          if (!acc.allowed) {
            notifyAreaLocked(water, bx, by);
            return;
          }
        }
        player.facingAngle = ang;
        fishing.phase = 'waiting';
        fishing.bobberX = bx;
        fishing.bobberY = by;
        fishing.zone = (water === 'sea' && isDeepWater(bx, by)) ? 'deep' : water;
        maybeDeepTip();
        const baitObj = getActiveBait();
        const evWait = (WEATHER_EVENTS[state.activeEvent] || WEATHER_EVENTS.clear).waitMult || 1;
        fishing.waitTimer = (1.1 + Math.random() * 1.9) * (hasTool('swamp_lantern') ? 0.8 : 1) * (baitObj ? baitObj.waitMult : 1) * evWait * (1 - getEnchantLevel('swiftbite') * 0.08);
        fishing.reelProgress = 0;
        fishing.pendingCatch = null;
        fishing.castAnim = 1;
        spawnParticles(bx, by, '#7dd3fc', 10, 32);
        playTone(420, 0.09, 'sine', 0.05);
        sendPlayerStateNow();
      }

      function cancelFishing(msg) {
        fishing.phase = 'idle';
        fishing.pendingCatch = null;
        fishing.reelProgress = 0;
        fishing.castAnim = 0;
        minigameEl.classList.add('hidden');
        if (msg) showToast(msg);
        sendPlayerStateNow();
      }

      function completeCatch() {
        const item = fishing.pendingCatch;
        fishing.phase = 'idle';
        fishing.pendingCatch = null;
        fishing.castAnim = 0;
        minigameEl.classList.add('hidden');
        if (!item) return;
        const mut = rollMutation();
        const cKey = cargoKey(item.id, mut.id);
        const catchVal = getCatchValue(item, mut.id);
        const displayName = formatCatchLabel(item, mut.id);
        const fxColor = mut.id !== 'none' ? mut.color : item.color;
        state.cargo[cKey] = (state.cargo[cKey] || 0) + 1;
        const usedBait = getActiveBait();
        if (usedBait) {
          state.baits[usedBait.id] = Math.max(0, (state.baits[usedBait.id] || 0) - 1);
          if (state.baits[usedBait.id] === 0) state.activeBait = null;
        }
        const isNew = !state.bestiary[item.id];
        state.bestiary[item.id] = (state.bestiary[item.id] || 0) + 1;
        const rodXpMult = 1 + (getRod().xpBonus || 0); const xpGain = Math.max(9, Math.round((10 + catchVal * 0.16) * rodXpMult * (1 + getEnchantLevel('scholar') * 0.10)));
        addQuestProgress('catch_any', 1);
        addQuestProgress(`catch_${fishing.zone === 'deep' ? 'sea' : fishing.zone}`, 1);
        addIsleQuestProgress(fishing.zone);
        addNpcQuestProgress({ zone: fishing.zone, item, mutId: mut.id });
        grantXp(xpGain, false);
        saveState();
        playTone(mut.id !== 'none' ? 820 : 580, 0.14, 'triangle', 0.08);
        spawnParticles(player.x, player.y - 8, fxColor, mut.id !== 'none' ? 22 : 16, 56);
        floatingTexts.push({ x: player.x, y: player.y - 22, text: `+1 ${displayName} ($${catchVal}) · +${xpGain} XP`, color: fxColor, life: 1.5, maxLife: 1.5 });
        showToast(isNew ? t('newBestiary', { name: displayName }) : t('caught', { name: displayName, value: catchVal, xp: xpGain }));
        sendPlayerStateNow();
      }

      function registerAndCheckClickSpeed() {
        const now = performance.now();
        if (now < antiCheatBlockedUntil) {
          showToast(t('antiCheatCooldown'), 1400);
          return false;
        }
        while (clickTimestamps.length && now - clickTimestamps[0] > CPS_WINDOW_MS) {
          clickTimestamps.shift();
        }
        clickTimestamps.push(now);

        if (clickTimestamps.length > MAX_CPS_LIMIT) {
          clickTimestamps.length = 0;
          antiCheatBlockedUntil = now + ANTICHEAT_PENALTY_MS;
          playTone(130, 0.22, 'sawtooth', 0.08);
          if (fishing.phase !== 'idle') {
            spawnParticles(fishing.bobberX, fishing.bobberY, '#f87171', 16, 52);
            cancelFishing(t('antiCheatSpit'));
          } else {
            showToast(t('antiCheatSpit'), 2200);
          }
          return false;
        }
        return true;
      }

      function handleFishingAction() {
        if (fishing.phase === 'waiting') {
          cancelFishing();
          return;
        }
        if (!registerAndCheckClickSpeed()) {
          return;
        }
        const hit = fishing.markerPos >= fishing.sweetLeft && fishing.markerPos <= fishing.sweetLeft + fishing.sweetWidth;
        if (fishing.phase === 'bite') {
          if (!hit) {
            playTone(170, 0.15, 'sawtooth', 0.06);
            cancelFishing(t('escaped'));
            return;
          }
          fishing.phase = 'reeling';
          fishing.reelProgress = 0.34;
          fishing.markerPos = 0.5;
          spawnParticles(fishing.bobberX, fishing.bobberY, '#fde047', 12, 42);
          playTone(520, 0.1, 'square', 0.05);
          return;
        }
        if (fishing.phase === 'reeling') {
          const gain = (0.3 + getRod().power * 0.02 + (hasTool('quartz_gloves') ? 0.08 : 0)) * (1 + getEnchantLevel('grip') * 0.09);
          if (hit) {
            fishing.reelProgress = Math.min(1, fishing.reelProgress + gain);
            spawnParticles(fishing.bobberX, fishing.bobberY, '#34d399', 8, 36);
            playTone(640, 0.08, 'triangle', 0.05);
            if (fishing.reelProgress >= 1) completeCatch();
          } else {
            fishing.reelProgress = Math.max(0, fishing.reelProgress - 0.18);
            playTone(210, 0.1, 'sawtooth', 0.05);
          }
        }
      }


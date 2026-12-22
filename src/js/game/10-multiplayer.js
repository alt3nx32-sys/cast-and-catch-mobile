      function appendChatMessage(nick, text) {
        const cleanNick = String(nick || 'Gracz').slice(0, 16);
        const cleanText = String(text || '').trim().slice(0, 140);
        if (!cleanText) return;
        chatMessages.push({ nick: cleanNick, text: cleanText });
        if (chatMessages.length > 40) chatMessages.shift();
        renderChat();
      }

      function renderChat() {
        if (!chatMessagesEl) return;
        chatMessagesEl.innerHTML = chatMessages.map((m) => {
          const safeNick = escapeHtml(m.nick);
          const safeText = escapeHtml(m.text);
          return `<div class="leading-snug break-words"><span class="mono font-bold text-sky-300">${safeNick}:</span> <span class="text-slate-200">${safeText}</span></div>`;
        }).join('');
        chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
      }

      function sendNetPayload(payload) {
        if (!wsSocket || wsSocket.readyState !== 1) return;
        try { wsSocket.send(JSON.stringify(payload)); } catch {}
      }

      function sendPlayerStateNow() {
        if (!wsSocket || wsSocket.readyState !== 1) return;
        sendNetPayload({
          type: 'state',
          x: Math.round(player.x * 10) / 10,
          y: Math.round(player.y * 10) / 10,
          facingAngle: Math.round(player.facingAngle * 1000) / 1000,
          rodAngle: Math.round(getCurrentRodAngle() * 1000) / 1000,
          activeTitle: state.activeTitle || 'novice',
          nick: state.nick,
          accountName: state.accountName,
          skin: state.skin,
          rodId: state.rodId,
          boat: isAboard() ? { id: state.boat.id, heading: Math.round(state.boat.heading * 100) / 100 } : null,
          level: state.level,
          zone: t(getCurrentZoneKey()),
          totalEarned: state.totalEarned,
          fishing: fishing.phase !== 'idle'
            ? {
                phase: fishing.phase,
                bobberX: Math.round(fishing.bobberX * 10) / 10,
                bobberY: Math.round(fishing.bobberY * 10) / 10,
                zone: fishing.zone
              }
            : null
        });
      }

      sendAccountSyncFn = () => {
        if (!wsSocket || wsSocket.readyState !== 1 || !state.accountName) return;
        sendNetPayload({
          type: 'account_sync',
          accountName: state.accountName,
          profile: sanitizeGameState(state)
        });
      };

      function disconnectMultiplayer(silent = false) {
        if (wsSocket) {
          try {
            wsSocket.onclose = null;
            wsSocket.close();
          } catch {}
          wsSocket = null;
        }
        remotePlayers.clear();
        wsStatus = 'offline';
        adminAuthed = false;
        renderHud();
        if (!silent) showToast(t('wsDisconnected'));
      }

      function connectMultiplayer(rawUrl) {
        const url = String(rawUrl || '').trim();
        if (!url) {
          disconnectMultiplayer();
          return;
        }
        if (window.location.protocol === 'https:' && url.startsWith('ws://')) {
          showToast('HTTPS page requires wss:// URL (e.g. tunnel).', 3200);
        }
        disconnectMultiplayer(true);
        wsStatus = 'connecting';
        renderHud();

        let socket = null;
        try {
          socket = new WebSocket(url);
        } catch {
          wsStatus = 'offline';
          renderHud();
          showToast(t('wsError'));
          return;
        }

        wsSocket = socket;

        socket.onopen = () => {
          if (wsSocket !== socket) return;
          wsStatus = 'online';
          renderHud();
          showToast(t('wsConnected'));
          if (state.accountName) {
            const allAcc = loadAccounts();
            sendNetPayload({
              type: 'account_auth',
              accountName: state.accountName,
              pin: allAcc[state.accountName]?.pin || '',
              profile: sanitizeGameState(state)
            });
          }
          sendPlayerStateNow();
        };

        socket.onmessage = (ev) => {
          if (wsSocket !== socket) return;
          let msg = null;
          try { msg = JSON.parse(String(ev.data)); } catch { return; }
          if (!msg || typeof msg !== 'object') return;

          if (msg.type === 'world_time' && typeof msg.dayTime === 'number') {
            sharedWorldTime = true;
            state.dayTime = ((msg.dayTime % 1) + 1) % 1;
          } else if (msg.type === 'world_event' && typeof msg.eventId === 'string') {
            const evId = WEATHER_EVENTS[msg.eventId] ? msg.eventId : 'clear';
            state.activeEvent = evId;
            const evObj = WEATHER_EVENTS[evId];
            if (evId !== 'clear') {
              showToast(`⚡ EVENT: ${state.lang === 'en' ? evObj.nameEn : evObj.name} (${evObj.mult}x)`, 3600);
              playTone(920, 0.18, 'triangle', 0.08);
            } else {
              showToast('Event pogodowy dobiegł końca.', 2200);
            }
            renderHud();
          } else if (msg.type === 'players_list' && Array.isArray(msg.players)) {
            if (typeof msg.dayTime === 'number') {
              sharedWorldTime = true;
              state.dayTime = ((msg.dayTime % 1) + 1) % 1;
            }
            if (msg.selfId) selfNetId = String(msg.selfId);
            remotePlayers.clear();
            for (const p of msg.players) {
              if (!p || !p.id) continue;
              if (selfNetId && String(p.id) === selfNetId) continue;
              remotePlayers.set(String(p.id), p);
            }
            renderScoreboard();
            renderHud();
          } else if (msg.type === 'admin_gift') {
            const cashAdd = Math.max(0, Number(msg.cash) || 0);
            const lvlAdd = Math.max(0, Number(msg.levels) || 0);
            const rodId = typeof msg.rodId === 'string' && RODS[msg.rodId] ? msg.rodId : null;
            if (cashAdd > 0) {
              state.cash = (Number(state.cash) || 0) + cashAdd;
              state.totalEarned = (Number(state.totalEarned) || 0) + cashAdd;
            }
            if (lvlAdd > 0) {
              state.level = Math.min(999, (Number(state.level) || 1) + lvlAdd);
            }
            if (rodId) {
              state.ownedRods = Array.from(new Set([...(state.ownedRods || ['field']), rodId]));
              state.rodId = rodId;
            }
            saveState();
            renderHud();
            sendPlayerStateNow();
            const parts = [];
            if (cashAdd > 0) parts.push(`+$${cashAdd}`);
            if (lvlAdd > 0) parts.push(`+${lvlAdd} LV`);
            if (rodId) parts.push(`wędka: ${rodName(RODS[rodId])}`);
            showToast(`Admin gift od ${msg.from || 'Halt3n'}: ${parts.join(', ') || 'pakiet'}`, 3500);
          } else if (msg.type === 'title_updated') {
            if (Array.isArray(msg.unlockedTitles)) state.unlockedTitles = msg.unlockedTitles;
            if (msg.activeTitle) state.activeTitle = msg.activeTitle;
            saveState();
            renderHud();
            showToast(`Tytuł: ${getActiveTitleLabel(state.activeTitle)}`);
          } else if (msg.type === 'account_error') {
            const accErrors = {
              invalid_pin: 'Nieprawidłowy PIN!',
              pin_required: 'Ustaw PIN (min. 4 znaki), aby zalogować konto na serwerze.',
              rate_limited: 'Zbyt wiele prób. Spróbuj ponownie za kilka minut.',
              invalid_name: 'Nieprawidłowa nazwa konta.'
            };
            showToast(accErrors[msg.reason] || 'Błąd konta.', 3200);
          } else if (msg.type === 'admin_ok') {
            adminAuthed = true;
            renderHud();
            showToast('Zalogowano jako admin.', 2000);
            openAdminModal();
          } else if (msg.type === 'admin_denied') {
            adminAuthed = false;
            const why = { disabled: 'Panel admina jest wyłączony na serwerze (brak ADMIN_TOKEN).', rate_limited: 'Zbyt wiele prób. Odczekaj chwilę.' };
            showToast(why[msg.reason] || 'Nieprawidłowy token admina.', 3000);
          } else if (msg.type === 'welcome' && Array.isArray(msg.players)) {
            if (msg.selfId) selfNetId = String(msg.selfId);
            if (Array.isArray(msg.titles) && msg.titles.length) SERVER_TITLES = msg.titles;
            if (typeof msg.dayTime === 'number') {
              sharedWorldTime = true;
              state.dayTime = ((msg.dayTime % 1) + 1) % 1;
            }
            remotePlayers.clear();
            for (const p of msg.players) {
              if (p && p.id && String(p.id) !== selfNetId) {
                remotePlayers.set(String(p.id), p);
              }
            }
            renderScoreboard();
            renderHud();
          } else if (msg.type === 'player_join' && msg.player && msg.player.id) {
            if (selfNetId && String(msg.player.id) === selfNetId) return;
            remotePlayers.set(String(msg.player.id), msg.player);
            renderHud();
          } else if (msg.type === 'player_update' && msg.player && msg.player.id) {
            if (selfNetId && String(msg.player.id) === selfNetId) return;
            remotePlayers.set(String(msg.player.id), msg.player);
          } else if (msg.type === 'player_leave' && msg.id) {
            remotePlayers.delete(msg.id);
            renderHud();
          } else if (msg.type === 'chat') {
            appendChatMessage(msg.nick, msg.text);
          } else if (msg.type === 'account_loaded' && msg.profile && typeof msg.profile === 'object') {
            if (Array.isArray(msg.titles) && msg.titles.length) SERVER_TITLES = msg.titles;
            if (typeof msg.dayTime === 'number') { sharedWorldTime = true; }
            const prevUnlocked = Array.isArray(state.unlockedTitles) ? state.unlockedTitles : ['novice'];
            // Serwer jest źródłem prawdy o postępie (już przyciął nierealne skoki).
            const baseProf = { ...state, ...msg.profile, lang: state.lang };
            const mergedProfile = {
              ...baseProf,
              unlockedTitles: Array.from(new Set([...prevUnlocked, ...(Array.isArray(msg.profile.unlockedTitles) ? msg.profile.unlockedTitles : [])])),
              activeTitle: msg.profile.activeTitle || state.activeTitle || 'novice',
              dayTime: typeof msg.dayTime === 'number' ? msg.dayTime : state.dayTime
            };
            state = sanitizeGameState(mergedProfile);
            try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
            syncCurrentAccountStorage();
            renderHud();
          }
        };

        socket.onerror = () => {
          if (wsSocket !== socket) return;
          showToast(t('wsError'));
        };

        socket.onclose = () => {
          if (wsSocket !== socket) return;
          wsSocket = null;
          remotePlayers.clear();
          wsStatus = 'offline';
          adminAuthed = false;
          renderHud();
        };
      }


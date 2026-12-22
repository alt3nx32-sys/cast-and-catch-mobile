      function applyAccountFromMenu(accName, accPin) {
        const cleanName = String(accName || '').trim().slice(0, 16);
        const cleanPin = String(accPin || '').trim().slice(0, 8);
        if (!cleanName) return;
        const allAcc = loadAccounts();
        if (allAcc[cleanName]) {
          state = sanitizeGameState({ ...allAcc[cleanName].data, accountName: cleanName, nick: cleanName, lang: state.lang });
          try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
        } else {
          state.accountName = cleanName;
          state.nick = cleanName;
          allAcc[cleanName] = { pin: cleanPin, data: sanitizeGameState(state), updatedAt: Date.now() };
          saveAccounts(allAcc);
          try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
        }
        if (wsStatus === 'online') {
          sendNetPayload({ type: 'account_auth', accountName: cleanName, pin: cleanPin, profile: sanitizeGameState(state) });
          sendPlayerStateNow();
        }
      }

      function renderMainMenu() {
        if (!mainMenuEl) return;
        document.getElementById('mm-badge').textContent = t('menuBadge');
        document.getElementById('mm-subtitle').textContent = t('menuSubtitle');
        document.getElementById('mm-lang-btn').textContent = t('langBtn');
        document.getElementById('mm-server-title').textContent = t('menuServerSection');
        document.getElementById('mm-preset-local').textContent = t('presetLocal');
        document.getElementById('mm-preset-offline').textContent = t('presetOffline');
        document.getElementById('mm-ws-label').textContent = t('wsUrlLabel');
        document.getElementById('mm-account-title').textContent = t('menuAccountSection');
        document.getElementById('mm-acc-name-label').textContent = t('accountNameLabel');
        document.getElementById('mm-acc-pin-label').textContent = t('accountPinLabel');
        document.getElementById('mm-play-offline').textContent = t('menuPlayOffline');
        document.getElementById('mm-enter-game').textContent = t('menuPlayOnline');

        const urlInput = document.getElementById('mm-ws-url');
        if (urlInput && document.activeElement !== urlInput) {
          urlInput.value = getSavedWsUrl();
        }
        const nameInput = document.getElementById('mm-acc-name');
        if (nameInput && document.activeElement !== nameInput) {
          nameInput.value = state.accountName || state.nick;
        }
        const allAcc = loadAccounts();
        const pinInput = document.getElementById('mm-acc-pin');
        if (pinInput && document.activeElement !== pinInput) {
          pinInput.value = allAcc[state.accountName]?.pin || '';
        }

        const savedBox = document.getElementById('mm-saved-accounts');
        const names = Object.keys(allAcc);
        if (savedBox) {
          savedBox.innerHTML = '';
          names.forEach((n) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn-pill px-2 py-1 rounded-md bg-slate-800 border border-slate-700 mono text-[10px] text-sky-200';
            btn.textContent = n;
            btn.addEventListener('click', () => {
              document.getElementById('mm-acc-name').value = n;
              document.getElementById('mm-acc-pin').value = allAcc[n]?.pin || '';
              applyAccountFromMenu(n, allAcc[n]?.pin || '');
              renderHud();
              renderMainMenu();
            });
            savedBox.appendChild(btn);
          });
        }
      }

      function openMainMenu() {
        gearOpen = false;
        gearMenu.classList.add('hidden');
        closeModal();
        renderMainMenu();
        mainMenuEl?.classList.remove('hidden');
      }

      function closeMainMenu() {
        mainMenuEl?.classList.add('hidden');
        renderHud();
      }

      function applyViewTransform() {
        canvas.style.transform = state.tilt25d ? 'perspective(1100px) rotateX(9deg) scale(1.03)' : 'none';
      }

      function resizeCanvas() {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.max(320, Math.floor(stageWrap.clientWidth));
        const h = Math.max(240, Math.floor(stageWrap.clientHeight));
        // Dynamiczny zoom: na małych ekranach widać więcej mapy
        const shortSide = Math.min(stageWrap.clientWidth, stageWrap.clientHeight);
        const longSide = Math.max(stageWrap.clientWidth, stageWrap.clientHeight);
        VIEW_ZOOM = Math.max(1.35, Math.min(2.55, Math.min(shortSide / (TILE * 9), longSide / (TILE * 14))));
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }



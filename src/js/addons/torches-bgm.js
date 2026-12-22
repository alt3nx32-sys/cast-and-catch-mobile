      // === v4.5 ADDON: Dynamic Torches (paths, piers, docks, spawn) + Ambient BGM ===
      (function initTorchesAndBgmAddon() {
        if (window.__ccTorchesBgmAddonInstalled) return;
        window.__ccTorchesBgmAddonInstalled = true;

        const torchSparks = [];
        const torchCache = { key: '', list: [] };

        function getWorldTorchPoints() {
          const pts = [];
          const w = (typeof WORLD !== 'undefined' && WORLD) ? WORLD : {};
          const worldW = Number(w.width || w.w || 2400);
          const worldH = Number(w.height || w.h || 1800);
          const key = `${worldW}x${worldH}`;

          // Collect piers / docks / paths / POIs if present
          const candidates = [];
          if (Array.isArray(w.piers)) {
            for (const p of w.piers) {
              if (p && typeof p.x === 'number' && typeof p.y === 'number') {
                candidates.push({ x: p.x, y: p.y });
              }
            }
          }
          if (Array.isArray(w.paths)) {
            for (const path of w.paths) {
              if (Array.isArray(path)) {
                for (let i = 0; i < path.length; i += 2) {
                  const pt = path[i];
                  if (pt && typeof pt.x === 'number' && typeof pt.y === 'number') {
                    candidates.push({ x: pt.x, y: pt.y });
                  }
                }
              }
            }
          }

          if (candidates.length > 0) {
            for (const c of candidates) {
              pts.push({ x: c.x + 28, y: c.y - 12 });
              pts.push({ x: c.x - 28, y: c.y + 12 });
            }
          }

          // Fallback deterministic grid along dark shore & player vicinity if needed
          if (typeof player !== 'undefined' && player) {
            const px = player.x || 0;
            const py = player.y || 0;
            const offsets = [
              [-240, -140], [220, -150], [-210, 170], [250, 150],
              [-460, -40], [440, 20], [-60, -320], [90, 310]
            ];
            for (const [dx, dy] of offsets) {
              pts.push({ x: px + dx, y: py + dy });
            }
          }

          // Deduplicate nearby torches (~130px)
          const dedup = [];
          for (const p of pts) {
            if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
            if (!dedup.some(existing => Math.hypot(existing.x - p.x, existing.y - p.y) < 130)) {
              dedup.push({ x: p.x, y: p.y, phase: (p.x * 0.017 + p.y * 0.023) % (Math.PI * 2) });
            }
          }
          torchCache.key = key;
          torchCache.list = dedup.slice(0, 36);
          return torchCache.list;
        }

        function drawTorchesOverlay(targetCtx) {
          if (!targetCtx) return;
          const now = performance.now() * 0.001;
          const torches = getWorldTorchPoints();

          // Spawn subtle sparks
          if (torchSparks.length < 90 && torches.length > 0) {
            const src = torches[Math.floor(Math.random() * torches.length)];
            if (Math.random() < 0.35) {
              torchSparks.push({
                x: src.x + (Math.random() - 0.5) * 6,
                y: src.y - 12,
                vx: (Math.random() - 0.5) * 14,
                vy: -18 - Math.random() * 24,
                life: 0.55 + Math.random() * 0.55,
                maxLife: 1.1,
                size: 1.5 + Math.random() * 2
              });
            }
          }

          targetCtx.save();
          for (const t of torches) {
            const flicker = 0.86 + 0.14 * Math.sin(now * 9.3 + t.phase) + 0.06 * Math.cos(now * 17.1 + t.phase * 1.7);
            const radius = 115 * flicker;

            // Warm radial glow
            const grad = targetCtx.createRadialGradient(t.x, t.y - 8, 2, t.x, t.y - 8, radius);
            grad.addColorStop(0, 'rgba(255, 200, 95, 0.34)');
            grad.addColorStop(0.35, 'rgba(255, 125, 35, 0.14)');
            grad.addColorStop(1, 'rgba(255, 80, 10, 0)');
            targetCtx.fillStyle = grad;
            targetCtx.beginPath();
            targetCtx.arc(t.x, t.y - 8, radius, 0, Math.PI * 2);
            targetCtx.fill();

            // Wooden post
            targetCtx.fillStyle = '#4a2e1b';
            targetCtx.fillRect(t.x - 2.5, t.y - 2, 5, 16);

            // Flame core
            const fh = 12 * flicker;
            targetCtx.fillStyle = '#ff7b1c';
            targetCtx.beginPath();
            targetCtx.moveTo(t.x - 5.5, t.y - 2);
            targetCtx.quadraticCurveTo(t.x, t.y - 6 - fh, t.x + 5.5, t.y - 2);
            targetCtx.quadraticCurveTo(t.x, t.y + 3, t.x - 5.5, t.y - 2);
            targetCtx.fill();

            targetCtx.fillStyle = '#ffe99e';
            targetCtx.beginPath();
            targetCtx.arc(t.x, t.y - 4, 2.8 * flicker, 0, Math.PI * 2);
            targetCtx.fill();
          }

          // Sparks
          for (let i = torchSparks.length - 1; i >= 0; i--) {
            const sp = torchSparks[i];
            sp.x += sp.vx * 0.016;
            sp.y += sp.vy * 0.016;
            sp.life -= 0.016;
            if (sp.life <= 0) {
              torchSparks.splice(i, 1);
              continue;
            }
            const alpha = Math.max(0, sp.life / sp.maxLife);
            targetCtx.fillStyle = `rgba(255, 205, 110, ${alpha.toFixed(2)})`;
            targetCtx.beginPath();
            targetCtx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
            targetCtx.fill();
          }
          targetCtx.restore();
        }

        // Hook drawWorld if available
        if (typeof window.drawWorld === 'function') {
          const origDrawWorld = window.drawWorld;
          window.drawWorld = function(...args) {
            const res = origDrawWorld.apply(this, args);
            try {
              const c = document.getElementById('game-canvas');
              const cctx = c && c.getContext ? c.getContext('2d') : null;
              if (cctx) drawTorchesOverlay(cctx);
            } catch (_) {}
            return res;
          };
        } else if (typeof drawWorld === 'function') {
          const origDrawWorld = drawWorld;
          drawWorld = function(...args) {
            const res = origDrawWorld.apply(this, args);
            try {
              const c = document.getElementById('game-canvas');
              const cctx = c && c.getContext ? c.getContext('2d') : null;
              if (cctx) drawTorchesOverlay(cctx);
            } catch (_) {}
            return res;
          };
        }

        // Ambient WebAudio Synth BGM (calm coastal/night arpeggio + soft pad)
        const bgmState = {
          ctx: null,
          master: null,
          timer: null,
          enabled: true,
          volume: 0.16,
          step: 0,
          started: false
        };

        const chordNotes = [
          [220.00, 261.63, 329.63, 392.00], // Am7
          [174.61, 220.00, 261.63, 349.23], // Fmaj7
          [130.81, 196.00, 246.94, 329.63], // Cmaj7
          [196.00, 246.94, 293.66, 392.00]  // G6
        ];

        function playBgmStep() {
          if (!bgmState.enabled || !bgmState.ctx || bgmState.ctx.state !== 'running') return;
          const now = bgmState.ctx.currentTime;
          const chordIdx = Math.floor(bgmState.step / 8) % chordNotes.length;
          const chord = chordNotes[chordIdx];
          const noteFreq = chord[bgmState.step % chord.length] * (bgmState.step % 16 >= 8 ? 1.5 : 1);

          // Soft bell/pluck note
          const osc = bgmState.ctx.createOscillator();
          const gain = bgmState.ctx.createGain();
          const filter = bgmState.ctx.createBiquadFilter();

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(noteFreq, now);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1250, now);

          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(0.18, now + 0.08);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(bgmState.master);

          osc.start(now);
          osc.stop(now + 1.5);

          // Warm pad every bar
          if (bgmState.step % 8 === 0) {
            for (let i = 0; i < 2; i++) {
              const pOsc = bgmState.ctx.createOscillator();
              const pGain = bgmState.ctx.createGain();
              pOsc.type = 'sine';
              pOsc.frequency.setValueAtTime(chord[i] * 0.5, now);
              pGain.gain.setValueAtTime(0.0001, now);
              pGain.gain.exponentialRampToValueAtTime(0.09, now + 1.1);
              pGain.gain.exponentialRampToValueAtTime(0.0001, now + 4.2);
              pOsc.connect(pGain);
              pGain.connect(bgmState.master);
              pOsc.start(now);
              pOsc.stop(now + 4.3);
            }
          }

          bgmState.step++;
        }

        function ensureBgmStarted() {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return;
          if (!bgmState.ctx) {
            bgmState.ctx = new AudioCtx();
            bgmState.master = bgmState.ctx.createGain();
            bgmState.master.gain.value = bgmState.enabled ? bgmState.volume : 0;
            bgmState.master.connect(bgmState.ctx.destination);
          }
          if (bgmState.ctx.state === 'suspended') {
            bgmState.ctx.resume().catch(() => {});
          }
          if (!bgmState.timer) {
            playBgmStep();
            bgmState.timer = setInterval(playBgmStep, 560);
          }
          bgmState.started = true;
        }

        // Compact HUD toggle button
        const btn = document.createElement('button');
        btn.id = 'bgm-toggle-btn';
        btn.type = 'button';
        btn.textContent = '🎵 Muzyka: ON';
        btn.style.cssText = [
          'position:fixed',
          'right:14px',
          'bottom:14px',
          'z-index:9999',
          'padding:7px 11px',
          'border-radius:8px',
          'border:1px solid rgba(255,210,120,0.35)',
          'background:rgba(15,24,30,0.82)',
          'color:#f4e6c1',
          'font:600 12px/1 system-ui,sans-serif',
          'cursor:pointer',
          'backdrop-filter:blur(4px)'
        ].join(';');

        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          bgmState.enabled = !bgmState.enabled;
          if (bgmState.master && bgmState.ctx) {
            bgmState.master.gain.setTargetAtTime(bgmState.enabled ? bgmState.volume : 0, bgmState.ctx.currentTime, 0.08);
          }
          if (bgmState.enabled) ensureBgmStarted();
          btn.textContent = bgmState.enabled ? '🎵 Muzyka: ON' : '🔇 Muzyka: OFF';
        });
        document.body.appendChild(btn);

        const unlockOnce = () => {
          ensureBgmStarted();
          window.removeEventListener('pointerdown', unlockOnce);
          window.removeEventListener('keydown', unlockOnce);
        };
        window.addEventListener('pointerdown', unlockOnce, { once: true });
        window.addEventListener('keydown', unlockOnce, { once: true });
      })();

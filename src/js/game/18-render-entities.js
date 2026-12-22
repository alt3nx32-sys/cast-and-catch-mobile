      function drawRodVisual(baseX, baseY, angle, rodObj, bobberX = null, bobberY = null, isBite = false, castLift = 0) {
        const rod = rodObj || RODS.field;
        const pwr = rod.power || 1;
        const len = 17 + pwr * 0.55;
        const tipX = baseX + Math.cos(angle - castLift * 0.65) * len;
        const tipY = baseY + Math.sin(angle - castLift * 0.65) * len - castLift * 9;
        const midX = (baseX + tipX) * 0.5 + Math.cos(angle - Math.PI * 0.5) * 2.2;
        const midY = (baseY + tipY) * 0.5 + Math.sin(angle - Math.PI * 0.5) * 2.2 - 1.6;

        ctx.save();
        // Cień wędki
        ctx.strokeStyle = 'rgba(2, 6, 23, 0.35)';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(baseX + 1.5, baseY + 2.5);
        ctx.lineTo(tipX + 1.5, tipY + 2.5);
        ctx.stroke();

        // Korkowa / karbonowa rękojeść
        const gripX = baseX + Math.cos(angle) * 5.2;
        const gripY = baseY + Math.sin(angle) * 5.2;
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        ctx.lineTo(gripX, gripY);
        ctx.stroke();

        // Glow blanku dla mocniejszych wędek
        if (pwr >= 6) {
          ctx.shadowColor = rod.color || '#38bdf8';
          ctx.shadowBlur = 7;
        }
        ctx.strokeStyle = rod.color || '#cbd5e1';
        ctx.lineWidth = pwr >= 8 ? 2.5 : 2.0;
        ctx.beginPath();
        ctx.moveTo(gripX, gripY);
        ctx.quadraticCurveTo(midX, midY, tipX, tipY);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Przelotki wzdłuż blanku
        for (const tFrac of [0.35, 0.68]) {
          const rx = gripX + (tipX - gripX) * tFrac;
          const ry = gripY + (tipY - gripY) * tFrac - 0.8;
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.arc(rx, ry, 1.05, 0, Math.PI * 2);
          ctx.fill();
        }

        // Szczytówka
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(tipX, tipY, 1.8, 0, Math.PI * 2);
        ctx.fill();

        // Kołowrotek z akcentem
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(gripX, gripY - 1.8, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = rod.color || '#94a3b8';
        ctx.lineWidth = 1;
        ctx.stroke();

        if (bobberX !== null && bobberY !== null) {
          ctx.strokeStyle = 'rgba(248, 250, 252, 0.82)';
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(tipX, tipY);
          ctx.lineTo(bobberX, bobberY);
          ctx.stroke();

          // Pierścień fali na wodzie
          ctx.strokeStyle = isBite ? 'rgba(239, 68, 68, 0.75)' : 'rgba(125, 211, 252, 0.55)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(bobberX, bobberY, isBite ? 8.5 : 6.2, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = isBite ? '#ef4444' : '#f97316';
          ctx.beginPath();
          ctx.arc(bobberX, bobberY, 4.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(bobberX - 1.1, bobberY - 1.2, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      function drawCharacterEntity(x, y, radius, nick, levelVal, skin, rodObj = RODS.field, rodAngle = null, bobberX = null, bobberY = null, isBite = false, castLift = 0, titleLabel = '') {
        const col = skin?.color || '#38bdf8';
        ctx.save();

        // Cień pod postacią
        ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
        ctx.beginPath();
        ctx.ellipse(x, y + radius * 0.85, radius * 1.05, radius * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();

        // Aura
        if (skin?.aura === 'glow') {
          const grad = ctx.createRadialGradient(x, y, radius * 0.4, x, y, radius + 9);
          grad.addColorStop(0, `${col}55`);
          grad.addColorStop(1, `${col}00`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, radius + 9, 0, Math.PI * 2);
          ctx.fill();
        } else if (skin?.aura === 'ring') {
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.arc(x, y, radius + 6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        const activeAngle = rodAngle !== null ? rodAngle : (player.facingAngle || 0);
        const showLine = rodAngle !== null && bobberX !== null && bobberY !== null;
        drawRodVisual(
          x + Math.cos(activeAngle) * 4,
          y + Math.sin(activeAngle) * 4 - 1,
          activeAngle,
          rodObj,
          showLine ? bobberX : null,
          showLine ? bobberY : null,
          isBite,
          castLift
        );

        // Tułów / kurtka
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.ellipse(x, y + 3.5, radius * 0.82, radius * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();

        // Głowa z gradientem
        const headGrad = ctx.createRadialGradient(x - 3, y - 4, 1.5, x, y, radius + 1);
        headGrad.addColorStop(0, '#ffffff');
        headGrad.addColorStop(0.28, col);
        headGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.arc(x, y - 1, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Oczy patrzące w kierunku celowania
        const lookX = Math.cos(activeAngle) * 2.4;
        const lookY = Math.sin(activeAngle) * 1.6;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(x - 2.6 + lookX, y - 1.5 + lookY, 1.35, 0, Math.PI * 2);
        ctx.arc(x + 2.6 + lookX, y - 1.5 + lookY, 1.35, 0, Math.PI * 2);
        ctx.fill();

        if (skin?.hat === 'cap') {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(x, y - 2.5, radius * 0.78, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = col;
          ctx.fillRect(x + Math.cos(activeAngle) * 3 - 4, y - 4.5, 8, 2.4);
        } else if (skin?.hat === 'crown') {
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#854d0e';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(x - 6.5, y - radius + 0.5);
          ctx.lineTo(x - 4.5, y - radius - 6);
          ctx.lineTo(x, y - radius - 1.5);
          ctx.lineTo(x + 4.5, y - radius - 6);
          ctx.lineTo(x + 6.5, y - radius + 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Tabliczka nad avatarem
        ctx.textAlign = 'center';
        if (titleLabel) {
          ctx.fillStyle = titleLabel === 'ADMIN' ? '#fb7185' : (titleLabel === 'OG' ? '#38bdf8' : '#fbbf24');
          ctx.font = '700 8px "JetBrains Mono", monospace';
          ctx.fillText(titleLabel, x, y - radius - 23);
        }

        const labelText = `${nick} · LV.${Math.max(1, Number(levelVal) || 1)}`;
        ctx.font = '700 8.5px "JetBrains Mono", monospace';
        const tw = Math.min(92, Math.max(36, ctx.measureText(labelText).width + 8));
        ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
        ctx.fillRect(x - tw * 0.5, y - radius - 19, tw, 11.5);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(labelText, x, y - radius - 10.5);
        ctx.restore();
      }

      function drawGateBarrier(x, y, w, h, areaId) {
        const check = checkAreaAccess(areaId);
        if (check.allowed) return;
        const area = AREA_ACCESS[areaId];
        ctx.save();
        ctx.fillStyle = 'rgba(239, 68, 68, 0.24)';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(x + 0.5, y + 0.5, Math.max(2, w - 1), Math.max(2, h - 1));
        ctx.setLineDash([]);
        ctx.fillStyle = '#fecaca';
        ctx.font = '700 8px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        const qTag = typeof area.requiredQuestIndex === 'number' && state.questIndex < area.requiredQuestIndex ? ` · Q${area.requiredQuestIndex}` : ''; ctx.fillText(`LV.${area.minLevel}${qTag} · 🔒`, x + w * 0.5, y + h * 0.5 + 3);
        ctx.restore();
      }


      // ---------------------------------------------------------------- ŁODZIE I MEWY

      function boatSmooth(x) {
        const c = Math.max(0, Math.min(1, x));
        return c * c * (3 - 2 * c);
      }

      // Pozycja łodzi w chwili nowSec (deterministyczna, bez stanu – każdy gracz widzi to samo).
      function getBoatPose(b, nowSec) {
        if (b.mode === 'moor') {
          const ph = b.x * 0.013;
          return {
            x: b.x + Math.sin(nowSec * 0.7 + ph) * 2.2,
            y: b.y + Math.sin(nowSec * 0.9 + ph * 1.7) * 1.6,
            heading: b.heading + Math.sin(nowSec * 0.8 + ph) * 0.05,
            moving: false
          };
        }
        const p = (((nowSec / b.period) + (b.phase || 0)) % 1 + 1) % 1;
        const tri = p < 0.5 ? p * 2 : 2 - p * 2;
        const s = boatSmooth(tri);
        const dx = b.bx - b.ax;
        const dy = b.by - b.ay;
        let f;
        if (p < 0.04) f = 0.5 - p / 0.08;
        else if (p <= 0.46) f = 0;
        else if (p < 0.54) f = (p - 0.46) / 0.08;
        else if (p <= 0.96) f = 1;
        else f = 0.5 + (1 - p) / 0.08;
        return {
          x: b.ax + dx * s + Math.sin(nowSec * 0.9 + b.ax) * 1.2,
          y: b.ay + dy * s + Math.sin(nowSec * 1.1 + b.ay) * 1.2,
          heading: Math.atan2(dy, dx) + Math.PI * boatSmooth(f),
          moving: true
        };
      }

      function drawBoat(b, pose, nowSec, nightFactor) {
        const L = b.len;
        const W = L * (b.type === 'trawler' ? 0.34 : b.type === 'rowboat' ? 0.42 : 0.36);
        const ghost = b.type === 'ghost';
        let alpha = 1;
        if (ghost) {
          const ev = state.activeEvent;
          const eerie = Math.max(nightFactor, (ev === 'eclipse' || ev === 'blood_moon') ? 0.9 : 0);
          alpha = Math.max(0, (eerie - 0.45) / 0.55) * 0.55;
          if (alpha <= 0.01) return;
          alpha *= 0.85 + Math.sin(nowSec * 2.3 + 1) * 0.15;
        }

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(pose.x, pose.y);
        ctx.rotate(pose.heading);

        // piana za rufą
        if (pose.moving) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
          ctx.lineWidth = 1.3;
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(-L * 0.5, side * W * 0.42);
            ctx.lineTo(-L * 0.5 - 20 - Math.sin(nowSec * 3 + side) * 3, side * W * 1.0);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.arc(-L * 0.5 - 6 - i * 7, Math.sin(nowSec * 4 + i * 2) * 2.2, 1.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // cień
        ctx.fillStyle = 'rgba(2, 20, 40, 0.28)';
        ctx.beginPath();
        ctx.ellipse(1, 3.5, L * 0.52, W * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();

        // kadłub
        const hullPath = () => {
          ctx.beginPath();
          ctx.moveTo(-L * 0.5, -W * 0.5);
          ctx.lineTo(L * 0.3, -W * 0.5);
          ctx.quadraticCurveTo(L * 0.6, 0, L * 0.3, W * 0.5);
          ctx.lineTo(-L * 0.5, W * 0.5);
          ctx.closePath();
        };
        hullPath();
        ctx.fillStyle = b.hull;
        ctx.fill();
        ctx.strokeStyle = ghost ? 'rgba(226, 232, 240, 0.6)' : '#0f172a';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // pokład
        ctx.save();
        hullPath();
        ctx.clip();
        ctx.fillStyle = ghost ? 'rgba(15, 23, 42, 0.55)' : 'rgba(120, 70, 30, 0.55)';
        ctx.fillRect(-L * 0.44, -W * 0.34, L * 0.8, W * 0.68);
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        for (let i = -3; i <= 3; i++) {
          ctx.moveTo(-L * 0.44, i * W * 0.09);
          ctx.lineTo(L * 0.36, i * W * 0.09);
        }
        ctx.stroke();
        ctx.fillStyle = b.trim;
        ctx.fillRect(-L * 0.5, -W * 0.5, L * 0.86, W * 0.1);
        ctx.fillRect(-L * 0.5, W * 0.4, L * 0.86, W * 0.1);
        ctx.restore();

        if (b.type === 'fishing') {
          ctx.fillStyle = b.trim;
          ctx.fillRect(-L * 0.38, -W * 0.26, L * 0.22, W * 0.52);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.5)';
          ctx.fillRect(-L * 0.38, -W * 0.26, L * 0.22, W * 0.12);
          // rybak z wędką (ukryty, gdy łódź prowadzi gracz)
          if (!pose.hideCrew) {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(L * 0.08, W * 0.05, W * 0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fcd9b0';
          ctx.beginPath();
          ctx.arc(L * 0.08, W * 0.05, W * 0.12, 0, Math.PI * 2);
          ctx.fill();
          const sw = Math.sin(nowSec * 1.3 + b.id.length) * 0.18;
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(L * 0.1, W * 0.1);
          ctx.lineTo(L * 0.1 + Math.cos(1.1 + sw) * 18, W * 0.1 + Math.sin(1.1 + sw) * 18);
          ctx.stroke();
          }
        } else if (b.type === 'rowboat') {
          const row = Math.sin(nowSec * 1.1) * 0.25;
          ctx.strokeStyle = '#d6c08f';
          ctx.lineWidth = 1.6;
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(0, side * W * 0.3);
            ctx.lineTo(-5 + row * 8, side * W * 0.95);
            ctx.stroke();
          }
          if (!pose.hideCrew) {
            ctx.fillStyle = '#fb7185';
            ctx.beginPath();
            ctx.arc(-L * 0.06, 0, W * 0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fcd9b0';
            ctx.beginPath();
            ctx.arc(-L * 0.06, 0, W * 0.11, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (b.type === 'sloop') {
          // żagiel z góry: grot i fok
          ctx.fillStyle = 'rgba(248, 250, 252, 0.95)';
          ctx.strokeStyle = 'rgba(71, 85, 105, 0.8)';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(L * 0.04, 0);
          ctx.quadraticCurveTo(-L * 0.18, W * 1.15, -L * 0.46, W * 0.3);
          ctx.lineTo(-L * 0.42, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(L * 0.08, 0);
          ctx.quadraticCurveTo(L * 0.28, -W * 0.7, L * 0.44, -W * 0.08);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = b.trim;
          ctx.fillRect(-L * 0.3, W * 0.02, L * 0.18, W * 0.08);
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.arc(L * 0.04, 0, 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (b.type === 'trawler') {
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(-L * 0.36, -W * 0.34, L * 0.3, W * 0.68);
          ctx.fillStyle = b.trim;
          ctx.fillRect(-L * 0.36, -W * 0.34, L * 0.3, W * 0.12);
          ctx.fillStyle = '#334155';
          ctx.fillRect(-L * 0.3, -W * 0.14, L * 0.18, W * 0.28);
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.arc(-L * 0.4, 0, W * 0.1, 0, Math.PI * 2);
          ctx.fill();
          // wysięgnik i sieć
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(L * 0.02, 0);
          ctx.lineTo(L * 0.3, -W * 0.46);
          ctx.stroke();
          ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
          ctx.beginPath();
          ctx.ellipse(L * 0.16, W * 0.1, L * 0.1, W * 0.2, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (ghost) {
          ctx.strokeStyle = 'rgba(203, 213, 225, 0.7)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(L * 0.04, -W * 0.5);
          ctx.lineTo(L * 0.04, W * 0.5);
          ctx.stroke();
          ctx.fillStyle = 'rgba(203, 213, 225, 0.4)';
          ctx.beginPath();
          ctx.moveTo(L * 0.04, -W * 0.45);
          ctx.quadraticCurveTo(-L * 0.12, 0, L * 0.04, W * 0.2);
          ctx.lineTo(-L * 0.06, W * 0.4);
          ctx.lineTo(L * 0.04, W * 0.45);
          ctx.closePath();
          ctx.fill();
        }

        // latarnia na dziobie (nocą świeci)
        const lampX = L * 0.36;
        ctx.fillStyle = ghost ? '#a5f3fc' : '#fde047';
        ctx.beginPath();
        ctx.arc(lampX, 0, 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (ghost || nightFactor > 0.2) {
          ctx.globalAlpha = alpha * (ghost ? 0.5 : Math.min(1, nightFactor) * 0.38);
          ctx.fillStyle = ghost ? '#67e8f9' : '#fde047';
          ctx.beginPath();
          ctx.arc(lampX, 0, ghost ? 15 : 12, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // nazwa łodzi, gdy gracz jest blisko
        if (!ghost && !pose.noLabel) {
          const d = Math.hypot(player.x - pose.x, player.y - pose.y);
          if (d < 150) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, (150 - d) / 60) * 0.95;
            ctx.fillStyle = '#f8fafc';
            ctx.font = '600 8px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(b.name, pose.x, pose.y - W - 7);
            ctx.restore();
          }
        }
      }

      function drawBoats(nowSec, nightFactor) {
        // cumy do pomostu (pod kadłubami)
        for (const b of BOATS) {
          if (!b.rope) continue;
          const pose = getBoatPose(b, nowSec);
          const bowX = pose.x + Math.cos(pose.heading) * b.len * 0.32;
          const bowY = pose.y + Math.sin(pose.heading) * b.len * 0.32;
          ctx.strokeStyle = 'rgba(214, 201, 168, 0.9)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(b.rope.x, b.rope.y);
          ctx.quadraticCurveTo((b.rope.x + bowX) / 2, (b.rope.y + bowY) / 2 + 4 + Math.sin(nowSec * 1.2) * 1.2, bowX, bowY);
          ctx.stroke();
        }
        for (const b of BOATS) {
          if (b.type !== 'ghost') drawBoat(b, getBoatPose(b, nowSec), nowSec, nightFactor);
        }
        for (const b of BOATS) {
          if (b.type === 'ghost') drawBoat(b, getBoatPose(b, nowSec), nowSec, nightFactor);
        }
      }

      function drawGulls(nowSec, nightFactor) {
        const vis = Math.max(0, 1 - nightFactor * 1.4);
        if (vis <= 0.02) return;
        for (const g of GULLS) {
          const a = nowSec * g.sp + g.ph;
          const x = g.cx + Math.cos(a) * g.rx;
          const y = g.cy + Math.sin(a) * g.ry;
          const dir = Math.atan2(Math.cos(a) * g.ry * Math.sign(g.sp), -Math.sin(a) * g.rx * Math.sign(g.sp));
          const flap = Math.sin(nowSec * 8 + g.ph * 3) * 3.2;
          ctx.save();
          ctx.globalAlpha = vis * 0.16;
          ctx.fillStyle = '#000000';
          ctx.beginPath();
          ctx.ellipse(x + 7, y + 13, 5, 2, dir, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = vis;
          ctx.translate(x, y);
          ctx.rotate(dir);
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-1, -7 - flap * 0.4);
          ctx.quadraticCurveTo(-2, -3, 0, 0);
          ctx.quadraticCurveTo(-2, 3, -1, 7 + flap * 0.4);
          ctx.stroke();
          ctx.restore();
        }
      }

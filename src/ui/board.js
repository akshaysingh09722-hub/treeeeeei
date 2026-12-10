(function (global) {
  "use strict";

  var MM = global.MergeMeadow = global.MergeMeadow || {};

  var gridEl = null;
  var boardFrame = null;
  var fxLayer = null;
  var cells = [];
  var selectedIdx = -1;
  var wildSeedMode = false;
  var isPaused = false;
  var isDragging = false;
  var onAfterAction = function () {};

  function setWildSeedMode(enabled) {
    wildSeedMode = !!enabled;
    var btn = document.getElementById("boost-wildSeed");
    if (btn) btn.classList.toggle("active-mode", wildSeedMode);
    render();
  }

  function init(callbacks) {
    onAfterAction = (callbacks && callbacks.onAfterAction) || function () {};
    gridEl = document.getElementById("grid");
    boardFrame = document.getElementById("board-frame");
    fxLayer = document.getElementById("fx-layer");

    gridEl.innerHTML = "";
    cells = [];
    for (var i = 0; i < 25; i++) {
      var cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.idx = i;
      cell.setAttribute("role", "gridcell");
      bindCellEvents(cell);
      gridEl.appendChild(cell);
      cells.push(cell);
    }
  }

  function setPaused(paused) {
    isPaused = !!paused;
    if (isPaused) clearSelection();
  }

  function clearSelection() {
    selectedIdx = -1;
    cells.forEach(function (c) {
      c.classList.remove("merge-candidate", "drop-hover-valid", "drop-hover-swap", "drop-hover-invalid", "hint-pulse");
      var t = c.querySelector(".tile");
      if (t) t.classList.remove("selected");
    });
  }

  function selectCell(idx) {
    clearSelection();
    var st = MM.State.get();
    if (!st.grid[idx]) return;
    selectedIdx = idx;
    var tile = cells[idx].querySelector(".tile");
    if (tile) tile.classList.add("selected");

    var myTier = st.grid[idx].tier;
    cells.forEach(function (c, i) {
      if (i !== idx && st.grid[i] && st.grid[i].tier === myTier) {
        c.classList.add("merge-candidate");
      }
    });
    MM.Sound.playPickup();
  }

  function getCellCenter(idx) {
    var cellRect = cells[idx].getBoundingClientRect();
    var frameRect = boardFrame.getBoundingClientRect();
    return {
      x: cellRect.left - frameRect.left + cellRect.width / 2,
      y: cellRect.top - frameRect.top + cellRect.height / 2,
      clientX: cellRect.left + cellRect.width / 2,
      clientY: cellRect.top + cellRect.height / 2
    };
  }

  function spawnBurstVFX(idx, color, count) {
    if (MM.State.get().settings.reducedMotion) return;
    var pos = getCellCenter(idx);
    var ring = document.createElement("div");
    ring.className = "fx-ring";
    ring.style.left = pos.x + "px";
    ring.style.top = pos.y + "px";
    ring.style.width = "54px";
    ring.style.height = "54px";
    ring.style.setProperty("--ring-color", color || "#FFD452");
    fxLayer.appendChild(ring);
    setTimeout(function () { ring.remove(); }, 540);

    var n = count || 10;
    for (var i = 0; i < n; i++) {
      var p = document.createElement("div");
      p.className = "fx-particle";
      var ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.4;
      var dist = 24 + Math.random() * 32;
      var sz = 6 + Math.random() * 5;
      p.style.width = sz + "px";
      p.style.height = sz + "px";
      p.style.left = pos.x + "px";
      p.style.top = pos.y + "px";
      p.style.background = i % 2 === 0 ? (color || "#FFD452") : "#FFFFFF";
      p.style.setProperty("--dx", Math.cos(ang) * dist + "px");
      p.style.setProperty("--dy", Math.sin(ang) * dist + "px");
      p.style.setProperty("--dur", (0.45 + Math.random() * 0.25) + "s");
      fxLayer.appendChild(p);
      setTimeout(function () { this.remove(); }.bind(p), 740);
    }
  }

  function spawnFloatText(idx, text) {
    var pos = getCellCenter(idx);
    var el = document.createElement("div");
    el.className = "fx-float";
    el.textContent = text;
    el.style.left = pos.x + "px";
    el.style.top = (pos.y - 10) + "px";
    fxLayer.appendChild(el);
    setTimeout(function () { el.remove(); }, 1020);
  }

  function flyCoinsToHUD(idx, count) {
    if (MM.State.get().settings.reducedMotion) return;
    var hudCoin = document.getElementById("icon-hud-coin");
    if (!hudCoin) return;
    var start = getCellCenter(idx);
    var endRect = hudCoin.getBoundingClientRect();
    var total = Math.min(4, Math.max(1, count || 2));

    for (var i = 0; i < total; i++) {
      (function (delay) {
        setTimeout(function () {
          var el = document.createElement("div");
          el.className = "fly-coin";
          el.innerHTML = MM.SVG.getCurrencySVG("coin");
          el.style.left = (start.clientX - 9 + (Math.random() - 0.5) * 16) + "px";
          el.style.top = (start.clientY - 9 + (Math.random() - 0.5) * 16) + "px";
          document.body.appendChild(el);
          requestAnimationFrame(function () {
            var dx = endRect.left - parseFloat(el.style.left);
            var dy = endRect.top - parseFloat(el.style.top);
            el.style.transform = "translate(" + dx + "px, " + dy + "px) scale(0.65)";
            el.style.opacity = "0.2";
          });
          setTimeout(function () { el.remove(); }, 630);
        }, delay);
      })(i * 55);
    }
  }

  function handleActionResult(res) {
    if (!res || !res.ok) return;

    if (res.action === "merge" || res.action === "magical_harvest") {
      var tierMeta = MM.CATALOG.TIERS[res.newTier];
      MM.Sound.playMerge(res.newTier);
      setTimeout(function () { MM.Sound.playCoin(); }, 95);
      setTimeout(function () { MM.Sound.playXP(); }, 180);

      render(res.targetIdx, "merged-pop");
      spawnBurstVFX(res.targetIdx, tierMeta.color, res.newTier >= 5 ? 16 : 11);
      spawnFloatText(res.targetIdx, "+" + res.coins + " 🪙  +" + res.xp + " XP");
      flyCoinsToHUD(res.targetIdx, res.newTier >= 4 ? 4 : 2);

      if (res.action === "magical_harvest") {
        MM.UI.toast("✨ Magical Harvest! +300 🪙 & +2 💎!");
      } else if (res.isNewDiscovery) {
        MM.UI.toast("✨ Discovered " + tierMeta.name + "!");
      }

      if (res.levelsGained && res.levelsGained.length) {
        setTimeout(function () {
          MM.Panels.showLevelUpModal(res.levelsGained);
        }, 360);
      }
    } else {
      MM.Sound.playMove();
      render();
    }

    onAfterAction(res);
  }

  function bindCellEvents(cellEl) {
    cellEl.addEventListener("pointerdown", function (e) {
      if (isPaused || isDragging) return;
      e.preventDefault();
      MM.Sound.unlock();
      var idx = parseInt(cellEl.dataset.idx, 10);
      var st = MM.State.get();

      if (wildSeedMode) {
        if (!st.grid[idx]) {
          MM.UI.toast("Tap a plant tile on the board to evolve it!");
          return;
        }
        var wRes = MM.Game.useBooster("wildSeed", idx);
        if (!wRes.ok) {
          MM.Sound.playError();
          MM.UI.toast(wRes.reason === "already_max" ? "Already at Max Tier!" : "Could not evolve.");
          return;
        }
        setWildSeedMode(false);
        MM.Sound.playMerge(wRes.newTier);
        render(idx, "merged-pop");
        spawnBurstVFX(idx, MM.CATALOG.TIERS[wRes.newTier].color, 14);
        spawnFloatText(idx, "🌟 Evolved!");
        if (wRes.isNewDiscovery) MM.UI.toast("✨ Discovered " + MM.CATALOG.TIERS[wRes.newTier].name + "!");
        if (wRes.levelsGained && wRes.levelsGained.length) setTimeout(function () { MM.Panels.showLevelUpModal(wRes.levelsGained); }, 350);
        onAfterAction({ action: "wild_seed" });
        return;
      }

      if (selectedIdx === idx) {
        clearSelection();
        return;
      }

      if (selectedIdx >= 0 && selectedIdx !== idx) {
        var tapRes = MM.Game.performTileAction(idx, selectedIdx);
        clearSelection();
        handleActionResult(tapRes);
        return;
      }

      if (!st.grid[idx]) return;
      selectCell(idx);
      beginDrag(e, cellEl, idx);
    });
  }

  function beginDrag(downEvent, cellEl, idx) {
    var origTile = cellEl.querySelector(".tile");
    if (!origTile) return;

    var startX = downEvent.clientX;
    var startY = downEvent.clientY;
    var pointerId = downEvent.pointerId;
    var activeDrag = false;
    var ghost = null;
    var st = MM.State.get();
    var srcTier = st.grid[idx] ? st.grid[idx].tier : -1;

    function createGhost(ev) {
      ghost = origTile.cloneNode(true);
      ghost.classList.remove("selected");
      ghost.classList.add("drag-ghost");
      ghost.style.width = cellEl.offsetWidth + "px";
      ghost.style.height = cellEl.offsetHeight + "px";
      ghost.style.left = (ev.clientX - cellEl.offsetWidth / 2) + "px";
      ghost.style.top = (ev.clientY - cellEl.offsetHeight / 2) + "px";
      document.body.appendChild(ghost);
      origTile.style.visibility = "hidden";
    }

    function clearHovers() {
      cells.forEach(function (c) {
        c.classList.remove("drop-hover-valid", "drop-hover-swap");
      });
    }

    function onMove(ev) {
      if (ev.pointerId !== pointerId) return;
      var dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      if (!activeDrag && dist > 7) {
        activeDrag = true;
        isDragging = true;
        createGhost(ev);
      }
      if (!activeDrag || !ghost) return;

      var el = document.elementFromPoint(ev.clientX, ev.clientY);
      var hoverCell = el && el.closest(".cell");
      var gx = ev.clientX - cellEl.offsetWidth / 2;
      var gy = ev.clientY - cellEl.offsetHeight / 2;

      clearHovers();
      if (hoverCell) {
        var hIdx = parseInt(hoverCell.dataset.idx, 10);
        if (hIdx !== idx) {
          var targetItem = MM.State.get().grid[hIdx];
          if (targetItem && targetItem.tier === srcTier) {
            hoverCell.classList.add("drop-hover-valid");
            var r = hoverCell.getBoundingClientRect();
            // Gentle magnetic snap
            gx = gx * 0.65 + r.left * 0.35;
            gy = gy * 0.65 + r.top * 0.35;
          } else {
            hoverCell.classList.add("drop-hover-swap");
          }
        }
      }

      ghost.style.left = gx + "px";
      ghost.style.top = gy + "px";
    }

    function cleanup() {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onCancel);
      clearHovers();
      if (ghost) ghost.remove();
      origTile.style.visibility = "";
      isDragging = false;
    }

    function onCancel() {
      cleanup();
      clearSelection();
    }

    function onUp(ev) {
      if (ev.pointerId !== pointerId) return;
      var wasDragging = activeDrag;
      cleanup();
      if (!wasDragging) return;

      var el = document.elementFromPoint(ev.clientX, ev.clientY);
      var dropCell = el && el.closest(".cell");
      if (!dropCell) {
        MM.Sound.playError();
        cellEl.classList.add("drop-hover-invalid");
        setTimeout(function () { cellEl.classList.remove("drop-hover-invalid"); }, 300);
        clearSelection();
        return;
      }

      var targetIdx = parseInt(dropCell.dataset.idx, 10);
      if (targetIdx === idx) {
        clearSelection();
        return;
      }

      var res = MM.Game.performTileAction(targetIdx, idx);
      clearSelection();
      handleActionResult(res);
    }

    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onCancel);
  }

  function render(animateIdx, animateClass) {
    var st = MM.State.get();
    for (var i = 0; i < 25; i++) {
      var cellEl = cells[i];
      var item = st.grid[i];
      var existing = cellEl.querySelector(".tile");

      cellEl.classList.toggle("occupied", !!item);
      if (!item) {
        if (existing) existing.remove();
        continue;
      }

      var key = "t" + item.tier;
      var needsAnim = (i === animateIdx && animateClass);
      if (existing && existing.dataset.key === key && !needsAnim) continue;
      if (existing) existing.remove();

      var tile = document.createElement("div");
      var tierInfo = MM.CATALOG.TIERS[item.tier];
      tile.className = "tile tier-" + item.tier + (needsAnim ? " " + animateClass : " spawn");
      tile.dataset.key = key;
      tile.title = tierInfo.name + " (Tier " + (item.tier + 1) + ")";
      tile.innerHTML = MM.SVG.getTierSVG(item.tier) + '<span class="tile-tier-badge">' + (item.tier + 1) + '</span>';
      cellEl.appendChild(tile);

      (function (t) {
        setTimeout(function () {
          t.classList.remove("spawn", "merged-pop");
        }, 440);
      })(tile);
    }
  }

  function highlightPair(a, b) {
    clearSelection();
    if (typeof a !== "number" || typeof b !== "number") return;
    cells[a].classList.add("hint-pulse");
    cells[b].classList.add("hint-pulse");
    setTimeout(function () {
      cells[a].classList.remove("hint-pulse");
      cells[b].classList.remove("hint-pulse");
    }, 2600);
  }

  function highlightHint() {
    var pairs = MM.Game.findMergePairs();
    if (!pairs.length) {
      MM.Sound.playError();
      MM.UI.toast("No matching pairs on board — plant a seed!");
      return false;
    }
    MM.Sound.playPickup();
    highlightPair(pairs[0].a, pairs[0].b);
    return true;
  }

  MM.Board = {
    init: init,
    render: render,
    setPaused: setPaused,
    setWildSeedMode: setWildSeedMode,
    clearSelection: clearSelection,
    spawnBurstVFX: spawnBurstVFX,
    spawnFloatText: spawnFloatText,
    flyCoinsToHUD: flyCoinsToHUD,
    highlightPair: highlightPair,
    highlightHint: highlightHint,
    handleActionResult: handleActionResult
  };
})(window);

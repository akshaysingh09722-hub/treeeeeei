(function (global) {
  "use strict";

  var MM = global.MergeMeadow = global.MergeMeadow || {};
  var displayedCoins = null;
  var displayedGems = null;
  var prevEnergy = null;
  var isPaused = false;
  var currentMode = "board";
  var toastTimer = null;

  function toast(msg) {
    var el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2300);
  }

  function bumpEl(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("bump");
    void el.offsetWidth;
    el.classList.add("bump");
  }

  function animateCounter(elId, fromVal, toVal) {
    var el = document.getElementById(elId);
    if (!el) return;
    if (fromVal === null || fromVal === toVal || MM.State.get().settings.reducedMotion) {
      el.textContent = toVal.toLocaleString();
      return;
    }
    var start = performance.now();
    var dur = 320;
    function step(now) {
      var t = Math.min(1, (now - start) / dur);
      el.textContent = Math.round(fromVal + (toVal - fromVal) * t).toLocaleString();
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function applySettings() {
    var st = MM.State.get();
    document.body.classList.toggle("reduced-motion", !!st.settings.reducedMotion);
  }

  function setPaused(paused) {
    isPaused = !!paused;
    MM.Sound.setPaused(isPaused);
    MM.Board.setPaused(isPaused);
  }

  function switchMode(mode) {
    currentMode = mode;
    ["board", "garden", "quests", "events", "shop"].forEach(function (m) {
      document.getElementById("panel-" + m).hidden = m !== mode;
      document.getElementById("tab-" + m).classList.toggle("active", m === mode);
    });
    if (mode !== "board") MM.Board.setWildSeedMode(false);
    refreshCurrentView();
  }

  function refreshCurrentView() {
    if (currentMode === "board") {
      MM.Board.render();
      renderOrders();
      refreshBoardMeta();
    } else if (currentMode === "garden") {
      MM.GardenUI.render();
    } else if (currentMode === "quests") {
      MM.RetentionUI.renderQuestsView();
    } else if (currentMode === "events") {
      MM.RetentionUI.renderEventsView();
    } else if (currentMode === "shop") {
      MM.ShopUI.render();
    }
  }

  function refreshHUD() {
    var st = MM.State.get();
    document.getElementById("hud-avatar").textContent = st.profile.avatar;
    document.getElementById("hud-name").textContent = st.profile.name;
    document.getElementById("hud-level").textContent = st.level;

    var need = MM.Game.xpNeededForLevel(st.level);
    document.getElementById("hud-xp-text").textContent = st.xp + "/" + need + " XP";
    document.getElementById("hud-xp-fill").style.width = Math.min(100, (st.xp / need) * 100) + "%";

    if (displayedCoins !== st.coins) {
      if (displayedCoins !== null && st.coins > displayedCoins) bumpEl("res-coins");
      animateCounter("hud-coins", displayedCoins, st.coins);
      displayedCoins = st.coins;
    }
    if (displayedGems !== st.gems) {
      if (displayedGems !== null && st.gems > displayedGems) bumpEl("res-gems");
      animateCounter("hud-gems", displayedGems, st.gems);
      displayedGems = st.gems;
    }

    document.getElementById("hud-energy").textContent = st.energy + "/" + MM.State.MAX_ENERGY;
    if (prevEnergy !== null && st.energy > prevEnergy) bumpEl("res-energy");
    prevEnergy = st.energy;

    var eTimerEl = document.getElementById("hud-energy-timer");
    if (st.energy < MM.State.MAX_ENERGY) {
      var rem = Math.max(0, MM.State.ENERGY_INTERVAL_MS - (Date.now() - st.lastEnergyAt));
      eTimerEl.textContent = Math.ceil(rem / 1000) + "s";
    } else {
      eTimerEl.textContent = "";
    }

    var buffPill = document.getElementById("buff-double-pill");
    if (MM.Game.isDoubleCoinsActive()) {
      buffPill.hidden = false;
      document.getElementById("buff-double-sec").textContent = Math.ceil((st.buffs.doubleCoinsUntil - Date.now()) / 1000) + "s";
    } else {
      buffPill.hidden = true;
    }

    var dblOrder = MM.Game.getEligibleDoubleOrderBonus();
    var dblBtn = document.getElementById("btn-double-order-ad");
    if (dblBtn) {
      if (dblOrder) {
        dblBtn.hidden = false;
        dblBtn.textContent = "🎬 2× (+" + dblOrder.coinAmount + "🪙)";
      } else {
        dblBtn.hidden = true;
      }
    }

    var orders = MM.Game.ensureActiveOrders();
    var anyOrderReady = orders.some(function (o) { return MM.Game.getOrderFulfillment(o).ready; });
    document.getElementById("dot-orders").hidden = !anyOrderReady;

    var activeArea = MM.CATALOG.GARDEN_AREAS.find(function (a) { return a.id === st.garden.activeArea; }) || MM.CATALOG.GARDEN_AREAS[0];
    var anyTaskAffordable = activeArea.tasks.some(function (t) {
      return st.garden.completedTasks.indexOf(t.id) === -1 && st.coins >= t.cost;
    });
    document.getElementById("dot-garden").hidden = !anyTaskAffordable;

    var notifs = MM.Game.getNotificationCounts();
    document.getElementById("dot-daily-login").hidden = !notifs.dailyLogin;
    document.getElementById("dot-quests").hidden = notifs.quests <= 0;
    document.getElementById("dot-events").hidden = notifs.events <= 0;

    var cBadge = document.getElementById("count-chests");
    if (notifs.chests > 0) {
      cBadge.hidden = false;
      cBadge.textContent = notifs.chests;
    } else {
      cBadge.hidden = true;
    }
  }

  function renderOrders() {
    var st = MM.State.get();
    var orders = MM.Game.ensureActiveOrders();
    document.getElementById("orders-completed-label").textContent = (st.orders.completedCount || 0) + " Delivered";

    var tray = document.getElementById("orders-tray");
    tray.innerHTML = "";

    orders.forEach(function (ord) {
      var charDef = MM.CATALOG.CHARACTERS.find(function (c) { return c.id === ord.charId; }) || MM.CATALOG.CHARACTERS[0];
      var check = MM.Game.getOrderFulfillment(ord);
      var card = document.createElement("div");
      card.className = "order-card" + (check.ready ? " ready" : "");

      var reqsHtml = check.details.map(function (d) {
        var tierInfo = MM.CATALOG.TIERS[d.tier];
        var met = d.have >= d.needed;
        return '<span class="order-req-pill ' + (met ? "met" : "") + '" title="' + tierInfo.name + '">' +
          '<span class="order-req-ico">' + MM.SVG.getTierSVG(d.tier) + '</span>' +
          '<span>' + d.have + '/' + d.needed + '</span>' +
        '</span>';
      }).join("");

      var rewText = "+" + ord.reward.coins + "🪙 +" + ord.reward.xp + "XP" + (ord.reward.gems ? " +" + ord.reward.gems + "💎" : "");

      card.innerHTML =
        '<div class="order-top">' +
          '<div class="order-portrait">' + MM.SVG.getCharacterSVG(charDef.id) + '</div>' +
          '<div style="min-width:0;"><div class="order-char-name">' + charDef.name + '</div><div class="order-quote">"' + ord.dialogue + '"</div></div>' +
        '</div>' +
        '<div class="order-reqs">' + reqsHtml + '</div>' +
        '<div class="order-bottom">' +
          '<span class="order-reward">' + rewText + '</span>' +
          '<button type="button" class="order-deliver-btn" ' + (check.ready ? "" : "disabled") + '>' + (check.ready ? "Deliver!" : "Need Items") + '</button>' +
        '</div>';

      card.querySelector(".order-deliver-btn").onclick = function () {
        if (isPaused) return;
        MM.Sound.unlock();
        var res = MM.Game.deliverOrder(ord.id);
        if (!res.ok) { MM.Sound.playError(); toast("Produce the requested plants on the board first!"); return; }
        MM.Sound.playReward();
        res.consumedIndices.forEach(function (idx) {
          MM.Board.spawnBurstVFX(idx, "#FACC15", 10);
          MM.Board.flyCoinsToHUD(idx, 2);
        });
        toast((res.character ? res.character.name + ': "' + res.character.thankYou + '" ' : "") + "+" + res.order.reward.coins + " 🪙!");
        refreshAll();
        if (res.levelsGained && res.levelsGained.length) setTimeout(function () { MM.Panels.showLevelUpModal(res.levelsGained); }, 350);
      };
      tray.appendChild(card);
    });
  }

  function refreshBoardMeta() {
    var st = MM.State.get();
    document.getElementById("btn-spawn").disabled = st.energy < 1 && !(!st.tutorialCompleted && st.tutorialStep === 1);
    document.getElementById("discovered-count").textContent = st.discovered.length;
    document.getElementById("total-tiers-count").textContent = MM.CATALOG.TIERS.length;

    ["doubleCoins", "instantMerge", "wildSeed", "shuffle", "extraEnergy"].forEach(function (b) {
      var cnt = st.boosters[b] || 0;
      document.getElementById("cnt-" + b).textContent = cnt;
      document.getElementById("boost-" + b).disabled = cnt <= 0;
    });
    document.getElementById("cnt-undo").textContent = st.boosters.undo || 0;
    document.getElementById("btn-undo").disabled = !MM.State.canUndo();

    var strip = document.getElementById("chain-preview");
    strip.innerHTML = MM.CATALOG.TIERS.map(function (t) {
      var known = st.discovered.indexOf(t.id) !== -1;
      return '<span class="chain-item ' + (known ? "" : "locked") + '" title="' + (known ? t.name : "Locked") + '">' +
        MM.SVG.getTierSVG(t.id) + '</span>';
    }).join("");

    var moveState = MM.Game.hasAvailableMergeOrSpawn();
    var alertEl = document.getElementById("state-alert");
    if (!moveState.available && st.tutorialCompleted) {
      alertEl.hidden = false;
      var msgEl = document.getElementById("state-alert-msg");
      var btnEl = document.getElementById("btn-state-alert");
      if (moveState.reason === "no_energy_no_pairs") {
        msgEl.textContent = "Out of energy & no matching pairs left!";
        btnEl.textContent = "Optional Energy Ad";
        btnEl.onclick = function () { MM.ShopUI.runRewardedAdFlow("energy_refill"); };
      } else {
        msgEl.textContent = "Board full with no matching pairs!";
        btnEl.textContent = "Clear 1 Seed";
        btnEl.onclick = function () { st.grid[0] = null; MM.State.save(); refreshAll(); toast("Cleared space on the board!"); };
      }
    } else {
      alertEl.hidden = true;
    }
  }

  function refreshAll() {
    refreshHUD();
    refreshCurrentView();
  }

  function bindEvents() {
    document.querySelectorAll(".mode-tab").forEach(function (tab) {
      tab.onclick = function () {
        MM.Sound.unlock();
        MM.Sound.playClick();
        switchMode(tab.getAttribute("data-mode"));
      };
    });

    document.getElementById("btn-welcome-play").onclick = function () {
      MM.Sound.unlock();
      MM.Sound.playClick();
      MM.Panels.hideWelcomeScreen();
      MM.Panels.renderTutorial();
    };

    document.getElementById("btn-social").onclick = function () { MM.Sound.playClick(); MM.SocialUI.showSocialModal(); };
    document.getElementById("btn-daily-login").onclick = function () { MM.Sound.playClick(); MM.RetentionUI.showDailyLoginModal(); };
    document.getElementById("btn-chests").onclick = function () { MM.Sound.playClick(); MM.RetentionUI.showChestModal(); };
    document.getElementById("btn-profile").onclick = function () { MM.Sound.playClick(); MM.Panels.showProfileModal(); };
    document.getElementById("btn-almanac").onclick = function () { MM.Sound.playClick(); MM.Panels.showAlmanacModal(); };
    document.getElementById("btn-open-progression").onclick = function () { MM.Sound.playClick(); MM.Panels.showAlmanacModal(); };
    document.getElementById("btn-pause").onclick = function () { MM.Sound.playClick(); MM.Panels.showPauseModal(); };
    document.getElementById("btn-settings").onclick = function () { MM.Sound.playClick(); MM.Panels.showSettingsModal(); };

    document.getElementById("btn-plus-coins").onclick = function () { MM.Sound.playClick(); switchMode("shop"); };
    document.getElementById("btn-plus-gems").onclick = function () { MM.Sound.playClick(); switchMode("shop"); };
    document.getElementById("btn-plus-energy").onclick = function () { MM.Sound.playClick(); MM.Panels.showInsufficientEnergyModal(); };

    document.getElementById("btn-tut-next").onclick = function () { MM.Sound.playClick(); MM.Panels.advanceTutorial(); };
    document.getElementById("btn-tut-skip").onclick = function () { MM.Sound.playClick(); MM.Panels.completeTutorial(); };

    document.getElementById("btn-double-order-ad").onclick = function () {
      MM.Sound.playClick();
      MM.ShopUI.runRewardedAdFlow("double_order_coins");
    };

    document.getElementById("btn-spawn").onclick = function () {
      if (isPaused) return;
      MM.Sound.unlock();
      var st = MM.State.get();
      var isTutorialStep1 = !st.tutorialCompleted && st.tutorialStep === 1;
      var res = MM.Game.spawnSeed({ free: isTutorialStep1 });
      if (!res.ok) {
        MM.Sound.playError();
        if (res.reason === "no_energy") MM.Panels.showInsufficientEnergyModal();
        else toast("Board full — merge matching tiles or deliver an order!");
        return;
      }
      MM.Sound.playSpawn();
      MM.Board.clearSelection();
      MM.Board.render(res.idx, "spawn");
      MM.Board.spawnBurstVFX(res.idx, "#86EFAC", 7);
      refreshAll();
      if (isTutorialStep1) MM.Panels.advanceTutorial(1);
    };

    document.getElementById("btn-ad").onclick = function () {
      if (isPaused) return;
      MM.Sound.unlock();
      MM.Sound.playClick();
      MM.ShopUI.runRewardedAdFlow("daily_bonus");
    };

    document.getElementById("btn-shop").onclick = function () { MM.Sound.unlock(); MM.Sound.playClick(); switchMode("shop"); };
    document.getElementById("btn-hint").onclick = function () { if (!isPaused) { MM.Sound.unlock(); MM.Board.highlightHint(); } };

    document.getElementById("btn-undo").onclick = function () {
      if (isPaused) return;
      MM.Sound.unlock();
      if (!MM.State.popUndo()) { MM.Sound.playError(); toast("Nothing to undo or out of Undo charges!"); return; }
      MM.Sound.playClick();
      MM.Board.clearSelection();
      refreshAll();
      toast("↩️ Move undone");
    };

    document.querySelectorAll("[data-booster]").forEach(function (btn) {
      btn.onclick = function () {
        if (isPaused) return;
        MM.Sound.unlock();
        var type = btn.getAttribute("data-booster");
        if (type === "wildSeed") {
          var nextMode = !btn.classList.contains("active-mode");
          MM.Board.setWildSeedMode(nextMode);
          if (nextMode) toast("🌟 Tap any tile on the board to evolve it +1 tier!");
          return;
        }
        var res = MM.Game.useBooster(type);
        if (!res.ok) {
          MM.Sound.playError();
          toast(res.reason === "no_pairs" ? "No matching pairs on board right now!" : "Out of this booster!");
          return;
        }
        if (type === "instantMerge") { MM.Board.handleActionResult(res); toast("⚡ Auto Merge activated!"); }
        else if (type === "doubleCoins") { MM.Sound.playReward(); toast("🪙 2× Coins active for 60s!"); }
        else if (type === "shuffle") { MM.Sound.playSpawn(); MM.Board.clearSelection(); toast("🔀 Board shuffled!"); }
        else if (type === "extraEnergy") { MM.Sound.playReward(); toast("🔋 +8 Energy restored!"); }
        refreshAll();
      };
    });

    document.getElementById("modal-back").addEventListener("click", function (e) {
      if (e.target.id === "modal-back") {
        if (isPaused) setPaused(false);
        MM.Panels.closeModal();
      }
    });
  }

  function bootstrap() {
    document.getElementById("hud-logo").innerHTML = MM.SVG.getLogoSVG();
    document.getElementById("icon-hud-coin").innerHTML = MM.SVG.getCurrencySVG("coin");
    document.getElementById("icon-hud-gem").innerHTML = MM.SVG.getCurrencySVG("gem");
    document.getElementById("icon-hud-energy").innerHTML = MM.SVG.getCurrencySVG("energy");

    MM.State.load();
    applySettings();

    MM.Board.init({
      onAfterAction: function (res) {
        refreshHUD();
        renderOrders();
        refreshBoardMeta();
        if (res && (res.action === "merge" || res.action === "magical_harvest")) {
          var st = MM.State.get();
          if (!st.tutorialCompleted && st.tutorialStep === 2) MM.Panels.advanceTutorial(2);
        }
      }
    });

    bindEvents();
    refreshAll();
    MM.Panels.showWelcomeScreen();
    MM.Platform.Analytics.track("session_started", { version: "3.0" });

    setInterval(function () {
      if (isPaused) return;
      var gained = MM.State.tick();
      if (gained > 0) {
        MM.State.save();
        refreshBoardMeta();
      }
      refreshHUD();
    }, 1000);
  }

  MM.UI = { toast: toast, refreshAll: refreshAll, applySettings: applySettings, setPaused: setPaused, switchMode: switchMode };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootstrap);
  else bootstrap();
})(window);

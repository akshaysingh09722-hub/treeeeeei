(function (global) {
  "use strict";

  var MM = global.MergeMeadow = global.MergeMeadow || {};
  var activeQuestSub = "daily";
  var wheelSpinning = false;
  var wheelAngle = 0;

  function formatCountdownMs(ms) {
    if (ms <= 0) return "Ended";
    var totalSec = Math.floor(ms / 1000);
    var d = Math.floor(totalSec / 86400);
    var h = Math.floor((totalSec % 86400) / 3600);
    var m = Math.floor((totalSec % 3600) / 60);
    var s = totalSec % 60;
    if (d > 0) return d + "d " + h + "h";
    return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function msUntilLocalMidnight() {
    var now = new Date();
    var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
    return next.getTime() - now.getTime();
  }

  // Phase 1: Dedicated 7-Day Daily Login Reward Popup
  function showDailyLoginModal() {
    var st = MM.State.get();
    var canClaim = MM.Game.canClaimDailyLogin();
    var currentIdx = st.dailyLogin.claimedCount % 7;

    var cardsHtml = MM.RETENTION.DAILY_CALENDAR.map(function (entry, idx) {
      var claimed = idx < currentIdx || (!canClaim && st.dailyLogin.claimedCount > 0 && idx === ((st.dailyLogin.claimedCount - 1) % 7));
      var available = canClaim && idx === currentIdx;
      var cls = "cal-day-card" + (entry.day === 7 ? " day7" : "") + (available ? " available" : (claimed ? " claimed" : " locked"));
      var statusBadge = claimed ? "✓ Claimed" : (available ? "Ready!" : "Locked");
      return '<div class="' + cls + '" title="' + entry.desc + '">' +
        '<div class="cal-top"><span>Day ' + entry.day + '</span><span class="cal-st">' + statusBadge + '</span></div>' +
        '<div class="cal-ico">' + entry.icon + '</div>' +
        '<div class="cal-lbl">' + entry.label + '</div>' +
      '</div>';
    }).join("");

    MM.Panels.openModal(
      '<div class="modal-title">Daily Login Rewards 📅</div>' +
      '<div class="modal-body">' +
        '<div class="subtext" style="margin-bottom:10px;">' +
          (canClaim ? "Today's reward is ready to claim!" : "Next reward in <strong>" + formatCountdownMs(msUntilLocalMidnight()) + "</strong> (local time)") +
        '</div>' +
        '<div class="daily-cal-grid">' + cardsHtml + '</div>' +
      '</div>' +
      '<div class="modal-actions">' +
        '<button type="button" class="action-btn" id="btn-claim-daily-login" ' + (canClaim ? "" : "disabled") + '>' + (canClaim ? "Claim Today's Reward!" : "Come Back Tomorrow") + '</button>' +
        '<button type="button" class="action-btn neutral" id="modal-ok-btn">Close</button>' +
      '</div>'
    );

    document.getElementById("modal-ok-btn").onclick = function () { MM.Sound.playClick(); MM.Panels.closeModal(); };
    document.getElementById("btn-claim-daily-login").onclick = function () {
      var res = MM.Game.claimDailyLogin();
      if (!res.ok) return;
      MM.Sound.playReward();
      MM.UI.refreshAll();
      MM.Panels.showRewardModal(
        "Day " + res.entry.day + " Claimed!",
        res.entry.icon,
        '<p>' + res.entry.desc + '</p><p style="margin-top:8px;"><strong>' + MM.Game.formatRewardBundle(res.entry.reward) + '</strong></p>'
      );
      if (res.applied.levelsGained && res.applied.levelsGained.length) {
        setTimeout(function () { MM.Panels.showLevelUpModal(res.applied.levelsGained); }, 1000);
      }
    };
  }

  // Phase 5: Treasure Chest Vault & Opening Animation
  function showChestModal() {
    var st = MM.State.get();
    var order = ["common", "rare", "epic", "legendary"];
    var rows = order.map(function (key) {
      var def = MM.RETENTION.CHEST_TABLES[key];
      var count = st.chests[key] || 0;
      return '<div class="modal-row">' +
        '<div style="display:flex;gap:10px;align-items:center;">' +
          '<span style="font-size:28px;">' + def.icon + '</span>' +
          '<div><strong>' + def.name + ' <small class="rarity-pill">' + def.rarity + '</small></strong>' +
          '<div class="subtext">Owned: <b>' + count + '</b> • ' + def.oddsLabel + '</div></div>' +
        '</div>' +
        '<button type="button" class="action-btn purple" data-open-chest="' + key + '" ' + (count <= 0 ? "disabled" : "") + '>Open</button>' +
      '</div>';
    }).join("");

    MM.Panels.openModal(
      '<div class="modal-title">Treasure Chests 🧰</div>' +
      '<div class="modal-body">Earned from merges, quests, events, and the Lucky Spin. No paid randomized chests.<div style="margin-top:8px;">' + rows + '</div></div>' +
      '<div class="modal-actions"><button type="button" class="action-btn neutral" id="modal-ok-btn">Close</button></div>'
    );
    document.getElementById("modal-ok-btn").onclick = function () { MM.Sound.playClick(); MM.Panels.closeModal(); };

    document.querySelectorAll("[data-open-chest]").forEach(function (btn) {
      btn.onclick = function () {
        var cType = btn.getAttribute("data-open-chest");
        var def = MM.RETENTION.CHEST_TABLES[cType];
        MM.Sound.playPickup();
        MM.Panels.openModal(
          '<div class="modal-title">Opening ' + def.name + '...</div>' +
          '<div class="chest-shake">' + def.icon + '</div>' +
          '<div class="modal-body">Unlocking meadow treasures...</div>'
        );
        setTimeout(function () {
          var res = MM.Game.openChest(cType);
          if (!res.ok) { MM.Panels.closeModal(); return; }
          MM.Sound.playReward();
          MM.UI.refreshAll();
          MM.Panels.showRewardModal(
            def.name + " Opened!",
            "✨" + def.icon + "✨",
            'You received:<br><strong>' + MM.Game.formatRewardBundle(res.reward) + '</strong>'
          );
          if (res.applied.levelsGained && res.applied.levelsGained.length) {
            setTimeout(function () { MM.Panels.showLevelUpModal(res.applied.levelsGained); }, 1050);
          }
        }, 620);
      };
    });
  }

  function renderQuestsView() {
    document.querySelectorAll("[data-questsub]").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-questsub") === activeQuestSub);
      btn.onclick = function () {
        MM.Sound.playClick();
        activeQuestSub = btn.getAttribute("data-questsub");
        renderQuestsView();
      };
    });

    ["daily", "weekly", "achievements", "spin"].forEach(function (sub) {
      var el = document.getElementById("qpane-" + sub);
      if (el) el.hidden = sub !== activeQuestSub;
    });

    if (activeQuestSub === "daily") renderDailyMissionsPane();
    else if (activeQuestSub === "weekly") renderWeeklyPane();
    else if (activeQuestSub === "achievements") renderAchievementsPane();
    else renderSpinPane();
  }

  function renderDailyMissionsPane() {
    var st = MM.State.get();
    var pane = document.getElementById("qpane-daily");
    var html = '<div class="retention-head-card"><div><strong>Daily Missions</strong><div class="subtext">Resets in ' + formatCountdownMs(msUntilLocalMidnight()) + '</div></div>' +
      '<button type="button" class="action-btn amber" id="btn-open-cal-from-q">📅 7-Day Calendar</button></div>';

    html += '<div class="retention-list">' + st.dailyMissions.ids.map(function (id) {
      var m = MM.RETENTION.DAILY_MISSION_CONFIG.find(function (x) { return x.id === id; });
      if (!m) return "";
      var cur = Math.min(m.target, st.dailyMissions.progress[m.stat] || 0);
      var pct = Math.round((cur / m.target) * 100);
      var claimed = st.dailyMissions.claimedIds.indexOf(m.id) !== -1;
      var ready = !claimed && cur >= m.target;
      return '<div class="ret-card">' +
        '<div class="ret-top">' +
          '<div style="display:flex;gap:10px;align-items:center;">' +
            '<span class="ret-ico">' + m.icon + '</span>' +
            '<div><strong>' + m.title + '</strong><div class="subtext">' + m.desc + '</div>' +
            '<div class="task-reward-line">' + MM.Game.formatRewardBundle(m.reward) + '</div></div>' +
          '</div>' +
          (claimed
            ? '<span class="done-pill">✓ Claimed</span>'
            : '<button type="button" class="action-btn" data-claim-dm="' + m.id + '" ' + (ready ? "" : "disabled") + '>' + (ready ? "Claim!" : cur + "/" + m.target) + '</button>') +
        '</div>' +
        '<div class="xp-track"><div class="xp-fill" style="width:' + pct + '%;background:linear-gradient(90deg,#6FD058,#3E9A38)"></div></div>' +
      '</div>';
    }).join("") + '</div>';

    pane.innerHTML = html;
    document.getElementById("btn-open-cal-from-q").onclick = function () { MM.Sound.playClick(); showDailyLoginModal(); };
    pane.querySelectorAll("[data-claim-dm]").forEach(function (b) {
      b.onclick = function () {
        var r = MM.Game.claimDailyMission(b.getAttribute("data-claim-dm"));
        if (r.ok) {
          MM.Sound.playReward();
          MM.UI.toast("🎯 Mission Claimed: " + MM.Game.formatRewardBundle(r.mission.reward));
          if (r.applied.levelsGained && r.applied.levelsGained.length) MM.Panels.showLevelUpModal(r.applied.levelsGained);
          MM.UI.refreshAll();
        }
      };
    });
  }

  function renderWeeklyPane() {
    var st = MM.State.get();
    var pane = document.getElementById("qpane-weekly");
    var cfgs = MM.RETENTION.WEEKLY_MISSION_CONFIG;
    var doneCount = cfgs.filter(function (w) { return (st.weeklyChallenge.progress[w.stat] || 0) >= w.target; }).length;
    var bonusReady = MM.Game.canClaimWeeklyBonus();
    var bonusDone = st.weeklyChallenge.bonusClaimed;

    var html = '<div class="retention-head-card">' +
      '<div><strong>Weekly Gardener Challenge (' + st.weeklyChallenge.weekKey + ')</strong>' +
      '<div class="subtext">' + doneCount + ' / ' + cfgs.length + ' Objectives Complete • Bonus: Legendary Chest + 20 💎</div></div>' +
      (bonusDone
        ? '<span class="done-pill">✓ Master Claimed</span>'
        : '<button type="button" class="action-btn purple" id="btn-claim-weekly-bonus" ' + (bonusReady ? "" : "disabled") + '>Claim Grand Bonus</button>') +
    '</div>';

    html += '<div class="retention-list">' + cfgs.map(function (w) {
      var cur = Math.min(w.target, st.weeklyChallenge.progress[w.stat] || 0);
      var pct = Math.round((cur / w.target) * 100);
      var claimed = st.weeklyChallenge.claimedIds.indexOf(w.id) !== -1;
      var ready = !claimed && cur >= w.target;
      return '<div class="ret-card">' +
        '<div class="ret-top">' +
          '<div style="display:flex;gap:10px;align-items:center;">' +
            '<span class="ret-ico">' + w.icon + '</span>' +
            '<div><strong>' + w.title + '</strong>' +
            '<div class="task-reward-line">' + MM.Game.formatRewardBundle(w.reward) + '</div></div>' +
          '</div>' +
          (claimed
            ? '<span class="done-pill">✓ Claimed</span>'
            : '<button type="button" class="action-btn" data-claim-wm="' + w.id + '" ' + (ready ? "" : "disabled") + '>' + (ready ? "Claim!" : cur + "/" + w.target) + '</button>') +
        '</div>' +
        '<div class="xp-track"><div class="xp-fill" style="width:' + pct + '%;background:linear-gradient(90deg,#A78BFA,#7C3AED)"></div></div>' +
      '</div>';
    }).join("") + '</div>';

    pane.innerHTML = html;
    var bBtn = document.getElementById("btn-claim-weekly-bonus");
    if (bBtn) {
      bBtn.onclick = function () {
        var r = MM.Game.claimWeeklyBonus();
        if (r.ok) {
          MM.Sound.playReward();
          MM.Panels.showRewardModal("Weekly Master Bonus!", "👑", MM.Game.formatRewardBundle(r.bonus.reward));
          MM.UI.refreshAll();
        }
      };
    }
    pane.querySelectorAll("[data-claim-wm]").forEach(function (b) {
      b.onclick = function () {
        var r = MM.Game.claimWeeklyObjective(b.getAttribute("data-claim-wm"));
        if (r.ok) {
          MM.Sound.playReward();
          MM.UI.toast("🗓️ Weekly Reward: " + MM.Game.formatRewardBundle(r.objective.reward));
          MM.UI.refreshAll();
        }
      };
    });
  }

  function renderAchievementsPane() {
    var st = MM.State.get();
    var pane = document.getElementById("qpane-achievements");
    var all = MM.RETENTION.ACHIEVEMENTS;
    var unlockedTotal = all.filter(function (a) { return MM.Game.getAchievementStat(a.stat) >= a.target; }).length;

    var categories = ["Merge Master", "Garden Builder", "Collector", "Adventurer", "Economy"];
    var html = '<div class="retention-head-card"><div><strong>Achievements Overview</strong>' +
      '<div class="subtext">Earned strictly from your real meadow activity.</div></div>' +
      '<span class="garden-overall-pill">' + unlockedTotal + ' / ' + all.length + ' Unlocked</span></div>';

    categories.forEach(function (cat) {
      var list = all.filter(function (a) { return a.category === cat; });
      html += '<div class="ach-cat-title">' + cat + '</div><div class="retention-list">';
      html += list.map(function (a) {
        var cur = Math.min(a.target, MM.Game.getAchievementStat(a.stat));
        var pct = Math.round((cur / a.target) * 100);
        var unlocked = cur >= a.target;
        var claimed = st.achievementsClaimed.indexOf(a.id) !== -1;
        return '<div class="ret-card ' + (unlocked ? "unlocked" : "") + '">' +
          '<div class="ret-top">' +
            '<div style="display:flex;gap:10px;align-items:center;">' +
              '<span class="ret-ico ' + (unlocked ? "" : "muted-ico") + '">' + a.icon + '</span>' +
              '<div><strong>' + a.title + '</strong><div class="subtext">' + a.desc + '</div>' +
              '<div class="task-reward-line">' + MM.Game.formatRewardBundle(a.reward) + '</div></div>' +
            '</div>' +
            (claimed
              ? '<span class="done-pill">✓ Claimed</span>'
              : '<button type="button" class="action-btn amber" data-claim-ach="' + a.id + '" ' + (unlocked ? "" : "disabled") + '>' + (unlocked ? "Claim!" : cur + "/" + a.target) + '</button>') +
          '</div>' +
          '<div class="xp-track"><div class="xp-fill" style="width:' + pct + '%"></div></div>' +
        '</div>';
      }).join("") + '</div>';
    });

    pane.innerHTML = html;
    pane.querySelectorAll("[data-claim-ach]").forEach(function (b) {
      b.onclick = function () {
        var r = MM.Game.claimAchievement(b.getAttribute("data-claim-ach"));
        if (r.ok) {
          MM.Sound.playReward();
          MM.Panels.showRewardModal("Achievement Unlocked!", r.achievement.icon, r.achievement.title + "<br><strong>" + MM.Game.formatRewardBundle(r.achievement.reward) + "</strong>");
          MM.UI.refreshAll();
        }
      };
    });
  }

  function renderSpinPane() {
    var st = MM.State.get();
    var pane = document.getElementById("qpane-spin");
    var segs = MM.RETENTION.SPIN_SEGMENTS;
    var sliceDeg = 360 / segs.length;
    var hasFree = st.spin.lastFreeSpinDate !== MM.State.todayKey();
    var tickets = st.spin.tickets || 0;

    var conic = segs.map(function (s, i) {
      return s.color + " " + (i * sliceDeg) + "deg " + ((i + 1) * sliceDeg) + "deg";
    }).join(", ");

    var labels = segs.map(function (s, i) {
      var ang = i * sliceDeg + sliceDeg / 2;
      return '<div style="position:absolute;left:50%;top:50%;transform:rotate(' + ang + 'deg) translateY(-76px);transform-origin:0 0;font-size:11px;font-weight:900;white-space:nowrap;margin-left:-18px;">' + s.label + '</div>';
    }).join("");

    var historyHtml = st.spin.history.length
      ? st.spin.history.slice(0, 4).map(function (h) { return '<span class="hist-pill">' + h.label + '</span>'; }).join("")
      : '<span class="subtext">No spins yet today</span>';

    pane.innerHTML =
      '<div class="wheel-card">' +
        '<h3>Daily Lucky Spin 🎡</h3>' +
        '<div class="subtext">1 free spin every calendar day + Spin Tickets earned from missions &amp; events (no paid spins).</div>' +
        '<div class="wheel-stage">' +
          '<div class="wheel-pointer"></div>' +
          '<div class="wheel-disc" id="lucky-wheel-disc" style="background:conic-gradient(' + conic + ');transform:rotate(' + wheelAngle + 'deg);">' + labels + '</div>' +
          '<div class="wheel-center">🌸</div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">' +
          '<button type="button" class="action-btn" id="btn-spin-free" ' + (hasFree && !wheelSpinning ? "" : "disabled") + '>Free Daily Spin</button>' +
          '<button type="button" class="action-btn purple" id="btn-spin-ticket" ' + (tickets > 0 && !wheelSpinning ? "" : "disabled") + '>Use Ticket (' + tickets + ')</button>' +
        '</div>' +
        '<div style="margin-top:8px;"><strong style="font-size:11px;">Recent Spins:</strong> ' + historyHtml + '</div>' +
      '</div>';

    function triggerSpin(useTicket) {
      if (wheelSpinning) return;
      // Outcome computed & saved by game engine BEFORE visual rotation!
      var res = MM.Game.spinLuckyWheel(useTicket);
      if (!res.ok) return;
      wheelSpinning = true;
      var targetCenter = res.index * sliceDeg + sliceDeg / 2;
      wheelAngle = wheelAngle + 360 * 5 + (360 - (wheelAngle % 360)) + (360 - targetCenter);
      var disc = document.getElementById("lucky-wheel-disc");
      disc.style.transform = "rotate(" + wheelAngle + "deg)";
      var ticks = 0;
      var iv = setInterval(function () {
        MM.Sound.playClick();
        if (++ticks > 14) clearInterval(iv);
      }, 220);

      setTimeout(function () {
        wheelSpinning = false;
        MM.Sound.playReward();
        MM.Panels.showRewardModal("Lucky Spin Prize!", "🎡", "Landed on <b>" + res.segment.label + "</b><br><strong>" + MM.Game.formatRewardBundle(res.segment.reward) + "</strong>");
        MM.UI.refreshAll();
      }, 4200);
    }

    document.getElementById("btn-spin-free").onclick = function () { triggerSpin(false); };
    document.getElementById("btn-spin-ticket").onclick = function () { triggerSpin(true); };
  }

  // Phase 7-9: Configurable Seasonal Live Events + Collection + Track
  function renderEventsView() {
    var st = MM.State.get();
    var container = document.getElementById("events-container");
    var events = MM.RETENTION.EVENTS_CONFIG;
    var ev = events.find(function (e) { return e.id === st.liveEvents.activeEventId; }) || events[0];
    var status = MM.Game.getEventStatus(ev);
    var es = MM.Game.ensureEventState(ev.id);

    var tabsHtml = '<div class="garden-area-tabs">' + events.map(function (item) {
      var stItem = MM.Game.getEventStatus(item);
      var badge = stItem === "active" ? "LIVE" : (stItem === "upcoming" ? "SOON" : "ENDED");
      return '<button type="button" class="garden-area-tab ' + (item.id === ev.id ? "active" : "") + '" data-ev-pick="' + item.id + '">' +
        item.icon + ' ' + item.title + ' <small>' + badge + '</small></button>';
    }).join("") + '</div>';

    var timeText = status === "active"
      ? "Ends in " + formatCountdownMs(ev.endAt - Date.now())
      : (status === "upcoming" ? "Starts in " + formatCountdownMs(ev.startAt - Date.now()) : "Event Ended — Permanent rewards kept!");

    var bannerHtml = '<div class="event-banner ' + ev.themeClass + '">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
        '<span class="ev-status-pill">' + status.toUpperCase() + '</span>' +
        '<span style="font-size:11.5px;font-weight:800;">' + timeText + '</span>' +
      '</div>' +
      '<h2 style="margin:6px 0 4px;font-size:20px;">' + ev.icon + ' ' + ev.title + '</h2>' +
      '<p style="font-size:12.5px;opacity:0.95;">' + ev.description + '</p>' +
      '<div style="margin-top:8px;font-weight:900;font-size:14px;">' + ev.pointsName + ': ' + es.points + '</div>' +
    '</div>';

    // Event Collection Book
    var dec = MM.CATALOG.DECORATIONS[ev.decorationId];
    var colHtml = '<div class="ret-card" style="gap:8px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;">' +
        '<strong>' + ev.icon + ' Seasonal Collection (' + es.collectibles.length + '/' + ev.collectibles.length + ')</strong>' +
        '<span class="subtext">Bonus: ' + (dec ? dec.icon + " " + dec.name : "") + '</span>' +
      '</div>' +
      '<div class="ev-col-grid">' + ev.collectibles.map(function (c) {
        var found = es.collectibles.indexOf(c.id) !== -1;
        return '<div class="ev-col-item ' + (found ? "" : "locked") + '">' +
          '<div class="ev-col-svg">' + MM.SVG.getCollectibleSVG(c.color, ev.id) + '</div>' +
          '<div style="font-size:10px;font-weight:800;text-align:center;">' + (found ? c.name : "???") + '</div>' +
        '</div>';
      }).join("") + '</div>' +
    '</div>';

    // Event Progression Track
    var trackHtml = '<div class="ach-cat-title">Event Progression Track</div><div class="retention-list">' +
      ev.track.map(function (node) {
        var claimed = es.claimedTrack.indexOf(node.level) !== -1;
        var ready = status === "active" && !claimed && es.points >= node.points;
        var pct = Math.min(100, Math.round((es.points / node.points) * 100));
        return '<div class="ret-card">' +
          '<div class="ret-top">' +
            '<div><strong>Level ' + node.level + ' (' + node.points + ' ' + ev.pointsName + ')</strong>' +
            '<div class="task-reward-line">' + node.label + '</div></div>' +
            (claimed
              ? '<span class="done-pill">✓ Claimed</span>'
              : '<button type="button" class="action-btn" data-claim-evtrack="' + node.level + '" ' + (ready ? "" : "disabled") + '>' + (status !== "active" ? status.toUpperCase() : (ready ? "Claim!" : es.points + "/" + node.points)) + '</button>') +
          '</div>' +
          '<div class="xp-track"><div class="xp-fill" style="width:' + pct + '%"></div></div>' +
        '</div>';
      }).join("") + '</div>';

    // Event Missions
    var misHtml = '<div class="ach-cat-title">Event Missions</div><div class="retention-list">' +
      ev.missions.map(function (m) {
        var cur = Math.min(m.target, es.missionProgress[m.stat] || 0);
        var claimed = es.claimedMissions.indexOf(m.id) !== -1;
        var ready = status === "active" && !claimed && cur >= m.target;
        var pct = Math.round((cur / m.target) * 100);
        return '<div class="ret-card">' +
          '<div class="ret-top">' +
            '<div><strong>' + m.title + '</strong>' +
            '<div class="task-reward-line">+' + m.points + ' ' + ev.pointsName + ' • ' + MM.Game.formatRewardBundle(m.reward) + '</div></div>' +
            (claimed
              ? '<span class="done-pill">✓ Claimed</span>'
              : '<button type="button" class="action-btn amber" data-claim-evmis="' + m.id + '" ' + (ready ? "" : "disabled") + '>' + (status !== "active" ? status.toUpperCase() : (ready ? "Claim!" : cur + "/" + m.target)) + '</button>') +
          '</div>' +
          '<div class="xp-track"><div class="xp-fill" style="width:' + pct + '%"></div></div>' +
        '</div>';
      }).join("") + '</div>';

    container.innerHTML = tabsHtml + bannerHtml + colHtml + trackHtml + misHtml;

    container.querySelectorAll("[data-ev-pick]").forEach(function (b) {
      b.onclick = function () {
        MM.Sound.playClick();
        st.liveEvents.activeEventId = b.getAttribute("data-ev-pick");
        MM.State.save();
        renderEventsView();
      };
    });
    container.querySelectorAll("[data-claim-evtrack]").forEach(function (b) {
      b.onclick = function () {
        var lvl = parseInt(b.getAttribute("data-claim-evtrack"), 10);
        var r = MM.Game.claimEventTrackLevel(ev.id, lvl);
        if (r.ok) {
          MM.Sound.playReward();
          MM.UI.toast(ev.icon + " Event Level " + lvl + " Claimed!");
          MM.UI.refreshAll();
        }
      };
    });
    container.querySelectorAll("[data-claim-evmis]").forEach(function (b) {
      b.onclick = function () {
        var r = MM.Game.claimEventMission(ev.id, b.getAttribute("data-claim-evmis"));
        if (r.ok) {
          MM.Sound.playReward();
          MM.UI.toast(ev.icon + " Mission Complete! +" + r.mission.points + " " + ev.pointsName);
          MM.UI.refreshAll();
        }
      };
    });
  }

  MM.RetentionUI = {
    showDailyLoginModal: showDailyLoginModal,
    showChestModal: showChestModal,
    renderQuestsView: renderQuestsView,
    renderEventsView: renderEventsView
  };
})(window);

(function (global) {
  "use strict";

  var MM = global.MergeMeadow = global.MergeMeadow || {};

  var TUTORIAL_STEPS = [
    {
      title: "Welcome to the 5×5 Meadow!",
      desc: "This cozy 5×5 grid is where seeds sprout and evolve into rare botanical wonders.",
      btnLabel: "Next",
      focusId: "board-frame"
    },
    {
      title: "Plant a Seed",
      desc: "Tap the green Plant Seed button below to sprout a fresh seed onto an empty cell.",
      btnLabel: null, // waits for user action
      focusId: "btn-spawn"
    },
    {
      title: "Merge Matching Plants",
      desc: "Drag one matching plant onto another (or tap one, then tap its highlighted match) to merge them!",
      btnLabel: null, // waits for first merge
      focusId: null
    },
    {
      title: "First Merge Complete!",
      desc: "Wonderful! Every time two identical objects merge, they evolve into the next tier.",
      btnLabel: "Next",
      focusId: "board-frame"
    },
    {
      title: "Earn Coins & XP",
      desc: "Each merge awards Coins and XP. Fill your XP bar to level up and earn precious Gems!",
      btnLabel: "Claim Gift",
      focusId: "res-coins"
    },
    {
      title: "First Milestone Celebrated!",
      desc: "You earned +25 🪙 and +1 💎 to start your garden journey. Have fun merging!",
      btnLabel: "Finish Tutorial",
      focusId: null
    }
  ];

  function openModal(html) {
    document.getElementById("modal-card").innerHTML = html;
    document.getElementById("modal-back").hidden = false;
  }

  function closeModal() {
    document.getElementById("modal-back").hidden = true;
  }

  function showRewardModal(title, icon, bodyHtml) {
    openModal(
      '<div class="modal-title">' + title + '</div>' +
      '<div style="font-size:52px;margin:10px 0;">' + icon + '</div>' +
      '<div class="modal-body">' + bodyHtml + '</div>' +
      '<div class="modal-actions"><button type="button" class="action-btn" id="modal-ok-btn">Continue</button></div>'
    );
    document.getElementById("modal-ok-btn").onclick = function () {
      MM.Sound.playClick();
      closeModal();
    };
  }

  function showLevelUpModal(levels) {
    var top = levels[levels.length - 1];
    var gems = levels.reduce(function (s, x) { return s + x.gems; }, 0);
    var energy = levels.reduce(function (s, x) { return s + x.energy; }, 0);
    MM.Sound.playLevelUp();
    showRewardModal(
      "Level " + top.level + " Reached! 🎉",
      "⭐",
      "Your meadow magic grew stronger!<br><strong>+" + gems + " 💎 Gems &amp; +" + energy + " ⚡ Energy</strong>"
    );
  }

  function showWelcomeScreen() {
    var st = MM.State.get();
    document.getElementById("welcome-logo").innerHTML = MM.SVG.getLogoSVG();
    var metaEl = document.getElementById("welcome-meta");
    var btnLabel = document.getElementById("welcome-play-label");
    var subEl = document.getElementById("welcome-subtitle");

    if (st.tutorialCompleted || st.stats.totalMerges > 0) {
      metaEl.textContent = "Level " + st.level + " • " + st.coins + " 🪙 • " + st.discovered.length + "/" + MM.CATALOG.TIERS.length + " Discovered";
      subEl.textContent = "Welcome back, " + st.profile.name + "! Your meadow is waiting.";
      btnLabel.textContent = "Continue Playing";
    } else {
      metaEl.textContent = "";
      subEl.textContent = "Plant seeds, merge matching blooms, and grow your cozy garden.";
      btnLabel.textContent = "Start Gardening";
    }
    document.getElementById("welcome-overlay").hidden = false;
  }

  function hideWelcomeScreen() {
    document.getElementById("welcome-overlay").hidden = true;
  }

  function clearTutorialHighlights() {
    document.querySelectorAll(".tutorial-focus").forEach(function (el) {
      el.classList.remove("tutorial-focus");
    });
  }

  function renderTutorial() {
    var st = MM.State.get();
    var banner = document.getElementById("tutorial-banner");
    clearTutorialHighlights();

    if (st.tutorialCompleted) {
      banner.hidden = true;
      return;
    }

    var stepIdx = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, st.tutorialStep));
    var step = TUTORIAL_STEPS[stepIdx];
    banner.hidden = false;
    document.getElementById("tut-step-pill").textContent = "Step " + (stepIdx + 1) + " of " + TUTORIAL_STEPS.length;
    document.getElementById("tut-title").textContent = step.title;
    document.getElementById("tut-desc").textContent = step.desc;

    var nextBtn = document.getElementById("btn-tut-next");
    if (step.btnLabel) {
      nextBtn.hidden = false;
      nextBtn.textContent = step.btnLabel;
    } else {
      nextBtn.hidden = true;
    }

    if (step.focusId) {
      var target = document.getElementById(step.focusId);
      if (target) target.classList.add("tutorial-focus");
    }

    if (stepIdx === 2) {
      var pairs = MM.Game.findMergePairs();
      if (pairs.length) MM.Board.highlightPair(pairs[0].a, pairs[0].b);
    }
  }

  function completeTutorial() {
    var st = MM.State.get();
    if (!st.tutorialCompleted) {
      st.tutorialCompleted = true;
      st.tutorialStep = TUTORIAL_STEPS.length;
      MM.State.save();
    }
    clearTutorialHighlights();
    document.getElementById("tutorial-banner").hidden = true;
  }

  function advanceTutorial(expectedStep) {
    var st = MM.State.get();
    if (st.tutorialCompleted) return;
    if (typeof expectedStep === "number" && st.tutorialStep !== expectedStep) return;

    if (st.tutorialStep === 4) {
      // Grant starter milestone celebration bonus once
      st.coins += 25;
      st.gems += 1;
      st.stats.totalCoinsEarned += 25;
      MM.Sound.playReward();
    }

    st.tutorialStep += 1;
    if (st.tutorialStep >= TUTORIAL_STEPS.length) {
      completeTutorial();
    } else {
      MM.State.save();
      renderTutorial();
    }
    MM.UI.refreshAll();
  }

  function showShopModal() {
    MM.UI.switchMode("shop");
  }

  function showAlmanacModal() {
    var st = MM.State.get();
    var cards = MM.CATALOG.TIERS.map(function (t) {
      var known = st.discovered.indexOf(t.id) !== -1;
      return '<div class="almanac-cell">' +
        '<div class="almanac-art tier-' + t.id + (known ? "" : " locked") + '">' + MM.SVG.getTierSVG(t.id) + '</div>' +
        '<strong style="font-size:12px;">' + (known ? t.name : "???") + '</strong>' +
        '<span class="subtext">' + (known ? ("Tier " + (t.id + 1) + " • +" + t.coins + " 🪙") : "Undiscovered") + '</span>' +
      '</div>';
    }).join("");

    openModal(
      '<div class="modal-title">Plant Progression (' + st.discovered.length + '/' + MM.CATALOG.TIERS.length + ')</div>' +
      '<div class="modal-body">Discover every bloom by merging identical items on the board.<div class="almanac-grid">' + cards + '</div></div>' +
      '<div class="modal-actions"><button type="button" class="action-btn" id="modal-ok-btn">Back to Board</button></div>'
    );
    document.getElementById("modal-ok-btn").onclick = function () {
      MM.Sound.playClick();
      closeModal();
    };
  }

  function showSettingsModal() {
    var st = MM.State.get();
    var s = st.settings;
    openModal(
      '<div class="modal-title">Settings ⚙️</div>' +
      '<div class="modal-body">' +
        '<div class="modal-row"><div><strong>Sound Effects</strong><div class="subtext">Volume &amp; mute</div></div>' +
          '<div style="display:flex;align-items:center;gap:8px;">' +
            '<input type="range" id="rng-sfx" min="0" max="100" value="' + Math.round(s.sfxVolume * 100) + '" style="width:90px;">' +
            '<button type="button" class="toggle-btn ' + (!s.sfxMuted ? "on" : "") + '" id="btn-mute-sfx">' + (s.sfxMuted ? "MUTED" : "ON") + '</button>' +
          '</div></div>' +
        '<div class="modal-row"><div><strong>Background Music</strong><div class="subtext">Cozy garden melody</div></div>' +
          '<div style="display:flex;align-items:center;gap:8px;">' +
            '<input type="range" id="rng-music" min="0" max="100" value="' + Math.round(s.musicVolume * 100) + '" style="width:90px;">' +
            '<button type="button" class="toggle-btn ' + (!s.musicMuted ? "on" : "") + '" id="btn-mute-music">' + (s.musicMuted ? "MUTED" : "ON") + '</button>' +
          '</div></div>' +
        '<div class="modal-row"><div><strong>Reduced Motion</strong><div class="subtext">Minimize particle &amp; sky animations</div></div>' +
          '<button type="button" class="toggle-btn ' + (s.reducedMotion ? "on" : "") + '" id="btn-reduced-motion">' + (s.reducedMotion ? "ON" : "OFF") + '</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px;">' +
          '<button type="button" class="action-btn amber" id="btn-replay-tut">Replay Tutorial</button>' +
          '<button type="button" class="action-btn danger" id="btn-reset-save">Reset Save</button>' +
        '</div>' +
      '</div>' +
      '<div class="modal-actions"><button type="button" class="action-btn" id="modal-ok-btn">Done</button></div>'
    );

    document.getElementById("rng-sfx").oninput = function (e) {
      s.sfxVolume = Number(e.target.value) / 100;
      MM.State.save();
    };
    document.getElementById("rng-music").oninput = function (e) {
      s.musicVolume = Number(e.target.value) / 100;
      MM.State.save();
    };
    document.getElementById("btn-mute-sfx").onclick = function () {
      s.sfxMuted = !s.sfxMuted;
      MM.State.save();
      showSettingsModal();
    };
    document.getElementById("btn-mute-music").onclick = function () {
      s.musicMuted = !s.musicMuted;
      MM.State.save();
      showSettingsModal();
    };
    document.getElementById("btn-reduced-motion").onclick = function () {
      s.reducedMotion = !s.reducedMotion;
      MM.State.save();
      MM.UI.applySettings();
      showSettingsModal();
    };
    document.getElementById("btn-replay-tut").onclick = function () {
      MM.Sound.playClick();
      st.tutorialCompleted = false;
      st.tutorialStep = 0;
      MM.State.save();
      closeModal();
      renderTutorial();
    };
    document.getElementById("btn-reset-save").onclick = function () {
      if (!global.confirm("Reset all Merge Meadow progress and start fresh?")) return;
      MM.State.resetProgress();
      closeModal();
      MM.UI.refreshAll();
      renderTutorial();
      MM.UI.toast("Fresh meadow started!");
    };
    document.getElementById("modal-ok-btn").onclick = function () {
      MM.Sound.playClick();
      closeModal();
    };
  }

  function showPauseModal() {
    MM.UI.setPaused(true);
    openModal(
      '<div class="modal-title">Game Paused ⏸️</div>' +
      '<div class="modal-body">Take a breather in the meadow. Your progress is safely saved.</div>' +
      '<div class="modal-actions">' +
        '<button type="button" class="action-btn" id="btn-resume-game">Resume</button>' +
        '<button type="button" class="action-btn amber" id="btn-pause-settings">Settings</button>' +
        '<button type="button" class="action-btn neutral" id="btn-pause-welcome">Title Screen</button>' +
      '</div>'
    );
    document.getElementById("btn-resume-game").onclick = function () {
      MM.Sound.playClick();
      closeModal();
      MM.UI.setPaused(false);
    };
    document.getElementById("btn-pause-settings").onclick = function () {
      MM.Sound.playClick();
      MM.UI.setPaused(false);
      showSettingsModal();
    };
    document.getElementById("btn-pause-welcome").onclick = function () {
      MM.Sound.playClick();
      closeModal();
      MM.UI.setPaused(false);
      showWelcomeScreen();
    };
  }

  function showProfileModal() {
    var st = MM.State.get();
    var avatars = MM.CATALOG.AVATARS.map(function (av) {
      return '<button type="button" class="hdr-icon-btn" data-pick-av="' + av + '" style="' +
        (st.profile.avatar === av ? "outline:3px solid #3C8B3E;" : "") + '">' + av + '</button>';
    }).join("");

    openModal(
      '<div class="modal-title">Gardener Profile</div>' +
      '<div class="modal-body">' +
        '<div style="margin-bottom:10px;"><strong>Name</strong><br>' +
        '<input id="inp-name" maxlength="16" value="' + st.profile.name.replace(/"/g, "&quot;") + '" ' +
        'style="margin-top:4px;padding:8px 12px;border-radius:12px;border:1.5px solid #D6C3A3;font-family:inherit;font-weight:800;text-align:center;width:80%;"></div>' +
        '<div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-bottom:12px;">' + avatars + '</div>' +
        '<div style="background:#FFF;border-radius:14px;padding:10px;text-align:left;font-size:12px;">' +
          '<strong>Stats &amp; Competitive Profile</strong><br>' +
          '• Level: ' + st.level + ' • Friend Code: <b>' + (st.social ? st.social.friendCode : "-") + '</b><br>' +
          '• Weekly Score: ' + (MM.Platform ? MM.Platform.Competitive.computeWeeklyScore() : 0) + ' pts<br>' +
          '• Total Merges: ' + st.stats.totalMerges + '<br>' +
          '• Orders Delivered: ' + (st.stats.ordersCompleted || 0) + '<br>' +
          '• Garden Tasks Restored: ' + (st.stats.tasksRestored || 0) + '<br>' +
          '• Discovered Plants: ' + st.discovered.length + ' / ' + MM.CATALOG.TIERS.length + '<br>' +
          '• Cosmetics &amp; Decor Unlocked: ' + ((st.decorationsUnlocked ? st.decorationsUnlocked.length : 0) + (st.cosmeticsUnlocked ? st.cosmeticsUnlocked.length : 0)) +
        '</div>' +
      '</div>' +
      '<div class="modal-actions">' +
        '<button type="button" class="action-btn" id="btn-save-prof">Save</button>' +
        '<button type="button" class="action-btn neutral" id="modal-ok-btn">Close</button>' +
      '</div>'
    );
    document.querySelectorAll("[data-pick-av]").forEach(function (b) {
      b.onclick = function () {
        st.profile.avatar = b.getAttribute("data-pick-av");
        MM.State.save();
        MM.UI.refreshAll();
        showProfileModal();
      };
    });
    document.getElementById("btn-save-prof").onclick = function () {
      var val = document.getElementById("inp-name").value.trim();
      if (val) st.profile.name = val;
      MM.State.save();
      MM.UI.refreshAll();
      closeModal();
      MM.UI.toast("Profile saved!");
    };
    document.getElementById("modal-ok-btn").onclick = closeModal;
  }

  function showInsufficientEnergyModal() {
    openModal(
      '<div class="modal-title">Out of Energy! ⚡</div>' +
      '<div class="modal-body">Energy refills automatically every 20 seconds, or you can claim a Free Bonus or visit the Shop!</div>' +
      '<div class="modal-actions">' +
        '<button type="button" class="action-btn purple" id="btn-ie-bonus">Free Bonus</button>' +
        '<button type="button" class="action-btn amber" id="btn-ie-shop">Open Shop</button>' +
        '<button type="button" class="action-btn neutral" id="modal-ok-btn">Wait</button>' +
      '</div>'
    );
    document.getElementById("btn-ie-bonus").onclick = function () {
      closeModal();
      document.getElementById("btn-ad").click();
    };
    document.getElementById("btn-ie-shop").onclick = function () {
      closeModal();
      showShopModal();
    };
    document.getElementById("modal-ok-btn").onclick = closeModal;
  }

  MM.Panels = {
    openModal: openModal,
    closeModal: closeModal,
    showRewardModal: showRewardModal,
    showLevelUpModal: showLevelUpModal,
    showWelcomeScreen: showWelcomeScreen,
    hideWelcomeScreen: hideWelcomeScreen,
    renderTutorial: renderTutorial,
    advanceTutorial: advanceTutorial,
    completeTutorial: completeTutorial,
    showShopModal: showShopModal,
    showAlmanacModal: showAlmanacModal,
    showSettingsModal: showSettingsModal,
    showPauseModal: showPauseModal,
    showProfileModal: showProfileModal,
    showInsufficientEnergyModal: showInsufficientEnergyModal
  };
})(window);

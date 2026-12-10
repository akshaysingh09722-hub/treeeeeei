(function (global) {
  "use strict";

  var MM = global.MergeMeadow = global.MergeMeadow || {};

  function hasProp(completedTasks, area, propName) {
    for (var i = 0; i < area.tasks.length; i++) {
      if (area.tasks[i].prop === propName && completedTasks.indexOf(area.tasks[i].id) !== -1) {
        return true;
      }
    }
    return false;
  }

  function renderAreaDioramaSVG(area, unlocked, completedTasks) {
    var has = function (p) { return unlocked && hasProp(completedTasks, area, p); };
    var p = [];
    var st = MM.State.get();
    var hasCos = function (id) { return (st.cosmeticsUnlocked || []).indexOf(id) !== -1; };
    var skyTop = hasCos("twilight_theme") ? "#312E81" : area.skyTop;
    var skyBottom = hasCos("twilight_theme") ? "#C084FC" : area.skyBottom;

    p.push('<svg viewBox="0 0 420 230" preserveAspectRatio="xMidYMid slice">');
    p.push('<defs>' +
      '<linearGradient id="gsky_' + area.id + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="' + skyTop + '"/>' +
        '<stop offset="100%" stop-color="' + skyBottom + '"/>' +
      '</linearGradient>' +
    '</defs>');
    p.push('<rect width="420" height="230" fill="url(#gsky_' + area.id + ')"/>');
    p.push('<circle cx="360" cy="44" r="22" fill="#FEF08A" opacity="0.88"/>');
    p.push('<ellipse cx="90" cy="40" rx="34" ry="11" fill="rgba(255,255,255,0.65)"/>');
    p.push('<ellipse cx="112" cy="35" rx="18" ry="10" fill="rgba(255,255,255,0.65)"/>');
    p.push('<ellipse cx="245" cy="52" rx="26" ry="9" fill="rgba(255,255,255,0.5)"/>');

    // Ground shifts from dry/damaged to lush as restored
    var groundColor = area.dryGround;
    if (area.id === "blossom_meadow" && has("lushGrass")) groundColor = area.lushGround;
    else if (area.id === "crystal_pond" && has("pondPlants")) groundColor = area.lushGround;
    else if (area.id === "enchanted_forest" && has("magicTrees")) groundColor = area.lushGround;
    else if (area.id === "sunflower_hills" && has("farmPlot")) groundColor = area.lushGround;
    else if (area.id === "fairy_sanctuary" && has("glowTrees")) groundColor = area.lushGround;

    p.push('<path d="M0 140 Q110 116 220 138 T420 130 L420 230 L0 230 Z" fill="' + groundColor + '" opacity="0.85"/>');
    p.push('<path d="M0 164 Q140 144 290 164 T420 156 L420 230 L0 230 Z" fill="' + groundColor + '"/>');

    if (area.id === "blossom_meadow") {
      // Rocks / fallen branches before cleared
      if (!has("cleared")) {
        p.push('<ellipse cx="95" cy="186" rx="14" ry="8" fill="#9CA3AF" stroke="#6B7280" stroke-width="1.5"/>');
        p.push('<ellipse cx="115" cy="192" rx="10" ry="6" fill="#6B7280"/>');
        p.push('<path d="M250 185 L295 176 M268 180 L282 190" stroke="#78350F" stroke-width="4" stroke-linecap="round"/>');
      }
      // Wooden path
      if (has("butterflies")) {
        p.push('<ellipse cx="145" cy="204" rx="20" ry="6" fill="#D6C7B2" stroke="#A6957D" stroke-width="1.4"/>');
        p.push('<ellipse cx="185" cy="190" rx="18" ry="5.5" fill="#E3D5C1" stroke="#A6957D" stroke-width="1.4"/>');
        p.push('<ellipse cx="225" cy="178" rx="15" ry="5" fill="#D6C7B2" stroke="#A6957D" stroke-width="1.4"/>');
      }
      // Cottage (damaged vs restored)
      if (has("cottage")) {
        p.push('<g class="garden-hotspot" data-hotspot="cottage"><rect x="268" y="108" width="76" height="54" rx="4" fill="#FFF7ED" stroke="#92400E" stroke-width="2"/>');
        p.push('<polygon points="260,112 306,76 352,112" fill="#EF4444" stroke="#991B1B" stroke-width="2"/>');
        p.push('<rect x="296" y="130" width="18" height="32" rx="3" fill="#B45309"/>');
        p.push('<rect x="276" y="122" width="14" height="14" rx="2" fill="#FDE047" stroke="#92400E" stroke-width="1.5"/></g>');
      } else {
        p.push('<rect x="268" y="114" width="76" height="48" rx="3" fill="#D6C7B2" stroke="#78716C" stroke-width="2"/>');
        p.push('<polygon points="262,116 306,86 350,116" fill="#A8A29E" stroke="#57534E" stroke-width="2"/>');
        p.push('<rect x="296" y="132" width="18" height="30" fill="#78716C"/>');
      }
      // Fence (broken vs repaired)
      if (has("fence")) {
        p.push('<path d="M24 154 H185 M24 166 H185" stroke="#B45309" stroke-width="4"/>');
        [34, 68, 102, 136, 170].forEach(function (fx) {
          p.push('<rect x="' + fx + '" y="142" width="8" height="32" rx="2" fill="#D97706" stroke="#92400E" stroke-width="1.2"/>');
        });
      } else {
        p.push('<path d="M28 158 L84 164 M118 160 L165 153" stroke="#92400E" stroke-width="3.5" stroke-dasharray="14 6"/>');
        p.push('<rect x="36" y="146" width="7" height="28" transform="rotate(-10 36 146)" fill="#A16207"/>');
        p.push('<rect x="136" y="146" width="7" height="28" transform="rotate(14 136 146)" fill="#A16207"/>');
      }
      // Flower beds & flowers
      if (has("flowerBeds")) {
        p.push('<rect x="44" y="178" width="94" height="20" rx="6" fill="#854D0E" stroke="#451A03" stroke-width="1.5"/>');
      }
      if (has("flowers")) {
        [58, 78, 98, 118, 355, 380].forEach(function (fx, idx) {
          var fy = idx < 4 ? 178 : 186;
          p.push('<circle cx="' + fx + '" cy="' + fy + '" r="6" fill="' + (idx % 2 ? "#F472B6" : "#FBBF24") + '"/><circle cx="' + fx + '" cy="' + fy + '" r="2.2" fill="#FFF"/>');
        });
      }
      if (has("butterflies")) {
        p.push('<g class="butterfly-fly"><circle cx="140" cy="108" r="5" fill="#F472B6"/><circle cx="147" cy="108" r="5" fill="#FDE047"/></g>');
        p.push('<g class="butterfly-fly" style="animation-delay:-3s"><circle cx="220" cy="96" r="5" fill="#60A5FA"/><circle cx="227" cy="96" r="5" fill="#C084FC"/></g>');
      }
    } else if (area.id === "crystal_pond") {
      // Pond basin (muddy vs blue)
      var pondFill = has("blueWater") ? "#38BDF8" : "#9CA382";
      p.push('<ellipse cx="215" cy="176" rx="140" ry="36" fill="' + pondFill + '" stroke="' + (has("blueWater") ? "#BAE6FD" : "#78716C") + '" stroke-width="3"/>');
      if (has("blueWater")) {
        p.push('<ellipse class="water-shimmer" cx="200" cy="176" rx="70" ry="12" fill="none" stroke="#E0F2FE" stroke-width="2"/>');
      }
      if (has("pondPlants")) {
        p.push('<path d="M62 178 Q56 142 66 130 M74 178 Q82 146 76 132 M352 178 Q346 144 358 134" stroke="#15803D" stroke-width="4" stroke-linecap="round" fill="none"/>');
      }
      if (has("waterLilies")) {
        p.push('<ellipse cx="152" cy="176" rx="15" ry="6" fill="#4ADE80"/><circle cx="152" cy="172" r="5" fill="#F9A8D4"/>');
        p.push('<ellipse cx="272" cy="184" rx="16" ry="6" fill="#4ADE80"/><circle cx="272" cy="180" r="5" fill="#FBCFE8"/>');
      }
      if (has("bridgeWaterfall")) {
        p.push('<rect x="315" y="105" width="38" height="58" rx="10" fill="#7DD3FC" opacity="0.85"/>');
        p.push('<path d="M150 168 Q215 130 280 168" fill="none" stroke="#92400E" stroke-width="10" stroke-linecap="round"/>');
        p.push('<path d="M156 156 Q215 120 274 156" fill="none" stroke="#D97706" stroke-width="3"/>');
      } else {
        p.push('<path d="M150 170 L188 156 M246 158 L280 170" stroke="#78350F" stroke-width="8" stroke-linecap="round"/>');
      }
      if (has("frogsButterflies")) {
        p.push('<circle cx="152" cy="166" r="5.5" fill="#22C55E" stroke="#14532D" stroke-width="1.2"/>');
        p.push('<g class="butterfly-fly"><circle cx="205" cy="114" r="5" fill="#F472B6"/><circle cx="212" cy="114" r="5" fill="#FDE047"/></g>');
      }
    } else if (area.id === "enchanted_forest") {
      if (has("forestPath")) {
        p.push('<path d="M165 230 Q210 180 230 142" fill="none" stroke="#D6C7B2" stroke-width="26" stroke-linecap="round" opacity="0.7"/>');
      } else {
        p.push('<path d="M130 190 L210 174 M230 185 L295 170" stroke="#57534E" stroke-width="5" stroke-linecap="round"/>');
      }
      var treeFill = has("magicTrees") ? "#22C55E" : "#374151";
      [85, 325].forEach(function (tx) {
        p.push('<g class="' + (has("magicTrees") ? "sway-slow" : "") + '"><rect x="' + (tx - 8) + '" y="102" width="16" height="66" fill="#5C3A21"/>' +
          '<circle cx="' + (tx - 18) + '" cy="96" r="24" fill="' + treeFill + '"/><circle cx="' + (tx + 18) + '" cy="96" r="24" fill="' + treeFill + '"/><circle cx="' + tx + '" cy="74" r="28" fill="' + treeFill + '"/></g>');
      });
      if (has("glowPlants")) {
        p.push('<circle cx="130" cy="175" r="9" fill="#5EEAD4"/><circle cx="290" cy="178" r="9" fill="#A78BFA"/>');
      }
      if (has("mushrooms")) {
        p.push('<rect x="115" y="188" width="7" height="12" fill="#FEF3C7"/><path d="M106 188c0-12 25-12 25 0z" fill="#EF4444"/>');
        p.push('<rect x="300" y="190" width="6" height="10" fill="#FEF3C7"/><path d="M292 190c0-10 22-10 22 0z" fill="#A855F7"/>');
      }
      if (has("fairyLights")) {
        [150, 190, 230, 270].forEach(function (lx, i) {
          p.push('<circle cx="' + lx + '" cy="' + (95 + (i % 2) * 14) + '" r="5" fill="#FEF08A"/>');
        });
      }
    } else if (area.id === "sunflower_hills") {
      // Windmill (damaged base vs spinning sails)
      p.push('<polygon points="292,158 304,88 328,88 340,158" fill="#FEF3C7" stroke="#92400E" stroke-width="2"/>');
      if (has("windmill")) {
        p.push('<g class="windmill-spin" style="transform-origin:316px 96px;">' +
          '<rect x="313" y="54" width="6" height="84" fill="#B45309"/><rect x="274" y="93" width="84" height="6" fill="#B45309"/></g>');
      }
      if (has("sunflowers")) {
        [68, 102, 136, 170, 204].forEach(function (sx) {
          p.push('<rect x="' + (sx - 2) + '" y="160" width="4" height="24" fill="#16A34A"/>' +
            '<circle cx="' + sx + '" cy="156" r="10" fill="#FACC15"/><circle cx="' + sx + '" cy="156" r="4.5" fill="#78350F"/>');
        });
      }
      if (has("benches")) {
        p.push('<rect x="180" y="182" width="46" height="8" rx="2" fill="#B45309"/><rect x="186" y="190" width="5" height="10" fill="#78350F"/><rect x="215" y="190" width="5" height="10" fill="#78350F"/>');
      }
      if (has("goldenGarden")) {
        p.push('<circle cx="245" cy="184" r="7" fill="#FDE047"/><circle cx="262" cy="190" r="7" fill="#FBBF24"/>');
      }
    } else {
      // Fairy Sanctuary
      if (has("glowTrees")) {
        p.push('<g class="sway-slow"><rect x="74" y="106" width="14" height="58" fill="#475569"/><circle cx="81" cy="90" r="30" fill="#A855F7" opacity="0.85"/></g>');
      }
      if (has("magicFountain")) {
        p.push('<ellipse cx="210" cy="182" rx="52" ry="14" fill="#BAE6FD" stroke="#7DD3FC" stroke-width="3"/>');
        p.push('<rect x="203" y="142" width="14" height="34" fill="#C084FC" rx="4"/>');
        p.push('<path d="M210 140 Q194 122 184 148 M210 140 Q226 122 236 148" fill="none" stroke="#E0F2FE" stroke-width="2.5"/>');
      } else {
        p.push('<ellipse cx="210" cy="182" rx="46" ry="11" fill="#64748B"/>');
      }
      if (has("rainbowFlowers")) {
        [105, 130, 290, 315].forEach(function (rx, idx) {
          var cols = ["#F472B6", "#60A5FA", "#FACC15", "#34D399"];
          p.push('<circle cx="' + rx + '" cy="184" r="7" fill="' + cols[idx] + '"/>');
        });
      }
      if (has("fairyCastle")) {
        p.push('<rect x="288" y="88" width="66" height="68" fill="#FBCFE8" stroke="#DB2777" stroke-width="2"/>');
        p.push('<polygon points="282,88 302,52 322,88" fill="#A855F7"/><polygon points="320,88 340,52 360,88" fill="#EC4899"/>');
      }
      if (has("fantasyDecor")) {
        p.push('<circle cx="160" cy="82" r="5" fill="#FEF08A"/><circle cx="245" cy="70" r="6" fill="#F5D0FE"/><circle cx="370" cy="105" r="5" fill="#99F6E4"/>');
      }
    }

    if (!unlocked) {
      p.push('<rect width="420" height="230" fill="rgba(25,28,45,0.48)"/>');
      p.push('<text x="210" y="118" text-anchor="middle" fill="#FFF" font-size="16" font-weight="900">🔒 Area Locked</text>');
    } else if (area.id === "blossom_meadow") {
      var decs = MM.State.get().decorationsUnlocked || [];
      if (decs.indexOf("golden_arch") !== -1) {
        p.push('<path d="M168 172 C168 118 228 118 228 172" fill="none" stroke="#FACC15" stroke-width="6"/><circle cx="198" cy="130" r="6" fill="#F472B6"/>');
      }
      if (decs.indexOf("butterfly_pavilion") !== -1) {
        p.push('<rect x="358" y="128" width="4" height="32" fill="#FFF"/><rect x="394" y="128" width="4" height="32" fill="#FFF"/><polygon points="350,130 378,108 406,130" fill="#E879F9"/>');
      }
      if (hasCos("rainbow_pathway")) {
        p.push('<ellipse cx="145" cy="204" rx="20" ry="6" fill="#F472B6"/><ellipse cx="185" cy="190" rx="18" ry="5.5" fill="#FACC15"/><ellipse cx="225" cy="178" rx="15" ry="5" fill="#60A5FA"/>');
      }
      if (hasCos("golden_fountain")) {
        p.push('<ellipse cx="215" cy="182" rx="28" ry="8" fill="#FEF08A" stroke="#D97706" stroke-width="2"/><rect x="210" y="160" width="10" height="20" fill="#FACC15"/>');
      }
      if (hasCos("crystal_tree")) {
        p.push('<rect x="44" y="106" width="10" height="44" fill="#7C3AED"/><circle cx="49" cy="96" r="18" fill="#C084FC" opacity="0.9"/>');
      }
      if (hasCos("magical_beds")) {
        p.push('<circle cx="70" cy="178" r="5" fill="#A78BFA"/><circle cx="92" cy="178" r="5" fill="#34D399"/><circle cx="114" cy="178" r="5" fill="#F472B6"/>');
      }
      if (hasCos("butterfly_companion")) {
        p.push('<g class="butterfly-fly"><circle cx="290" cy="92" r="6" fill="#38BDF8"/><circle cx="298" cy="92" r="6" fill="#F472B6"/></g>');
      }
    }

    p.push('</svg>');
    return p.join("");
  }

  function render() {
    var st = MM.State.get();
    var overall = MM.Game.getOverallGardenProgress();
    document.getElementById("garden-overall-prog").textContent = overall.percent + "% Restored";

    // 5-Area Progression Map Tabs
    var tabsEl = document.getElementById("garden-area-tabs");
    tabsEl.innerHTML = "";
    MM.CATALOG.GARDEN_AREAS.forEach(function (area) {
      var unlocked = MM.Game.isAreaUnlocked(area.id);
      var prog = MM.Game.getAreaProgress(area.id);
      var active = st.garden.activeArea === area.id;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "garden-area-tab" + (active ? " active" : "") + (!unlocked ? " locked" : "");
      btn.innerHTML = '<span>' + (prog.isComplete ? "✅" : (unlocked ? "🌿" : "🔒")) + '</span>' +
        '<span>' + area.order + ". " + area.name + '</span>' +
        '<small>' + (unlocked ? prog.percent + "%" : "Locked") + '</small>';
      btn.onclick = function () {
        MM.Sound.playClick();
        st.garden.activeArea = area.id;
        MM.State.save();
        render();
      };
      tabsEl.appendChild(btn);
    });

    var area = MM.CATALOG.GARDEN_AREAS.find(function (a) { return a.id === st.garden.activeArea; }) || MM.CATALOG.GARDEN_AREAS[0];
    var unlocked = MM.Game.isAreaUnlocked(area.id);
    var areaProg = MM.Game.getAreaProgress(area.id);

    var dioramaEl = document.getElementById("garden-diorama");
    dioramaEl.innerHTML = renderAreaDioramaSVG(area, unlocked, st.garden.completedTasks);
    document.getElementById("garden-area-title").textContent = area.name;
    document.getElementById("garden-area-progress").textContent = areaProg.completed + " / " + areaProg.total + " Restored";

    // Characters Strip
    var charsEl = document.getElementById("garden-characters-strip");
    charsEl.innerHTML = MM.CATALOG.CHARACTERS.map(function (ch) {
      var chUnlocked = MM.Game.isCharacterUnlocked(ch.id);
      return '<button type="button" class="char-chip ' + (chUnlocked ? "" : "locked") + '" data-inspect-char="' + ch.id + '">' +
        '<div class="char-chip-art">' + MM.SVG.getCharacterSVG(ch.id) + '</div>' +
        '<div class="char-chip-name">' + (chUnlocked ? ch.name : "???") + '</div>' +
      '</button>';
    }).join("");

    charsEl.querySelectorAll("[data-inspect-char]").forEach(function (btn) {
      btn.onclick = function () {
        var cid = btn.getAttribute("data-inspect-char");
        var ch = MM.CATALOG.CHARACTERS.find(function (c) { return c.id === cid; });
        if (!ch) return;
        MM.Sound.playClick();
        if (!MM.Game.isCharacterUnlocked(cid)) {
          var reqArea = MM.CATALOG.GARDEN_AREAS.find(function (a) { return a.id === ch.unlockAreaId; });
          MM.Panels.showRewardModal("Locked Friend", "🔒", "Explore <strong>" + (reqArea ? reqArea.name : ch.unlockAreaId) + "</strong> to meet this garden character!");
          return;
        }
        MM.Panels.showRewardModal(
          ch.name + " — " + ch.role,
          '<div style="width:76px;height:76px;margin:0 auto;">' + MM.SVG.getCharacterSVG(ch.id) + '</div>',
          '<p>' + ch.personality + '</p><p style="margin-top:8px;font-style:italic;">"' + ch.greetings[0] + '"</p>'
        );
      };
    });

    // Restoration Tasks or Area Unlock Card
    var listEl = document.getElementById("garden-tasks-list");
    listEl.innerHTML = "";

    if (!unlocked) {
      var check = MM.Game.canUnlockArea(area.id);
      var lockCard = document.createElement("div");
      lockCard.className = "task-card";
      var reqText = area.requiresAreaId
        ? "Restore " + (MM.CATALOG.GARDEN_AREAS.find(function (a) { return a.id === area.requiresAreaId; }).name) + " 100% first."
        : "";
      lockCard.innerHTML =
        '<div class="task-left"><div class="task-ico">🗝️</div>' +
        '<div><strong>Unlock ' + area.name + '</strong>' +
        '<div class="subtext">' + area.subtitle + ' ' + reqText + '</div></div></div>';
      var unlockBtn = document.createElement("button");
      unlockBtn.type = "button";
      unlockBtn.className = "action-btn";
      unlockBtn.textContent = "Unlock " + area.unlockCost + " 🪙";
      unlockBtn.disabled = !check.ok;
      unlockBtn.onclick = function () {
        var res = MM.Game.unlockGardenArea(area.id);
        if (res.ok) {
          MM.Sound.playReward();
          MM.UI.toast("✨ Unlocked " + area.name + "!");
          if (res.levelsGained && res.levelsGained.length) MM.Panels.showLevelUpModal(res.levelsGained);
          MM.UI.refreshAll();
        }
      };
      lockCard.appendChild(unlockBtn);
      listEl.appendChild(lockCard);
      return;
    }

    area.tasks.forEach(function (task) {
      var done = st.garden.completedTasks.indexOf(task.id) !== -1;
      var card = document.createElement("div");
      card.className = "task-card";
      var rew = "+" + task.rewardCoins + " 🪙, +" + task.rewardXP + " XP" + (task.rewardGems ? ", +" + task.rewardGems + " 💎" : "");
      card.innerHTML =
        '<div class="task-left"><div class="task-ico">' + task.icon + '</div>' +
        '<div><strong>' + task.name + '</strong>' +
        '<div class="subtext">' + task.desc + '</div>' +
        '<div class="task-reward-line">Reward: ' + rew + '</div></div></div>';

      if (done) {
        var badge = document.createElement("span");
        badge.className = "done-pill";
        badge.textContent = "✓ Restored";
        card.appendChild(badge);
      } else {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "action-btn amber";
        btn.textContent = "Restore " + task.cost + " 🪙";
        btn.disabled = st.coins < task.cost;
        btn.onclick = function () {
          var res = MM.Game.completeGardenTask(area.id, task.id);
          if (res.ok) {
            MM.Sound.playReward();
            var wrap = document.getElementById("garden-diorama-wrap");
            wrap.classList.remove("restore-flash");
            void wrap.offsetWidth;
            wrap.classList.add("restore-flash");
            MM.UI.toast("🌺 Restored: " + task.name + "!");
            if (res.levelsGained && res.levelsGained.length) {
              setTimeout(function () { MM.Panels.showLevelUpModal(res.levelsGained); }, 400);
            }
            MM.UI.refreshAll();
          }
        };
        card.appendChild(btn);
      }
      listEl.appendChild(card);
    });
  }

  MM.GardenUI = { render: render };
})(window);

(function (global) {
  "use strict";

  var MM = global.MergeMeadow = global.MergeMeadow || {};

  var comboHook = { lastMergeAt: 0, streakHint: 0 };
  var deliveryLock = false;
  var chestLock = false;
  var spinLock = false;
  var lastDeliveredOrderBonus = null; // { orderId, coinAmount, doubled }

  function track(ev, props) {
    if (MM.Platform && MM.Platform.Analytics) {
      MM.Platform.Analytics.track(ev, props);
    }
  }

  function xpNeededForLevel(level) {
    return 20 + (level - 1) * 15;
  }

  function grantXP(amount) {
    var st = MM.State.get();
    st.xp += Math.max(0, Math.floor(amount || 0));
    var levelsGained = [];
    while (st.xp >= xpNeededForLevel(st.level)) {
      st.xp -= xpNeededForLevel(st.level);
      st.level += 1;
      var gemBonus = st.level % 5 === 0 ? 2 : 1;
      var energyBonus = 3;
      st.gems += gemBonus;
      st.energy += energyBonus;
      var chestType = st.level % 5 === 0 ? "rare" : (st.level % 2 === 0 ? "common" : null);
      if (chestType) st.chests[chestType] = (st.chests[chestType] || 0) + 1;
      levelsGained.push({ level: st.level, gems: gemBonus, energy: energyBonus, chest: chestType });
    }
    return levelsGained;
  }

  function isDoubleCoinsActive() {
    var st = MM.State.get();
    return (st.buffs.doubleCoinsUntil || 0) > Date.now();
  }

  function recordActivity(stat, amount) {
    var st = MM.State.get();
    var inc = amount || 1;
    if (Object.prototype.hasOwnProperty.call(st.dailyMissions.progress, stat)) {
      st.dailyMissions.progress[stat] += inc;
    }
    if (Object.prototype.hasOwnProperty.call(st.weeklyChallenge.progress, stat)) {
      st.weeklyChallenge.progress[stat] += inc;
    }
    MM.RETENTION.EVENTS_CONFIG.forEach(function (ev) {
      if (!isEventActive(ev)) return;
      var evState = ensureEventState(ev.id);
      evState.missionProgress[stat] = (evState.missionProgress[stat] || 0) + inc;
    });
  }

  function applyRewardBundle(bundle) {
    if (!bundle) return {};
    var st = MM.State.get();
    var out = { levelsGained: [] };
    if (bundle.coins) {
      st.coins += bundle.coins;
      st.stats.totalCoinsEarned += bundle.coins;
      recordActivity("coinsEarned", bundle.coins);
      out.coins = bundle.coins;
    }
    if (bundle.gems) { st.gems += bundle.gems; out.gems = bundle.gems; }
    if (bundle.energy) { st.energy += bundle.energy; out.energy = bundle.energy; }
    if (bundle.xp) { out.levelsGained = grantXP(bundle.xp); out.xp = bundle.xp; }
    if (bundle.spinTickets) { st.spin.tickets += bundle.spinTickets; out.spinTickets = bundle.spinTickets; }
    if (bundle.chests) {
      out.chests = {};
      for (var c in bundle.chests) {
        if (!Object.prototype.hasOwnProperty.call(bundle.chests, c)) continue;
        st.chests[c] = (st.chests[c] || 0) + bundle.chests[c];
        out.chests[c] = bundle.chests[c];
      }
    }
    if (bundle.boosters) {
      out.boosters = {};
      for (var b in bundle.boosters) {
        if (!Object.prototype.hasOwnProperty.call(bundle.boosters, b)) continue;
        st.boosters[b] = (st.boosters[b] || 0) + bundle.boosters[b];
        out.boosters[b] = bundle.boosters[b];
      }
    }
    if (bundle.decoration && st.decorationsUnlocked.indexOf(bundle.decoration) === -1) {
      st.decorationsUnlocked.push(bundle.decoration);
      out.decoration = bundle.decoration;
    }
    if (bundle.cosmetic && st.cosmeticsUnlocked.indexOf(bundle.cosmetic) === -1) {
      st.cosmeticsUnlocked.push(bundle.cosmetic);
      out.cosmetic = bundle.cosmetic;
    }
    if (typeof bundle.rarePlantTier === "number") {
      var empties = findEmptyCells();
      if (empties.length) {
        var idx = empties[Math.floor(Math.random() * empties.length)];
        st.grid[idx] = { tier: bundle.rarePlantTier };
        recordDiscovery(bundle.rarePlantTier);
        out.spawnedPlantIdx = idx;
      } else {
        st.coins += 120;
        st.stats.totalCoinsEarned += 120;
        out.fallbackCoins = 120;
      }
    }
    return out;
  }

  function formatRewardBundle(bundle) {
    var parts = [];
    if (bundle.coins) parts.push("+" + bundle.coins + " 🪙");
    if (bundle.gems) parts.push("+" + bundle.gems + " 💎");
    if (bundle.energy) parts.push("+" + bundle.energy + " ⚡");
    if (bundle.xp) parts.push("+" + bundle.xp + " XP");
    if (bundle.spinTickets) parts.push("+" + bundle.spinTickets + " 🎡 Ticket");
    if (bundle.chests) {
      for (var c in bundle.chests) {
        if (Object.prototype.hasOwnProperty.call(bundle.chests, c)) {
          var chDef = MM.RETENTION.CHEST_TABLES[c];
          parts.push("+" + bundle.chests[c] + " " + (chDef ? chDef.name : c));
        }
      }
    }
    if (bundle.boosters) {
      for (var b in bundle.boosters) {
        if (Object.prototype.hasOwnProperty.call(bundle.boosters, b)) {
          var bDef = MM.CATALOG.BOOSTERS[b];
          parts.push("+" + bundle.boosters[b] + " " + (bDef ? bDef.name : b));
        }
      }
    }
    if (bundle.decoration && MM.CATALOG.DECORATIONS[bundle.decoration]) {
      parts.push("🏛️ " + MM.CATALOG.DECORATIONS[bundle.decoration].name);
    }
    if (bundle.cosmetic && MM.CATALOG.DECORATIONS[bundle.cosmetic]) {
      parts.push("✨ " + MM.CATALOG.DECORATIONS[bundle.cosmetic].name);
    }
    if (typeof bundle.rarePlantTier === "number") {
      parts.push("🌱 " + MM.CATALOG.TIERS[bundle.rarePlantTier].name);
    }
    return parts.join(" • ");
  }

  function recordDiscovery(tier) {
    var st = MM.State.get();
    if (st.discovered.indexOf(tier) === -1) {
      st.discovered.push(tier);
      st.discovered.sort(function (a, b) { return a - b; });
      recordActivity("discoveries", 1);
      return true;
    }
    return false;
  }

  function findEmptyCells() {
    var st = MM.State.get();
    var empties = [];
    for (var i = 0; i < st.grid.length; i++) if (!st.grid[i]) empties.push(i);
    return empties;
  }

  function findMergePairs() {
    var st = MM.State.get();
    var byTier = {};
    for (var i = 0; i < st.grid.length; i++) {
      var item = st.grid[i];
      if (!item) continue;
      if (!byTier[item.tier]) byTier[item.tier] = [];
      byTier[item.tier].push(i);
    }
    var pairs = [];
    Object.keys(byTier).forEach(function (k) {
      if (byTier[k].length >= 2) pairs.push({ tier: parseInt(k, 10), a: byTier[k][0], b: byTier[k][1] });
    });
    pairs.sort(function (x, y) { return y.tier - x.tier; });
    return pairs;
  }

  function hasAvailableMergeOrSpawn() {
    var st = MM.State.get();
    if (findMergePairs().length > 0) return { available: true, reason: "merge_pair" };
    var empties = findEmptyCells();
    if (empties.length > 0 && st.energy >= 1) return { available: true, reason: "can_spawn" };
    if (empties.length === 0) return { available: false, reason: "board_full_no_pairs" };
    return { available: false, reason: "no_energy_no_pairs" };
  }

  function spawnSeed(options) {
    var st = MM.State.get();
    var free = options && options.free;
    if (!free && st.energy < 1) return { ok: false, reason: "no_energy" };
    var empties = findEmptyCells();
    if (!empties.length) return { ok: false, reason: "board_full" };

    MM.State.pushUndoSnapshot();
    var idx = empties[Math.floor(Math.random() * empties.length)];
    st.grid[idx] = { tier: 0 };
    if (!free) {
      var wasFull = st.energy >= MM.State.MAX_ENERGY;
      st.energy = Math.max(0, st.energy - 1);
      if (wasFull && st.energy < MM.State.MAX_ENERGY) st.lastEnergyAt = Date.now();
    }
    st.stats.totalSpawns += 1;
    recordDiscovery(0);
    MM.State.save();
    return { ok: true, idx: idx, tier: 0 };
  }

  function executeMerge(targetIdx, sourceIdx) {
    var st = MM.State.get();
    var src = st.grid[sourceIdx];
    var tgt = st.grid[targetIdx];
    if (!src || !tgt || src.tier !== tgt.tier || sourceIdx === targetIdx) {
      return { ok: false, reason: "invalid_merge" };
    }

    MM.State.pushUndoSnapshot();
    var now = Date.now();
    comboHook.streakHint = (now - comboHook.lastMergeAt < 2500) ? comboHook.streakHint + 1 : 1;
    comboHook.lastMergeAt = now;

    var maxTier = MM.CATALOG.TIERS.length - 1;
    var currentTier = tgt.tier;
    var coinMult = isDoubleCoinsActive() ? 2 : 1;

    if (currentTier >= maxTier) {
      st.grid[sourceIdx] = null;
      st.grid[targetIdx] = { tier: 5 };
      var hCoins = 1200 * coinMult;
      var hGems = 4;
      var hXP = 180;
      st.coins += hCoins;
      st.gems += hGems;
      st.stats.totalCoinsEarned += hCoins;
      st.stats.totalMerges += 1;
      st.chests.rare = (st.chests.rare || 0) + 1;
      recordActivity("merges", 1);
      recordActivity("coinsEarned", hCoins);
      grantEventPointsOnActive(18);
      var hLvls = grantXP(hXP);
      MM.State.save();
      track("merge_completed", { tier: 5, harvest: true });
      return {
        ok: true, action: "magical_harvest", targetIdx: targetIdx, sourceIdx: sourceIdx,
        newTier: 5, coins: hCoins, gems: hGems, xp: hXP,
        isNewDiscovery: false, levelsGained: hLvls, chestDrop: "rare"
      };
    }

    var newTier = currentTier + 1;
    st.grid[sourceIdx] = null;
    st.grid[targetIdx] = { tier: newTier };

    var isNewDiscovery = recordDiscovery(newTier);
    var tierData = MM.CATALOG.TIERS[newTier];
    var earnedCoins = tierData.coins * coinMult;
    st.coins += earnedCoins;
    st.stats.totalCoinsEarned += earnedCoins;
    st.stats.totalMerges += 1;
    recordActivity("merges", 1);
    recordActivity("coinsEarned", earnedCoins);
    grantEventPointsOnActive(2 + Math.floor(newTier / 2));

    var chestDrop = null;
    if (newTier >= 7 && Math.random() < 0.25) {
      chestDrop = "rare";
      st.chests.rare = (st.chests.rare || 0) + 1;
    } else if (newTier >= 4 && Math.random() < 0.14) {
      chestDrop = "common";
      st.chests.common = (st.chests.common || 0) + 1;
    }

    var levelsGained = grantXP(tierData.xp);
    MM.State.save();
    track("merge_completed", { tier: newTier, coins: earnedCoins });

    return {
      ok: true, action: "merge", targetIdx: targetIdx, sourceIdx: sourceIdx,
      newTier: newTier, coins: earnedCoins, xp: tierData.xp,
      isNewDiscovery: isNewDiscovery, levelsGained: levelsGained, chestDrop: chestDrop
    };
  }

  function performTileAction(targetIdx, sourceIdx) {
    var st = MM.State.get();
    if (targetIdx === sourceIdx) return { ok: false, reason: "same_cell" };
    if (targetIdx < 0 || targetIdx >= st.grid.length || sourceIdx < 0 || sourceIdx >= st.grid.length) {
      return { ok: false, reason: "invalid_cell" };
    }
    var src = st.grid[sourceIdx];
    var tgt = st.grid[targetIdx];
    if (!src) return { ok: false, reason: "empty_source" };

    if (!tgt) {
      MM.State.pushUndoSnapshot();
      st.grid[targetIdx] = src;
      st.grid[sourceIdx] = null;
      MM.State.save();
      return { ok: true, action: "move", targetIdx: targetIdx, sourceIdx: sourceIdx };
    }
    if (tgt.tier === src.tier) return executeMerge(targetIdx, sourceIdx);

    MM.State.pushUndoSnapshot();
    st.grid[targetIdx] = src;
    st.grid[sourceIdx] = tgt;
    MM.State.save();
    return { ok: true, action: "swap", targetIdx: targetIdx, sourceIdx: sourceIdx };
  }

  function useBooster(type, targetIdx) {
    var st = MM.State.get();
    if ((st.boosters[type] || 0) <= 0) return { ok: false, reason: "no_stock" };

    if (type === "doubleCoins") {
      st.boosters.doubleCoins -= 1;
      st.buffs.doubleCoinsUntil = Math.max(Date.now(), st.buffs.doubleCoinsUntil || 0) + 60000;
      st.stats.boostersUsed += 1;
      recordActivity("boostersUsed", 1);
      MM.State.save();
      return { ok: true, type: type };
    }
    if (type === "extraEnergy") {
      st.boosters.extraEnergy -= 1;
      st.energy += 8;
      st.stats.boostersUsed += 1;
      recordActivity("boostersUsed", 1);
      MM.State.save();
      return { ok: true, type: type };
    }
    if (type === "shuffle") {
      MM.State.pushUndoSnapshot();
      st.boosters.shuffle -= 1;
      st.stats.boostersUsed += 1;
      recordActivity("boostersUsed", 1);
      var items = st.grid.filter(Boolean);
      var nextGrid = new Array(st.grid.length).fill(null);
      var slots = [];
      for (var i = 0; i < st.grid.length; i++) slots.push(i);
      items.forEach(function (it) {
        var r = Math.floor(Math.random() * slots.length);
        nextGrid[slots.splice(r, 1)[0]] = it;
      });
      st.grid = nextGrid;
      MM.State.save();
      return { ok: true, type: type };
    }
    if (type === "instantMerge") {
      var pairs = findMergePairs();
      if (!pairs.length) return { ok: false, reason: "no_pairs" };
      st.boosters.instantMerge -= 1;
      st.stats.boostersUsed += 1;
      recordActivity("boostersUsed", 1);
      var res = executeMerge(pairs[0].b, pairs[0].a);
      res.type = type;
      return res;
    }
    if (type === "wildSeed") {
      if (typeof targetIdx !== "number" || !st.grid[targetIdx]) return { ok: false, reason: "need_target" };
      var maxTier = MM.CATALOG.TIERS.length - 1;
      if (st.grid[targetIdx].tier >= maxTier) return { ok: false, reason: "already_max" };
      MM.State.pushUndoSnapshot();
      st.boosters.wildSeed -= 1;
      st.stats.boostersUsed += 1;
      recordActivity("boostersUsed", 1);
      var newTier = st.grid[targetIdx].tier + 1;
      st.grid[targetIdx] = { tier: newTier };
      var isNew = recordDiscovery(newTier);
      var lvls = grantXP(MM.CATALOG.TIERS[newTier].xp);
      MM.State.save();
      return { ok: true, type: type, targetIdx: targetIdx, newTier: newTier, isNewDiscovery: isNew, levelsGained: lvls };
    }
    return { ok: false, reason: "unknown" };
  }

  // Garden & Characters
  function getAreaProgress(areaId) {
    var st = MM.State.get();
    var area = MM.CATALOG.GARDEN_AREAS.find(function (a) { return a.id === areaId; });
    if (!area) return { completed: 0, total: 0, percent: 0, isComplete: false };
    var completed = area.tasks.filter(function (t) { return st.garden.completedTasks.indexOf(t.id) !== -1; }).length;
    var total = area.tasks.length;
    return { completed: completed, total: total, percent: total ? Math.round((completed / total) * 100) : 0, isComplete: completed >= total };
  }

  function getOverallGardenProgress() {
    var st = MM.State.get();
    var total = 0;
    MM.CATALOG.GARDEN_AREAS.forEach(function (a) { total += a.tasks.length; });
    var completed = st.garden.completedTasks.length;
    return { completed: completed, total: total, percent: total ? Math.round((completed / total) * 100) : 0 };
  }

  function isAreaUnlocked(areaId) {
    return MM.State.get().garden.unlockedAreas.indexOf(areaId) !== -1;
  }

  function canUnlockArea(areaId) {
    var st = MM.State.get();
    if (isAreaUnlocked(areaId)) return { ok: false, reason: "already_unlocked" };
    var area = MM.CATALOG.GARDEN_AREAS.find(function (a) { return a.id === areaId; });
    if (!area) return { ok: false, reason: "not_found" };
    if (area.requiresAreaId && !getAreaProgress(area.requiresAreaId).isComplete) {
      var reqArea = MM.CATALOG.GARDEN_AREAS.find(function (a) { return a.id === area.requiresAreaId; });
      return { ok: false, reason: "previous_incomplete", requiredAreaName: reqArea ? reqArea.name : area.requiresAreaId };
    }
    if (st.coins < area.unlockCost) return { ok: false, reason: "no_coins", needed: area.unlockCost };
    return { ok: true, area: area };
  }

  function unlockGardenArea(areaId) {
    var check = canUnlockArea(areaId);
    if (!check.ok) return check;
    var st = MM.State.get();
    st.coins -= check.area.unlockCost;
    st.garden.unlockedAreas.push(areaId);
    st.garden.activeArea = areaId;
    var lvls = grantXP(30);
    ensureActiveOrders();
    MM.State.save();
    track("garden_area_unlocked", { areaId: areaId });
    return { ok: true, area: check.area, levelsGained: lvls };
  }

  function completeGardenTask(areaId, taskId) {
    var st = MM.State.get();
    if (!isAreaUnlocked(areaId)) return { ok: false, reason: "area_locked" };
    var area = MM.CATALOG.GARDEN_AREAS.find(function (a) { return a.id === areaId; });
    if (!area) return { ok: false, reason: "not_found" };
    var task = area.tasks.find(function (t) { return t.id === taskId; });
    if (!task) return { ok: false, reason: "not_found" };
    if (st.garden.completedTasks.indexOf(taskId) !== -1) return { ok: false, reason: "already_done" };
    if (st.coins < task.cost) return { ok: false, reason: "no_coins" };

    st.coins -= task.cost;
    st.garden.completedTasks.push(taskId);
    st.stats.tasksRestored += 1;
    recordActivity("restores", 1);
    grantEventPointsOnActive(10);

    var sum = applyRewardBundle({ coins: task.rewardCoins || 0, gems: task.rewardGems || 0, xp: task.rewardXP || 15 });
    ensureActiveOrders();
    MM.State.save();
    track("garden_restored", { areaId: areaId, taskId: taskId });
    return { ok: true, area: area, task: task, areaProgress: getAreaProgress(areaId), levelsGained: sum.levelsGained };
  }

  function isCharacterUnlocked(charId) {
    var ch = MM.CATALOG.CHARACTERS.find(function (c) { return c.id === charId; });
    if (!ch || !isAreaUnlocked(ch.unlockAreaId)) return false;
    if (ch.minRestoredInMeadow && getAreaProgress("blossom_meadow").completed < ch.minRestoredInMeadow) return false;
    return true;
  }

  function getUnlockedCharacters() {
    return MM.CATALOG.CHARACTERS.filter(function (c) { return isCharacterUnlocked(c.id); });
  }

  function buildOrderForCharacter(charDef, seq) {
    var st = MM.State.get();
    var maxDisc = Math.max.apply(null, st.discovered.length ? st.discovered : [0]);
    var capTier = Math.min(7, Math.max(1, maxDisc));
    var pool = charDef.preferredTiers.filter(function (t) { return t <= capTier; });
    if (!pool.length) pool = [0, 1];
    var t1 = pool[Math.floor(Math.random() * pool.length)];
    var qty1 = t1 <= 2 ? 2 : 1;
    var reqs = [{ tier: t1, qty: qty1 }];
    if (maxDisc >= 2 && Math.random() < 0.45) {
      var t2 = pool[Math.floor(Math.random() * pool.length)];
      if (t2 === t1) reqs[0].qty = Math.min(3, reqs[0].qty + 1);
      else reqs.push({ tier: t2, qty: 1 });
    }
    var coinReward = 0, xpReward = 0;
    reqs.forEach(function (r) {
      var tierInfo = MM.CATALOG.TIERS[r.tier];
      coinReward += Math.round(tierInfo.coins * r.qty * 2.4) + 12;
      xpReward += Math.round(tierInfo.xp * r.qty * 1.4) + 4;
    });
    var gemReward = reqs.some(function (r) { return r.tier >= 4; }) || reqs.length > 1 ? 1 : 0;
    return {
      id: "ord_" + seq, charId: charDef.id,
      dialogue: charDef.greetings[seq % charDef.greetings.length],
      requirements: reqs, reward: { coins: coinReward, xp: xpReward, gems: gemReward }
    };
  }

  function ensureActiveOrders() {
    var st = MM.State.get();
    var unlocked = getUnlockedCharacters();
    if (!unlocked.length) return [];
    while (st.orders.active.length < 3) {
      var existingChars = st.orders.active.map(function (o) { return o.charId; });
      var preferred = unlocked.filter(function (c) { return existingChars.indexOf(c.id) === -1; });
      var pickList = preferred.length ? preferred : unlocked;
      var ch = pickList[(st.orders.nextSeq - 1) % pickList.length];
      st.orders.active.push(buildOrderForCharacter(ch, st.orders.nextSeq));
      st.orders.nextSeq += 1;
    }
    return st.orders.active;
  }

  function getOrderFulfillment(order) {
    var st = MM.State.get();
    var used = {}, details = [], ready = true;
    order.requirements.forEach(function (req) {
      var matched = [];
      for (var i = 0; i < st.grid.length; i++) {
        if (!used[i] && st.grid[i] && st.grid[i].tier === req.tier) matched.push(i);
      }
      var picked = matched.slice(0, req.qty);
      picked.forEach(function (idx) { used[idx] = true; });
      if (matched.length < req.qty) ready = false;
      details.push({ tier: req.tier, needed: req.qty, have: Math.min(req.qty, matched.length), indices: picked });
    });
    return { ready: ready, details: details };
  }

  function deliverOrder(orderId) {
    if (deliveryLock) return { ok: false, reason: "busy" };
    deliveryLock = true;
    try {
      var st = MM.State.get();
      var ordIdx = st.orders.active.findIndex(function (o) { return o.id === orderId; });
      if (ordIdx === -1) return { ok: false, reason: "not_found" };
      var order = st.orders.active[ordIdx];
      var check = getOrderFulfillment(order);
      if (!check.ready) return { ok: false, reason: "missing_items" };

      var consumed = [];
      check.details.forEach(function (d) {
        d.indices.forEach(function (idx) { st.grid[idx] = null; consumed.push(idx); });
      });

      st.stats.ordersCompleted += 1;
      st.orders.completedCount += 1;
      recordActivity("orders", 1);
      grantEventPointsOnActive(12);
      var sum = applyRewardBundle(order.reward);
      lastDeliveredOrderBonus = { orderId: order.id, coinAmount: order.reward.coins, doubled: false };

      st.orders.active.splice(ordIdx, 1);
      ensureActiveOrders();
      MM.State.save();
      track("order_delivered", { orderId: order.id, coins: order.reward.coins });

      var charDef = MM.CATALOG.CHARACTERS.find(function (c) { return c.id === order.charId; });
      return { ok: true, order: order, character: charDef, consumedIndices: consumed, levelsGained: sum.levelsGained };
    } finally {
      deliveryLock = false;
    }
  }

  function getEligibleDoubleOrderBonus() {
    if (!lastDeliveredOrderBonus || lastDeliveredOrderBonus.doubled) return null;
    return lastDeliveredOrderBonus;
  }

  function applyCompletedAdReward(placementId) {
    if (placementId === "double_order_coins") {
      if (!lastDeliveredOrderBonus || lastDeliveredOrderBonus.doubled) return { ok: false, reason: "not_eligible" };
      lastDeliveredOrderBonus.doubled = true;
      var bonusCoins = lastDeliveredOrderBonus.coinAmount;
      applyRewardBundle({ coins: bonusCoins });
      MM.State.save();
      return { ok: true, bundle: { coins: bonusCoins } };
    }
    var def = MM.MONETIZATION.AD_PLACEMENTS[placementId];
    if (!def || !def.reward) return { ok: false, reason: "unknown" };
    var applied = applyRewardBundle(def.reward);
    MM.State.save();
    return { ok: true, bundle: def.reward, applied: applied };
  }

  // Shop Purchases (Earned Currencies + Verified IAP)
  function isProductOwned(product) {
    var st = MM.State.get();
    if (!product) return false;
    if (product.cosmeticId && st.cosmeticsUnlocked.indexOf(product.cosmeticId) !== -1) return true;
    if (product.kind === "non_consumable" && st.purchasedNonConsumables.indexOf(product.id) !== -1) return true;
    return false;
  }

  function purchaseInGameProduct(productId) {
    var st = MM.State.get();
    var prod = MM.MONETIZATION.SHOP_PRODUCTS.find(function (p) { return p.id === productId; });
    if (!prod) return { ok: false, reason: "not_found" };
    if (isProductOwned(prod)) return { ok: false, reason: "already_owned" };

    if (prod.currencyMode === "free") {
      var today = MM.State.todayKey();
      if (st.dailyFreeGiftDate === today) return { ok: false, reason: "already_claimed" };
      st.dailyFreeGiftDate = today;
    } else if (prod.currencyMode === "gems") {
      if (st.gems < prod.cost) return { ok: false, reason: "no_gems" };
      st.gems -= prod.cost;
    } else if (prod.currencyMode === "coins") {
      if (st.coins < prod.cost) return { ok: false, reason: "no_coins" };
      st.coins -= prod.cost;
    } else {
      return { ok: false, reason: "requires_store_billing" };
    }

    if (prod.kind === "non_consumable") st.purchasedNonConsumables.push(prod.id);
    var applied = applyRewardBundle(prod.reward);
    MM.State.save();
    track("shop_purchase_earned", { productId: prod.id });
    return { ok: true, product: prod, applied: applied };
  }

  function grantVerifiedPurchase(product, tx) {
    var st = MM.State.get();
    if (!tx || !tx.txId) return { ok: false, reason: "missing_tx" };
    if (st.transactions.processedIds.indexOf(tx.txId) !== -1) {
      return { ok: false, reason: "duplicate_tx" };
    }
    if (product.kind === "non_consumable" && isProductOwned(product)) {
      return { ok: false, reason: "already_owned" };
    }
    st.transactions.processedIds.push(tx.txId);
    st.transactions.history.unshift({ txId: tx.txId, productId: product.id, sku: product.sku, at: Date.now() });
    if (st.transactions.history.length > 30) st.transactions.history.pop();
    if (product.kind === "non_consumable") st.purchasedNonConsumables.push(product.id);

    var applied = applyRewardBundle(product.reward);
    MM.State.save();
    return { ok: true, applied: applied };
  }

  // Retention methods (Daily Login, Daily/Weekly Missions, Achievements, Chests, Spin, Events)
  function canClaimDailyLogin() {
    return MM.State.get().dailyLogin.lastClaimDate !== MM.State.todayKey();
  }
  function claimDailyLogin() {
    if (!canClaimDailyLogin()) return { ok: false, reason: "already_claimed" };
    var st = MM.State.get();
    var entry = MM.RETENTION.DAILY_CALENDAR[st.dailyLogin.claimedCount % 7];
    st.dailyLogin.claimedCount += 1;
    st.dailyLogin.lastClaimDate = MM.State.todayKey();
    st.dailyLogin.history.push({ day: entry.day, date: st.dailyLogin.lastClaimDate });
    if (st.dailyLogin.history.length > 30) st.dailyLogin.history.shift();
    var applied = applyRewardBundle(entry.reward);
    MM.State.save();
    return { ok: true, entry: entry, applied: applied };
  }

  function claimDailyMission(missionId) {
    var st = MM.State.get();
    if (st.dailyMissions.ids.indexOf(missionId) === -1) return { ok: false, reason: "not_today" };
    if (st.dailyMissions.claimedIds.indexOf(missionId) !== -1) return { ok: false, reason: "already_claimed" };
    var cfg = MM.RETENTION.DAILY_MISSION_CONFIG.find(function (m) { return m.id === missionId; });
    if (!cfg || (st.dailyMissions.progress[cfg.stat] || 0) < cfg.target) return { ok: false, reason: "incomplete" };
    st.dailyMissions.claimedIds.push(missionId);
    var applied = applyRewardBundle(cfg.reward);
    MM.State.save();
    return { ok: true, mission: cfg, applied: applied };
  }

  function claimWeeklyObjective(objId) {
    var st = MM.State.get();
    if (st.weeklyChallenge.claimedIds.indexOf(objId) !== -1) return { ok: false, reason: "already_claimed" };
    var cfg = MM.RETENTION.WEEKLY_MISSION_CONFIG.find(function (w) { return w.id === objId; });
    if (!cfg || (st.weeklyChallenge.progress[cfg.stat] || 0) < cfg.target) return { ok: false, reason: "incomplete" };
    st.weeklyChallenge.claimedIds.push(objId);
    var applied = applyRewardBundle(cfg.reward);
    MM.State.save();
    return { ok: true, objective: cfg, applied: applied };
  }

  function canClaimWeeklyBonus() {
    var st = MM.State.get();
    if (st.weeklyChallenge.bonusClaimed) return false;
    return MM.RETENTION.WEEKLY_MISSION_CONFIG.every(function (w) { return (st.weeklyChallenge.progress[w.stat] || 0) >= w.target; });
  }

  function claimWeeklyBonus() {
    if (!canClaimWeeklyBonus()) return { ok: false, reason: "not_ready" };
    var st = MM.State.get();
    st.weeklyChallenge.bonusClaimed = true;
    st.stats.weeklyBonusesClaimed += 1;
    var bonus = MM.RETENTION.WEEKLY_COMPLETION_BONUS;
    var applied = applyRewardBundle(bonus.reward);
    MM.State.save();
    return { ok: true, bonus: bonus, applied: applied };
  }

  function getAchievementStat(statName) {
    var st = MM.State.get();
    if (statName === "maxTierDiscovered") return st.discovered.length ? Math.max.apply(null, st.discovered) : 0;
    if (statName === "plantsDiscovered") return st.discovered.length;
    if (statName === "areasCompleted") return MM.CATALOG.GARDEN_AREAS.filter(function (a) { return getAreaProgress(a.id).isComplete; }).length;
    if (statName === "areasUnlocked") return st.garden.unlockedAreas.length;
    if (statName === "sanctuaryUnlocked") return isAreaUnlocked("fairy_sanctuary") ? 1 : 0;
    if (statName === "charactersUnlocked") return getUnlockedCharacters().length;
    if (statName === "eventCollectionsCompleted") {
      var done = 0;
      MM.RETENTION.EVENTS_CONFIG.forEach(function (ev) {
        if (ensureEventState(ev.id).collectibles.length >= ev.collectibles.length) done++;
      });
      return done;
    }
    if (statName === "totalCollectiblesFound") {
      var evCount = 0;
      MM.RETENTION.EVENTS_CONFIG.forEach(function (ev) { evCount += ensureEventState(ev.id).collectibles.length; });
      return st.discovered.length + evCount;
    }
    return st.stats[statName] || 0;
  }

  function claimAchievement(achId) {
    var st = MM.State.get();
    if (st.achievementsClaimed.indexOf(achId) !== -1) return { ok: false, reason: "already_claimed" };
    var ach = MM.RETENTION.ACHIEVEMENTS.find(function (a) { return a.id === achId; });
    if (!ach || getAchievementStat(ach.stat) < ach.target) return { ok: false, reason: "incomplete" };
    st.achievementsClaimed.push(achId);
    var applied = applyRewardBundle(ach.reward);
    MM.State.save();
    return { ok: true, achievement: ach, applied: applied };
  }

  function openChest(chestType) {
    if (chestLock) return { ok: false, reason: "busy" };
    chestLock = true;
    try {
      var st = MM.State.get();
      if ((st.chests[chestType] || 0) <= 0) return { ok: false, reason: "none_left" };
      var def = MM.RETENTION.CHEST_TABLES[chestType];
      if (!def) return { ok: false, reason: "unknown" };
      st.chests[chestType] -= 1;
      st.stats.chestsOpened += 1;
      recordActivity("chestsOpened", 1);

      function randRange(arr) { return arr[0] + Math.floor(Math.random() * (arr[1] - arr[0] + 1)); }
      var reward = { coins: randRange(def.coins), gems: randRange(def.gems), energy: randRange(def.energy), xp: def.xp };
      if (Math.random() < def.boosterChance) {
        var bKeys = Object.keys(MM.CATALOG.BOOSTERS);
        reward.boosters = {};
        for (var i = 0; i < (def.boosterCount || 1); i++) {
          var bk = bKeys[Math.floor(Math.random() * bKeys.length)];
          reward.boosters[bk] = (reward.boosters[bk] || 0) + 1;
        }
      }
      if (Math.random() < def.seedChance) reward.rarePlantTier = def.seedTier;
      var applied = applyRewardBundle(reward);
      MM.State.save();
      return { ok: true, chest: def, reward: reward, applied: applied };
    } finally {
      chestLock = false;
    }
  }

  function spinLuckyWheel(useTicket) {
    if (spinLock) return { ok: false, reason: "busy" };
    spinLock = true;
    try {
      var st = MM.State.get();
      var today = MM.State.todayKey();
      if (!useTicket) {
        if (st.spin.lastFreeSpinDate === today) return { ok: false, reason: "no_free_spin" };
        st.spin.lastFreeSpinDate = today;
      } else {
        if ((st.spin.tickets || 0) <= 0) return { ok: false, reason: "no_tickets" };
        st.spin.tickets -= 1;
      }
      var segs = MM.RETENTION.SPIN_SEGMENTS;
      var totalW = segs.reduce(function (s, x) { return s + x.weight; }, 0);
      var roll = Math.random() * totalW, pickedIdx = 0;
      for (var i = 0; i < segs.length; i++) {
        roll -= segs[i].weight;
        if (roll <= 0) { pickedIdx = i; break; }
      }
      var seg = segs[pickedIdx];
      var applied = applyRewardBundle(seg.reward);
      st.spin.history.unshift({ label: seg.label, at: Date.now() });
      if (st.spin.history.length > 10) st.spin.history.pop();
      MM.State.save();
      return { ok: true, index: pickedIdx, segment: seg, applied: applied };
    } finally {
      spinLock = false;
    }
  }

  function ensureEventState(eventId) {
    var st = MM.State.get();
    if (!st.liveEvents.byEvent[eventId]) {
      st.liveEvents.byEvent[eventId] = { points: 0, missionProgress: {}, claimedMissions: [], claimedTrack: [], collectibles: [], collectionBonusClaimed: false };
    }
    return st.liveEvents.byEvent[eventId];
  }
  function getEventStatus(ev, nowTs) {
    var t = nowTs || Date.now();
    if (t < ev.startAt) return "upcoming";
    if (t > ev.endAt) return "expired";
    return "active";
  }
  function isEventActive(ev, nowTs) { return getEventStatus(ev, nowTs) === "active"; }
  function grantEventPointsOnActive(pts) {
    MM.RETENTION.EVENTS_CONFIG.forEach(function (ev) {
      if (isEventActive(ev)) ensureEventState(ev.id).points += pts;
    });
  }
  function awardCollectible(ev, collectibleId) {
    if (!collectibleId) return false;
    var es = ensureEventState(ev.id);
    if (es.collectibles.indexOf(collectibleId) === -1) {
      es.collectibles.push(collectibleId);
      recordActivity("discoveries", 1);
      if (es.collectibles.length >= ev.collectibles.length && !es.collectionBonusClaimed) {
        es.collectionBonusClaimed = true;
        var st = MM.State.get();
        if (ev.decorationId && st.decorationsUnlocked.indexOf(ev.decorationId) === -1) st.decorationsUnlocked.push(ev.decorationId);
      }
      return true;
    }
    return false;
  }
  function claimEventMission(eventId, missionId) {
    var ev = MM.RETENTION.EVENTS_CONFIG.find(function (e) { return e.id === eventId; });
    if (!ev || !isEventActive(ev)) return { ok: false, reason: "event_not_active" };
    var es = ensureEventState(eventId);
    if (es.claimedMissions.indexOf(missionId) !== -1) return { ok: false, reason: "already_claimed" };
    var m = ev.missions.find(function (x) { return x.id === missionId; });
    if (!m || (es.missionProgress[m.stat] || 0) < m.target) return { ok: false, reason: "incomplete" };
    es.claimedMissions.push(missionId);
    es.points += m.points;
    var newCol = awardCollectible(ev, m.collectibleId);
    var applied = applyRewardBundle(m.reward);
    MM.State.save();
    return { ok: true, mission: m, newCollectible: newCol, applied: applied };
  }
  function claimEventTrackLevel(eventId, levelNum) {
    var ev = MM.RETENTION.EVENTS_CONFIG.find(function (e) { return e.id === eventId; });
    if (!ev || !isEventActive(ev)) return { ok: false, reason: "event_not_active" };
    var es = ensureEventState(eventId);
    if (es.claimedTrack.indexOf(levelNum) !== -1) return { ok: false, reason: "already_claimed" };
    var node = ev.track.find(function (t) { return t.level === levelNum; });
    if (!node || es.points < node.points) return { ok: false, reason: "insufficient_points" };
    es.claimedTrack.push(levelNum);
    var newCol = awardCollectible(ev, node.collectibleId);
    var applied = applyRewardBundle(node.reward);
    MM.State.save();
    return { ok: true, node: node, newCollectible: newCol, applied: applied };
  }

  function getNotificationCounts() {
    var st = MM.State.get();
    var dailyMissionsReady = st.dailyMissions.ids.filter(function (id) {
      if (st.dailyMissions.claimedIds.indexOf(id) !== -1) return false;
      var cfg = MM.RETENTION.DAILY_MISSION_CONFIG.find(function (m) { return m.id === id; });
      return cfg && (st.dailyMissions.progress[cfg.stat] || 0) >= cfg.target;
    }).length;
    var weeklyReady = MM.RETENTION.WEEKLY_MISSION_CONFIG.filter(function (w) {
      return st.weeklyChallenge.claimedIds.indexOf(w.id) === -1 && (st.weeklyChallenge.progress[w.stat] || 0) >= w.target;
    }).length + (canClaimWeeklyBonus() ? 1 : 0);
    var achReady = MM.RETENTION.ACHIEVEMENTS.filter(function (a) {
      return st.achievementsClaimed.indexOf(a.id) === -1 && getAchievementStat(a.stat) >= a.target;
    }).length;
    var chestsCount = 0;
    Object.keys(st.chests).forEach(function (k) { chestsCount += st.chests[k] || 0; });
    var eventReady = 0;
    MM.RETENTION.EVENTS_CONFIG.forEach(function (ev) {
      if (!isEventActive(ev)) return;
      var es = ensureEventState(ev.id);
      ev.missions.forEach(function (m) {
        if (es.claimedMissions.indexOf(m.id) === -1 && (es.missionProgress[m.stat] || 0) >= m.target) eventReady++;
      });
      ev.track.forEach(function (t) {
        if (es.claimedTrack.indexOf(t.level) === -1 && es.points >= t.points) eventReady++;
      });
    });
    var hasFreeSpin = st.spin.lastFreeSpinDate !== MM.State.todayKey() || (st.spin.tickets || 0) > 0;
    return {
      dailyLogin: canClaimDailyLogin(),
      quests: dailyMissionsReady + weeklyReady + achReady + (hasFreeSpin ? 1 : 0),
      chests: chestsCount,
      events: eventReady
    };
  }

  MM.Game = {
    xpNeededForLevel: xpNeededForLevel,
    grantXP: grantXP,
    isDoubleCoinsActive: isDoubleCoinsActive,
    applyRewardBundle: applyRewardBundle,
    formatRewardBundle: formatRewardBundle,
    findEmptyCells: findEmptyCells,
    findMergePairs: findMergePairs,
    hasAvailableMergeOrSpawn: hasAvailableMergeOrSpawn,
    spawnSeed: spawnSeed,
    performTileAction: performTileAction,
    useBooster: useBooster,
    getAreaProgress: getAreaProgress,
    getOverallGardenProgress: getOverallGardenProgress,
    isAreaUnlocked: isAreaUnlocked,
    canUnlockArea: canUnlockArea,
    unlockGardenArea: unlockGardenArea,
    completeGardenTask: completeGardenTask,
    isCharacterUnlocked: isCharacterUnlocked,
    getUnlockedCharacters: getUnlockedCharacters,
    ensureActiveOrders: ensureActiveOrders,
    getOrderFulfillment: getOrderFulfillment,
    deliverOrder: deliverOrder,
    getEligibleDoubleOrderBonus: getEligibleDoubleOrderBonus,
    applyCompletedAdReward: applyCompletedAdReward,
    isProductOwned: isProductOwned,
    purchaseInGameProduct: purchaseInGameProduct,
    grantVerifiedPurchase: grantVerifiedPurchase,
    canClaimDailyLogin: canClaimDailyLogin,
    claimDailyLogin: claimDailyLogin,
    claimDailyMission: claimDailyMission,
    claimWeeklyObjective: claimWeeklyObjective,
    canClaimWeeklyBonus: canClaimWeeklyBonus,
    claimWeeklyBonus: claimWeeklyBonus,
    getAchievementStat: getAchievementStat,
    claimAchievement: claimAchievement,
    openChest: openChest,
    spinLuckyWheel: spinLuckyWheel,
    ensureEventState: ensureEventState,
    getEventStatus: getEventStatus,
    isEventActive: isEventActive,
    claimEventMission: claimEventMission,
    claimEventTrackLevel: claimEventTrackLevel,
    getNotificationCounts: getNotificationCounts
  };
})(window);

(function (global) {
  "use strict";

  var MM = global.MergeMeadow = global.MergeMeadow || {};

  var SAVE_KEY = "mergeMeadowSave_v3_0";
  var MIGRATE_KEYS = ["mergeMeadowSave_v2_5", "mergeMeadowSave_v2_0", "mergeMeadowSave_v1_0", "mergeMeadowSave_v1"];
  var SAVE_SCHEMA_VERSION = 4;
  var GRID_SIZE = 25;
  var MAX_ENERGY = 20;
  var ENERGY_INTERVAL_MS = 20000;

  function todayKey(d) {
    var dt = d || new Date();
    return dt.getFullYear() + "-" +
      String(dt.getMonth() + 1).padStart(2, "0") + "-" +
      String(dt.getDate()).padStart(2, "0");
  }

  function weekKey(d) {
    var dt = d ? new Date(d.getTime()) : new Date();
    dt.setHours(0, 0, 0, 0);
    dt.setDate(dt.getDate() + 3 - ((dt.getDay() + 6) % 7));
    var week1 = new Date(dt.getFullYear(), 0, 4);
    var num = 1 + Math.round(((dt.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
    return dt.getFullYear() + "-W" + String(num).padStart(2, "0");
  }

  var StorageAdapter = {
    read: function (key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
    write: function (key, val) { try { localStorage.setItem(key, val); return true; } catch (e) { return false; } }
  };

  function pickDailyMissionIds(dateStr) {
    var pool = MM.RETENTION.DAILY_MISSION_CONFIG;
    var seed = 0;
    for (var i = 0; i < dateStr.length; i++) seed += dateStr.charCodeAt(i) * (i + 3);
    var ids = [];
    var idx = seed % pool.length;
    while (ids.length < 4 && ids.length < pool.length) {
      var id = pool[idx % pool.length].id;
      if (ids.indexOf(id) === -1) ids.push(id);
      idx += 2;
    }
    return ids;
  }

  function emptyDailyProgress() {
    return { merges: 0, coinsEarned: 0, orders: 0, discoveries: 0, restores: 0, boostersUsed: 0, chestsOpened: 0 };
  }

  function emptyWeeklyProgress() {
    return { merges: 0, restores: 0, orders: 0, discoveries: 0, coinsEarned: 0 };
  }

  function randomFriendCode() {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var code = "MM-";
    for (var i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  }

  function createDefaultState() {
    var today = todayKey();
    var wk = weekKey();
    return {
      schemaVersion: SAVE_SCHEMA_VERSION,
      appVersion: "3.0.0",
      profile: { name: "Gardener", avatar: "🌸" },
      grid: new Array(GRID_SIZE).fill(null),
      coins: 30,
      gems: 5,
      energy: 12,
      lastEnergyAt: Date.now(),
      level: 1,
      xp: 0,
      discovered: [0, 1],
      tutorialCompleted: false,
      tutorialStep: 0,
      dailyFreeGiftDate: "",
      garden: {
        unlockedAreas: ["blossom_meadow"],
        completedTasks: [],
        activeArea: "blossom_meadow"
      },
      orders: { active: [], nextSeq: 1, completedCount: 0 },
      dailyLogin: { claimedCount: 0, lastClaimDate: "", history: [] },
      dailyMissions: {
        date: today,
        ids: pickDailyMissionIds(today),
        claimedIds: [],
        progress: emptyDailyProgress()
      },
      weeklyChallenge: {
        weekKey: wk,
        claimedIds: [],
        bonusClaimed: false,
        progress: emptyWeeklyProgress()
      },
      achievementsClaimed: [],
      chests: { common: 1, rare: 0, epic: 0, legendary: 0 },
      boosters: { doubleCoins: 1, instantMerge: 1, wildSeed: 1, shuffle: 1, extraEnergy: 1, undo: 2 },
      buffs: { doubleCoinsUntil: 0 },
      spin: { lastFreeSpinDate: "", tickets: 1, history: [] },
      decorationsUnlocked: [],
      cosmeticsUnlocked: [],
      purchasedNonConsumables: [],
      adConsent: true,
      adStats: {
        impressions: 0,
        completed: 0,
        lastWatchedByPlacement: {},
        hourlyTimestamps: []
      },
      transactions: {
        processedIds: [],
        history: []
      },
      social: {
        friendCode: randomFriendCode(),
        customFriends: []
      },
      analyticsQueue: [],
      liveEvents: { activeEventId: "butterfly_festival", byEvent: {} },
      stats: {
        totalMerges: 0,
        totalSpawns: 0,
        totalCoinsEarned: 0,
        ordersCompleted: 0,
        tasksRestored: 0,
        chestsOpened: 0,
        boostersUsed: 0,
        weeklyBonusesClaimed: 0
      },
      settings: {
        sfxMuted: false,
        musicMuted: false,
        sfxVolume: 0.75,
        musicVolume: 0.35,
        reducedMotion: false
      }
    };
  }

  function sanitizeGrid(rawGrid) {
    var maxTier = MM.CATALOG.TIERS.length - 1;
    var out = new Array(GRID_SIZE).fill(null);
    if (!Array.isArray(rawGrid)) return out;
    for (var i = 0; i < GRID_SIZE; i++) {
      var cell = rawGrid[i];
      if (cell && typeof cell.tier === "number" && isFinite(cell.tier)) {
        out[i] = { tier: Math.max(0, Math.min(maxTier, Math.floor(cell.tier))) };
      }
    }
    return out;
  }

  function deepMergeDefaults(target, defaults) {
    for (var k in defaults) {
      if (!Object.prototype.hasOwnProperty.call(defaults, k)) continue;
      if (target[k] === undefined || target[k] === null) {
        target[k] = JSON.parse(JSON.stringify(defaults[k]));
      } else if (
        typeof defaults[k] === "object" && !Array.isArray(defaults[k]) &&
        typeof target[k] === "object" && !Array.isArray(target[k])
      ) {
        deepMergeDefaults(target[k], defaults[k]);
      }
    }
    return target;
  }

  function sanitizeState(raw) {
    var def = createDefaultState();
    if (!raw || typeof raw !== "object") return def;
    var merged = deepMergeDefaults(JSON.parse(JSON.stringify(raw)), def);
    merged.schemaVersion = SAVE_SCHEMA_VERSION;
    merged.appVersion = "3.0.0";
    merged.grid = sanitizeGrid(merged.grid);
    merged.coins = Math.max(0, Math.floor(Number(merged.coins) || 0));
    merged.gems = Math.max(0, Math.floor(Number(merged.gems) || 0));
    merged.energy = Math.max(0, Math.floor(Number(merged.energy) || 0));
    merged.level = Math.max(1, Math.floor(Number(merged.level) || 1));
    merged.xp = Math.max(0, Math.floor(Number(merged.xp) || 0));

    var maxTier = MM.CATALOG.TIERS.length - 1;
    if (Array.isArray(raw.discovered)) {
      var seen = {};
      raw.discovered.forEach(function (t) {
        if (typeof t === "number" && t >= 0 && t <= maxTier) seen[Math.floor(t)] = true;
      });
      merged.discovered = Object.keys(seen).map(Number).sort(function (a, b) { return a - b; });
      if (!merged.discovered.length) merged.discovered = [0];
    } else if (typeof raw.maxTierSeen === "number") {
      merged.discovered = [];
      for (var t = 0; t <= Math.min(maxTier, Math.max(0, Math.floor(raw.maxTierSeen))); t++) {
        merged.discovered.push(t);
      }
    }
    return merged;
  }

  function seedStarterBoard(st) {
    var slots = [6, 8, 12, 16, 18, 13];
    var tiers = [0, 0, 0, 0, 1, 1];
    for (var i = 0; i < slots.length; i++) st.grid[slots[i]] = { tier: tiers[i] };
  }

  var state = createDefaultState();
  var undoStack = [];

  function ensureRollovers() {
    var today = todayKey();
    if (state.dailyMissions.date !== today || !Array.isArray(state.dailyMissions.ids) || !state.dailyMissions.ids.length) {
      state.dailyMissions = {
        date: today,
        ids: pickDailyMissionIds(today),
        claimedIds: [],
        progress: emptyDailyProgress()
      };
    }
    var wk = weekKey();
    if (state.weeklyChallenge.weekKey !== wk) {
      state.weeklyChallenge = {
        weekKey: wk,
        claimedIds: [],
        bonusClaimed: false,
        progress: emptyWeeklyProgress()
      };
    }
  }

  function applyOfflineEnergyRegen() {
    var now = Date.now();
    if (state.energy >= MAX_ENERGY) {
      state.lastEnergyAt = now;
      return 0;
    }
    var elapsed = Math.max(0, now - state.lastEnergyAt);
    if (elapsed >= ENERGY_INTERVAL_MS) {
      var gained = Math.floor(elapsed / ENERGY_INTERVAL_MS);
      var actual = Math.min(MAX_ENERGY - state.energy, gained);
      state.energy += actual;
      state.lastEnergyAt = now - (elapsed % ENERGY_INTERVAL_MS);
      return actual;
    }
    return 0;
  }

  var State = {
    SAVE_SCHEMA_VERSION: SAVE_SCHEMA_VERSION,
    MAX_ENERGY: MAX_ENERGY,
    ENERGY_INTERVAL_MS: ENERGY_INTERVAL_MS,
    todayKey: todayKey,
    weekKey: weekKey,

    get: function () { return state; },

    load: function () {
      var found = false;
      try {
        var raw = StorageAdapter.read(SAVE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.grid)) {
            state = sanitizeState(parsed);
            found = true;
          }
        } else {
          for (var i = 0; i < MIGRATE_KEYS.length; i++) {
            var leg = StorageAdapter.read(MIGRATE_KEYS[i]);
            if (leg) {
              var parsedLeg = JSON.parse(leg);
              if (parsedLeg && Array.isArray(parsedLeg.grid)) {
                if (MIGRATE_KEYS[i] === "mergeMeadowSave_v1") parsedLeg.tutorialCompleted = true;
                state = sanitizeState(parsedLeg);
                found = true;
                break;
              }
            }
          }
        }
      } catch (e) {
        state = createDefaultState();
        found = false;
      }

      if (!found) seedStarterBoard(state);
      ensureRollovers();
      applyOfflineEnergyRegen();
      this.save();
      return found;
    },

    save: function () {
      return StorageAdapter.write(SAVE_KEY, JSON.stringify(state));
    },

    pushUndoSnapshot: function () {
      undoStack.push({
        grid: JSON.parse(JSON.stringify(state.grid)),
        coins: state.coins,
        gems: state.gems,
        level: state.level,
        xp: state.xp,
        discovered: state.discovered.slice(),
        dailyProgress: JSON.parse(JSON.stringify(state.dailyMissions.progress)),
        weeklyProgress: JSON.parse(JSON.stringify(state.weeklyChallenge.progress)),
        stats: JSON.parse(JSON.stringify(state.stats))
      });
      if (undoStack.length > 5) undoStack.shift();
    },

    canUndo: function () {
      return undoStack.length > 0 && (state.boosters.undo || 0) > 0;
    },

    popUndo: function () {
      if (!this.canUndo()) return false;
      var snap = undoStack.pop();
      state.grid = snap.grid;
      state.coins = snap.coins;
      state.gems = snap.gems;
      state.level = snap.level;
      state.xp = snap.xp;
      state.discovered = snap.discovered;
      state.dailyMissions.progress = snap.dailyProgress;
      state.weeklyChallenge.progress = snap.weeklyProgress;
      state.stats = snap.stats;
      state.boosters.undo -= 1;
      state.stats.boostersUsed += 1;
      this.save();
      return true;
    },

    tick: function () {
      ensureRollovers();
      return applyOfflineEnergyRegen();
    },

    resetProgress: function () {
      undoStack = [];
      state = createDefaultState();
      seedStarterBoard(state);
      ensureRollovers();
      this.save();
      return state;
    }
  };

  MM.State = State;
})(window);

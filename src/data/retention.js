(function (global) {
  "use strict";

  var MM = global.MergeMeadow = global.MergeMeadow || {};

  // Phase 1: 7-Day Daily Login Reward Calendar
  var DAILY_CALENDAR = [
    { day: 1, title: "Day 1", label: "100 Coins", icon: "🪙", desc: "A cheerful pouch of meadow coins.", reward: { coins: 100 } },
    { day: 2, title: "Day 2", label: "+12 Energy", icon: "⚡", desc: "Fresh morning dew for extra planting.", reward: { energy: 12 } },
    { day: 3, title: "Day 3", label: "Plant Boosters", icon: "🌟", desc: "1× Wild Seed & 1× 2× Coins boost.", reward: { boosters: { wildSeed: 1, doubleCoins: 1 } } },
    { day: 4, title: "Day 4", label: "Rare Chest", icon: "🧰", desc: "A gleaming Rare Chest filled with loot.", reward: { chests: { rare: 1 } } },
    { day: 5, title: "Day 5", label: "+8 Gems", icon: "💎", desc: "Shimmering violet garden gems.", reward: { gems: 8 } },
    { day: 6, title: "Day 6", label: "Rare Plant", icon: "🌸", desc: "Spawns a Tier 5 Small Bush (or +150 🪙).", reward: { rarePlantTier: 4, coins: 100 } },
    { day: 7, title: "Day 7", label: "Golden Arch + Chest", icon: "👑", desc: "Permanent Golden Meadow Arch decor, Epic Chest & 15 💎!", reward: { gems: 15, chests: { epic: 1 }, decoration: "golden_arch" } }
  ];

  // Phase 2: Configurable Daily Mission Templates (3-5 generated daily)
  var DAILY_MISSION_CONFIG = [
    { id: "dm_merges_10", stat: "merges", target: 10, icon: "🌱", title: "Sprout Weaver", desc: "Complete 10 merges today.", reward: { coins: 140, xp: 20 } },
    { id: "dm_coins_500", stat: "coinsEarned", target: 500, icon: "🪙", title: "Golden Harvest", desc: "Collect 500 coins today.", reward: { gems: 3, xp: 25 } },
    { id: "dm_orders_2", stat: "orders", target: 2, icon: "📬", title: "Friendly Delivery", desc: "Complete 2 character orders.", reward: { coins: 180, spinTickets: 1 } },
    { id: "dm_discover_1", stat: "discoveries", target: 1, icon: "📖", title: "Botanical Discovery", desc: "Discover a new plant or collectible.", reward: { gems: 4, chests: { common: 1 } } },
    { id: "dm_restore_1", stat: "restores", target: 1, icon: "🏡", title: "Garden Caretaker", desc: "Restore 1 garden object.", reward: { coins: 160, energy: 6 } },
    { id: "dm_booster_3", stat: "boostersUsed", target: 3, icon: "⚡", title: "Magic Touch", desc: "Use any booster 3 times.", reward: { gems: 4, boosters: { instantMerge: 1 } } },
    { id: "dm_chest_1", stat: "chestsOpened", target: 1, icon: "🧰", title: "Treasure Seeker", desc: "Open 1 treasure chest.", reward: { coins: 150, energy: 8 } }
  ];

  // Phase 3: Configurable Weekly Challenge Objectives
  var WEEKLY_MISSION_CONFIG = [
    { id: "wm_merges_50", stat: "merges", target: 50, icon: "🌿", title: "Complete 50 merges", reward: { coins: 450, xp: 60 } },
    { id: "wm_restore_3", stat: "restores", target: 3, icon: "🏡", title: "Restore 3 garden objects", reward: { gems: 8, chests: { rare: 1 } } },
    { id: "wm_orders_10", stat: "orders", target: 10, icon: "📬", title: "Complete 10 character orders", reward: { coins: 600, spinTickets: 2 } },
    { id: "wm_discover_2", stat: "discoveries", target: 2, icon: "✨", title: "Discover 2 new plants", reward: { gems: 10, boosters: { wildSeed: 1 } } },
    { id: "wm_coins_2500", stat: "coinsEarned", target: 2500, icon: "🪙", title: "Earn 2,500 coins", reward: { chests: { epic: 1 }, energy: 15 } }
  ];

  var WEEKLY_COMPLETION_BONUS = {
    title: "Weekly Gardener Master Chest",
    reward: { coins: 1000, gems: 20, chests: { legendary: 1 }, spinTickets: 2 }
  };

  // Phase 4: 5-Category Achievement System
  var ACHIEVEMENTS = [
    // Category 1: Merge Master
    { id: "ach_m1", category: "Merge Master", icon: "🌱", title: "First Merge", desc: "Complete your very first merge.", stat: "totalMerges", target: 1, reward: { coins: 50, gems: 1 } },
    { id: "ach_m100", category: "Merge Master", icon: "🌿", title: "Meadow Crafter", desc: "Complete 100 total merges.", stat: "totalMerges", target: 100, reward: { coins: 300, gems: 5 } },
    { id: "ach_m500", category: "Merge Master", icon: "🌳", title: "Grove Artisan", desc: "Complete 500 total merges.", stat: "totalMerges", target: 500, reward: { coins: 900, chests: { epic: 1 } } },
    { id: "ach_m1000", category: "Merge Master", icon: "👑", title: "Merge Grandmaster", desc: "Complete 1,000 total merges.", stat: "totalMerges", target: 1000, reward: { gems: 25, chests: { legendary: 1 } } },
    { id: "ach_rare", category: "Merge Master", icon: "🌸", title: "Rare Botanist", desc: "Discover the Blossom Tree (Tier 6).", stat: "maxTierDiscovered", target: 5, reward: { coins: 220, gems: 4 } },
    { id: "ach_legendary", category: "Merge Master", icon: "🧚", title: "Spirit Whisperer", desc: "Discover the Nature Spirit (Tier 12).", stat: "maxTierDiscovered", target: 11, reward: { gems: 30, chests: { legendary: 1 } } },

    // Category 2: Garden Builder
    { id: "ach_g1", category: "Garden Builder", icon: "🪨", title: "First Restoration", desc: "Restore your first garden object.", stat: "tasksRestored", target: 1, reward: { coins: 80, gems: 2 } },
    { id: "ach_g10", category: "Garden Builder", icon: "🏡", title: "Meadow Restorer", desc: "Restore 10 garden objects.", stat: "tasksRestored", target: 10, reward: { coins: 450, chests: { rare: 1 } } },
    { id: "ach_a1", category: "Garden Builder", icon: "🌷", title: "Meadow Reborn", desc: "Complete your first garden area.", stat: "areasCompleted", target: 1, reward: { gems: 8, chests: { rare: 1 } } },
    { id: "ach_a3", category: "Garden Builder", icon: "🌲", title: "Realm Keeper", desc: "Complete 3 garden areas.", stat: "areasCompleted", target: 3, reward: { gems: 15, chests: { epic: 1 } } },
    { id: "ach_sanctuary", category: "Garden Builder", icon: "🏰", title: "Sanctuary Seeker", desc: "Unlock the Fairy Sanctuary.", stat: "sanctuaryUnlocked", target: 1, reward: { gems: 25, chests: { legendary: 1 } } },

    // Category 3: Collector
    { id: "ach_c5", category: "Collector", icon: "📖", title: "Seedling Almanac", desc: "Discover 5 plant tiers.", stat: "plantsDiscovered", target: 5, reward: { coins: 180, gems: 3 } },
    { id: "ach_c10", category: "Collector", icon: "🪷", title: "Master Herbarium", desc: "Discover 10 plant tiers.", stat: "plantsDiscovered", target: 10, reward: { coins: 500, gems: 10 } },
    { id: "ach_c20", category: "Collector", icon: "🦋", title: "Grand Naturalist", desc: "Discover 15 total plants & event collectibles.", stat: "totalCollectiblesFound", target: 15, reward: { gems: 18, chests: { epic: 1 } } },
    { id: "ach_evcol", category: "Collector", icon: "🏆", title: "Festival Curator", desc: "Complete any seasonal event collection.", stat: "eventCollectionsCompleted", target: 1, reward: { gems: 20, chests: { legendary: 1 } } },

    // Category 4: Adventurer
    { id: "ach_o5", category: "Adventurer", icon: "📬", title: "Helpful Neighbor", desc: "Complete 5 character orders.", stat: "ordersCompleted", target: 5, reward: { coins: 200, gems: 3 } },
    { id: "ach_o20", category: "Adventurer", icon: "🦊", title: "Beloved Courier", desc: "Complete 20 character orders.", stat: "ordersCompleted", target: 20, reward: { coins: 650, chests: { epic: 1 } } },
    { id: "ach_friends", category: "Adventurer", icon: "🤝", title: "Full Meadow Circle", desc: "Unlock all 4 Garden Friends.", stat: "charactersUnlocked", target: 4, reward: { gems: 12, spinTickets: 2 } },
    { id: "ach_areas5", category: "Adventurer", icon: "🗺️", title: "World Explorer", desc: "Unlock all 5 garden areas.", stat: "areasUnlocked", target: 5, reward: { gems: 20, chests: { epic: 1 } } },

    // Category 5: Economy
    { id: "ach_e1000", category: "Economy", icon: "🪙", title: "Coin Saver", desc: "Earn 1,000 lifetime coins.", stat: "totalCoinsEarned", target: 1000, reward: { gems: 4, energy: 8 } },
    { id: "ach_e10000", category: "Economy", icon: "💰", title: "Meadow Tycoon", desc: "Earn 10,000 lifetime coins.", stat: "totalCoinsEarned", target: 10000, reward: { gems: 20, chests: { legendary: 1 } } },
    { id: "ach_chests5", category: "Economy", icon: "🧰", title: "Treasure Hunter", desc: "Open 5 treasure chests.", stat: "chestsOpened", target: 5, reward: { coins: 400, spinTickets: 2 } },
    { id: "ach_weekly1", category: "Economy", icon: "🗓️", title: "Weekly Champion", desc: "Complete a weekly challenge.", stat: "weeklyBonusesClaimed", target: 1, reward: { gems: 15, boosters: { wildSeed: 2 } } }
  ];

  // Phase 5: 4 Treasure Chest Types with Documented Free Reward Probabilities
  var CHEST_TABLES = {
    common: {
      id: "common", name: "Common Chest", rarity: "Common", icon: "📦", color: "#B45309",
      coins: [60, 120], gems: [1, 3], energy: [4, 7], xp: 15,
      oddsLabel: "60–120 🪙 • 1–3 💎 • 4–7 ⚡ • 35% Booster • 25% Rare Seed",
      boosterChance: 0.35, seedChance: 0.25, seedTier: 2, boosterCount: 1
    },
    rare: {
      id: "rare", name: "Rare Chest", rarity: "Rare", icon: "🧰", color: "#2563EB",
      coins: [160, 280], gems: [4, 8], energy: [7, 12], xp: 30,
      oddsLabel: "160–280 🪙 • 4–8 💎 • 7–12 ⚡ • 70% Booster • 45% Tier 4 Plant",
      boosterChance: 0.70, seedChance: 0.45, seedTier: 3, boosterCount: 1
    },
    epic: {
      id: "epic", name: "Epic Chest", rarity: "Epic", icon: "🔮", color: "#7C3AED",
      coins: [360, 580], gems: [10, 16], energy: [10, 16], xp: 55,
      oddsLabel: "360–580 🪙 • 10–16 💎 • 10–16 ⚡ • 100% Booster • 60% Tier 5 Plant",
      boosterChance: 1.0, seedChance: 0.60, seedTier: 4, boosterCount: 1
    },
    legendary: {
      id: "legendary", name: "Legendary Chest", rarity: "Legendary", icon: "👑", color: "#D97706",
      coins: [800, 1300], gems: [20, 32], energy: [15, 22], xp: 100,
      oddsLabel: "800–1300 🪙 • 20–32 💎 • 15–22 ⚡ • 2 Boosters • 85% Tier 6 Tree",
      boosterChance: 1.0, seedChance: 0.85, seedTier: 5, boosterCount: 2
    }
  };

  // Phase 6: 8-Section Daily Lucky Spin Table (weights sum to 100)
  var SPIN_SEGMENTS = [
    { id: "sp_coin_s", label: "90 🪙", color: "#FDE68A", weight: 25, reward: { coins: 90 } },
    { id: "sp_energy", label: "8 ⚡", color: "#A7F3D0", weight: 20, reward: { energy: 8 } },
    { id: "sp_coin_m", label: "220 🪙", color: "#FCD34D", weight: 15, reward: { coins: 220 } },
    { id: "sp_gems", label: "5 💎", color: "#DDD6FE", weight: 14, reward: { gems: 5 } },
    { id: "sp_boost", label: "Wild 🌟", color: "#FBCFE8", weight: 10, reward: { boosters: { wildSeed: 1 } } },
    { id: "sp_seed", label: "Rare 🌱", color: "#BBF7D0", weight: 8, reward: { rarePlantTier: 3, coins: 60 } },
    { id: "sp_chest", label: "Rare 🧰", color: "#BFDBFE", weight: 5, reward: { chests: { rare: 1 } } },
    { id: "sp_special", label: "Epic 👑", color: "#E9D5FF", weight: 3, reward: { chests: { epic: 1 }, gems: 10 } }
  ];

  // Phase 7-9: Configurable Seasonal Live Events Engine
  var nowMs = Date.now();
  var DAY_MS = 86400000;
  var EVENTS_CONFIG = [
    {
      id: "butterfly_festival",
      title: "Butterfly Festival",
      themeClass: "ev-butterfly",
      icon: "🦋",
      pointsName: "Flutter Points",
      description: "Luminous butterflies have arrived! Merge blooms, complete festival missions, and collect all 5 rare butterflies to unlock the permanent Butterfly Pavilion.",
      startAt: nowMs - 2 * DAY_MS,
      endAt: nowMs + 12 * DAY_MS,
      decorationId: "butterfly_pavilion",
      collectibles: [
        { id: "bf_blue", name: "Blue Morpho Butterfly", rarity: "Common", color: "#38BDF8" },
        { id: "bf_gold", name: "Golden Monarch", rarity: "Uncommon", color: "#FACC15" },
        { id: "bf_rainbow", name: "Rainbow Swallowtail", rarity: "Rare", color: "#EC4899" },
        { id: "bf_crystal", name: "Crystal Wing", rarity: "Epic", color: "#818CF8" },
        { id: "bf_fairy", name: "Legendary Fairy Butterfly", rarity: "Legendary", color: "#E879F9" }
      ],
      missions: [
        { id: "ev_bf_m1", title: "Merge 15 plants during festival", stat: "merges", target: 15, points: 35, collectibleId: "bf_blue", reward: { coins: 150 } },
        { id: "ev_bf_m2", title: "Deliver 3 character orders", stat: "orders", target: 3, points: 50, collectibleId: "bf_gold", reward: { gems: 4 } },
        { id: "ev_bf_m3", title: "Restore 2 garden tasks", stat: "restores", target: 2, points: 65, collectibleId: "bf_rainbow", reward: { chests: { rare: 1 } } },
        { id: "ev_bf_m4", title: "Earn 800 coins", stat: "coinsEarned", target: 800, points: 90, collectibleId: "bf_fairy", reward: { gems: 8, spinTickets: 1 } }
      ],
      track: [
        { level: 1, points: 25, label: "150 🪙", reward: { coins: 150 } },
        { level: 2, points: 60, label: "10 ⚡ + Crystal Wing 🦋", reward: { energy: 10 }, collectibleId: "bf_crystal" },
        { level: 3, points: 110, label: "Rare Chest + 1× Wild Seed", reward: { chests: { rare: 1 }, boosters: { wildSeed: 1 } } },
        { level: 4, points: 170, label: "12 💎 + 2× Spin Ticket", reward: { gems: 12, spinTickets: 2 } },
        { level: 5, points: 240, label: "Epic Chest + 400 🪙", reward: { chests: { epic: 1 }, coins: 400 } }
      ]
    },
    {
      id: "summer_festival",
      title: "Summer Flower Festival",
      themeClass: "ev-summer",
      icon: "🌻",
      pointsName: "Sunbeams",
      description: "Celebrate vibrant summer blooms with sunlit orders and golden collectibles!",
      startAt: nowMs + 14 * DAY_MS,
      endAt: nowMs + 28 * DAY_MS,
      decorationId: "summer_sundial",
      collectibles: [
        { id: "sf_daisy", name: "Sunburst Daisy", rarity: "Common", color: "#FDE047" },
        { id: "sf_hibiscus", name: "Coral Hibiscus", rarity: "Uncommon", color: "#FB7185" },
        { id: "sf_marigold", name: "Honey Marigold", rarity: "Rare", color: "#F97316" },
        { id: "sf_iris", name: "Sky Iris", rarity: "Epic", color: "#38BDF8" },
        { id: "sf_solstice", name: "Solstice Crown Bloom", rarity: "Legendary", color: "#EAB308" }
      ],
      missions: [
        { id: "ev_sf_m1", title: "Complete 15 merges", stat: "merges", target: 15, points: 40, collectibleId: "sf_daisy", reward: { coins: 160 } },
        { id: "ev_sf_m2", title: "Deliver 3 orders", stat: "orders", target: 3, points: 60, collectibleId: "sf_hibiscus", reward: { gems: 5 } }
      ],
      track: [
        { level: 1, points: 30, label: "180 🪙", reward: { coins: 180 } },
        { level: 2, points: 80, label: "Rare Chest", reward: { chests: { rare: 1 } }, collectibleId: "sf_marigold" },
        { level: 3, points: 150, label: "15 💎", reward: { gems: 15 } }
      ]
    },
    {
      id: "autumn_harvest",
      title: "Autumn Harvest",
      themeClass: "ev-autumn",
      icon: "🍁",
      pointsName: "Acorns",
      description: "Crisp golden leaves, cozy pumpkins, and autumn woodland crafts.",
      startAt: nowMs + 30 * DAY_MS,
      endAt: nowMs + 44 * DAY_MS,
      decorationId: "autumn_gazebo",
      collectibles: [
        { id: "ah_maple", name: "Crimson Maple Leaf", rarity: "Common", color: "#EF4444" },
        { id: "ah_pumpkin", name: "Spiced Pumpkin", rarity: "Uncommon", color: "#F97316" },
        { id: "ah_acorn", name: "Golden Acorn", rarity: "Rare", color: "#EAB308" },
        { id: "ah_lantern", name: "Amber Harvest Lantern", rarity: "Epic", color: "#D97706" },
        { id: "ah_spirit", name: "Autumn Dryad Wreath", rarity: "Legendary", color: "#B45309" }
      ],
      missions: [
        { id: "ev_ah_m1", title: "Complete 20 merges", stat: "merges", target: 20, points: 45, collectibleId: "ah_maple", reward: { coins: 200 } }
      ],
      track: [
        { level: 1, points: 35, label: "200 🪙", reward: { coins: 200 } },
        { level: 2, points: 90, label: "Epic Chest", reward: { chests: { epic: 1 } }, collectibleId: "ah_pumpkin" }
      ]
    },
    {
      id: "winter_wonderland",
      title: "Winter Wonderland",
      themeClass: "ev-winter",
      icon: "❄️",
      pointsName: "Snowflakes",
      description: "Sparkling frost petals and cozy evergreen magic blanket the meadow.",
      startAt: nowMs - 20 * DAY_MS,
      endAt: nowMs - 6 * DAY_MS, // Example expired event to prove expired protection
      decorationId: "winter_crystal",
      collectibles: [
        { id: "ww_snowdrop", name: "Frost Snowdrop", rarity: "Common", color: "#BAE6FD" },
        { id: "ww_holly", name: "Silver Holly", rarity: "Uncommon", color: "#34D399" },
        { id: "ww_pine", name: "Frosted Pinecone", rarity: "Rare", color: "#60A5FA" },
        { id: "ww_star", name: "Aurora Ice Star", rarity: "Epic", color: "#A78BFA" },
        { id: "ww_spirit", name: "Winter Spirit Blossom", rarity: "Legendary", color: "#38BDF8" }
      ],
      missions: [
        { id: "ev_ww_m1", title: "Complete 15 merges", stat: "merges", target: 15, points: 40, collectibleId: "ww_snowdrop", reward: { coins: 180 } }
      ],
      track: [
        { level: 1, points: 30, label: "180 🪙", reward: { coins: 180 } },
        { level: 2, points: 80, label: "Rare Chest", reward: { chests: { rare: 1 } } }
      ]
    }
  ];

  MM.RETENTION = {
    DAILY_CALENDAR: DAILY_CALENDAR,
    DAILY_MISSION_CONFIG: DAILY_MISSION_CONFIG,
    WEEKLY_MISSION_CONFIG: WEEKLY_MISSION_CONFIG,
    WEEKLY_COMPLETION_BONUS: WEEKLY_COMPLETION_BONUS,
    ACHIEVEMENTS: ACHIEVEMENTS,
    CHEST_TABLES: CHEST_TABLES,
    SPIN_SEGMENTS: SPIN_SEGMENTS,
    EVENTS_CONFIG: EVENTS_CONFIG
  };
})(window);

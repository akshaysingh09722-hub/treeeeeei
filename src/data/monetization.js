(function (global) {
  "use strict";

  var MM = global.MergeMeadow = global.MergeMeadow || {};

  // 7-Section Configurable Shop Catalog
  // Note: Store IAP items never hardcode prices in UI; localized display prices come from StoreBillingService.
  var SHOP_SECTIONS = [
    { id: "coins", title: "1. Coin Packages", subtitle: "Exchange earned Gems or optional store packs for Coins." },
    { id: "gems", title: "2. Gem Packages", subtitle: "Optional store packs (handled via configured platform store)." },
    { id: "energy", title: "3. Energy Refills", subtitle: "Refill energy with earned Gems or a voluntary rewarded ad." },
    { id: "boosters", title: "4. Booster Packs", subtitle: "Merge helpers, shuffles, wild seeds, extra energy & undos." },
    { id: "starter", title: "5. Starter Bundle", subtitle: "One-time introductory welcome bundle with exclusive Golden Fountain." },
    { id: "cosmetics", title: "6. Garden Cosmetics", subtitle: "Non-consumable decorations, themes, and character outfits." },
    { id: "offers", title: "7. Special Offers", subtitle: "Time-limited seasonal offers with full item transparency." }
  ];

  var SHOP_PRODUCTS = [
    // 1. COINS
    {
      id: "coin_gem_pouch", section: "coins", kind: "consumable", currencyMode: "gems", cost: 4,
      title: "Meadow Coin Pouch", icon: "🪙", desc: "Exchange earned Gems for Coins.",
      contentsLabel: "+180 Coins", reward: { coins: 180 }
    },
    {
      id: "coin_store_chest", section: "coins", kind: "consumable", currencyMode: "iap", sku: "mm_coins_medium",
      title: "Gardener's Coin Chest", icon: "💰", desc: "Large pouch of coins for garden restoration.",
      contentsLabel: "+1,200 Coins", reward: { coins: 1200 }
    },

    // 2. GEMS
    {
      id: "gem_handful", section: "gems", kind: "consumable", currencyMode: "iap", sku: "mm_gems_small",
      title: "Handful of Gems", icon: "💎", desc: "A sparkling pouch of violet meadow gems.",
      contentsLabel: "+35 Gems", reward: { gems: 35 }
    },
    {
      id: "gem_treasure", section: "gems", kind: "consumable", currencyMode: "iap", sku: "mm_gems_large",
      title: "Gem Conservatory", icon: "💠", desc: "Generous reserve of gems for boosters & cosmetics.",
      contentsLabel: "+110 Gems", reward: { gems: 110 }
    },

    // 3. ENERGY
    {
      id: "energy_gem_refill", section: "energy", kind: "consumable", currencyMode: "gems", cost: 3,
      title: "Morning Dew Refill", icon: "⚡", desc: "Instant energy using earned Gems.",
      contentsLabel: "+12 Energy", reward: { energy: 12 }
    },
    {
      id: "energy_ad_refill", section: "energy", kind: "ad", placementId: "energy_refill",
      title: "Voluntary Energy Ad", icon: "🎬", desc: "Optional ad for extra planting energy.",
      contentsLabel: "+8 Energy", reward: { energy: 8 }
    },

    // 4. BOOSTERS
    {
      id: "boost_wild_single", section: "boosters", kind: "consumable", currencyMode: "gems", cost: 6,
      title: "Wild Seed Pack", icon: "🌟", desc: "Evolve any board plant +1 tier.",
      contentsLabel: "+1 Wild Seed", reward: { boosters: { wildSeed: 1 } }
    },
    {
      id: "boost_trio_pack", section: "boosters", kind: "consumable", currencyMode: "gems", cost: 9,
      title: "Strategist Trio", icon: "⚡", desc: "Auto Merge, Shuffle & 2× Undo charges.",
      contentsLabel: "1× Auto Merge • 1× Shuffle • 2× Undo",
      reward: { boosters: { instantMerge: 1, shuffle: 1, undo: 2 } }
    },
    {
      id: "boost_all_bundle", section: "boosters", kind: "consumable", currencyMode: "iap", sku: "mm_booster_kit",
      title: "Master Booster Kit", icon: "🧰", desc: "Complete toolkit for big merge sessions.",
      contentsLabel: "2× Auto Merge • 2× Wild Seed • 2× Shuffle • 3× Undo • 2× +8 Energy",
      reward: { boosters: { instantMerge: 2, wildSeed: 2, shuffle: 2, undo: 3, extraEnergy: 2 } }
    },

    // 5. STARTER BUNDLES
    {
      id: "starter_welcome_bundle", section: "starter", kind: "non_consumable", currencyMode: "iap", sku: "mm_starter_bundle",
      title: "Cozy Starter Bundle", icon: "🌷", desc: "One-time introductory bundle with exclusive Golden Fountain!",
      contentsLabel: "600 🪙 • 25 💎 • 15 ⚡ • 1× Wild Seed • 1× Auto Merge • Golden Fountain",
      reward: { coins: 600, gems: 25, energy: 15, boosters: { wildSeed: 1, instantMerge: 1 }, cosmetic: "golden_fountain" }
    },

    // 6. GARDEN COSMETICS (Non-consumable)
    {
      id: "cos_rainbow_path", section: "cosmetics", kind: "non_consumable", currencyMode: "gems", cost: 12,
      title: "Rainbow Pathway", icon: "🌈", desc: "Prismatic stepping stones for Blossom Meadow.",
      contentsLabel: "Permanent Cosmetic: Rainbow Pathway", cosmeticId: "rainbow_pathway",
      reward: { cosmetic: "rainbow_pathway" }
    },
    {
      id: "cos_butterfly_comp", section: "cosmetics", kind: "non_consumable", currencyMode: "gems", cost: 14,
      title: "Butterfly Companion", icon: "🧚", desc: "A fluttering luminous companion in your garden.",
      contentsLabel: "Permanent Cosmetic: Butterfly Companion", cosmeticId: "butterfly_companion",
      reward: { cosmetic: "butterfly_companion" }
    },
    {
      id: "cos_magical_beds", section: "cosmetics", kind: "non_consumable", currencyMode: "gems", cost: 10,
      title: "Magical Flower Beds", icon: "🌷", desc: "Enchanted glowing flower planters.",
      contentsLabel: "Permanent Cosmetic: Magical Flower Beds", cosmeticId: "magical_beds",
      reward: { cosmetic: "magical_beds" }
    },
    {
      id: "cos_crystal_tree", section: "cosmetics", kind: "non_consumable", currencyMode: "gems", cost: 16,
      title: "Crystal Prism Tree", icon: "💎", desc: "A shimmering amethyst tree in Blossom Meadow.",
      contentsLabel: "Permanent Cosmetic: Crystal Prism Tree", cosmeticId: "crystal_tree",
      reward: { cosmetic: "crystal_tree" }
    },
    {
      id: "cos_twilight_theme", section: "cosmetics", kind: "non_consumable", currencyMode: "iap", sku: "mm_theme_twilight",
      title: "Twilight Sky Theme", icon: "🌌", desc: "Stargazer twilight sky theme across your garden.",
      contentsLabel: "Permanent Garden Theme + 15 💎", cosmeticId: "twilight_theme",
      reward: { cosmetic: "twilight_theme", gems: 15 }
    },
    {
      id: "cos_royal_bunny", section: "cosmetics", kind: "non_consumable", currencyMode: "gems", cost: 15,
      title: "Royal Bunny Outfit", icon: "👑", desc: "Festive royal crown for Bunny Gardener!",
      contentsLabel: "Permanent Character Outfit", cosmeticId: "royal_bunny_outfit",
      reward: { cosmetic: "royal_bunny_outfit" }
    },

    // 7. SPECIAL OFFERS
    {
      id: "offer_daily_free", section: "offers", kind: "daily_free", currencyMode: "free", cost: 0,
      title: "Daily Meadow Gift", icon: "🎁", desc: "Complimentary daily gift—no purchase required.",
      contentsLabel: "+50 Coins • +5 Energy",
      reward: { coins: 50, energy: 5 }
    },
    {
      id: "offer_weekend_crate", section: "offers", kind: "limited_iap", currencyMode: "iap", sku: "mm_weekend_crate",
      title: "Garden Festival Crate", icon: "🎪", desc: "Limited-time event supply crate.",
      contentsLabel: "800 🪙 • 30 💎 • Rare Chest • 2× 2× Coins",
      expiresAt: Date.now() + 5 * 86400000,
      reward: { coins: 800, gems: 30, chests: { rare: 1 }, boosters: { doubleCoins: 2 } }
    }
  ];

  // Phase 2: 5 Rewarded Ad Placements (all strictly voluntary)
  var AD_PLACEMENTS = {
    double_order_coins: {
      id: "double_order_coins",
      title: "Double Order Coins",
      desc: "Watch an optional ad to double the Coins from your delivered order.",
      cooldownMs: 30000
    },
    energy_refill: {
      id: "energy_refill",
      title: "Energy Refill",
      desc: "Watch an optional ad to receive +8 Energy.",
      cooldownMs: 45000,
      reward: { energy: 8 }
    },
    bonus_chest: {
      id: "bonus_chest",
      title: "Bonus Treasure Chest",
      desc: "Watch an optional ad to earn 1 Common Treasure Chest.",
      cooldownMs: 120000,
      reward: { chests: { common: 1 } }
    },
    daily_bonus: {
      id: "daily_bonus",
      title: "Daily Ad Bonus",
      desc: "Watch an optional ad for +90 Coins and +2 Gems.",
      cooldownMs: 90000,
      reward: { coins: 90, gems: 2 }
    },
    booster_reward: {
      id: "booster_reward",
      title: "Free Booster Ad",
      desc: "Watch an optional ad to earn 1× Auto Merge Booster.",
      cooldownMs: 90000,
      reward: { boosters: { instantMerge: 1 } }
    }
  };

  // Weekly Competition Leagues (used by CompetitiveService local prototype)
  var WEEKLY_LEAGUES = [
    { id: "seedling", name: "Seedling League", icon: "🌱", minScore: 0 },
    { id: "sprout", name: "Sprout League", icon: "🌿", minScore: 500 },
    { id: "blossom", name: "Blossom League", icon: "🌸", minScore: 1500 },
    { id: "guardian", name: "Meadow Guardian League", icon: "🧚", minScore: 3500 }
  ];

  var PROTOTYPE_RIVALS = [
    { id: "npc_1", name: "WillowFern", avatar: "🌿", weeklyScore: 320, friend: true },
    { id: "npc_2", name: "DaisyBloom", avatar: "🌼", weeklyScore: 680, friend: true },
    { id: "npc_3", name: "SunnyAcorn", avatar: "🌻", weeklyScore: 1120, friend: false },
    { id: "npc_4", name: "LunaLotus", avatar: "🪷", weeklyScore: 1750, friend: true },
    { id: "npc_5", name: "AmberOak", avatar: "🌳", weeklyScore: 2450, friend: false },
    { id: "npc_6", name: "StarlightMae", avatar: "🧚", weeklyScore: 3900, friend: false }
  ];

  MM.MONETIZATION = {
    SHOP_SECTIONS: SHOP_SECTIONS,
    SHOP_PRODUCTS: SHOP_PRODUCTS,
    AD_PLACEMENTS: AD_PLACEMENTS,
    WEEKLY_LEAGUES: WEEKLY_LEAGUES,
    PROTOTYPE_RIVALS: PROTOTYPE_RIVALS
  };
})(window);

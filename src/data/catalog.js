(function (global) {
  "use strict";

  var MM = global.MergeMeadow = global.MergeMeadow || {};

  // Preserves V1.0/V2.0 Tiers 0..7 identically, and adds V1.5/2.5 evolved Tiers 8..11
  var TIERS = [
    { id: 0, nextTierId: 1, versionAdded: "1.0", name: "Basic Seed", rarity: "Common", coins: 3, xp: 2, color: "#8CCB5E", desc: "A warm woodland seed humming with fresh meadow dew." },
    { id: 1, nextTierId: 2, versionAdded: "1.0", name: "Small Sprout", rarity: "Common", coins: 7, xp: 4, color: "#67BD4E", desc: "Tender twin leaves reaching upward toward morning sunlight." },
    { id: 2, nextTierId: 3, versionAdded: "1.0", name: "Young Plant", rarity: "Common", coins: 15, xp: 7, color: "#43A852", desc: "A sturdy potted sapling thriving in rich garden soil." },
    { id: 3, nextTierId: 4, versionAdded: "1.0", name: "Flowering Plant", rarity: "Uncommon", coins: 28, xp: 12, color: "#F47DB4", desc: "Soft pastel blossoms opening with a sweet spring scent." },
    { id: 4, nextTierId: 5, versionAdded: "1.0", name: "Small Bush", rarity: "Uncommon", coins: 50, xp: 18, color: "#38984C", desc: "A lush garden shrub dotted with bright ruby berries." },
    { id: 5, nextTierId: 6, versionAdded: "1.0", name: "Blossom Tree", rarity: "Rare", coins: 85, xp: 26, color: "#EC69A4", desc: "A graceful canopy of pink petals swaying in the breeze." },
    { id: 6, nextTierId: 7, versionAdded: "1.0", name: "Golden Sunbloom", rarity: "Epic", coins: 140, xp: 38, color: "#F7B32B", desc: "Radiant golden petals infused with pure afternoon sun." },
    { id: 7, nextTierId: 8, versionAdded: "1.0", name: "Magical Plant", rarity: "Epic", coins: 240, xp: 55, color: "#B16CE8", desc: "A luminous spirit bloom shimmering with rainbow meadow magic!" },
    { id: 8, nextTierId: 9, versionAdded: "2.5", name: "Crystal Lotus", rarity: "Epic", coins: 380, xp: 75, color: "#14B8A6", desc: "A translucent floating lotus glowing with starlit nectar." },
    { id: 9, nextTierId: 10, versionAdded: "2.5", name: "Moonlit Willow", rarity: "Mythic", coins: 580, xp: 105, color: "#3B82F6", desc: "Cascading silver boughs humming softly under moonlight." },
    { id: 10, nextTierId: 11, versionAdded: "2.5", name: "Starlight Oak", rarity: "Mythic", coins: 880, xp: 145, color: "#EAB308", desc: "An ancient golden oak whose leaves twinkle like constellations." },
    { id: 11, nextTierId: null, versionAdded: "2.5", name: "Nature Spirit", rarity: "Legendary", coins: 1400, xp: 210, color: "#D946EF", desc: "The legendary guardian spirit of Merge Meadow!" }
  ];

  // 5 Progressive Garden Areas from V2.0
  var GARDEN_AREAS = [
    {
      id: "blossom_meadow", order: 1, name: "Blossom Meadow", subtitle: "Your cozy starter cottage and wildflower field.",
      unlockCost: 0, requiresAreaId: null, skyTop: "#7ED2F6", skyBottom: "#DDF6C8", dryGround: "#C9BC82", lushGround: "#74C358",
      tasks: [
        { id: "bm_clear", name: "Clear fallen branches & rocks", desc: "Tidy up scattered stones and dry twigs.", cost: 35, icon: "🪨", rewardCoins: 15, rewardXP: 12, prop: "cleared" },
        { id: "bm_grass", name: "Revive healthy green grass", desc: "Water the dry soil until lush grass returns.", cost: 55, icon: "🌿", rewardCoins: 20, rewardXP: 16, prop: "lushGrass" },
        { id: "bm_beds", name: "Repair damaged flower beds", desc: "Rebuild the cozy timber planter borders.", cost: 80, icon: "🪵", rewardCoins: 25, rewardXP: 20, prop: "flowerBeds" },
        { id: "bm_flowers", name: "Plant colorful flowers", desc: "Fill the repaired beds with tulips and daisies.", cost: 110, icon: "🌷", rewardCoins: 35, rewardXP: 26, rewardGems: 1, prop: "flowers" },
        { id: "bm_fence", name: "Repair the wooden fence", desc: "Fix broken fence posts along the meadow.", cost: 140, icon: "🏡", rewardCoins: 40, rewardXP: 30, prop: "fence" },
        { id: "bm_cottage", name: "Restore the small cottage", desc: "Mend the cottage roof and light the hearth.", cost: 185, icon: "🏠", rewardCoins: 55, rewardXP: 38, rewardGems: 2, prop: "cottage" },
        { id: "bm_butterflies", name: "Pathway & butterfly garden", desc: "Lay a wooden path and welcome fluttering butterflies.", cost: 230, icon: "🦋", rewardCoins: 75, rewardXP: 48, rewardGems: 2, prop: "butterflies" }
      ]
    },
    {
      id: "crystal_pond", order: 2, name: "Crystal Pond", subtitle: "A tranquil spring waiting for clear water and song.",
      unlockCost: 160, requiresAreaId: "blossom_meadow", skyTop: "#6CC6F0", skyBottom: "#C6F0DF", dryGround: "#B7B48E", lushGround: "#66B95E",
      tasks: [
        { id: "cp_water", name: "Purify crystal blue water", desc: "Clear murky silt so sparkling blue water flows.", cost: 180, icon: "💧", rewardCoins: 50, rewardXP: 35, prop: "blueWater" },
        { id: "cp_plants", name: "Revive waterside reeds", desc: "Replace dry rushes with vibrant pond greenery.", cost: 220, icon: "🌾", rewardCoins: 65, rewardXP: 42, prop: "pondPlants" },
        { id: "cp_lilies", name: "Float blooming water lilies", desc: "Add emerald lily pads and pink lotus blooms.", cost: 260, icon: "🪷", rewardCoins: 80, rewardXP: 50, rewardGems: 1, prop: "waterLilies" },
        { id: "cp_bridge", name: "Rebuild bridge & waterfall", desc: "Restore the arched wooden bridge and gentle cascade.", cost: 320, icon: "🌉", rewardCoins: 100, rewardXP: 62, rewardGems: 2, prop: "bridgeWaterfall" },
        { id: "cp_critters", name: "Welcome frogs & butterflies", desc: "Bring cheerful frogs and butterflies to the bank.", cost: 380, icon: "🐸", rewardCoins: 130, rewardXP: 75, rewardGems: 2, prop: "frogsButterflies" }
      ]
    },
    {
      id: "enchanted_forest", order: 3, name: "Enchanted Forest", subtitle: "Mysterious ancient woods glowing with woodland secrets.",
      unlockCost: 340, requiresAreaId: "crystal_pond", skyTop: "#4B6BBF", skyBottom: "#A7DFC5", dryGround: "#5D6954", lushGround: "#438E51",
      tasks: [
        { id: "ef_paths", name: "Clear fallen branches & trails", desc: "Uncover hidden winding forest pathways.", cost: 360, icon: "🥾", rewardCoins: 110, rewardXP: 65, prop: "forestPath" },
        { id: "ef_trees", name: "Heal magical woodland trees", desc: "Awaken shadowy trunks into lush emerald canopies.", cost: 440, icon: "🌳", rewardCoins: 135, rewardXP: 80, rewardGems: 2, prop: "magicTrees" },
        { id: "ef_glow", name: "Nurture glowing forest flora", desc: "Plant bioluminescent ferns along the trail.", cost: 520, icon: "✨", rewardCoins: 160, rewardXP: 95, prop: "glowPlants" },
        { id: "ef_shrooms", name: "Sprout lantern mushrooms", desc: "Grow cozy spotted toadstools in fairy rings.", cost: 600, icon: "🍄", rewardCoins: 190, rewardXP: 110, rewardGems: 2, prop: "mushrooms" },
        { id: "ef_lights", name: "Hang golden fairy lights", desc: "Illuminate the canopy with floating fairy lanterns.", cost: 700, icon: "🏮", rewardCoins: 240, rewardXP: 135, rewardGems: 3, prop: "fairyLights" }
      ]
    },
    {
      id: "sunflower_hills", order: 4, name: "Sunflower Hills", subtitle: "Sun-drenched rolling slopes and a breezy country windmill.",
      unlockCost: 620, requiresAreaId: "enchanted_forest", skyTop: "#6CC6F5", skyBottom: "#FEF3C7", dryGround: "#C5AE74", lushGround: "#76C252",
      tasks: [
        { id: "sh_farm", name: "Prepare hillside farm plots", desc: "Till cozy terraces and green hillside meadows.", cost: 680, icon: "🚜", rewardCoins: 200, rewardXP: 115, prop: "farmPlot" },
        { id: "sh_sunflowers", name: "Plant radiant sunflower fields", desc: "Fill the sunny slopes with golden sunflowers.", cost: 780, icon: "🌻", rewardCoins: 240, rewardXP: 135, rewardGems: 2, prop: "sunflowers" },
        { id: "sh_windmill", name: "Restore the hillside windmill", desc: "Repair the timber sails so the windmill spins.", cost: 900, icon: "🌬️", rewardCoins: 290, rewardXP: 160, rewardGems: 3, prop: "windmill" },
        { id: "sh_benches", name: "Place decorative garden benches", desc: "Add cozy resting benches overlooking the valley.", cost: 1020, icon: "🪑", rewardCoins: 340, rewardXP: 185, prop: "benches" },
        { id: "sh_golden", name: "Bloom golden flower garden", desc: "Unveil a shimmering crest of golden blossoms.", cost: 1180, icon: "🌼", rewardCoins: 420, rewardXP: 220, rewardGems: 4, prop: "goldenGarden" }
      ]
    },
    {
      id: "fairy_sanctuary", order: 5, name: "Fairy Sanctuary", subtitle: "The radiant heart of Merge Meadow's living magic.",
      unlockCost: 1150, requiresAreaId: "sunflower_hills", skyTop: "#5B3FA8", skyBottom: "#F5B8E8", dryGround: "#6A5A7E", lushGround: "#489A82",
      tasks: [
        { id: "fs_trees", name: "Awaken glowing crystal trees", desc: "Restore luminous pastel foliage around the glade.", cost: 1250, icon: "🌲", rewardCoins: 380, rewardXP: 200, rewardGems: 3, prop: "glowTrees" },
        { id: "fs_fountain", name: "Restore the magical fountain", desc: "Let shimmering starlight water cascade anew.", cost: 1450, icon: "⛲", rewardCoins: 460, rewardXP: 240, rewardGems: 4, prop: "magicFountain" },
        { id: "fs_rainbow", name: "Plant rainbow flowers", desc: "Grow prismatic blooms around the sanctuary plaza.", cost: 1650, icon: "🌈", rewardCoins: 540, rewardXP: 280, rewardGems: 4, prop: "rainbowFlowers" },
        { id: "fs_castle", name: "Rebuild the Fairy Castle", desc: "Raise pastel spires and golden banners in the sky.", cost: 1950, icon: "🏰", rewardCoins: 650, rewardXP: 330, rewardGems: 5, prop: "fairyCastle" },
        { id: "fs_fantasy", name: "Summon sanctuary starlight", desc: "Complete the sanctuary with floating fantasy orbs.", cost: 2300, icon: "🧚", rewardCoins: 900, rewardXP: 420, rewardGems: 8, prop: "fantasyDecor" }
      ]
    }
  ];

  // 4 Garden Characters
  var CHARACTERS = [
    {
      id: "bunny", name: "Bunny Gardener", role: "Meadow Helper",
      personality: "Friendly, cheerful, and always ready to plant fresh blooms.",
      unlockAreaId: "blossom_meadow", preferredTiers: [0, 1, 2, 3],
      greetings: ["Hop on over! Fresh blooms will brighten the meadow!", "My basket needs tender greens—can you merge some?", "Every little seed makes our garden happier!"],
      thankYou: "Hip-hop hooray! These plants look wonderful!"
    },
    {
      id: "mia", name: "Mia the Fairy", role: "Magic Botanist",
      personality: "Magical, curious, and enchanted by rare glowing flora.",
      unlockAreaId: "blossom_meadow", minRestoredInMeadow: 2, preferredTiers: [3, 5, 6, 7],
      greetings: ["Ooh, I sense sparkling petals nearby! Can you help?", "Rare blooms power the sanctuary's gentle glow!", "Merge something magical for my fairy satchel!"],
      thankYou: "Sparkle-tastic! I can feel the garden humming!"
    },
    {
      id: "oliver", name: "Oliver the Gardener", role: "Woodland Keeper",
      personality: "Knowledgeable, warm, and full of gentle garden humor.",
      unlockAreaId: "crystal_pond", preferredTiers: [2, 4, 5, 8],
      greetings: ["A good tree takes patience—or two saplings merged together!", "Never argue with a berry bush; just bring two of 'em!", "Help me gather sturdy greenery for our next restoration!"],
      thankYou: "Splendid craftsmanship! That'll root nicely!"
    },
    {
      id: "fox", name: "Little Fox", role: "Forest Explorer",
      personality: "Playful, adventurous, and keen on hidden forest treasures.",
      unlockAreaId: "enchanted_forest", preferredTiers: [3, 6, 8, 9],
      greetings: ["Yip! I found a secret trail—bring shiny blooms to light it!", "Let's race to grow the brightest sunbloom in the hills!", "Ooh, shiny petals! Trade you treasure for these!"],
      thankYou: "Woohoo! Best adventure partner ever!"
    }
  ];

  // Boosters usable directly on the board
  var BOOSTERS = {
    doubleCoins: { id: "doubleCoins", name: "2× Coins", icon: "🪙", desc: "Double all merge coin rewards for 60s.", gemCost: 4 },
    instantMerge: { id: "instantMerge", name: "Auto Merge", icon: "⚡", desc: "Instantly merges the highest matching pair on the board.", gemCost: 5 },
    wildSeed: { id: "wildSeed", name: "Wild Seed", icon: "🌟", desc: "Tap any plant on the board to evolve it +1 tier.", gemCost: 6 },
    shuffle: { id: "shuffle", name: "Shuffle", icon: "🔀", desc: "Rearrange board tiles into a fresh layout.", gemCost: 3 },
    extraEnergy: { id: "extraEnergy", name: "+8 Energy", icon: "🔋", desc: "Instantly restore +8 Energy.", gemCost: 3 },
    undo: { id: "undo", name: "Undo", icon: "↩️", desc: "Undo your last board move.", gemCost: 2 }
  };

  // Permanent Garden Decorations & V3.0 Cosmetics
  var DECORATIONS = {
    golden_arch: { id: "golden_arch", name: "Golden Meadow Arch", icon: "🌺", desc: "Awarded on Day 7 of the Daily Login Calendar." },
    butterfly_pavilion: { id: "butterfly_pavilion", name: "Butterfly Pavilion", icon: "🦋", desc: "Awarded for completing the Butterfly Collection." },
    summer_sundial: { id: "summer_sundial", name: "Sunburst Sundial", icon: "☀️", desc: "Awarded for completing the Summer Flower Collection." },
    autumn_gazebo: { id: "autumn_gazebo", name: "Harvest Lantern Gazebo", icon: "🍁", desc: "Awarded for completing the Autumn Harvest Collection." },
    winter_crystal: { id: "winter_crystal", name: "Frost Crystal Tree", icon: "❄️", desc: "Awarded for completing the Winter Wonderland Collection." },
    golden_fountain: { id: "golden_fountain", name: "Golden Fountain", icon: "⛲", desc: "Radiant gilded fountain centerpiece for Blossom Meadow." },
    rainbow_pathway: { id: "rainbow_pathway", name: "Rainbow Pathway", icon: "🌈", desc: "Prismatic stepping stones sparkling across your meadow." },
    butterfly_companion: { id: "butterfly_companion", name: "Butterfly Companion", icon: "🧚", desc: "A loyal luminous butterfly fluttering beside your garden." },
    magical_beds: { id: "magical_beds", name: "Magical Flower Beds", icon: "🌷", desc: "Glowing enchanted flower beds in pastel bloom." },
    crystal_tree: { id: "crystal_tree", name: "Crystal Prism Tree", icon: "💎", desc: "Shimmering amethyst-leaved tree swaying gently." },
    twilight_theme: { id: "twilight_theme", name: "Twilight Sky Theme", icon: "🌌", desc: "Cosmetic evening twilight glow for your garden vista." },
    royal_bunny_outfit: { id: "royal_bunny_outfit", name: "Royal Bunny Crown", icon: "👑", desc: "Festive royal crown & cape for Bunny Gardener." }
  };

  var SHOP_ITEMS = [
    { id: "daily_gift", title: "Daily Meadow Gift", desc: "Free coins & energy every day.", badge: "FREE", badgeClass: "free", costType: "free", cost: 0, reward: { coins: 45, energy: 4 } },
    { id: "energy_dew", title: "Energy Dewdrop", desc: "Refill +10 Energy to keep merging.", badge: "3 💎", badgeClass: "gems", costType: "gems", cost: 3, reward: { energy: 10 } },
    { id: "coin_pouch", title: "Meadow Coin Pouch", desc: "Exchange gems for +160 Coins.", badge: "4 💎", badgeClass: "gems", costType: "gems", cost: 4, reward: { coins: 160 } },
    { id: "wild_seed_pack", title: "Wild Seed Booster", desc: "Evolve any tile +1 tier.", badge: "6 💎", badgeClass: "gems", costType: "gems", cost: 6, reward: { boosters: { wildSeed: 1 } } },
    { id: "double_coins_pack", title: "2× Coins Booster", desc: "Double merge coins for 60s.", badge: "4 💎", badgeClass: "gems", costType: "gems", cost: 4, reward: { boosters: { doubleCoins: 1 } } },
    { id: "sprout_boost_coins", title: "Convert Coins → Gems", desc: "Trade 300 Coins for +2 Gems.", badge: "300 🪙", badgeClass: "coins", costType: "coins", cost: 300, reward: { gems: 2 } }
  ];

  var AVATARS = ["🌸", "🌱", "🦋", "🐝", "🌻", "🦊"];

  MM.CATALOG = {
    VERSION: "2.5",
    TIERS: TIERS,
    GARDEN_AREAS: GARDEN_AREAS,
    CHARACTERS: CHARACTERS,
    BOOSTERS: BOOSTERS,
    DECORATIONS: DECORATIONS,
    SHOP_ITEMS: SHOP_ITEMS,
    AVATARS: AVATARS
  };
})(window);

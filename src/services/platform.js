(function (global) {
  "use strict";

  var MM = global.MergeMeadow = global.MergeMeadow || {};

  function detectPlatform() {
    if (global.Capacitor && global.Capacitor.getPlatform) {
      return global.Capacitor.getPlatform(); // "android" | "ios" | "web"
    }
    if (global.matchMedia && global.matchMedia("(display-mode: standalone)").matches) {
      return "pwa";
    }
    return "web_browser";
  }

  // =========================================================================
  // 1. ANALYTICS SERVICE
  // =========================================================================
  var AnalyticsService = {
    remoteEndpoint: null,
    track: function (eventName, payload) {
      if (!MM.State || !MM.State.get()) return;
      var st = MM.State.get();
      var entry = {
        event: eventName,
        platform: detectPlatform(),
        level: st.level,
        ts: Date.now(),
        props: payload || {}
      };
      st.analyticsQueue.unshift(entry);
      if (st.analyticsQueue.length > 50) st.analyticsQueue.length = 50;
      MM.State.save();
    },
    getRecentEvents: function () {
      return (MM.State && MM.State.get().analyticsQueue) || [];
    }
  };

  // =========================================================================
  // 2. REWARDED AD SERVICE (Consent, Caps, Lifecycle & Verification)
  // =========================================================================
  var HOURLY_AD_CAP = 12;

  var AdService = {
    isRealProviderConfigured: false,
    devSimulateOutcome: "completed", // "completed" | "failed_load" | "dismissed_early" | "unavailable"
    _activeTokens: {},

    getProviderName: function () {
      var plat = detectPlatform();
      if (this.isRealProviderConfigured) {
        if (plat === "android") return "AdMob Android SDK";
        if (plat === "ios") return "AdMob iOS SDK";
        return "Web Rewarded Ad Provider";
      }
      return "Development Mock Ad Provider (No Live Revenue)";
    },

    canWatchPlacement: function (placementId) {
      var st = MM.State.get();
      if (!st.adConsent) return { ok: false, reason: "consent_required" };
      var def = MM.MONETIZATION.AD_PLACEMENTS[placementId];
      if (!def) return { ok: false, reason: "unknown_placement" };

      var now = Date.now();
      var recentHour = (st.adStats.hourlyTimestamps || []).filter(function (ts) { return now - ts < 3600000; });
      if (recentHour.length >= HOURLY_AD_CAP) {
        return { ok: false, reason: "hourly_cap", waitSec: Math.ceil((3600000 - (now - recentHour[0])) / 1000) };
      }

      var lastAt = (st.adStats.lastWatchedByPlacement && st.adStats.lastWatchedByPlacement[placementId]) || 0;
      if (now - lastAt < def.cooldownMs) {
        return { ok: false, reason: "cooldown", waitSec: Math.ceil((def.cooldownMs - (now - lastAt)) / 1000) };
      }
      return { ok: true, placement: def };
    },

    // Runs explicit load -> impression -> completion lifecycle; never grants on load/impression alone.
    watchRewardedAd: function (placementId, onStateChange, onComplete) {
      var check = this.canWatchPlacement(placementId);
      if (!check.ok) {
        AnalyticsService.track("ad_blocked", { placementId: placementId, reason: check.reason });
        if (onComplete) onComplete({ ok: false, status: check.reason, waitSec: check.waitSec });
        return;
      }

      var self = this;
      var st = MM.State.get();
      var rewardToken = "adtok_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
      self._activeTokens[rewardToken] = { placementId: placementId, redeemed: false };

      AnalyticsService.track("ad_requested", { placementId: placementId, provider: self.getProviderName() });
      if (onStateChange) onStateChange({ stage: "loading", message: "Loading voluntary ad..." });

      setTimeout(function () {
        if (self.devSimulateOutcome === "unavailable") {
          AnalyticsService.track("ad_unavailable", { placementId: placementId });
          if (onComplete) onComplete({ ok: false, status: "unavailable" });
          return;
        }
        if (self.devSimulateOutcome === "failed_load") {
          AnalyticsService.track("ad_failed_load", { placementId: placementId });
          if (onComplete) onComplete({ ok: false, status: "failed_load" });
          return;
        }

        // Ad loaded & shown -> record impression ONLY (no reward granted yet!)
        st.adStats.impressions += 1;
        MM.State.save();
        AnalyticsService.track("ad_impression", { placementId: placementId });
        if (onStateChange) onStateChange({ stage: "playing", message: "Ad playing (Development Mock)..." });

        setTimeout(function () {
          if (self.devSimulateOutcome === "dismissed_early") {
            AnalyticsService.track("ad_dismissed_early", { placementId: placementId });
            if (onComplete) onComplete({ ok: false, status: "dismissed_early" });
            return;
          }

          // Confirmed completion -> verify token idempotency before granting reward
          var tokenRec = self._activeTokens[rewardToken];
          if (!tokenRec || tokenRec.redeemed) {
            if (onComplete) onComplete({ ok: false, status: "duplicate_reward" });
            return;
          }
          tokenRec.redeemed = true;

          var now = Date.now();
          st.adStats.completed += 1;
          st.adStats.lastWatchedByPlacement[placementId] = now;
          st.adStats.hourlyTimestamps = (st.adStats.hourlyTimestamps || []).filter(function (ts) { return now - ts < 3600000; });
          st.adStats.hourlyTimestamps.push(now);
          MM.State.save();

          AnalyticsService.track("ad_completed", { placementId: placementId, verified: true });
          if (onComplete) onComplete({ ok: true, status: "completed", token: rewardToken });
        }, 900);
      }, 450);
    }
  };

  // =========================================================================
  // 3. STORE BILLING SERVICE & SERVER-STYLE RECEIPT VERIFIER
  // =========================================================================
  // Localized display catalog owned by the billing adapter (never hardcoded in UI components)
  var SANDBOX_STORE_CATALOG = {
    mm_coins_medium: { sku: "mm_coins_medium", displayPrice: "$1.99", currency: "USD", isAvailable: true },
    mm_gems_small: { sku: "mm_gems_small", displayPrice: "$2.99", currency: "USD", isAvailable: true },
    mm_gems_large: { sku: "mm_gems_large", displayPrice: "$7.99", currency: "USD", isAvailable: true },
    mm_booster_kit: { sku: "mm_booster_kit", displayPrice: "$3.99", currency: "USD", isAvailable: true },
    mm_starter_bundle: { sku: "mm_starter_bundle", displayPrice: "$4.99", currency: "USD", isAvailable: true },
    mm_theme_twilight: { sku: "mm_theme_twilight", displayPrice: "$2.49", currency: "USD", isAvailable: true },
    mm_weekend_crate: { sku: "mm_weekend_crate", displayPrice: "$5.99", currency: "USD", isAvailable: true }
  };

  var ReceiptVerifier = {
    isRemoteVerifierConfigured: false,
    verify: function (tx) {
      var st = MM.State.get();
      if (!tx || !tx.txId || !tx.token || !tx.sku) {
        return { verified: false, reason: "invalid_receipt" };
      }
      if (tx.status !== "completed") {
        return { verified: false, reason: "transaction_" + tx.status };
      }
      if (st.transactions.processedIds.indexOf(tx.txId) !== -1) {
        return { verified: false, reason: "duplicate_transaction" };
      }
      return { verified: true, verifierMode: this.isRemoteVerifierConfigured ? "remote_backend" : "dev_sandbox_verifier" };
    }
  };

  var StoreBillingService = {
    isLiveStoreConfigured: false,
    devSimulatePayment: "completed", // "completed" | "pending" | "failed"

    getStoreName: function () {
      var plat = detectPlatform();
      if (this.isLiveStoreConfigured) {
        if (plat === "android") return "Google Play Billing";
        if (plat === "ios") return "Apple App Store IAP";
        return "Web Payment Provider";
      }
      return "Dev Sandbox Billing (No Real Charges)";
    },

    getLocalizedProduct: function (sku) {
      var meta = SANDBOX_STORE_CATALOG[sku];
      if (!meta) return { sku: sku, displayPrice: "Unavailable", isAvailable: false };
      return {
        sku: meta.sku,
        displayPrice: this.isLiveStoreConfigured ? meta.displayPrice : (meta.displayPrice + " (Sandbox)"),
        currency: meta.currency,
        isAvailable: meta.isAvailable
      };
    },

    executePurchaseFlow: function (product, onStage, onFinish) {
      var self = this;
      var txId = "tx_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
      AnalyticsService.track("purchase_initiated", { productId: product.id, sku: product.sku, store: self.getStoreName() });

      if (onStage) onStage({ stage: "pending", message: "Contacting " + self.getStoreName() + "..." });

      setTimeout(function () {
        if (self.devSimulatePayment === "failed") {
          AnalyticsService.track("purchase_failed", { productId: product.id, reason: "store_declined" });
          if (onFinish) onFinish({ ok: false, status: "failed", message: "Payment declined or cancelled by store." });
          return;
        }
        if (self.devSimulatePayment === "pending") {
          AnalyticsService.track("purchase_pending", { productId: product.id });
          if (onFinish) onFinish({ ok: false, status: "pending", message: "Payment is pending confirmation. Entitlement not granted yet." });
          return;
        }

        // Store returned a completed receipt token -> verify before granting!
        if (onStage) onStage({ stage: "verifying", message: "Verifying receipt authenticity..." });
        var tx = {
          txId: txId,
          sku: product.sku,
          productId: product.id,
          token: "tok_" + txId,
          status: "completed",
          at: Date.now()
        };

        setTimeout(function () {
          var check = ReceiptVerifier.verify(tx);
          if (!check.verified) {
            AnalyticsService.track("purchase_verification_failed", { productId: product.id, reason: check.reason });
            if (onFinish) onFinish({ ok: false, status: "failed", message: "Verification failed: " + check.reason });
            return;
          }

          var grant = MM.Game.grantVerifiedPurchase(product, tx);
          if (!grant.ok) {
            if (onFinish) onFinish({ ok: false, status: "failed", message: grant.reason });
            return;
          }

          AnalyticsService.track("purchase_verified", { productId: product.id, txId: tx.txId, mode: check.verifierMode });
          if (onFinish) onFinish({ ok: true, status: "completed", tx: tx, grant: grant });
        }, 420);
      }, 450);
    }
  };

  // =========================================================================
  // 4. COMPETITIVE & SOCIAL SERVICE (Offline Prototype + Online Interface)
  // =========================================================================
  var CompetitiveService = {
    isOnlineBackendConnected: false,

    computeWeeklyScore: function () {
      var st = MM.State.get();
      return (st.weeklyChallenge.progress.merges || 0) * 10 +
        (st.weeklyChallenge.progress.orders || 0) * 45 +
        (st.weeklyChallenge.progress.restores || 0) * 80 +
        (st.level * 25);
    },

    getLeagueForScore: function (score) {
      var leagues = MM.MONETIZATION.WEEKLY_LEAGUES;
      var current = leagues[0];
      leagues.forEach(function (l) {
        if (score >= l.minScore) current = l;
      });
      return current;
    },

    getLeaderboard: function (friendsOnly) {
      var st = MM.State.get();
      var myScore = this.computeWeeklyScore();
      var customFriends = (st.social && st.social.customFriends) || [];
      var rivals = MM.MONETIZATION.PROTOTYPE_RIVALS.concat(customFriends);

      var rows = rivals.filter(function (r) {
        return !friendsOnly || r.friend;
      }).map(function (r) {
        return {
          id: r.id,
          name: r.name,
          avatar: r.avatar,
          score: r.weeklyScore,
          league: CompetitiveService.getLeagueForScore(r.weeklyScore),
          isMe: false
        };
      });

      rows.push({
        id: "player_self",
        name: st.profile.name + " (You)",
        avatar: st.profile.avatar,
        score: myScore,
        league: CompetitiveService.getLeagueForScore(myScore),
        isMe: true
      });
      rows.sort(function (a, b) { return b.score - a.score; });
      return rows;
    },

    addFriendByCode: function (code) {
      var clean = String(code || "").trim().toUpperCase();
      if (!clean || clean.length < 4) return { ok: false, reason: "Enter a valid friend code (4+ chars)." };
      var st = MM.State.get();
      if (clean === st.social.friendCode) return { ok: false, reason: "That's your own friend code!" };
      if (st.social.customFriends.some(function (f) { return f.id === clean; })) {
        return { ok: false, reason: "Friend already added!" };
      }
      st.social.customFriends.push({
        id: clean,
        name: "Friend_" + clean.slice(0, 5),
        avatar: "🌷",
        weeklyScore: 250 + (clean.charCodeAt(0) * 17) % 1400,
        friend: true
      });
      MM.State.save();
      AnalyticsService.track("friend_added", { code: clean });
      return { ok: true };
    }
  };

  MM.Platform = {
    detectPlatform: detectPlatform,
    Analytics: AnalyticsService,
    Ads: AdService,
    Billing: StoreBillingService,
    ReceiptVerifier: ReceiptVerifier,
    Competitive: CompetitiveService
  };
})(window);

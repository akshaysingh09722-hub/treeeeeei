(function (global) {
  "use strict";

  var MM = global.MergeMeadow = global.MergeMeadow || {};

  function runRewardedAdFlow(placementId, onSuccess) {
    var def = MM.MONETIZATION.AD_PLACEMENTS[placementId];
    if (!def) return;
    var check = MM.Platform.Ads.canWatchPlacement(placementId);
    if (!check.ok) {
      if (check.reason === "consent_required") {
        MM.Panels.showRewardModal("Ad Consent Disabled", "🔒", "Enable voluntary ads in Settings to watch rewarded ads.");
      } else if (check.reason === "cooldown" || check.reason === "hourly_cap") {
        MM.UI.toast("Ad cooldown active — please wait " + check.waitSec + "s.");
      }
      return;
    }

    MM.Panels.openModal(
      '<div class="modal-title">' + def.title + ' 🎬</div>' +
      '<div class="modal-body">' +
        '<p>' + def.desc + '</p>' +
        '<p class="subtext" style="margin-top:8px;">Provider: <b>' + MM.Platform.Ads.getProviderName() + '</b><br>Always optional — reward granted only after full view.</p>' +
      '</div>' +
      '<div class="modal-actions">' +
        '<button type="button" class="action-btn purple" id="btn-start-ad">Watch Optional Ad</button>' +
        '<button type="button" class="action-btn neutral" id="modal-ok-btn">No Thanks</button>' +
      '</div>'
    );
    document.getElementById("modal-ok-btn").onclick = function () { MM.Sound.playClick(); MM.Panels.closeModal(); };

    document.getElementById("btn-start-ad").onclick = function () {
      MM.Platform.Ads.watchRewardedAd(
        placementId,
        function (stageInfo) {
          MM.Panels.openModal(
            '<div class="modal-title">' + def.title + '</div>' +
            '<div style="font-size:44px;margin:12px 0;">🎬</div>' +
            '<div class="modal-body"><strong>' + stageInfo.message + '</strong><div class="subtext" style="margin-top:6px;">Reward is verified upon completion.</div></div>'
          );
        },
        function (result) {
          if (!result.ok) {
            MM.Sound.playError();
            var msg = "Ad could not complete (" + result.status.replace(/_/g, " ") + "). No reward was granted.";
            MM.Panels.showRewardModal("Ad Not Completed", "⚠️", msg);
            return;
          }
          var grant = MM.Game.applyCompletedAdReward(placementId);
          MM.Sound.playReward();
          MM.UI.refreshAll();
          if (grant.ok) {
            MM.Panels.showRewardModal(
              "Reward Earned! 🎁",
              "✨",
              'Confirmed completion!<br><strong>' + MM.Game.formatRewardBundle(grant.bundle) + '</strong>'
            );
            if (onSuccess) onSuccess(grant);
          }
        }
      );
    };
  }

  function formatExpiry(ts) {
    var rem = ts - Date.now();
    if (rem <= 0) return "Expired";
    var d = Math.floor(rem / 86400000);
    var h = Math.floor((rem % 86400000) / 3600000);
    return "Ends in " + d + "d " + h + "h";
  }

  function renderShopView() {
    var st = MM.State.get();
    var host = document.getElementById("shop-container");
    if (!host) return;
    var today = MM.State.todayKey();

    var headerHtml =
      '<div class="retention-head-card">' +
        '<div><strong>Meadow Market 🛒</strong><div class="subtext">Earned currency items vs. Store IAP (' + MM.Platform.Billing.getStoreName() + ')</div></div>' +
        '<button type="button" class="action-btn purple" id="btn-shop-ad-chest">🎬 Free Ad Chest</button>' +
      '</div>';

    var sectionsHtml = MM.MONETIZATION.SHOP_SECTIONS.map(function (sec) {
      var products = MM.MONETIZATION.SHOP_PRODUCTS.filter(function (p) { return p.section === sec.id; });
      if (!products.length) return "";
      var cards = products.map(function (p) {
        var owned = MM.Game.isProductOwned(p);
        var btnText = "";
        var btnClass = "action-btn";
        var disabled = false;
        var originTag = "";

        if (p.currencyMode === "free") {
          var claimed = st.dailyFreeGiftDate === today;
          originTag = '<span class="shop-badge free">FREE GIFT</span>';
          btnText = claimed ? "Claimed" : "Claim Free";
          disabled = claimed;
        } else if (p.currencyMode === "ad") {
          originTag = '<span class="shop-badge ad">VOLUNTARY AD</span>';
          btnClass = "action-btn purple";
          btnText = "Watch Ad";
        } else if (p.currencyMode === "gems") {
          originTag = '<span class="shop-badge earned">EARNED GEMS</span>';
          btnClass = "action-btn purple";
          btnText = owned ? "Owned ✓" : (p.cost + " 💎");
          disabled = owned || st.gems < p.cost;
        } else if (p.currencyMode === "coins") {
          originTag = '<span class="shop-badge earned">EARNED COINS</span>';
          btnClass = "action-btn amber";
          btnText = p.cost + " 🪙";
          disabled = st.coins < p.cost;
        } else if (p.currencyMode === "iap") {
          var loc = MM.Platform.Billing.getLocalizedProduct(p.sku);
          originTag = '<span class="shop-badge iap">STORE IAP</span>';
          btnClass = "action-btn amber";
          btnText = owned ? "Owned ✓" : loc.displayPrice;
          disabled = owned || !loc.isAvailable || (p.expiresAt && p.expiresAt < Date.now());
        }

        var expiryLine = p.expiresAt ? '<div class="subtext" style="color:#B45309;font-weight:800;">' + formatExpiry(p.expiresAt) + '</div>' : '';

        return '<div class="shop-card">' +
          originTag +
          '<div class="shop-ico">' + p.icon + '</div>' +
          '<div class="shop-title">' + p.title + '</div>' +
          '<div class="subtext">' + p.desc + '</div>' +
          '<div class="shop-contents">' + p.contentsLabel + '</div>' +
          expiryLine +
          '<button type="button" class="' + btnClass + '" data-shop-prod="' + p.id + '" ' + (disabled ? "disabled" : "") + '>' + btnText + '</button>' +
        '</div>';
      }).join("");

      return '<div class="shop-sec-head"><strong>' + sec.title + '</strong><span class="subtext">' + sec.subtitle + '</span></div>' +
        '<div class="shop-grid">' + cards + '</div>';
    }).join("");

    host.innerHTML = headerHtml + sectionsHtml;

    document.getElementById("btn-shop-ad-chest").onclick = function () {
      MM.Sound.playClick();
      runRewardedAdFlow("bonus_chest");
    };

    host.querySelectorAll("[data-shop-prod]").forEach(function (btn) {
      btn.onclick = function () {
        var pid = btn.getAttribute("data-shop-prod");
        var prod = MM.MONETIZATION.SHOP_PRODUCTS.find(function (x) { return x.id === pid; });
        if (!prod) return;
        MM.Sound.playClick();

        if (prod.currencyMode === "ad") {
          runRewardedAdFlow(prod.placementId);
          return;
        }

        if (prod.currencyMode === "iap") {
          var loc = MM.Platform.Billing.getLocalizedProduct(prod.sku);
          MM.Panels.openModal(
            '<div class="modal-title">Confirm Store Purchase</div>' +
            '<div style="font-size:44px;margin:8px 0;">' + prod.icon + '</div>' +
            '<div class="modal-body">' +
              '<strong>' + prod.title + '</strong><br>' +
              '<span>Contents: ' + prod.contentsLabel + '</span><br><br>' +
              '<span>Price: <strong>' + loc.displayPrice + '</strong></span><br>' +
              '<span class="subtext">Provider: ' + MM.Platform.Billing.getStoreName() + '</span>' +
            '</div>' +
            '<div class="modal-actions">' +
              '<button type="button" class="action-btn" id="btn-confirm-iap">Confirm Purchase</button>' +
              '<button type="button" class="action-btn neutral" id="modal-ok-btn">Cancel</button>' +
            '</div>'
          );
          document.getElementById("modal-ok-btn").onclick = function () { MM.Panels.closeModal(); };
          document.getElementById("btn-confirm-iap").onclick = function () {
            MM.Platform.Billing.executePurchaseFlow(
              prod,
              function (stage) {
                MM.Panels.openModal(
                  '<div class="modal-title">Processing Transaction</div>' +
                  '<div style="font-size:40px;margin:12px 0;">⏳</div>' +
                  '<div class="modal-body"><strong>' + stage.message + '</strong></div>'
                );
              },
              function (res) {
                if (!res.ok) {
                  MM.Sound.playError();
                  MM.Panels.showRewardModal("Purchase " + res.status.toUpperCase(), "⚠️", res.message);
                  return;
                }
                MM.Sound.playReward();
                MM.UI.refreshAll();
                MM.Panels.showRewardModal(
                  "Purchase Verified! 🎉",
                  prod.icon,
                  'Transaction <code>' + res.tx.txId + '</code> confirmed.<br><strong>' + prod.contentsLabel + '</strong>'
                );
              }
            );
          };
          return;
        }

        // Earned currency or daily free gift
        var res = MM.Game.purchaseInGameProduct(pid);
        if (res.ok) {
          MM.Sound.playReward();
          MM.UI.toast("🛒 Received: " + prod.contentsLabel);
          MM.UI.refreshAll();
        } else {
          MM.Sound.playError();
          MM.UI.toast("Cannot complete purchase (" + res.reason + ").");
        }
      };
    });
  }

  MM.ShopUI = {
    render: renderShopView,
    runRewardedAdFlow: runRewardedAdFlow
  };
})(window);

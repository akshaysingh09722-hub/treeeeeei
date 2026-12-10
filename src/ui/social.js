(function (global) {
  "use strict";

  var MM = global.MergeMeadow = global.MergeMeadow || {};
  var lbTab = "global";

  function showSocialModal() {
    var st = MM.State.get();
    var myScore = MM.Platform.Competitive.computeWeeklyScore();
    var league = MM.Platform.Competitive.getLeagueForScore(myScore);
    var rows = MM.Platform.Competitive.getLeaderboard(lbTab === "friends");

    var rowsHtml = rows.map(function (r, idx) {
      var rank = idx === 0 ? "🥇" : (idx === 1 ? "🥈" : (idx === 2 ? "🥉" : "#" + (idx + 1)));
      return '<div class="lb-row ' + (r.isMe ? "me" : "") + '">' +
        '<div style="display:flex;align-items:center;gap:8px;">' +
          '<span style="width:26px;font-weight:900;">' + rank + '</span>' +
          '<span style="font-size:18px;">' + r.avatar + '</span>' +
          '<div style="text-align:left;"><strong style="font-size:12.5px;">' + r.name + '</strong>' +
          '<div class="subtext">' + r.league.icon + ' ' + r.league.name + '</div></div>' +
        '</div>' +
        '<strong style="color:var(--meadow-deep);font-size:12.5px;">' + r.score.toLocaleString() + ' pts</strong>' +
      '</div>';
    }).join("");

    MM.Panels.openModal(
      '<div class="modal-title">Weekly Competition 🏆</div>' +
      '<div class="modal-body">' +
        '<div class="league-banner">' +
          '<div><strong>' + league.icon + ' ' + league.name + '</strong><div class="subtext">Your Weekly Score: <b>' + myScore + ' pts</b> • Friend Code: <b>' + st.social.friendCode + '</b></div></div>' +
          '<span class="shop-badge iap">LOCAL PROTOTYPE</span>' +
        '</div>' +
        '<div class="subtext" style="margin:6px 0 8px;">Offline competitive prototype (no live multiplayer server connected). Rivals are simulated locally.</div>' +
        '<div style="display:flex;gap:6px;margin-bottom:8px;">' +
          '<button type="button" class="action-btn ' + (lbTab === "global" ? "" : "neutral") + '" id="lb-btn-global" style="flex:1;">League</button>' +
          '<button type="button" class="action-btn ' + (lbTab === "friends" ? "" : "neutral") + '" id="lb-btn-friends" style="flex:1;">Friends</button>' +
        '</div>' +
        '<div style="display:flex;gap:6px;margin-bottom:10px;">' +
          '<input id="inp-friend-code" placeholder="Add Friend Code (e.g. MM-7K9P)" maxlength="12" style="flex:1;padding:7px 10px;border-radius:12px;border:1.5px solid #D6C3A3;font-family:inherit;font-size:12px;">' +
          '<button type="button" class="action-btn purple" id="btn-add-friend">Add</button>' +
        '</div>' +
        '<div class="lb-list">' + rowsHtml + '</div>' +
      '</div>' +
      '<div class="modal-actions">' +
        '<button type="button" class="action-btn amber" id="btn-dev-services">Services &amp; Analytics</button>' +
        '<button type="button" class="action-btn neutral" id="modal-ok-btn">Close</button>' +
      '</div>'
    );

    document.getElementById("lb-btn-global").onclick = function () { lbTab = "global"; showSocialModal(); };
    document.getElementById("lb-btn-friends").onclick = function () { lbTab = "friends"; showSocialModal(); };
    document.getElementById("btn-add-friend").onclick = function () {
      var code = document.getElementById("inp-friend-code").value;
      var res = MM.Platform.Competitive.addFriendByCode(code);
      if (!res.ok) { MM.UI.toast(res.reason); return; }
      MM.Sound.playReward();
      MM.UI.toast("🤝 Friend added!");
      lbTab = "friends";
      showSocialModal();
    };
    document.getElementById("btn-dev-services").onclick = function () { showServicesStatusModal(); };
    document.getElementById("modal-ok-btn").onclick = function () { MM.Panels.closeModal(); };
  }

  function showServicesStatusModal() {
    var st = MM.State.get();
    var events = MM.Platform.Analytics.getRecentEvents().slice(0, 6);
    var evRows = events.length
      ? events.map(function (e) { return '<div class="subtext">• <b>' + e.event + '</b> (' + new Date(e.ts).toLocaleTimeString() + ')</div>'; }).join("")
      : '<div class="subtext">No events logged yet.</div>';

    MM.Panels.openModal(
      '<div class="modal-title">Platform Services &amp; Analytics</div>' +
      '<div class="modal-body" style="text-align:left;">' +
        '<div class="modal-row"><div><strong>Platform</strong><div class="subtext">' + MM.Platform.detectPlatform() + '</div></div></div>' +
        '<div class="modal-row"><div><strong>Ad Provider</strong><div class="subtext">' + MM.Platform.Ads.getProviderName() + ' (Impr: ' + st.adStats.impressions + ', Completed: ' + st.adStats.completed + ')</div></div></div>' +
        '<div class="modal-row"><div><strong>Store Billing</strong><div class="subtext">' + MM.Platform.Billing.getStoreName() + ' (Verified Tx: ' + st.transactions.history.length + ')</div></div></div>' +
        '<div class="modal-row"><div><strong>Voluntary Ad Consent</strong><div class="subtext">Privacy consent for rewarded ads</div></div>' +
          '<button type="button" class="toggle-btn ' + (st.adConsent ? "on" : "") + '" id="btn-toggle-consent">' + (st.adConsent ? "GRANTED" : "OFF") + '</button></div>' +
        '<div style="margin-top:10px;"><strong>Recent Analytics Events</strong>' + evRows + '</div>' +
      '</div>' +
      '<div class="modal-actions">' +
        '<button type="button" class="action-btn" id="btn-back-social">Back</button>' +
        '<button type="button" class="action-btn neutral" id="modal-ok-btn">Close</button>' +
      '</div>'
    );
    document.getElementById("btn-toggle-consent").onclick = function () {
      st.adConsent = !st.adConsent;
      MM.State.save();
      showServicesStatusModal();
    };
    document.getElementById("btn-back-social").onclick = function () { showSocialModal(); };
    document.getElementById("modal-ok-btn").onclick = function () { MM.Panels.closeModal(); };
  }

  MM.SocialUI = {
    showSocialModal: showSocialModal,
    showServicesStatusModal: showServicesStatusModal
  };
})(window);

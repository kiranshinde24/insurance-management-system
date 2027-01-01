// Customer dashboard: built only from data the backend already returns
var currentUser = requireRole("customer");

function setUserInfo() {
  var name = currentUser.name || currentUser.username || "Customer";
  setText("nav-username", name);
  setText("welcome-name", name.split(" ")[0]);
  setText("nav-avatar", name.slice(0, 2).toUpperCase());
}

async function loadDashboard() {
  setUserInfo();
  showSavedQuote();
  var data = await apiGet("/customer/dashboard");
  if (!data) return;
  ["totalPolicies", "activePolicies", "pendingClaims", "pastClaims"].forEach(function (id) {
    setText(id, data[id] || 0);
  });

  var policies = (data.recentPolicies || []).map(coverCard);
  document.getElementById("recentPolicies").innerHTML = policies.join("") ||
    "<div class='empty'>No policies yet. Your insurer will add one for you.</div>";

  var claims = await apiGet("/customer/claims");
  if (!Array.isArray(claims)) return;
  claims.sort(function (a, b) { return b.id - a.id; });
  document.getElementById("latestClaim").innerHTML = claims.length ? latestClaim(claims[0])
    : "<p>No claims yet. Use File a claim when you need one.</p>";
  if (claims.length) document.getElementById("claimSummary").innerHTML = statusChart(claims);
}

// The quote chosen on the home page, kept in this browser only.
function showSavedQuote() {
  var box = document.getElementById("savedQuote"), s;
  try { s = JSON.parse(localStorage.getItem("savedQuote")); } catch (e) { return; }
  if (!s || !s.quote) return;
  var o = s.quote[s.mode];
  box.innerHTML = "<div class='form-card'><h3>Your saved quote: " + esc(s.plan) + "</h3><p>Cover ₹" +
    money(s.quote.cover) + " for " + money(s.quote.years) + " year(s), age " + money(s.age) + ". <b>₹" + money(o.payment) +
    "</b> " + (s.mode === "monthly" ? "a month" : "a year") +
    ". An estimate. Contact staff to have the policy issued.</p><a class='btn btn-sm' href='../../index.html#calculator'>Calculate again</a> " +
    "<button type='button' class='idbtn'>Remove</button></div>";
  box.querySelector("button").onclick = function () { localStorage.removeItem("savedQuote"); box.innerHTML = ""; };
}

function coverCard(p) {
  var days = Math.ceil((new Date(p.end) - new Date()) / 86400000);
  var due = days < 0 ? "Expired" : days <= 30 ? "Expires in " + days + " days" : p.status;
  var name = String(p.typeName || "");
  var photo = /health|medical/i.test(name) ? "doctor" : /motor|car|vehicle/i.test(name) ? "car" : /home|house|property/i.test(name) ? "house" : "family-cover";
  return "<article class='pcard'><img src='../../assets/" + photo + ".jpg' alt=''><div><h3>" + esc(p.typeName) + "</h3><p>" + esc(p.polno) +
    "</p><p class='amt'>₹" + money(p.premium) + "</p><p>premium, valid till " + niceDate(p.end) + "</p>" + badge(due) + "</div></article>";
}

function latestClaim(c) {
  var rejected = c.status === "Rejected";
  var at = c.status === "Pending" ? 0 : c.status === "Under review" ? 1 : 2;
  var names = ["You filed it", "Staff review it", at < 2 ? "Decision" : c.status];
  return "<p>" + esc(c.policyNumber) + " · ₹" + money(c.amount) + " · " + niceDate(c.date) + (rejected ? " · see My Claims for the reason" : "") +
    "</p><ol class='journey'>" + names.map(function (n, i) {
      return "<li class='" + (i <= at ? "on" : "") + "'><b>" + (i + 1) + "</b><span>" + n + "</span></li>";
    }).join("") + "</ol>";
}

function statusChart(claims) {
  return "<div class='card'><div class='card-header'><h3>Your claims by status</h3></div>" + ["Pending", "Under review", "Approved", "Rejected"].map(function (s) {
    var n = claims.filter(function (c) { return c.status === s; }).length;
    return "<div class='meter'><span>" + s + "</span><div><i style='width:" + (100 * n / claims.length) + "%'></i></div><b>" + n + "</b></div>";
  }).join("") + "</div>";
}

function setText(id, value) { document.getElementById(id).textContent = value; }

function money(n) { return Number(n || 0).toLocaleString("en-IN"); }

function esc(text) {
  var d = document.createElement("div");
  d.textContent = text == null ? "-" : text;
  return d.innerHTML;
}

loadDashboard();

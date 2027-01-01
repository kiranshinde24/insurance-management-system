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
  var data = await apiGet("/customer/dashboard");
  if (!data) return;
  ["totalPolicies", "activePolicies", "pendingClaims", "pastClaims"].forEach(function (id) {
    setText(id, data[id] || 0);
  });

  fill("recentPolicies", (data.recentPolicies || []).map(coverCard),
    "No policies yet. Your insurer will add one for you.");

  var claims = await apiGet("/customer/claims");
  if (!Array.isArray(claims)) return;
  claims.sort(function (a, b) { return b.id - a.id; });
  var tiles = claims.slice(0, 3).map(claimTile);
  if (claims.length) tiles.push(statusChart(claims));
  fill("recentClaims", tiles, "No claims yet. Use File a claim when you need one.");
}

function coverCard(p, i) {
  var days = Math.ceil((new Date(p.end) - new Date()) / 86400000);
  var due = days < 0 ? "Expired" : days <= 30 ? "Expires in " + days + " days" : "";
  return "<div class='tile cover c" + (i % 3) + "'><b>" + esc(p.typeName) + "</b><p>" + esc(p.polno) + " · " + esc(p.status) + "</p>" +
    "<strong>₹" + money(p.premium) + "</strong> premium<p>Valid till " + niceDate(p.end) + "</p>" +
    (due ? "<span class='due'>" + due + "</span>" : "") + "</div>";
}

function claimTile(c) {
  var rejected = c.status === "Rejected";
  var names = ["Pending", "Under review", rejected ? "Rejected" : "Approved"];
  var at = c.status === "Pending" ? 0 : c.status === "Under review" ? 1 : 2;
  var color = ["var(--wa)", "var(--rv)", rejected ? "var(--no)" : "var(--ok)"][at];
  var steps = names.map(function (n, i) {
    return "<span class='" + (i <= at ? "on" : "") + "'>" + n + "</span>";
  }).join("");
  return "<div class='tile'><b>" + esc(c.policyNumber) + "</b><p>" + niceDate(c.date) + "</p>" +
    "<strong>₹" + money(c.amount) + "</strong><div class='steps' style='--c:" + color + "'>" + steps + "</div></div>";
}

function statusChart(claims) {
  var rows = ["Pending", "Under review", "Approved", "Rejected"].map(function (s) {
    var n = claims.filter(function (c) { return c.status === s; }).length;
    return "<div class='bar'><span>" + s + "</span><i style='width:" + (100 * n / claims.length) + "%'></i><b>" + n + "</b></div>";
  }).join("");
  return "<div class='tile bars'><b>Your claims by status</b>" + rows + "</div>";
}

function fill(id, tiles, emptyText) {
  document.getElementById(id).innerHTML = tiles.join("") || "<div class='tile'><p>" + emptyText + "</p></div>";
}

function setText(id, value) { document.getElementById(id).textContent = value; }

function money(n) { return Number(n || 0).toLocaleString("en-IN"); }

function esc(text) {
  var d = document.createElement("div");
  d.textContent = text == null ? "-" : text;
  return d.innerHTML;
}

loadDashboard();

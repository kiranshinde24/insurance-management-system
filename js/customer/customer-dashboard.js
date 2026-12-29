// Customer dashboard. All displayed values come from existing customer APIs.
var currentUser = requireRole("customer");

function setUserInfo() {
  if (!currentUser) return;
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

  var policies = Array.isArray(data.recentPolicies) ? data.recentPolicies : [];
  renderCoverCards(policies);
  renderPolicyRail(policies);
  renderSnapshotAction(policies);

  var claims = await apiGet("/customer/claims");
  if (!Array.isArray(claims)) {
    renderClaimEmpty("Claims could not be loaded right now.");
    renderChartEmpty("Claims data could not be loaded right now.");
    return;
  }
  claims.sort(function (a, b) { return (b.id || 0) - (a.id || 0); });
  renderClaims(claims);
  renderClaimChart(claims);
}

function renderCoverCards(policies) {
  var slots = policies.slice(0, 3).map(function (policy, index) { return coverCard(policy, index); });
  while (slots.length < 3) slots.push(emptyCoverCard(slots.length));
  document.getElementById("recentPolicies").innerHTML = slots.join("");
}

function coverCard(policy, index) {
  var palette = ["yellow", "purple", "lime"][index];
  return "<article class='cover-card " + palette + "'>" +
    "<h3>" + esc(policy.typeName || "Policy cover") + "</h3>" +
    "<span class='cover-label'>Premium</span><strong class='cover-value'>₹" + money(policy.premium) + "</strong>" +
    "<span class='cover-meta'>" + esc(policy.polno || "Policy number unavailable") + " · " + esc(policy.status || "Status unavailable") + "</span>" +
    "</article>";
}

function emptyCoverCard(index) {
  var labels = ["Next policy slot", "More cover", "Another policy"];
  return "<article class='cover-card cover-empty'><h3>" + labels[index] + "</h3><p>No policy is attached here yet. Your existing policies remain in the policy book.</p><a href='my-policies.html'>View policies →</a></article>";
}

function renderPolicyRail(policies) {
  var rail = document.getElementById("policyRail");
  if (!policies.length) {
    rail.innerHTML = "<div class='rail-empty'>No policies yet. Your insurer will add policy records to this space.</div>";
    return;
  }
  rail.innerHTML = policies.slice(0, 5).map(function (policy) {
    return "<article class='rail-card'><h3>" + esc(policy.typeName || "Policy") + "</h3>" +
      "<p>" + esc(policy.polno || "Policy number unavailable") + "</p>" +
      "<p class='rail-status'>" + esc(policy.status || "Status unavailable") + " · Valid till " + niceDate(policy.end) + "</p>" +
      "<div class='rail-footer'><span class='rail-premium'>₹" + money(policy.premium) + "</span><a class='rail-open' href='my-policies.html'>Details</a></div></article>";
  }).join("");
}

function renderSnapshotAction(policies) {
  var action = document.querySelector(".snapshot-action");
  if (!action) return;
  action.textContent = policies.length ? "Check a claim" : "View policies";
}

function renderClaims(claims) {
  var target = document.getElementById("recentClaims");
  if (!claims.length) {
    renderClaimEmpty("No claims yet. Use File a claim when you need one.");
    return;
  }
  target.innerHTML = claims.slice(0, 4).map(claimItem).join("");
}

function claimItem(claim) {
  var status = claim.status || "Pending";
  var statusClass = status === "Under review" ? "review" : status.toLowerCase();
  return "<article class='claim-item'><div><strong class='claim-id'>" + esc(claim.policyNumber || "Claim file") + "</strong><p class='claim-meta'>Filed " + niceDate(claim.date) + " · " + esc(status) + "</p><span class='status-pill status-" + statusClass + "'>" + esc(status) + "</span></div><strong class='claim-amount'>₹" + money(claim.amount) + "</strong></article>";
}

function renderClaimChart(claims) {
  var statuses = [{ label: "Pending", key: "pending" }, { label: "Under review", key: "review" }, { label: "Approved", key: "approved" }, { label: "Rejected", key: "rejected" }];
  if (!claims.length) { renderChartEmpty("No claim movement to show yet."); return; }
  var rows = statuses.map(function (status) {
    var count = claims.filter(function (claim) { return claim.status === status.label; }).length;
    var width = count ? Math.max(5, Math.round(count * 100 / claims.length)) : 0;
    return "<div class='chart-row " + status.key + "'><span>" + status.label + "</span><div class='chart-track'><i class='chart-bar' style='width:" + width + "%'></i></div><strong>" + count + "</strong></div>";
  }).join("");
  document.getElementById("claimChart").innerHTML = rows;
}

function renderClaimEmpty(message) { document.getElementById("recentClaims").innerHTML = "<div class='chart-empty'>" + esc(message) + "</div>"; }
function renderChartEmpty(message) { document.getElementById("claimChart").innerHTML = "<div class='chart-empty'>" + esc(message) + "</div>"; }
function setText(id, value) { var element = document.getElementById(id); if (element) element.textContent = value; }
function money(value) { return Number(value || 0).toLocaleString("en-IN"); }
function esc(text) { var element = document.createElement("div"); element.textContent = text == null ? "-" : text; return element.innerHTML; }

loadDashboard();

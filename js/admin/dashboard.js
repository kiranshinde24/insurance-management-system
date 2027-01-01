// Admin Dashboard — calls backend API
requireRole("admin");

function esc(text) {
  var d = document.createElement("div");
  d.textContent = text == null ? "-" : text;
  return d.innerHTML;
}

async function loadPipeline() {
  var data = await apiGet("/admin/claims?page=0&size=10000");
  if (!data) return;
  var list = Array.isArray(data) ? data : data.content;
  document.getElementById("pipeline").innerHTML = ["Pending", "Under review", "Approved", "Rejected"].map(function (s) {
    var n = list.filter(function (c) { return c.status === s; }).length;
    return "<li class='" + (n ? "on" : "") + "'><b>" + n + "</b><span>" + s + "</span></li>";
  }).join("");
}

async function loadDashboard() {
  showStatsSkeleton([
    "totalCustomers", "totalPolicies", "totalClaims", "activePolicies", "pendingClaims"
  ]);
  showTableSkeleton("recentPolicies", 4);

  var data = await apiGet("/admin/dashboard");
  if (!data) return;
  window.__lastDashboardData = data;

  document.getElementById("totalCustomers").innerText  = data.totalCustomers  || 0;
  document.getElementById("totalPolicies").innerText   = data.totalPolicies   || 0;
  document.getElementById("totalClaims").innerText     = data.totalClaims     || 0;
  document.getElementById("activePolicies").innerText  = data.activePolicies  || 0;
  document.getElementById("pendingClaims").innerText   = data.pendingClaims   || 0;

  var recentPolicies = data.recentPolicies || [];
  var tableHTML = "";

  recentPolicies.forEach(function (policy) {
    tableHTML += `
      <tr>
        <td><b>${esc(policy.polno)}</b></td>
        <td>${esc(policy.customerName || "-")}</td>
        <td>₹${Number(policy.premium).toLocaleString("en-IN")}</td>
        <td>${badge(policy.status)}</td>
      </tr>
    `;
  });

  if (!tableHTML) {
    tableHTML = "<tr><td colspan='4' class='empty-state-cell'><div class='empty-state'><i class='fa-solid fa-file-contract'></i><span>No policies yet</span></div></td></tr>";
  }

  document.getElementById("recentPolicies").innerHTML = tableHTML;

  renderCharts(data);
}

// ===== CHARTS (Chart.js) =====
var charts = {}; // keeps references so we can destroy/redraw

function chartTheme() {
  return { text: "#56627d", grid: "#eaf1ff" };
}

function renderCharts(data) {
  if (typeof Chart === "undefined") return; // Chart.js failed to load — skip charts gracefully

  var theme = chartTheme();
  Chart.defaults.font.family = "Manrope, sans-serif";
  Chart.defaults.color = theme.text;

  var policiesSoldTrend = data.policiesSoldTrend || [];
  var claimsTrend = data.claimsTrend || [];

  var labels = policiesSoldTrend.map(function (p) { return p.label; });

  // --- Policies Sold (bar) ---
  drawChart("policiesSoldChart", "bar", {
    labels: labels,
    datasets: [{
      label: "Policies Sold",
      data: policiesSoldTrend.map(function (p) { return p.count; }),
      backgroundColor: "#1f4fd8",
      borderRadius: 6,
      maxBarThickness: 34
    }]
  }, theme);

  // --- Claims Trend (line) ---
  drawChart("claimsTrendChart", "line", {
    labels: claimsTrend.map(function (p) { return p.label; }),
    datasets: [{
      label: "Claims Filed",
      data: claimsTrend.map(function (p) { return p.count; }),
      borderColor: "#ffb547",
      backgroundColor: "rgba(255,181,71,0.2)",
      tension: 0.35,
      fill: true,
      pointRadius: 4,
      pointBackgroundColor: "#ffb547"
    }]
  }, theme);

}

function drawChart(canvasId, type, chartData, theme, isCurrency) {
  var canvas = document.getElementById(canvasId);
  if (!canvas) return;

  if (charts[canvasId]) charts[canvasId].destroy();

  charts[canvasId] = new Chart(canvas.getContext("2d"), {
    type: type,
    data: chartData,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function (ctx) {
              var v = ctx.parsed.y;
              return isCurrency ? "₹" + v.toLocaleString("en-IN") : v;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { color: theme.grid },
          ticks: { color: theme.text }
        },
        y: {
          beginAtZero: true,
          grid: { color: theme.grid },
          ticks: {
            color: theme.text,
            callback: function (v) { return isCurrency ? "₹" + v : v; }
          }
        }
      }
    }
  });
}

loadPipeline();
loadDashboard();

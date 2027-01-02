// Customer My Policies — calls backend API
var user = requireRole("customer");

function setCustomerHeader() {
  var name = user.name || user.username || "Customer";
  document.getElementById("nav-username").innerText = name;
  document.getElementById("nav-avatar").innerText   = name.slice(0, 2).toUpperCase();
}

async function loadTable() {
  setCustomerHeader();
  showTableSkeleton("tbody", 8);
  var list = await apiGet("/customer/policies");
  if (!list) return;

  var html = "";
  list.forEach(function (p) {
    html += "<tr>" +
      "<td><b>" + esc(p.polno) + "</b></td>" +
      "<td>" + esc(p.typeName || "-") + "</td>" +
      "<td>₹" + p.premium + "</td>" +
      "<td>" + niceDate(p.start) + "</td>" +
      "<td>" + niceDate(p.end) + "</td>" +
      "<td>" + badge(p.status) + "</td>" +
      "</tr>";
  });

  if (!html) html = "<tr><td colspan='7' class='empty-state-cell'><div class='empty-state'><i class='fa-solid fa-file-contract'></i><span>No policies assigned yet</span></div></td></tr>";
  document.getElementById("tbody").innerHTML = html;

  var active = list.filter(function (p) { return p.status === "Active"; });
  var ends = active.map(function (p) { return p.end; }).sort();
  document.getElementById("sumActive").textContent = active.length;
  document.getElementById("sumPremium").textContent = "₹" + list.reduce(function (t, p) { return t + Number(p.premium || 0); }, 0).toLocaleString("en-IN");
  document.getElementById("sumNext").textContent = ends.length ? niceDate(ends[0]) : "-";
}


loadTable();

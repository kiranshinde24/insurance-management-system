// Customer Claims — calls backend API
var currentUser = requireRole("customer");

function setCustomerHeader() {
  var name = currentUser.name || currentUser.username || "Customer";
  document.getElementById("nav-username").innerText = name;
  document.getElementById("nav-avatar").innerText   = name.slice(0, 2).toUpperCase();
}

async function loadClaimForm() {
  setCustomerHeader();
  var policies = await apiGet("/customer/policies");
  var dropdown = document.getElementById("claim-policy");
  dropdown.innerHTML = "<option value=''>-- Select --</option>";
  if (policies) {
    policies.forEach(function (p) {
      dropdown.innerHTML += "<option value='" + p.id + "'>" + p.polno + "</option>";
    });
  }
}

async function raiseClaim(btn) {
  var polId       = Number(document.getElementById("claim-policy").value);
  var amount      = Number(document.getElementById("claim-amount").value);
  var date        = document.getElementById("claim-date").value;
  var description = document.getElementById("claim-description").value.trim();

  clearFieldErrors(["claim-policy", "claim-amount", "claim-date", "claim-description"]);

  var missing = false;
  if (!polId)  { markFieldError("claim-policy", "Required.");      missing = true; }
  if (!amount) { markFieldError("claim-amount", "Required.");      missing = true; }
  if (!date)   { markFieldError("claim-date", "Required.");        missing = true; }
  if (!description) { markFieldError("claim-description", "Required."); missing = true; }
  if (missing) {
    showToast("Please fill all required fields.", "#dc2626"); return;
  }
  if (amount <= 0) {
    markFieldError("claim-amount", "Must be greater than zero.");
    showToast("Claim amount must be greater than zero.", "#dc2626"); return;
  }

  setButtonLoading(btn, true, "Submitting...");
  var result = await apiPost("/customer/claims", {
    polId: Number(polId), amount: amount, date: date, description: description
  });
  setButtonLoading(btn, false);
  if (result.error) { showToast(result.error, "#dc2626"); return; }

  showToast("Claim raised successfully.");
  document.getElementById("claim-policy").value      = "";
  document.getElementById("claim-amount").value      = "";
  document.getElementById("claim-date").value        = "";
  document.getElementById("claim-description").value = "";
  loadTable();
}

async function loadTable() {
  showTableSkeleton("tbody", 9);
  await loadClaimForm();
  var list = await apiGet("/customer/claims");
  if (!list) return;

  var html = "";
  list.forEach(function (c) {
    var approvedCol = c.approvedAmount ? "₹" + c.approvedAmount : "-";
    var desc = c.description || "-";
    if (desc.length > 60) desc = desc.substring(0, 60) + "...";

    var docCol = "-";
    if (c.attachmentUrl) {
      docCol = "<a href='" + SERVER_ROOT + c.attachmentUrl + "' target='_blank' rel='noopener'>📎 View</a>";
    } else if (c.attachment) {
      docCol = "<a href='" + c.attachment + "' download='" + (c.attachmentName || "attachment") + "'>📎 View</a>";
    }

    html += "<tr>" +
      "<td>" + niceDate(c.date) + "</td>" +
      "<td><b>" + (c.policyNumber || "-") + "</b></td>" +
      "<td>" + (c.agentName || "-") + "</td>" +
      "<td>₹" + c.amount + "</td>" +
      "<td>" + approvedCol + "</td>" +
      "<td>" + desc + "</td>" +
      "<td>" + badge(c.status) + "</td>" +
      "<td>" + docCol + "</td>" +
      "<td><button class='btn btn-sm btn-gray' onclick='openHistoryModal(" + c.id + ")'>Timeline</button></td>" +
      "</tr>";
  });

  if (!html) html = "<tr><td colspan='9' class='empty-state-cell'><div class='empty-state'><i class='fa-solid fa-file-circle-exclamation'></i><span>No claims found</span></div></td></tr>";
  document.getElementById("tbody").innerHTML = html;
}

function formatHistoryTime(iso) {
  if (!iso) return "-";
  var dt = new Date(iso);
  if (isNaN(dt.getTime())) return iso;
  return dt.toLocaleString();
}

async function openHistoryModal(claimId) {
  var listEl = document.getElementById("history-list");
  document.getElementById("history-modal-title").innerText = "Claim #" + claimId + " Status History";
  listEl.innerHTML = "<li class='claim-timeline-empty'>Loading history...</li>";
  document.getElementById("history-modal").style.display = "flex";

  var history = await apiGet("/customer/claims/" + claimId + "/history");
  listEl.innerHTML = "";
  if (!history || history.length === 0) {
    var empty = document.createElement("li");
    empty.className = "claim-timeline-empty";
    empty.textContent = "No history recorded yet.";
    listEl.appendChild(empty);
    return;
  }

  history.forEach(function (entry) {
    var item = document.createElement("li");
    item.className = "claim-timeline-item";

    var status = document.createElement("div");
    status.className = "claim-timeline-status";
    status.textContent = entry.status;

    var meta = document.createElement("div");
    meta.className = "claim-timeline-meta";
    meta.textContent = "by " + entry.changedBy + " · " + formatHistoryTime(entry.changedAt);

    item.appendChild(status);
    item.appendChild(meta);
    if (entry.reason) {
      var reasonEl = document.createElement("div");
      reasonEl.className = "claim-timeline-reason";
      reasonEl.textContent = "Reason: " + entry.reason;
      item.appendChild(reasonEl);
    }
    listEl.appendChild(item);
  });
}

function closeHistoryOutside(event) {
  if (event.target === document.getElementById("history-modal")) {
    document.getElementById("history-modal").style.display = "none";
  }
}

loadTable();

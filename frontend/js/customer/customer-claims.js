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
      dropdown.innerHTML += "<option value='" + p.id + "'>" + esc(p.polno) + "</option>";
    });
  }
}

async function raiseClaim(btn) {
  var polId       = Number(document.getElementById("claim-policy").value);
  var amount      = Number(document.getElementById("claim-amount").value);
  var date        = document.getElementById("claim-date").value;
  var description = document.getElementById("claim-description").value.trim();
  var documents   = Array.from(document.getElementById("claim-documents").files || []);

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
  if (documents.length > 5 || documents.some(function (f) {
    return f.size > 10 * 1024 * 1024 || ["image/jpeg", "image/png", "application/pdf"].indexOf(f.type) < 0;
  })) {
    showToast("Use up to 5 JPG, PNG, or PDF files, 10 MB each.", "#dc2626"); return;
  }

  setButtonLoading(btn, true, "Submitting...");
  var form = new FormData();
  form.append("claim", new Blob([JSON.stringify({ polId: Number(polId), amount: amount, date: date, description: description })], { type: "application/json" }));
  documents.forEach(function (file) { form.append("documents", file); });
  var response = await authFetch("/customer/claims", { method: "POST", body: form });
  var result = response ? await response.json() : null;
  setButtonLoading(btn, false);
  if (result.error) { showToast(result.error, "#dc2626"); return; }

  showToast("Claim raised successfully.");
  document.getElementById("claim-policy").value      = "";
  document.getElementById("claim-amount").value      = "";
  document.getElementById("claim-date").value        = "";
  document.getElementById("claim-description").value = "";
  document.getElementById("claim-documents").value = "";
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
    var docs = (c.attachments || []).map(function (a) {
      return "<button class='btn btn-sm btn-gray' type='button' onclick='downloadClaimDocument(" + c.id + "," + a.id + ",\"" + esc(a.fileName) + "\",\"" + encodeURIComponent(a.demoUrl || "") + "\")'>" + esc(a.fileName) + "</button>";
    }).join(" ") || "-";

    html += "<tr>" +
      "<td>" + niceDate(c.date) + "</td>" +
      "<td><b>" + esc(c.policyNumber || "-") + "</b></td>" +
      "<td>₹" + c.amount + "</td>" +
      "<td>" + approvedCol + "</td>" +
      "<td>" + esc(desc) + "</td>" +
      "<td>" + badge(c.status) + "</td>" +
      "<td>" + docs + "</td>" +
      "<td><button class='btn btn-sm btn-gray' onclick='openHistoryModal(" + c.id + ")'>Timeline</button></td>" +
      "</tr>";
  });

  if (!html) html = "<tr><td colspan='8' class='empty-state-cell'><div class='empty-state'><i class='fa-solid fa-file-circle-exclamation'></i><span>No claims found</span></div></td></tr>";
  document.getElementById("tbody").innerHTML = html;
}

async function downloadClaimDocument(claimId, attachmentId, fileName, encodedDemoUrl) {
  if (encodedDemoUrl) { window.open(decodeURIComponent(encodedDemoUrl), "_blank", "noopener"); return; }
  var response = await authFetch("/customer/claims/" + claimId + "/attachments/" + attachmentId, {});
  if (!response || !response.ok) { showToast("Could not open this document.", "#dc2626"); return; }
  var url = URL.createObjectURL(await response.blob());
  window.open(url, "_blank", "noopener");
  setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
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

// Admin Claims — calls backend API
requireRole("admin");

var openClaimId  = null;
var openClaim    = null;
var currentPage  = 0;
var pageSize     = 10;
var totalPages   = 1;

async function loadTable() {
  showTableSkeleton("tbody", 8);
  var status = document.getElementById("filter-status").value;
  var params = ["page=" + currentPage, "size=" + pageSize];
  if (status) params.push("status=" + encodeURIComponent(status));
  var url = "/admin/claims?" + params.join("&");

  var data = await apiGet(url);
  if (!data) return;

  var list = Array.isArray(data) ? data : data.content;
  totalPages = Array.isArray(data) ? 1 : data.totalPages;

  var pending = 0, completed = 0;
  list.forEach(function (c) {
    if (c.status === "Pending")   pending++;
    if (c.status === "Approved")  completed++;
  });

  document.getElementById("summary-row").innerHTML =
    "<div class='sum-box'><h3>" + (Array.isArray(data) ? list.length : data.totalElements) + "</h3><p>Total Claims</p></div>" +
    "<div class='sum-box'><h3 style='color:#d97706'>" + pending + "</h3><p>Pending (this page)</p></div>" +
    "<div class='sum-box'><h3 style='color:#16a34a'>" + completed + "</h3><p>Approved (this page)</p></div>";

  var html = "", sn = 0;
  list.forEach(function (c) {
    sn++;
    html += "<tr>" +
      "<td>" + (currentPage * pageSize + sn) + "</td>" +
      "<td>" + niceDate(c.date) + "</td>" +
      "<td><b>" + (c.policyNumber || "-") + "</b></td>" +
      "<td>" + (c.customerName || "-") + "</td>" +
      "<td>₹" + c.amount + "</td>" +
      "<td>" + (c.approvedAmount ? "₹" + c.approvedAmount : "-") + "</td>" +
      "<td>" + badge(c.status) + "</td>" +
      "<td><button class='btn btn-sm btn-primary' onclick='openClaimModal(" + c.id + ")'>View</button></td>" +
      "</tr>";
  });

  if (!html) html = "<tr><td colspan='8' class='empty-state-cell'><div class='empty-state'><i class='fa-solid fa-file-circle-exclamation'></i><span>No claims found</span></div></td></tr>";
  document.getElementById("tbody").innerHTML = html;

  document.getElementById("page-info").innerText = "Page " + (currentPage + 1) + " of " + Math.max(totalPages, 1);
  document.getElementById("prev-page").disabled = currentPage <= 0;
  document.getElementById("next-page").disabled = currentPage >= totalPages - 1;
}

function changePage(delta) {
  var next = currentPage + delta;
  if (next < 0 || next > totalPages - 1) return;
  currentPage = next;
  loadTable();
}

async function handleClaimActionError(result) {
  var msg = result.message || result.error || "Something went wrong.";
  showToast(msg, "#dc2626");
  if (result.status === 409) {
    await openClaimModal(openClaimId);
    loadTable();
  }
}

async function startReview(btn) {
  setButtonLoading(btn, true, "Starting...");
  var result = await apiPut("/admin/claims/" + openClaimId + "/review", {
    version: openClaim ? openClaim.version : null
  });
  setButtonLoading(btn, false);
  if (result.error) { await handleClaimActionError(result); return; }
  openClaimModal(openClaimId);
  loadTable();
}
async function openClaimModal(claimId) {
  openClaimId = claimId;
  var c = await apiGet("/admin/claims/" + claimId);
  if (!c) return;
  openClaim = c;

  document.getElementById("d-customer").innerText    = c.customerName  || "-";
  document.getElementById("d-polno").innerText       = c.policyNumber  || "-";
  document.getElementById("d-poltype").innerText     = c.policyType    || "-";
  document.getElementById("d-agent").innerText       = c.agentName     || "-";
  document.getElementById("d-date").innerText        = niceDate(c.date);
  document.getElementById("d-amount").innerText      = "₹" + c.amount;
  document.getElementById("d-description").innerText = c.description   || "-";

  var noDocEl    = document.getElementById("d-no-doc");
  var viewDocBtn = document.getElementById("d-view-doc-btn");

  if (c.attachmentUrl || c.attachment) {
    noDocEl.style.display    = "none";
    viewDocBtn.style.display = "inline-flex";
  } else {
    noDocEl.style.display    = "block";
    viewDocBtn.style.display = "none";
  }

  var isApproved = c.status === "Approved";
  var isRejected = c.status === "Rejected";
  var inReview   = c.status === "Under review";

  document.getElementById("d-completed-msg").style.display = isApproved ? "block" : "none";
  document.getElementById("d-rejected-msg").style.display  = isRejected ? "block" : "none";
  document.getElementById("d-review-btn").style.display    = c.status === "Pending" ? "inline-flex" : "none";
  document.getElementById("d-approve-wrap").style.display  = inReview ? "block" : "none";
  document.getElementById("d-reject-wrap").style.display   = inReview ? "block" : "none";
  document.getElementById("d-save-btn").style.display      = inReview ? "inline-flex" : "none";
  document.getElementById("d-reject-btn").style.display    = inReview ? "inline-flex" : "none";

  if (isApproved) {
    document.getElementById("d-approved-show").innerText = c.approvedAmount ? "₹" + c.approvedAmount : "-";
  } else if (inReview) {
    document.getElementById("d-approved-input").value = "";
    document.getElementById("d-reject-reason").value = "";
    clearFieldErrors(["d-approved-input", "d-reject-reason"]);
  }

  document.getElementById("claim-modal").style.display = "flex";
  await loadClaimHistory(claimId);
}

function formatHistoryTime(iso) {
  if (!iso) return "-";
  var dt = new Date(iso);
  if (isNaN(dt.getTime())) return iso;
  return dt.toLocaleString();
}

async function loadClaimHistory(claimId) {
  var listEl = document.getElementById("d-history-list");
  listEl.innerHTML = "<li class='claim-timeline-empty'>Loading history...</li>";

  var history = await apiGet("/admin/claims/" + claimId + "/history");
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

// Real-file claims come back with an attachmentUrl (served from /uploads/...);
// legacy base64 claims still have the raw data URL in `attachment`.
function openDocViewer() {
  if (!openClaim) return;
  var body = document.getElementById("doc-viewer-body");
  document.getElementById("doc-viewer-title").innerText = "Supporting Document";

  if (openClaim.attachmentUrl) {
    var fullUrl = SERVER_ROOT + openClaim.attachmentUrl;
    if (/\.(png|jpe?g|gif|webp)$/i.test(openClaim.attachmentUrl)) {
      body.innerHTML = "<img src='" + fullUrl + "' style='max-width:100%;border-radius:8px'>";
    } else {
      body.innerHTML = "<iframe src='" + fullUrl + "' style='width:100%;height:60vh;border:none'></iframe>" +
        "<p style='margin-top:10px'><a href='" + fullUrl + "' target='_blank' rel='noopener'>Open in new tab ↗</a></p>";
    }
  } else if (openClaim.attachment) {
    var type = openClaim.attachmentType || "";
    if (type.indexOf("image") === 0) {
      body.innerHTML = "<img src='" + openClaim.attachment + "' style='max-width:100%;border-radius:8px'>";
    } else {
      body.innerHTML = "<iframe src='" + openClaim.attachment + "' style='width:100%;height:60vh;border:none'></iframe>";
    }
  } else {
    body.innerHTML = "<p style='color:#94a3b8'>No document available.</p>";
  }

  document.getElementById("doc-viewer-modal").style.display = "flex";
}

function closeDocViewer(event) {
  if (event.target === document.getElementById("doc-viewer-modal")) {
    document.getElementById("doc-viewer-modal").style.display = "none";
  }
}

async function saveApproved(btn) {
  var amount = parseFloat(document.getElementById("d-approved-input").value);
  clearFieldErrors(["d-approved-input"]);
  if (!amount || amount <= 0) {
    markFieldError("d-approved-input", "Enter a valid amount greater than zero.");
    showToast("Please enter a valid approved amount.", "#dc2626"); return;
  }

  setButtonLoading(btn, true, "Saving...");
  var result = await apiPut("/admin/claims/" + openClaimId + "/approve", {
    approvedAmount: amount,
    version: openClaim ? openClaim.version : null
  });
  setButtonLoading(btn, false);

  if (result.error) { await handleClaimActionError(result); return; }

  document.getElementById("claim-modal").style.display = "none";
  showToast("Claim approved with ₹" + amount);
  loadTable();
}

async function rejectClaim(btn) {
  var reason = document.getElementById("d-reject-reason").value.trim();
  clearFieldErrors(["d-reject-reason"]);
  if (!reason) {
    markFieldError("d-reject-reason", "Rejection reason is required.");
    showToast("Please enter a rejection reason.", "#dc2626");
    return;
  }
  if (reason.length > 500) {
    markFieldError("d-reject-reason", "Must be at most 500 characters.");
    showToast("Rejection reason must be at most 500 characters.", "#dc2626");
    return;
  }
  if (!confirm("Reject this claim?")) return;
  setButtonLoading(btn, true, "Rejecting...");
  var result = await apiPut("/admin/claims/" + openClaimId + "/reject", {
    reason: reason,
    version: openClaim ? openClaim.version : null
  });
  setButtonLoading(btn, false);
  if (result.error) { await handleClaimActionError(result); return; }

  document.getElementById("claim-modal").style.display = "none";
  showToast("Claim rejected.", "#dc2626");
  loadTable();
}

function closeModalOutside(event) {
  if (event.target === document.getElementById("claim-modal")) {
    document.getElementById("claim-modal").style.display = "none";
  }
}

loadTable();

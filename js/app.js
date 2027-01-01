// Shared UI extras for every page. Uses only what is already on screen.
(function () {
  var here = location.pathname.split("/").pop();
  function el(tag, cls, html) { var e = document.createElement(tag); e.className = cls; e.innerHTML = html || ""; return e; }

  if (localStorage.getItem("demo")) {
    var admin = location.pathname.indexOf("/admin/") > -1;
    var bar = el("div", "demobar", "<div class='w'><span>Demo mode: sample data, saved only in this browser.</span>" +
      "<button type='button'>View as " + (admin ? "customer" : "staff") + "</button><button type='button'>Reset data</button><button type='button'>Exit demo</button></div>");
    var b = bar.querySelectorAll("button");
    b[0].onclick = function () { startDemo(admin ? "customer" : "admin"); };
    b[1].onclick = function () { resetDemo(); };
    b[2].onclick = function () { logout(); };
    document.body.prepend(bar);
  }
  var admin = location.pathname.indexOf("/admin/") > -1;

  if (here !== "dashboard.html") document.querySelectorAll("table").forEach(function (table) {
    var pageNo = 0, size = 10, paged = !document.getElementById("next-page");
    var heads = Array.prototype.map.call(table.querySelectorAll("th"), function (h) { return h.textContent.trim(); });
    var serverSearch = !!document.getElementById("search");
    var tools = el("div", "tools", (serverSearch ? "" : "<input placeholder='Search this page' aria-label='Search this page'>") + (admin ? "<button type='button'>Export CSV</button>" : ""));
    table.parentNode.insertBefore(tools, table);
    var search = tools.querySelector("input");
    if (here === "my-policies.html") table.querySelector("thead tr").appendChild(el("th", "", "Card"));

    function rows() { return Array.prototype.filter.call(table.querySelectorAll("tbody tr"), function (r) { return !r.querySelector("td[colspan]"); }); }
    var pager = el("div", "tools pager", "<button type='button'>Previous</button><span></span><button type='button'>Next</button>");
    if (paged) table.parentNode.insertBefore(pager, table.nextSibling);
    function filter() {
      var q = search ? search.value.toLowerCase() : "";
      var found = rows().filter(function (r) {
        r.style.display = "none";
        return r.textContent.toLowerCase().indexOf(q) > -1;
      });
      var pages = Math.max(1, Math.ceil(found.length / size));
      pageNo = Math.min(pageNo, pages - 1);
      (paged ? found.slice(pageNo * size, (pageNo + 1) * size) : found).forEach(function (r) { r.style.display = ""; });
      pager.children[1].textContent = "Page " + (pageNo + 1) + " of " + pages + " (" + found.length + " records)";
      pager.children[0].disabled = pageNo === 0;
      pager.children[2].disabled = pageNo === pages - 1;
    }
    pager.children[0].onclick = function () { pageNo--; filter(); };
    pager.children[2].onclick = function () { pageNo++; filter(); };
    function label() {
      rows().forEach(function (r) {
        Array.prototype.forEach.call(r.children, function (td, i) { td.dataset.label = heads[i] || ""; });
        if (here === "my-policies.html" && !r.querySelector(".idbtn")) {
          var b = el("button", "idbtn", "Digital card");
          b.type = "button";
          b.onclick = function () { showCard(r); };
          var cell = document.createElement("td");
          cell.appendChild(b);
          r.appendChild(cell);
        }
      });
      filter();
    }
    if (search) search.oninput = function () { pageNo = 0; filter(); };
    new MutationObserver(label).observe(table.querySelector("tbody") || table, { childList: true });
    label();

    var csv = tools.querySelector("button");
    if (csv) csv.onclick = function () {
      var lines = [heads].concat(rows().map(function (r) {
        return Array.prototype.map.call(r.querySelectorAll("td"), function (td) { return td.textContent.trim(); });
      })).map(function (line) {
        return line.map(function (v) {
          if (/^[=+\-@]/.test(v)) v = "'" + v; // stop spreadsheet formula injection
          return '"' + v.replace(/"/g, '""') + '"';
        }).join(",");
      });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
      a.download = here.replace(".html", ".csv");
      a.click();
    };
  });

  function showCard(row) {
    var box = el("div", "idcard", "<div><h3>InSurance · Digital card</h3></div>");
    row.querySelectorAll("td").forEach(function (td) {
      if (td.querySelector("button")) return;
      var line = el("p", "", "<span></span><b></b>");
      line.firstChild.textContent = td.dataset.label;
      line.lastChild.textContent = td.textContent.trim();
      if (line.lastChild.textContent) box.firstChild.appendChild(line);
    });
    box.firstChild.appendChild(el("p", "", "Demonstration card, not proof of insurance."));
    box.onclick = function (e) { if (e.target === box) box.remove(); };
    document.body.appendChild(box);
  }
})();

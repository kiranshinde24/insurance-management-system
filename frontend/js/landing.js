// Public calculator. All pricing happens on the server; this only collects choices and shows results.
(function () {
  var API = "https://lovely-delight-production-3f5ef917.up.railway.app/api/public";
  var form = document.getElementById("calcForm"), msg = document.getElementById("calcMsg");
  var pills = document.getElementById("planPills"), returnRow = document.getElementById("returnRow");
  var cards = document.querySelectorAll(".price");
  var plans = [], timer, latest = 0, current = null;

  function rupees(n) { return "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 }); }
  function plan() { return plans.filter(function (p) { return String(p.id) === form.elements.typeId.value; })[0]; }
  function hide(text) { cards.forEach(function (c) { c.hidden = true; }); msg.textContent = text; current = null; }

  function labels() {
    var years = Number(form.years.value);
    document.getElementById("ageOut").textContent = form.age.value + " years";
    document.getElementById("coverOut").textContent = rupees(form.sumAssured.value);
    document.getElementById("yearsOut").textContent = years + (years === 1 ? " year" : " years");
    var p = plan(), box = returnRow.querySelector("input");
    // Same rule as QuoteCalculator.offersReturn on the server.
    box.disabled = !(p && /\b(life|term)\b/i.test(p.name) && years >= 10);
    if (box.disabled) box.checked = false;
    returnRow.classList.toggle("off", box.disabled);
  }

  function row(list, name, value) {
    var dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = name; dd.textContent = value; list.append(dt, dd);
  }

  function show(q) {
    cards.forEach(function (card) {
      var mode = card.dataset.mode, o = q[mode], list = card.querySelector("dl");
      card.querySelector(".amt").textContent = rupees(o.payment) + (mode === "yearly" ? " a year" : " a month");
      list.textContent = "";
      row(list, "Cover if you claim", rupees(q.cover));
      row(list, "Total paid over " + q.years + (q.years === 1 ? " year" : " years"), rupees(o.total));
      if (Number(o.moneyBack) > 0) row(list, "Money back if no claim", rupees(o.moneyBack));
      card.hidden = false;
    });
    msg.textContent = "";
  }

  function update() {
    labels();
    clearTimeout(timer);
    var ticket = ++latest;
    current = null;
    timer = setTimeout(function () {
      var params = new URLSearchParams(new FormData(form));
      var addons = Array.prototype.map.call(form.querySelectorAll("input[type=checkbox]:checked"), function (c) { return c.value; });
      params.set("addons", addons.join(","));
      fetch(API + "/quote?" + params).then(function (r) {
        return r.json().then(function (d) { if (!r.ok) throw new Error(d.message); return d; });
      }).then(function (q) {
        if (ticket !== latest) return; // a newer choice is already on its way
        show(q);
        current = { plan: plan().name, age: Number(form.age.value), addons: addons, quote: q };
      }).catch(function (e) {
        if (ticket === latest) hide(e.message || "Could not get a price. Check that the server is running.");
      });
    }, 200);
  }

  // Keep the chosen quote so the dashboard can show it after sign-up.
  cards.forEach(function (card) {
    card.querySelector("a").addEventListener("click", function () {
      if (!current) return;
      try {
        current.mode = card.dataset.mode;
        localStorage.setItem("savedQuote", JSON.stringify(current));
      } catch (e) { /* storage blocked: sign-up still works */ }
    });
  });

  labels();
  form.addEventListener("input", update);
  form.addEventListener("submit", function (e) { e.preventDefault(); });

  fetch(API + "/plans").then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).then(function (list) {
    plans = list;
    document.getElementById("planCount").textContent = list.length;
    if (!list.length) return hide("No plans yet. Staff can add them under Policy Types.");
    var first = list.findIndex(function (p) { return /\b(life|term)\b/i.test(p.name); });
    list.forEach(function (p, i) {
      var label = document.createElement("label"), input = document.createElement("input"), text = document.createElement("span");
      input.type = "radio"; input.name = "typeId"; input.value = p.id; input.checked = i === Math.max(first, 0);
      text.textContent = p.name;
      label.append(input, text); pills.appendChild(label);
    });
    update();
  }).catch(function () { hide("Prices are unavailable. Start the backend, then reload this page."); });
})();

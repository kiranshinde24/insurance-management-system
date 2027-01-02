// Demo mode: answers the app's API calls from sample data kept in this browser.
// It never contacts the server, so a visitor can try everything without an account.
(function () {
  var API_ROOT = "https://lovely-delight-production-3f5ef917.up.railway.app/api";
  var KEY = "demoDb2";

  function day(monthsAgo, d) {
    var t = new Date(); t.setDate(1); t.setMonth(t.getMonth() - monthsAgo); t.setDate(d || 5);
    if (t > new Date()) t = new Date();
    return t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
  }
  function plusYears(date, n) { return (Number(date.slice(0, 4)) + n) + date.slice(4); }

  function seed() {
    var people = [["Asha Mehta", "Pune"], ["Rohan Iyer", "Mumbai"], ["Neha Kulkarni", "Nashik"], ["Vikram Rao", "Bengaluru"], ["Sara Khan", "Hyderabad"], ["Amit Joshi", "Nagpur"]];
    var db = {
      customers: people.map(function (p, i) {
        return { id: i + 1, name: p[0], city: p[1], dob: (1985 + i * 2) + "-04-12", pan: "DEMOP" + (1000 + i) + "Z", phone: "900000000" + i, email: p[0].split(" ")[0].toLowerCase() + "@example.com" };
      }),
      types: [
        { id: 1, name: "Health Insurance", desc: "Hospital and treatment costs", baseRate: 4, riskFactor: 1.1 },
        { id: 2, name: "Car Insurance", desc: "Cover for your vehicle", baseRate: 6, riskFactor: 1.2 },
        { id: 3, name: "Home Insurance", desc: "House and belongings", baseRate: 1.5, riskFactor: 1 },
        { id: 4, name: "Term Life Insurance", desc: "Money for your family", baseRate: 2, riskFactor: 1 }
      ],
      policies: [], claims: [], history: {}
    };
    [[1, 1, 5, 500000, 2200], [1, 2, 4, 400000, 2880], [1, 4, 3, 2000000, 5000], [2, 2, 4, 600000, 4320], [3, 1, 2, 300000, 1320], [4, 3, 1, 2500000, 3750], [5, 4, 1, 1500000, 3000], [6, 1, 0, 700000, 3850]]
      .forEach(function (r, i) {
        var start = day(r[2], 3);
        db.policies.push({ id: i + 1, polno: "POL-DEMO-" + String(i + 1).padStart(3, "0"), custId: r[0], typeId: r[1], start: start, end: plusYears(start, 1), sumAssured: r[3], premium: r[4] });
      });
    [[1, 0, 18500, "Pending", "Hospital bill after a short stay"], [2, 1, 12000, "Under review", "Rear bumper damaged while parked"], [1, 3, 7600, "Approved", "Tests and medicines"], [4, 2, 22000, "Rejected", "Wear and tear on tyres"], [5, 1, 9800, "Approved", "Day-care procedure"], [6, 0, 40000, "Pending", "Water damage in kitchen"]]
      .forEach(function (r, i) {
        var c = { id: i + 1, polId: r[0], date: day(r[1], 8), amount: r[2], status: r[3], description: r[4], version: 0, approvedAmount: r[3] === "Approved" ? r[2] - 600 : null, attachments: [] };
        if (i === 0) c.attachments.push({ id: 1, fileName: "hospital-report-demo.pdf", contentType: "application/pdf", fileSize: 18420, demoUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf" });
        if (i === 1) c.attachments.push({ id: 1, fileName: "vehicle-damage-demo.jpg", contentType: "image/jpeg", fileSize: 24680, demoUrl: "https://upload.wikimedia.org/wikipedia/commons/0/03/Car_with_frontal_collision.jpg" });
        db.claims.push(c);
        log(db, c, "customer", null, "Pending");
        if (r[3] !== "Pending") log(db, c, "admin", null, "Under review");
        if (r[3] === "Approved" || r[3] === "Rejected") log(db, c, "admin", r[3] === "Rejected" ? "Wear and tear is not covered" : null);
      });
    return db;
  }

  function log(db, claim, by, reason, status) {
    (db.history[claim.id] = db.history[claim.id] || []).push({ status: status || claim.status, changedBy: by, changedAt: new Date().toISOString(), reason: reason });
  }
  function load() {
    try {
      var saved = JSON.parse(localStorage.getItem(KEY));
      if (saved) {
        saved.claims.forEach(function (c) {
          c.attachments = c.attachments || [];
          var oldHospital = c.attachments.filter(function (a) { return a.fileName === "hospital-report-demo.pdf"; })[0];
          if (oldHospital && !oldHospital.demoUrl) oldHospital.demoUrl = "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf";
          var oldVehicle = c.attachments.filter(function (a) { return a.fileName === "vehicle-damage-demo.jpg" || a.fileName === "vehicle-damage-demo.pdf"; })[0];
          if (oldVehicle && !oldVehicle.demoUrl) { oldVehicle.fileName = "vehicle-damage-demo.jpg"; oldVehicle.contentType = "image/jpeg"; oldVehicle.demoUrl = "https://upload.wikimedia.org/wikipedia/commons/0/03/Car_with_frontal_collision.jpg"; }
          if (c.id === 1 && !c.attachments.some(function (a) { return a.fileName === "hospital-report-demo.pdf"; }))
            c.attachments.push({ id: 1, fileName: "hospital-report-demo.pdf", contentType: "application/pdf", fileSize: 18420, demoUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf" });
          if (c.id === 2 && !c.attachments.some(function (a) { return a.fileName === "vehicle-damage-demo.pdf"; }))
            c.attachments.push({ id: 1, fileName: "vehicle-damage-demo.jpg", contentType: "image/jpeg", fileSize: 24680, demoUrl: "https://upload.wikimedia.org/wikipedia/commons/0/03/Car_with_frontal_collision.jpg" });
        });
        return saved;
      }
    } catch (e) { /* start again */ }
    return seed();
  }
  function find(list, id) { return list.filter(function (x) { return x.id === Number(id); })[0]; }
  function nextId(list) { return list.reduce(function (m, x) { return Math.max(m, x.id); }, 0) + 1; }

  function policyView(db, p) {
    var c = find(db.customers, p.custId) || {}, t = find(db.types, p.typeId) || {};
    return Object.assign({}, p, { customerName: c.name, typeName: t.name, status: new Date(p.end) < new Date() ? "Expired" : "Active" });
  }
  function claimView(db, c) {
    var p = policyView(db, find(db.policies, c.polId) || {});
    return Object.assign({}, c, { policyNumber: p.polno, customerName: p.customerName, policyType: p.typeName });
  }
  function page(list, q) {
    if (!q.has("page")) return list;
    var size = Number(q.get("size")) || 10, n = Number(q.get("page")) || 0;
    return { content: list.slice(n * size, (n + 1) * size), totalPages: Math.ceil(list.length / size), totalElements: list.length };
  }
  function matches(q, text) { var s = (q.get("search") || "").toLowerCase(); return text.toLowerCase().indexOf(s) > -1; }
  function trend(dates) {
    var out = [];
    for (var i = 5; i >= 0; i--) {
      var month = day(i, 1).slice(0, 7);
      out.push({ label: new Date(month + "-02").toLocaleString("en-IN", { month: "short" }), count: dates.filter(function (d) { return d.slice(0, 7) === month; }).length });
    }
    return out;
  }

  // Same formula and age bands as PremiumCalculationService.java
  function premium(db, b) {
    var t = find(db.types, b.typeId), c = find(db.customers, b.custId);
    var s = new Date(b.start), e = new Date(b.end);
    if (!t || !(b.sumAssured > 0) || !(e > s)) return { error: "Enter a sum assured, plan and valid dates." };
    var age = c ? Math.floor((Date.now() - new Date(c.dob)) / 31557600000) : 30;
    var af = age <= 25 ? 0.9 : age <= 40 ? 1 : age <= 55 ? 1.25 : age <= 65 ? 1.6 : 2;
    var months = (e.getFullYear() - s.getFullYear()) * 12 + e.getMonth() - s.getMonth();
    var years = Math.max(1, months + (e.getDate() > s.getDate() ? 1 : 0)) / 12;
    return { sumAssured: b.sumAssured, baseRate: t.baseRate, ageFactor: af, riskFactor: t.riskFactor, termYears: +years.toFixed(2), premium: +(b.sumAssured / 1000 * t.baseRate * af * t.riskFactor * years).toFixed(2) };
  }

  function route(db, method, path, q, body) {
    var me = 1, m;
    var policies = db.policies.map(function (p) { return policyView(db, p); }).reverse();
    var claims = db.claims.map(function (c) { return claimView(db, c); }).reverse();
    var mine = policies.filter(function (p) { return p.custId === me; });
    var myClaims = claims.filter(function (c) { return find(db.policies, c.polId).custId === me; });

    if (path === "/admin/dashboard") return {
      totalCustomers: db.customers.length, totalPolicies: policies.length, totalClaims: claims.length,
      activePolicies: policies.filter(function (p) { return p.status === "Active"; }).length,
      pendingClaims: claims.filter(function (c) { return c.status === "Pending"; }).length,
      recentPolicies: policies.slice(0, 5),
      policiesSoldTrend: trend(policies.map(function (p) { return p.start; })),
      claimsTrend: trend(claims.map(function (c) { return c.date; }))
    };
    if (path === "/customer/dashboard") return {
      totalPolicies: mine.length, activePolicies: mine.filter(function (p) { return p.status === "Active"; }).length,
      pendingClaims: myClaims.filter(function (c) { return c.status === "Pending"; }).length,
      pastClaims: myClaims.length, recentPolicies: mine.slice(0, 5)
    };
    if (path === "/customer/policies") return mine;
    if (path === "/customer/profile") {
      var profile = find(db.customers, me);
      if (method === "PUT") Object.assign(profile, body);
      return profile;
    }
    if (path === "/customer/claims") {
      if (method !== "POST") return myClaims;
      var pol = find(db.policies, body.polId);
      if (!pol || pol.custId !== me) return { error: "Choose one of your policies." };
      if (body.date < pol.start || body.date > pol.end) return { error: "Claim date is outside the policy period" };
      var claim = Object.assign({ id: nextId(db.claims), status: "Pending", version: 0, approvedAmount: null }, body);
      db.claims.push(claim); log(db, claim, "customer");
      return claim;
    }
    if ((m = path.match(/^\/(?:admin|customer)\/claims\/(\d+)\/attachments\/(\d+)$/))) {
      var attachedClaim = find(db.claims, m[1]);
      return (attachedClaim && attachedClaim.attachments || []).filter(function (a) { return a.id === Number(m[2]); })[0] || { error: "Claim document not found" };
    }
    if ((m = path.match(/^\/(?:admin|customer)\/claims\/(\d+)\/history$/))) return db.history[m[1]] || [];
    if (path === "/admin/claims") return page(claims.filter(function (c) { return !q.get("status") || c.status === q.get("status"); }), q);
    if ((m = path.match(/^\/admin\/claims\/(\d+)(?:\/(review|approve|reject))?$/))) {
      var c = find(db.claims, m[1]);
      if (!m[2]) return claimView(db, c);
      if (m[2] === "approve" && body.approvedAmount > c.amount) return { error: "Approved amount cannot exceed the claimed amount" };
      c.status = { review: "Under review", approve: "Approved", reject: "Rejected" }[m[2]];
      if (m[2] === "approve") c.approvedAmount = body.approvedAmount;
      c.version++; log(db, c, "admin", body.reason);
      return claimView(db, c);
    }
    if (path === "/admin/customers") {
      if (method === "POST") { db.customers.push(Object.assign({ id: nextId(db.customers) }, body)); return body; }
      return page(db.customers.filter(function (x) { return matches(q, x.name + " " + x.pan + " " + x.phone); }), q);
    }
    if (path === "/policy/calculate-premium") return premium(db, body);
    if ((m = path.match(/^\/(admin\/policies|policy-types)(?:\/(\d+))?$/))) {
      var isType = m[1] === "policy-types", list = isType ? db.types : db.policies;
      if (method === "GET") return isType ? list : page(policies.filter(function (p) {
        return matches(q, p.polno + " " + p.customerName) && (!q.get("status") || p.status === q.get("status"));
      }), q);
      if (method === "POST") {
        var item = Object.assign({ id: nextId(list) }, body);
        if (!isType) { // never reuse a number, even after a delete
          db.lastPolicy = Math.max(db.lastPolicy || 0, item.id - 1) + 1;
          item.id = db.lastPolicy;
          item.polno = "POL-DEMO-" + String(item.id).padStart(3, "0");
        }
        list.push(item);
        return item;
      }
      if (method === "PUT") return Object.assign(find(list, m[2]), body); // body carries no polno, so it stays the same
      var used = db.policies.some(function (p) { return isType ? p.typeId === Number(m[2]) : false; }) ||
        (!isType && db.claims.some(function (x) { return x.polId === Number(m[2]); }));
      if (used) return { error: "This record is still in use, so it cannot be deleted." };
      list.splice(list.indexOf(find(list, m[2])), 1);
      return {};
    }
    return { error: "Not available in the demo." };
  }

  var realFetch = window.fetch.bind(window);
  function fileAsDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  window.fetch = async function (url, options) {
    if (!localStorage.getItem("demo") || String(url).indexOf(API_ROOT) !== 0 || String(url).indexOf(API_ROOT + "/auth/") === 0) return realFetch(url, options);
    options = options || {};
    var u = new URL(url), db = load(), body = {};
    if (options.body instanceof FormData) {
      var claimPart = options.body.get("claim");
      if (claimPart) body = JSON.parse(typeof claimPart === "string" ? claimPart : await claimPart.text());
      body.attachments = await Promise.all(Array.from(options.body.getAll("documents") || []).map(async function (file, i) {
        return {
          id: i + 1,
          fileName: file.name,
          contentType: file.type,
          fileSize: file.size,
          dataUrl: await fileAsDataUrl(file)
        };
      }));
    } else if (options.body) {
      body = JSON.parse(options.body);
    }
    var data = route(db, options.method || "GET", u.pathname.replace("/api", ""), u.searchParams, body);
    if (/^\/api\/(?:admin|customer)\/claims\/\d+\/attachments\/\d+$/.test(u.pathname) && data && !data.error) {
      if (data.dataUrl) {
        var fileResponse = await realFetch(data.dataUrl);
        return new Response(await fileResponse.blob(), { status: 200, headers: { "Content-Type": data.contentType || "application/octet-stream" } });
      }
      return Promise.resolve(new Response("Demo claim document", { status: 200, headers: { "Content-Type": data.contentType || "text/plain" } }));
    }
    localStorage.setItem(KEY, JSON.stringify(db));
    return Promise.resolve(new Response(JSON.stringify(data), { status: 200, headers: { "Content-Type": "application/json" } }));
  };

  var pages = document.currentScript.src.replace(/js\/demo\.js.*/, "pages/");
  window.startDemo = function (role) {
    var admin = role === "admin";
    localStorage.setItem("demo", "yes");
    localStorage.setItem("token", "demo");
    localStorage.removeItem("refreshToken");
    localStorage.setItem("loggedIn", "yes");
    localStorage.setItem("loggedInUser", JSON.stringify({ id: 1, role: admin ? "admin" : "customer", username: admin ? "demo.staff" : "demo.customer", name: admin ? "Staff" : "Asha Mehta" }));
    location.href = pages + (admin ? "admin" : "customer") + "/dashboard.html";
  };
  window.resetDemo = function () { localStorage.removeItem(KEY); location.reload(); };
})();

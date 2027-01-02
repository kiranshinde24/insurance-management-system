// Home page extras: pop-ups, and keeping a signed-in visitor signed in.
(function () {
  document.querySelectorAll("[data-open]").forEach(function (button) {
    button.addEventListener("click", function () { document.getElementById(button.dataset.open).showModal(); });
  });
  document.querySelectorAll("dialog").forEach(function (box) {
    box.addEventListener("click", function (e) { if (e.target === box) box.close(); }); // click outside closes
  });
  // "Get a price" in a plan pop-up also picks that plan in the calculator, if the server lists it
  document.querySelectorAll("[data-plan]").forEach(function (link) {
    link.addEventListener("click", function () {
      link.closest("dialog").close();
      var wanted = link.dataset.plan.toLowerCase();
      var pill = Array.prototype.filter.call(document.querySelectorAll("#planPills label"), function (l) {
        return l.textContent.toLowerCase().indexOf(wanted) > -1;
      })[0];
      if (pill) pill.click();
    });
  });

  var user;
  try { user = localStorage.getItem("loggedIn") && JSON.parse(localStorage.getItem("loggedInUser")); } catch (e) { return; }
  if (!user) return;
  var dashboard = "pages/" + (user.role === "admin" ? "admin" : "customer") + "/dashboard.html";
  document.querySelectorAll(".demo-open").forEach(function (b) { b.hidden = true; });
  document.querySelectorAll('a[href="pages/login.html"], a[href="pages/customer/register.html"]').forEach(function (a) {
    a.href = dashboard;
    if (!a.closest(".price")) a.textContent = "My dashboard"; // "Save this quote" keeps its label
  });
})();

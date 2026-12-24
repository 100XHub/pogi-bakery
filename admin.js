(function () {
  var P = window.POGI;
  var filter = "all";
  var fresh = null;
  try { fresh = sessionStorage.getItem("pogi_last_order"); sessionStorage.removeItem("pogi_last_order"); } catch (e) {}
  var $ = function (s) { return document.querySelector(s); };

  function num(id) { return parseInt(String(id).replace(/\D/g, ""), 10) || 0; }

  function render() {
    var list = P.all().slice().sort(function (a, b) { return num(b.id) - num(a.id); });
    $("#s-all").textContent = list.length;
    $("#s-new").textContent = list.filter(function (o) { return o.status === "New"; }).length;
    $("#s-baking").textContent = list.filter(function (o) { return o.status === "Baking"; }).length;
    $("#s-ready").textContent = list.filter(function (o) { return o.status === "Ready for Pickup"; }).length;

    var shown = filter === "all" ? list : list.filter(function (o) { return o.status === filter; });
    var root = $("#orders");
    if (!shown.length) { root.innerHTML = '<div class="empty-admin">No orders in this view yet.</div>'; return; }
    root.innerHTML = shown.map(function (o) {
      var lines = (o.items || []).map(function (it) {
        return "<li><span>" + it.qty + " × " + P.esc(it.name) + "</span><span>" + P.dkk(it.price * it.qty) + "</span></li>";
      }).join("");
      var pills = P.STATUSES.map(function (s) {
        return '<button type="button" data-status="' + s + '" data-id="' + P.esc(o.id) + '" aria-pressed="' + (o.status === s) + '">' + s + "</button>";
      }).join("");
      return '<article class="order' + (o.id === fresh ? " fresh" : "") + '" data-order="' + P.esc(o.id) + '">' +
        '<div><div class="oid">' + P.esc(o.id) + "</div><h3>" + P.esc(o.name) + '</h3><div class="em">' + P.esc(o.email) + '</div><div class="ts">' + P.esc(P.fmtTime(o.createdAt)) + "</div>" +
        (o.sample ? '<span class="sample">Sample order</span>' : "") + "</div>" +
        '<div><div class="pickup-when">' + P.esc(o.pickup) + '</div><ul class="summary-lines" style="margin:0">' + lines + "</ul>" +
        (o.note ? '<div class="note">Note: ' + P.esc(o.note) + "</div>" : "") +
        '<div class="total-row" style="margin-top:10px"><span>Total</span><span>' + P.dkk(o.total) + "</span></div></div>" +
        '<div class="order-side"><span class="mail-status">Confirmation ' + P.esc(o.emailStatus || "Queued / Sent (Template)") + '</span><div class="pills" role="group" aria-label="Status for ' + P.esc(o.id) + '">' + pills + '</div><span class="status-now">Status: ' + P.esc(o.status) + "</span></div>" +
        "</article>";
    }).join("");
  }

  $("#orders").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-status]");
    if (!b) return;
    P.setStatus(b.dataset.id, b.dataset.status);
    fresh = null;
    render();
  });
  document.querySelector(".filters").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-filter]");
    if (!b) return;
    filter = b.dataset.filter;
    document.querySelectorAll(".chip").forEach(function (c) { c.setAttribute("aria-pressed", String(c === b)); });
    render();
  });
  window.addEventListener("storage", function (e) { if (!e.key || e.key === "pogi_orders_v1") render(); });
  render();
})();

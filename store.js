/* POGI shared order store (browser localStorage, template backend) */
(function () {
  var KEY = "pogi_orders_v1";
  var SEQ = "pogi_order_seq_v1";
  var PRODUCTS = {
    country: { id: "country", name: "POGI Country Sourdough", dk: "Landbrød", price: 65 },
    rye: { id: "rye", name: "Seeded Danish Rye & Spelt", dk: "Kernerugbrød", price: 70 },
    cardamom: { id: "cardamom", name: "Cardamom Sourdough Bun", dk: "Kardemommesnurrer", price: 42 }
  };
  var STATUSES = ["New", "Baking", "Ready for Pickup"];

  function read() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || "null"); return Array.isArray(v) ? v : null; }
    catch (e) { return null; }
  }
  function write(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
  }
  function daysAgo(n, h, m) {
    var d = new Date(); d.setDate(d.getDate() - n); d.setHours(h, m, 0, 0); return d;
  }
  function seed() {
    var samples = [
      { id: "POGI-1045", createdAt: daysAgo(1, 9, 12).toISOString(), name: "Mette Sørensen", email: "mette.sorensen@example.com",
        items: [{ id: "rye", qty: 2 }, { id: "cardamom", qty: 3 }], pickupOffset: 1, note: "", status: "Ready for Pickup", sample: true },
      { id: "POGI-1046", createdAt: daysAgo(1, 18, 40).toISOString(), name: "Freja Holm", email: "freja.holm@example.com",
        items: [{ id: "country", qty: 1 }, { id: "rye", qty: 1 }, { id: "cardamom", qty: 2 }], pickupOffset: 1, note: "Please slice the country loaf.", status: "Baking", sample: true },
      { id: "POGI-1047", createdAt: daysAgo(0, 7, 5).toISOString(), name: "Astrid Møller", email: "astrid.moller@example.com",
        items: [{ id: "country", qty: 1 }, { id: "rye", qty: 1 }, { id: "cardamom", qty: 2 }], pickupOffset: 2, note: "Leave at the hatch.", status: "New", sample: true }
    ];
    samples.forEach(function (o) {
      o.items = o.items.map(function (it) { var p = PRODUCTS[it.id]; return { id: it.id, name: p.name, dk: p.dk, qty: it.qty, price: p.price }; });
      o.total = total(o.items);
      var slot = pickupSlots(o.pickupOffset + 3)[Math.min(o.pickupOffset, 1)];
      o.pickup = slot ? slot.label : "Next morning 08:00–11:00";
      o.pickupValue = slot ? slot.value : "";
      delete o.pickupOffset;
      o.emailStatus = "Queued / Sent (Template)";
    });
    write(samples);
    try { if (!localStorage.getItem(SEQ)) localStorage.setItem(SEQ, "1047"); } catch (e) {}
    return samples;
  }
  function all() {
    var list = read();
    if (!list) list = seed();
    return list;
  }
  function total(items) {
    return items.reduce(function (s, it) { return s + it.price * it.qty; }, 0);
  }
  function nextId() {
    var n = 1047;
    try { n = parseInt(localStorage.getItem(SEQ) || "1047", 10) || 1047; } catch (e) {}
    all().forEach(function (o) { var k = parseInt(String(o.id).replace(/\D/g, ""), 10); if (k > n) n = k; });
    n += 1;
    try { localStorage.setItem(SEQ, String(n)); } catch (e) {}
    return "POGI-" + n;
  }
  function add(order) {
    var list = all();
    order.id = nextId();
    order.createdAt = new Date().toISOString();
    order.status = "New";
    order.emailStatus = "Queued / Sent (Template)";
    order.total = total(order.items);
    list.push(order);
    write(list);
    return order;
  }
  function setStatus(id, status) {
    if (STATUSES.indexOf(status) < 0) return;
    var list = all();
    list.forEach(function (o) { if (o.id === id) o.status = status; });
    write(list);
  }

  /* Pickup windows: mornings, bakery closed Mondays */
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function pickupSlots(count) {
    count = count || 6;
    var out = [];
    var today = new Date(); today.setHours(0, 0, 0, 0);
    for (var i = 1; out.length < count && i < 21; i++) {
      var d = new Date(today); d.setDate(today.getDate() + i);
      var dow = d.getDay();
      if (dow === 1) continue;
      var win = (dow === 6 || dow === 0) ? "08:00–12:00" : "08:00–11:00";
      var prefix = i === 1 ? "Tomorrow" : DAYS[dow];
      var dateStr = d.getDate() + " " + MON[d.getMonth()];
      var iso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      out.push({ value: iso + " " + win, label: prefix + " · " + dateStr + " · " + win, short: prefix + " · " + dateStr + " · " + win });
    }
    return out;
  }
  function dkk(n) { return n + " DKK"; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtTime(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return "";
    return d.getDate() + " " + MON[d.getMonth()] + ", " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }

  window.POGI = { PRODUCTS: PRODUCTS, STATUSES: STATUSES, all: all, add: add, setStatus: setStatus, total: total, pickupSlots: pickupSlots, dkk: dkk, esc: esc, fmtTime: fmtTime };
})();

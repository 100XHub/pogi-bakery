(function () {
  var P = window.POGI;
  var qty = { country: 0, rye: 0, cardamom: 0 };
  var MAX = 20;

  if (location.hash === "#admin") { location.replace("admin.html"); return; }

  var $ = function (s) { return document.querySelector(s); };
  var items = function () {
    return Object.keys(qty).filter(function (k) { return qty[k] > 0; }).map(function (k) {
      var p = P.PRODUCTS[k]; return { id: k, name: p.name, dk: p.dk, qty: qty[k], price: p.price };
    });
  };
  var count = function () { return qty.country + qty.rye + qty.cardamom; };

  function render() {
    document.querySelectorAll(".product").forEach(function (card) {
      var id = card.dataset.id, q = qty[id];
      card.querySelector("output").textContent = q;
      card.querySelector('[data-step="-1"]').disabled = q <= 0;
      card.querySelector('[data-step="1"]').disabled = q >= MAX;
      card.classList.toggle("has", q > 0);
    });
    var list = items(), total = P.total(list);
    var ul = $("#summary-lines");
    ul.innerHTML = list.map(function (it) {
      return "<li><span>" + it.qty + " × " + P.esc(it.name) + "</span><span>" + P.dkk(it.price * it.qty) + "</span></li>";
    }).join("");
    $("#summary-empty").hidden = list.length > 0;
    $("#summary-total").textContent = P.dkk(total);
    $("#btn-total").textContent = P.dkk(total);
    $("#mobile-total").textContent = count() + (count() === 1 ? " piece" : " pieces") + " · " + P.dkk(total);
    document.body.classList.toggle("has-cart", count() > 0 && $("#confirmation").hidden);
    if (list.length) $("#items-err").style.display = "none";
  }

  $("#products").addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-step]");
    if (!btn) return;
    var id = btn.closest(".product").dataset.id;
    qty[id] = Math.max(0, Math.min(MAX, qty[id] + parseInt(btn.dataset.step, 10)));
    render();
  });

  var slots = P.pickupSlots(6);
  $("#slot").innerHTML = slots.map(function (s) { return '<option value="' + P.esc(s.value) + '">' + P.esc(s.label) + "</option>"; }).join("");

  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
  function setInvalid(id, bad) { document.getElementById(id).classList.toggle("invalid", bad); }

  ["name", "email"].forEach(function (f) {
    $("#" + f).addEventListener("input", function () { setInvalid("f-" + f, false); });
  });

  function linesHtml(list) {
    return list.map(function (it) {
      return "<li><span>" + it.qty + " × " + P.esc(it.name) + "</span><span>" + P.dkk(it.price * it.qty) + "</span></li>";
    }).join("");
  }

  function showConfirmation(o) {
    $("#confirm-lead").textContent = "A confirmation preview is ready for " + o.email + ". Collect it in Nørrebro.";
    $("#confirm-id").textContent = o.id;
    $("#confirm-meta").textContent = o.name + " · " + o.pickup;
    $("#confirm-lines").innerHTML = linesHtml(o.items);
    $("#confirm-total").textContent = P.dkk(o.total);
    $("#confirm-note").textContent = o.note ? "Note: " + o.note : "";
    $("#mail-to").textContent = o.email;
    $("#mail-subject").textContent = "Your POGI order " + o.id + " is confirmed";
    $("#mail-kicker").textContent = "Your POGI order " + o.id + " is confirmed";
    $("#mail-hello").textContent = "Tak, " + o.name + ".";
    $("#mail-intro").textContent = "Your order " + o.id + " is confirmed. We will have it ready at the hatch.";
    $("#mail-lines").innerHTML = o.items.map(function (it) {
      return "<li><span>" + it.qty + " × " + P.esc(it.name) + " (" + P.esc(it.dk) + ")</span><span>" + P.dkk(it.price * it.qty) + "</span></li>";
    }).join("");
    $("#mail-total").textContent = P.dkk(o.total);
    $("#mail-pickup").textContent = "Pickup: " + o.pickup;
    $("#storefront").hidden = true;
    $("#confirmation").hidden = false;
    document.body.classList.remove("has-cart");
    window.scrollTo({ top: 0, behavior: "smooth" });
    try { sessionStorage.setItem("pogi_last_order", o.id); } catch (e) {}
  }

  $("#order-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("#name").value.trim();
    var email = $("#email").value.trim();
    var slotVal = $("#slot").value;
    var badName = !name, badEmail = !validEmail(email), badSlot = !slotVal;
    setInvalid("f-name", badName);
    setInvalid("f-email", badEmail);
    setInvalid("f-slot", badSlot);
    var list = items();
    if (!list.length) { $("#items-err").style.display = "block"; }
    if (badName || badEmail || badSlot || !list.length) {
      var first = badName ? "#name" : badEmail ? "#email" : badSlot ? "#slot" : "#products";
      document.querySelector(first).scrollIntoView({ behavior: "smooth", block: "center" });
      if (first !== "#products") document.querySelector(first).focus({ preventScroll: true });
      return;
    }
    var slot = slots.filter(function (s) { return s.value === slotVal; })[0];
    var order = P.add({
      name: name, email: email, items: list,
      pickup: slot ? slot.label : slotVal, pickupValue: slotVal,
      note: $("#note").value.trim()
    });
    showConfirmation(order);
  });

  $("#another").addEventListener("click", function () {
    qty = { country: 0, rye: 0, cardamom: 0 };
    $("#order-form").reset();
    $("#slot").selectedIndex = 0;
    $("#confirmation").hidden = true;
    $("#storefront").hidden = false;
    render();
    document.getElementById("order").scrollIntoView({ behavior: "smooth" });
  });

  render();
})();

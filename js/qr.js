// ---------- Make a QR code drawn on a canvas ----------
function makeQRCanvas(text, size) {
  const qr = qrcode(0, "M");   // auto type, medium error correction
  qr.addData(text);
  qr.make();

  const count = qr.getModuleCount();
  const margin = 4;                       // white border around the QR
  const total = count + margin * 2;
  const cell = Math.max(1, Math.floor(size / total));

  const canvas = document.createElement("canvas");
  canvas.width = cell * total;
  canvas.height = cell * total;

  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#000000";
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) {
        ctx.fillRect((col + margin) * cell, (row + margin) * cell, cell, cell);
      }
    }
  }
  return canvas;
}

// ---------- Expiration date as text, e.g. "Nov 20, 2026" ----------
function formatExpiryText(isoDate) {
  const parts = String(isoDate || "").split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return "No expiry date";
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return months[parts[1] - 1] + " " + parts[2] + ", " + parts[0];
}

// Shorten text with "..." so it fits inside a given width
function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(cut + "...").width > maxWidth) cut = cut.slice(0, -1);
  return cut.trim() + "...";
}

// ---------- The full label: QR code + expiration date + product name + code ----------
// Because everything is drawn on ONE picture, the expiration date is also on the
// downloaded PNG and on the printed label.
function makeQRLabelCanvas(p, size) {
  const qrCanvas = makeQRCanvas(p.code, size);
  const w = qrCanvas.width;
  const textHeight = Math.round(w * 0.36);

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = qrCanvas.height + textHeight;

  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(qrCanvas, 0, 0);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#000000";
  const x = w / 2;
  const maxWidth = w * 0.92;
  let y = qrCanvas.height - Math.round(w * 0.02);

  // 1) Expiration date (the most important line, so it is the biggest)
  const expSize = Math.round(w * 0.088);
  ctx.font = "bold " + expSize + "px Arial, Helvetica, sans-serif";
  ctx.fillText(fitText(ctx, "EXP: " + formatExpiryText(p.expiryDate), maxWidth), x, y + expSize * 0.6);
  y += Math.round(expSize * 1.45);

  // 2) Product name
  const nameSize = Math.round(w * 0.066);
  ctx.font = "bold " + nameSize + "px Arial, Helvetica, sans-serif";
  ctx.fillText(fitText(ctx, p.name, maxWidth), x, y + nameSize * 0.5);
  y += Math.round(nameSize * 1.35);

  // 3) Product code
  const codeSize = Math.round(w * 0.054);
  ctx.fillStyle = "#444444";
  ctx.font = codeSize + "px Arial, Helvetica, sans-serif";
  ctx.fillText(p.code, x, y + codeSize * 0.5);

  return canvas;
}

// ---------- Show the QR popup for a product ----------
function showQR(productId) {
  const p = getData("products", []).find(item => item.id === productId);
  if (!p) return;

  closeQR(); // remove an old popup if there is one

  const canvas = makeQRLabelCanvas(p, 420);

  const overlay = document.createElement("div");
  overlay.id = "qrModal";
  overlay.className = "modal-backdrop";
  overlay.innerHTML = `
    <div class="modal qr-modal">
      <div class="modal-head">
        <h3>Product QR code</h3>
        <button class="modal-close" id="qrX" aria-label="Close">${icon("x")}</button>
      </div>
      <div id="qrHolder"></div>
      <p class="qr-hint">Print this label and stick it on the product. It already shows the expiration date.</p>
      <div class="qr-actions">
        <button class="btn btn-primary btn-small" id="qrDownload">${icon("download")} Download PNG</button>
        <button class="btn btn-outline btn-small" id="qrPrint">${icon("printer")} Print</button>
        <button class="btn btn-soft btn-small" id="qrClose">Close</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  document.getElementById("qrHolder").appendChild(canvas);

  const dataUrl = canvas.toDataURL("image/png");

  document.getElementById("qrDownload").addEventListener("click", function () {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = p.code + ".png";
    a.click();
  });

  document.getElementById("qrPrint").addEventListener("click", function () {
    const w = window.open("", "_blank");
    w.document.write(`
      <html>
        <head><title>${escapeHtml(p.code)}</title></head>
        <body style="text-align:center;font-family:Arial;margin:0;">
          <img src="${dataUrl}" style="width:300px;">
        </body>
      </html>
    `);
    w.document.close();
    setTimeout(function () { w.focus(); w.print(); }, 300);
  });

  document.getElementById("qrClose").addEventListener("click", closeQR);
  document.getElementById("qrX").addEventListener("click", closeQR);
  overlay.addEventListener("click", function (e) { if (e.target === overlay) closeQR(); });
}

function closeQR() {
  const m = document.getElementById("qrModal");
  if (m) m.remove();
}
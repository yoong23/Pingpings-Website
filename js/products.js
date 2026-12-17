// ---------- PRODUCTS PAGE ----------
const PRODUCT_CATEGORIES = ["Tinapa", "Dried Fish", "Pasalubong", "Snacks"];
function renderProducts() {
  const isAdmin = currentUser.role === "admin";
  const products = getData("products", []);

  let table;
  if (products.length === 0) {
    table = emptyState("package", "No products yet", isAdmin ? "Add a product to get started." : "Products will appear here once the owner adds them.");
  } else {
    const rows = products.map(p => {
      const st = getStockStatus(p);
      return `
        <tr>
          <td>${productCell(p)}</td>
          <td>${escapeHtml(p.category)}</td>
          <td>₱${Number(p.price).toFixed(2)}</td>
          <td>${p.initialStock}</td>
          <td><strong>${p.currentStock}</strong></td>
          <td>${escapeHtml(p.expiryDate)}</td>
          <td>${badge(st.label, st.css)}</td>
          ${isAdmin ? `
          <td>
            <div class="row-actions">
              <button class="icon-button" title="QR code" onclick="showQR(${p.id})">${icon("qr-code")}</button>
              <button class="icon-button" title="Edit" onclick="showProductForm(${p.id})">${icon("square-pen")}</button>
              <button class="icon-button" title="Delete" onclick="deleteProduct(${p.id})">${icon("trash-2")}</button>
            </div>
          </td>` : ""}
        </tr>`;
    }).join("");

    table = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Product</th><th>Category</th><th>Price</th><th>Initial</th>
              <th>Current</th><th>Expiry</th><th>Status</th>${isAdmin ? "<th>Actions</th>" : ""}
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
  }

  // The Add/Edit form is for Admin only
  const formHtml = isAdmin ? `
    <div id="productFormBox" class="panel form-panel hidden" style="margin-bottom:18px;">
      <h3 id="formTitle">Add Product</h3>
      <p class="sub">A unique code and QR label are created automatically for new products.</p>
      <form id="productForm" onsubmit="saveProduct(event)">
        <input type="hidden" id="pId">
        <div class="form-grid">
          <div class="field">
            <label>Product name</label>
            <input type="text" id="pName" required>
          </div>
          <div class="field">
            <label>Category</label>
            <div class="combo">
              <input type="text" id="pCategory" autocomplete="off" placeholder="Type or select a category" required
                onfocus="openCategoryList()" onclick="openCategoryList()" oninput="filterCategoryList()" onkeydown="categoryKeydown(event)">
              <button type="button" class="combo-toggle" tabindex="-1" aria-label="Show categories" onclick="toggleCategoryList()">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
              </button>
              <ul id="pCategoryList" class="combo-list hidden" role="listbox">
                ${PRODUCT_CATEGORIES.map(c => `<li role="option" onclick="pickCategory('${c}')">${c}</li>`).join("")}
              </ul>
            </div>
          </div>
          <div class="field">
            <label>Price (₱)</label>
            <input type="number" id="pPrice" min="0" step="0.01" required>
          </div>
          <div class="field">
            <label>Initial stock</label>
            <input type="number" id="pStock" min="0" step="1" required>
          </div>
          <div class="field">
            <label>Expiry date</label>
            <input type="date" id="pExpiry" required>
          </div>
          <div class="field">
            <label>Description</label>
            <input type="text" id="pDesc">
          </div>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-outline" onclick="hideProductForm()">Cancel</button>
          <button type="submit" class="btn btn-primary">Save product ${icon("arrow-right")}</button>
        </div>
      </form>
    </div>
  ` : "";

  document.getElementById("pageContent").innerHTML = `
    ${formHtml}
    <div class="panel">
      <div class="toolbar">
        <input id="productSearch" placeholder="Search by name, code or category…" oninput="filterProductRows()">
        <div class="spacer"></div>
        <span class="muted" id="productCount">${products.length} products</span>
        ${isAdmin ? `<button class="btn btn-primary btn-small" onclick="showProductForm()">${icon("plus")} Add product</button>` : ""}
      </div>
      ${table}
    </div>
  `;
}

// ---------- Category combo box (type your own OR pick from the list) ----------
function openCategoryList() {
  filterCategoryList();
}

function closeCategoryList() {
  const list = document.getElementById("pCategoryList");
  if (list) {
    list.classList.add("hidden");
    list.querySelectorAll("li").forEach(li => li.classList.remove("active"));
  }
}

function toggleCategoryList() {
  const list = document.getElementById("pCategoryList");
  if (list.classList.contains("hidden")) {
    // Show every category when opened with the arrow
    list.querySelectorAll("li").forEach(li => li.classList.remove("hidden"));
    list.classList.remove("hidden");
    document.getElementById("pCategory").focus();
  } else {
    closeCategoryList();
  }
}

// Show only the categories that match what has been typed
function filterCategoryList() {
  const term = document.getElementById("pCategory").value.trim().toLowerCase();
  const list = document.getElementById("pCategoryList");
  let visible = 0;
  list.querySelectorAll("li").forEach(li => {
    const match = li.textContent.toLowerCase().includes(term);
    li.classList.toggle("hidden", !match);
    li.classList.remove("active");
    if (match) visible++;
  });
  list.classList.toggle("hidden", visible === 0);
}

function pickCategory(name) {
  document.getElementById("pCategory").value = name;
  closeCategoryList();
}

// Arrow keys / Enter / Escape support
function categoryKeydown(e) {
  const list = document.getElementById("pCategoryList");
  const items = [...list.querySelectorAll("li:not(.hidden)")];
  const current = items.findIndex(li => li.classList.contains("active"));

  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if (list.classList.contains("hidden")) filterCategoryList();
    const visible = [...list.querySelectorAll("li:not(.hidden)")];
    if (visible.length === 0) return;
    visible.forEach(li => li.classList.remove("active"));
    const step = e.key === "ArrowDown" ? 1 : -1;
    const next = (current + step + visible.length) % visible.length;
    visible[next].classList.add("active");
  } else if (e.key === "Enter" && current >= 0 && !list.classList.contains("hidden")) {
    e.preventDefault();
    pickCategory(items[current].textContent);
  } else if (e.key === "Escape") {
    closeCategoryList();
  }
}

// Close the list when clicking anywhere outside the combo box
if (!window.__categoryComboBound) {
  window.__categoryComboBound = true;
  document.addEventListener("click", e => {
    if (!e.target.closest(".combo")) closeCategoryList();
  });
}

// Simple live search over the rendered rows
function filterProductRows() {
  const term = document.getElementById("productSearch").value.trim().toLowerCase();
  let shown = 0;
  document.querySelectorAll("#pageContent tbody tr").forEach(tr => {
    const match = tr.textContent.toLowerCase().includes(term);
    tr.classList.toggle("hidden", !match);
    if (match) shown++;
  });
  document.getElementById("productCount").textContent = shown + " products";
}

// ---------- Show / hide the form ----------
function showProductForm(id) {
  document.getElementById("productFormBox").classList.remove("hidden");
  document.getElementById("productForm").reset();
  closeCategoryList();
  document.getElementById("pId").value = "";
  document.getElementById("pStock").disabled = false;
  document.getElementById("formTitle").textContent = "Add Product";

  // If an id was given, we are editing
  if (id) {
    const p = getData("products", []).find(item => item.id === id);
    if (!p) return;

    document.getElementById("formTitle").textContent = "Edit Product (" + p.code + ")";
    document.getElementById("pId").value = p.id;
    document.getElementById("pName").value = p.name;
    document.getElementById("pCategory").value = p.category;
    document.getElementById("pPrice").value = p.price;
    document.getElementById("pStock").value = p.initialStock;
    document.getElementById("pStock").disabled = true; // stock changes only via Stock-In / Stock-Out
    document.getElementById("pExpiry").value = p.expiryDate;
    document.getElementById("pDesc").value = p.description;
  }

  document.getElementById("productFormBox").scrollIntoView({ behavior: "smooth" });
}

function hideProductForm() {
  document.getElementById("productFormBox").classList.add("hidden");
}

// ---------- Is this product already in the list? ----------
// Names are compared ignoring capital letters, accents, punctuation and extra spaces.
function normalizeProductName(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// How many letters have to change to turn one word into the other (catches typos like "banguss")
function editDistance(a, b) {
  const row = [];
  for (let j = 0; j <= b.length; j++) row[j] = j;
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = temp;
    }
  }
  return row[b.length];
}

// "same" = the same product written the same way, "similar" = close enough to double-check
function compareProductNames(a, b) {
  const x = normalizeProductName(a);
  const y = normalizeProductName(b);
  if (!x || !y) return null;

  if (x === y || x.replace(/ /g, "") === y.replace(/ /g, "")) return "same";
  if (x.split(" ").sort().join(" ") === y.split(" ").sort().join(" ")) return "same";   // "dried squid" = "squid dried"

  const maxLen = Math.max(x.length, y.length);
  const minLen = Math.min(x.length, y.length);
  if (minLen >= 4 && editDistance(x, y) <= (maxLen >= 8 ? 2 : 1)) return "similar";     // typos: banguss, bangos

  // One name is fully inside the other, word by word: "bangus" and "smoked bangus"
  const xw = x.split(" "), yw = y.split(" ");
  const [short, long] = xw.length <= yw.length ? [xw, yw] : [yw, xw];
  if (short.some(w => w.length >= 4) && short.every(w => long.includes(w))) return "similar";

  return null;
}

function findDuplicateProducts(name, products, ignoreId) {
  let same = null;
  const similar = [];
  products.forEach(item => {
    if (item.id === ignoreId) return;
    const result = compareProductNames(name, item.name);
    if (result === "same" && !same) same = item;
    else if (result === "similar") similar.push(item);
  });
  return { same: same, similar: similar };
}

function duplicateRow(item) {
  return `
    <li>
      <strong>${escapeHtml(item.name)}</strong>
      <span>${escapeHtml(item.code)} &middot; ${escapeHtml(item.category)} &middot; ${item.currentStock} in stock</span>
    </li>`;
}

// Pop-up: this exact product is already in the list, so it is NOT added again
function showDuplicateBlocked(item) {
  openModal("Product already added", `
    <div class="dup-box">
      <p><strong>&ldquo;${escapeHtml(item.name)}&rdquo;</strong> has already been added to your product list, so it was not saved again. This keeps the same product from being registered twice.</p>
      <ul class="dup-list">${duplicateRow(item)}</ul>
      <p class="dup-tip">Received more of it? Record it in <strong>Stock-in</strong> instead of adding a new product.</p>
    </div>
    <div class="form-actions">
      <button type="button" class="btn btn-outline" onclick="closeModal()">OK, go back</button>
      <button type="button" class="btn btn-primary" onclick="closeModal(); navigate('stockin')">Go to Stock-in</button>
    </div>`, "dup-modal");
}

// Pop-up: a product with a very similar name exists, ask before adding
let pendingProduct = null;

function showSimilarWarning(items, values) {
  pendingProduct = values;
  openModal("Similar product found", `
    <div class="dup-box">
      <p>A similar product is already in your list. Please check that you are not adding the <strong>same product twice</strong>.</p>
      <ul class="dup-list">${items.slice(0, 3).map(duplicateRow).join("")}</ul>
    </div>
    <div class="form-actions">
      <button type="button" class="btn btn-outline" onclick="closeModal()">Go back</button>
      <button type="button" class="btn btn-primary" onclick="closeModal(); commitPendingProduct()">It is different, add anyway</button>
    </div>`, "dup-modal");
}

function commitPendingProduct() {
  if (pendingProduct) {
    const values = pendingProduct;
    pendingProduct = null;
    commitProduct(values);
  }
}

// ---------- Save (Add or Edit) ----------
function saveProduct(e) {
  e.preventDefault();

  const products = getData("products", []);
  const id = document.getElementById("pId").value;

  const name = document.getElementById("pName").value.trim().replace(/\s+/g, " ");
  let category = document.getElementById("pCategory").value.trim().replace(/\s+/g, " ");
  if (!category) { toast("Please enter a category."); return; }
  // If it matches a preset ignoring upper/lower case (e.g. "tinapa"), use the preset spelling
  const preset = PRODUCT_CATEGORIES.find(c => c.toLowerCase() === category.toLowerCase());
  if (preset) category = preset;

  const values = {
    id: id ? Number(id) : null,
    name: name,
    category: category,
    price: parseFloat(document.getElementById("pPrice").value),
    stock: parseInt(document.getElementById("pStock").value, 10),
    expiryDate: document.getElementById("pExpiry").value,
    description: document.getElementById("pDesc").value.trim()
  };

  // Do not register the same product twice (not checked when an edit keeps the same name)
  const current = values.id ? products.find(item => item.id === values.id) : null;
  if (!current || current.name !== name) {
    const found = findDuplicateProducts(name, products, values.id);
    if (found.same) { showDuplicateBlocked(found.same); return; }
    if (found.similar.length > 0) { showSimilarWarning(found.similar, values); return; }
  }

  commitProduct(values);
}

function commitProduct(values) {
  const products = getData("products", []);
  let newProductId = null; // will hold the id only when a NEW product is added

  if (values.id) {
    // ----- EDIT -----
    const p = products.find(item => item.id === values.id);
    p.name = values.name;
    p.category = values.category;
    p.price = values.price;
    p.expiryDate = values.expiryDate;
    p.description = values.description;
  } else {
    // ----- ADD -----
    const newId = products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;

    products.push({
      id: newId,
      code: "PP-" + String(newId).padStart(4, "0"), // unique code, used for the QR
      name: values.name,
      category: values.category,
      price: values.price,
      initialStock: values.stock,
      currentStock: values.stock,
      expiryDate: values.expiryDate,
      description: values.description
    });
    newProductId = newId;
  }

  setData("products", products);
  renderProducts();
  toast(values.id ? "Product updated." : "Product saved.");

  // SRS: after saving a new product, generate its QR code
  if (newProductId) showQR(newProductId);
}

// ---------- Delete ----------
function deleteProduct(id) {
  if (!confirm("Delete this product? This cannot be undone.")) return;

  const products = getData("products", []).filter(p => p.id !== id);
  setData("products", products);
  renderProducts();
  toast("Product deleted.");
}
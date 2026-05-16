/* ════════════════════════════════════
   app.js — Hira Store Main Logic
════════════════════════════════════ */

// ══════════════════════════════════════
//  STATE
// ══════════════════════════════════════
let state = {
  currentUser: null,
  products: [],
  users: [],
  recentSales: [],
  currentFilter: "all",
  currentBuyProduct: null
};

// ══════════════════════════════════════
//  INIT
// ══════════════════════════════════════
function init() {
  // Load data from localStorage or defaults
  state.products = loadStorage("hs_products", defaultProducts);
  state.users = loadStorage("hs_users", defaultUsers);
  state.recentSales = loadStorage("hs_sales", defaultRecentSales);

  // Check session
  const savedSession = sessionStorage.getItem("hs_session");
  if (savedSession) {
    try {
      state.currentUser = JSON.parse(savedSession);
      updateNavUser();
    } catch(e) {}
  }

  // Render products
  renderProducts();

  // Nav links click
  document.querySelectorAll(".nav-link[data-page]").forEach(link => {
    link.addEventListener("click", e => {
      e.preventDefault();
      const page = link.getAttribute("data-page");
      showPage(page);
    });
  });

  // Brand click → home
  document.querySelector(".brand-logo").addEventListener("click", () => showPage("home"));

  // Show home by default
  showPage("home");
}

// ══════════════════════════════════════
//  STORAGE
// ══════════════════════════════════════
function loadStorage(key, fallback) {
  try {
    const d = localStorage.getItem(key);
    return d ? JSON.parse(d) : fallback;
  } catch { return fallback; }
}

function saveStorage(key, data) {
  try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
}

// ══════════════════════════════════════
//  ROUTING / PAGES
// ══════════════════════════════════════
function showPage(name) {
  // Hide all pages
  document.querySelectorAll(".page").forEach(p => {
    p.classList.remove("active");
    p.classList.add("hidden");
  });

  // Update nav active
  document.querySelectorAll(".nav-link").forEach(l => l.classList.remove("active"));
  const activeLink = document.querySelector(`.nav-link[data-page="${name}"]`);
  if (activeLink) activeLink.classList.add("active");

  // Redirect purchases/admin if not logged in
  if (name === "purchases" && !state.currentUser) {
    showToast("يرجى تسجيل الدخول أولاً", "info");
    name = "login";
  }

  if (name === "admin") {
    if (!state.currentUser) { showToast("يرجى تسجيل الدخول", "error"); showPage("login"); return; }
    if (!state.currentUser.isAdmin) { showToast("ليس لديك صلاحية الوصول", "error"); showPage("home"); return; }
    renderAdminStats();
    renderAdminProducts();
    renderAdminUsers();
  }

  if (name === "purchases") {
    renderPurchases();
  }

  if (name === "products") {
    renderProducts();
  }

  const page = document.getElementById(`page-${name}`);
  if (page) {
    page.classList.remove("hidden");
    page.classList.add("active");
  }

  // Close mobile menu
  document.getElementById("navLinks").classList.remove("open");
}

function toggleMobileMenu() {
  document.getElementById("navLinks").classList.toggle("open");
}

// ══════════════════════════════════════
//  AUTH
// ══════════════════════════════════════
function switchAuthTab(tab) {
  document.querySelectorAll(".auth-tab").forEach(t => t.classList.remove("active"));
  document.querySelectorAll(".auth-form").forEach(f => f.classList.add("hidden"));

  if (tab === "manual") {
    document.querySelectorAll(".auth-tab")[0].classList.add("active");
    document.getElementById("authManual").classList.remove("hidden");
  } else {
    document.querySelectorAll(".auth-tab")[1].classList.add("active");
    document.getElementById("authDiscord").classList.remove("hidden");
  }
}

function manualLogin() {
  const discordId = document.getElementById("loginDiscordId").value.trim();
  const username = document.getElementById("loginUsername").value.trim();

  if (!discordId || !username) {
    showToast("يرجى ملء جميع الحقول", "error");
    return;
  }

  // Find existing user or create new one
  let user = state.users.find(u => u.discordId === discordId);

  if (!user) {
    // Create new user
    user = {
      discordId,
      username,
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=6378ff&color=fff&bold=true`,
      coins: 0,
      purchases: [],
      isAdmin: DISCORD_CONFIG.adminUserIds.includes(discordId)
    };
    state.users.push(user);
    saveStorage("hs_users", state.users);
    showToast(`مرحباً ${username}! تم إنشاء حسابك 🎉`, "success");
  } else {
    // Update avatar if not set
    if (!user.avatar) {
      user.avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=6378ff&color=fff&bold=true`;
    }
    showToast(`أهلاً بعودتك ${user.username}!`, "success");
  }

  state.currentUser = user;
  sessionStorage.setItem("hs_session", JSON.stringify(user));

  updateNavUser();
  showPage("products");
}

function discordLogin() {
  // In production: redirect to Discord OAuth2
  const params = new URLSearchParams({
    client_id: DISCORD_CONFIG.botClientId,
    redirect_uri: window.location.origin + "/callback",
    response_type: "code",
    scope: "identify guilds.members.read"
  });
  showToast("في البيئة الحقيقية سيتم توجيهك لديسكورد", "info");
  // window.location.href = `https://discord.com/api/oauth2/authorize?${params}`;
}

function logout() {
  state.currentUser = null;
  sessionStorage.removeItem("hs_session");
  updateNavUser();
  showToast("تم تسجيل الخروج", "info");
  showPage("home");
}

function updateNavUser() {
  const user = state.currentUser;
  const navUser = document.getElementById("navUser");
  const navLoginBtn = document.getElementById("navLoginBtn");
  const adminNavItem = document.getElementById("adminNavItem");

  if (user) {
    navUser.classList.remove("hidden");
    navLoginBtn.classList.add("hidden");

    document.getElementById("navUsername").textContent = user.username;
    document.getElementById("navCoins").textContent = user.coins.toLocaleString("ar");

    const img = document.getElementById("navAvatarImg");
    if (user.avatar) {
      img.src = user.avatar;
      img.style.display = "block";
    }

    // Admin nav
    if (user.isAdmin) {
      adminNavItem.classList.remove("hidden");
    } else {
      adminNavItem.classList.add("hidden");
    }
  } else {
    navUser.classList.add("hidden");
    navLoginBtn.classList.remove("hidden");
    adminNavItem.classList.add("hidden");
  }
}

function syncCurrentUserCoins() {
  if (!state.currentUser) return;
  const u = state.users.find(u => u.discordId === state.currentUser.discordId);
  if (u) {
    state.currentUser.coins = u.coins;
    state.currentUser.purchases = u.purchases;
    sessionStorage.setItem("hs_session", JSON.stringify(state.currentUser));
    document.getElementById("navCoins").textContent = u.coins.toLocaleString("ar");
  }
}

// ══════════════════════════════════════
//  PRODUCTS
// ══════════════════════════════════════
const catIcons = {
  bots: "fa-robot",
  roles: "fa-shield-halved",
  digital: "fa-gem"
};

const catLabels = {
  bots: "بوتات",
  roles: "أدوار",
  digital: "رقمي"
};

const catClass = {
  bots: "cat-bots",
  roles: "cat-roles",
  digital: "cat-digital"
};

const catEmojiFallback = {
  bots: "🤖",
  roles: "🛡️",
  digital: "💎"
};

function renderProducts() {
  const grid = document.getElementById("productsGrid");
  const filtered = state.currentFilter === "all"
    ? state.products
    : state.products.filter(p => p.category === state.currentFilter);

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
      <i class="fas fa-box-open"></i>
      <p>لا توجد منتجات في هذا التصنيف</p>
    </div>`;
    return;
  }

  grid.innerHTML = filtered.map((p, i) => `
    <div class="product-card" style="animation-delay:${i * 0.05}s" onclick="openBuyModal('${p.id}')">
      <div class="product-img">
        ${p.image
          ? `<img src="${escHtml(p.image)}" alt="${escHtml(p.name)}" onerror="this.style.display='none';this.nextSibling.style.display='flex'" /><span style="display:none;align-items:center;justify-content:center;width:100%;height:100%;font-size:3rem">${escHtml(p.emoji || catEmojiFallback[p.category])}</span>`
          : `<span>${escHtml(p.emoji || catEmojiFallback[p.category])}</span>`
        }
      </div>
      <div class="product-body">
        <div class="product-cat ${catClass[p.category]}">
          <i class="fas ${catIcons[p.category]}"></i>
          ${catLabels[p.category]}
        </div>
        <div class="product-name">${escHtml(p.name)}</div>
        <div class="product-desc">${escHtml(p.desc)}</div>
        <div class="product-footer">
          <div class="product-price">
            <i class="fas fa-coins" style="color:var(--gold)"></i>
            ${p.price.toLocaleString("ar")}
            <span class="price-label">عملة</span>
          </div>
          <button class="btn-buy" onclick="event.stopPropagation();openBuyModal('${p.id}')">
            <i class="fas fa-bag-shopping"></i> شراء
          </button>
        </div>
      </div>
    </div>
  `).join("");
}

function filterProducts(cat, btn) {
  state.currentFilter = cat;
  document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  renderProducts();
}

// ══════════════════════════════════════
//  BUY MODAL
// ══════════════════════════════════════
function openBuyModal(productId) {
  const product = state.products.find(p => p.id === productId);
  if (!product) return;

  state.currentBuyProduct = product;

  // Fill modal
  const imgDiv = document.getElementById("buyModalImg");
  if (product.image) {
    imgDiv.innerHTML = `<img src="${escHtml(product.image)}" alt="${escHtml(product.name)}" onerror="this.parentElement.innerHTML='<span style=font-size:4rem>${escHtml(product.emoji||catEmojiFallback[product.category])}</span>'" />`;
  } else {
    imgDiv.innerHTML = `<span>${escHtml(product.emoji || catEmojiFallback[product.category])}</span>`;
  }

  document.getElementById("buyModalCat").textContent = catLabels[product.category];
  document.getElementById("buyModalCat").className = `product-modal-badge ${catClass[product.category]}`;
  document.getElementById("buyModalName").textContent = product.name;
  document.getElementById("buyModalDesc").textContent = product.desc;
  document.getElementById("buyModalPrice").textContent = product.price.toLocaleString("ar");

  const balance = state.currentUser ? state.currentUser.coins : 0;
  document.getElementById("buyModalBalance").textContent = balance.toLocaleString("ar");

  const btn = document.getElementById("buyModalBtn");
  if (!state.currentUser) {
    btn.textContent = "سجّل دخولك للشراء";
    btn.onclick = () => { closeModal("buyModal"); showPage("login"); };
  } else if (state.currentUser.purchases && state.currentUser.purchases.includes(productId)) {
    btn.innerHTML = `<i class="fas fa-check"></i> مشترى بالفعل`;
    btn.style.background = "rgba(46,213,115,0.2)";
    btn.style.color = "var(--success)";
    btn.style.border = "1px solid rgba(46,213,115,0.3)";
    btn.onclick = null;
  } else {
    btn.innerHTML = `<i class="fas fa-bag-shopping"></i> شراء الآن`;
    btn.style = "";
    btn.onclick = confirmBuy;
  }

  openModal("buyModal");
}

function confirmBuy() {
  if (!state.currentUser) { showPage("login"); return; }

  const product = state.currentBuyProduct;
  if (!product) return;

  const userIdx = state.users.findIndex(u => u.discordId === state.currentUser.discordId);
  if (userIdx === -1) return;

  const user = state.users[userIdx];

  if (user.purchases && user.purchases.includes(product.id)) {
    showToast("لقد اشتريت هذا المنتج مسبقاً", "info");
    return;
  }

  if (user.coins < product.price) {
    closeModal("buyModal");
    openModal("discordNotice");
    return;
  }

  // Deduct coins
  user.coins -= product.price;
  if (!user.purchases) user.purchases = [];
  user.purchases.push(product.id);

  // Update product sales
  const prodIdx = state.products.findIndex(p => p.id === product.id);
  if (prodIdx !== -1) state.products[prodIdx].sales = (state.products[prodIdx].sales || 0) + 1;

  // Log sale
  state.recentSales.unshift({
    username: user.username,
    product: product.name,
    price: product.price,
    date: new Date().toISOString().slice(0, 10)
  });

  saveStorage("hs_users", state.users);
  saveStorage("hs_products", state.products);
  saveStorage("hs_sales", state.recentSales);

  // Sync current user
  syncCurrentUserCoins();
  updateNavUser();

  closeModal("buyModal");
  showToast(`تم شراء "${product.name}" بنجاح! 🎉`, "success");

  setTimeout(() => showPage("purchases"), 1000);
}

// ══════════════════════════════════════
//  PURCHASES
// ══════════════════════════════════════
function renderPurchases() {
  const grid = document.getElementById("purchasesGrid");
  if (!state.currentUser) { grid.innerHTML = ""; return; }

  syncCurrentUserCoins();
  const user = state.users.find(u => u.discordId === state.currentUser.discordId);
  const purchases = user?.purchases || [];

  if (purchases.length === 0) {
    grid.innerHTML = `<div class="empty-state">
      <i class="fas fa-bag-shopping"></i>
      <p>لا توجد مشتريات بعد</p>
      <button class="btn-primary" style="margin-top:1rem" onclick="showPage('products')">
        <i class="fas fa-store"></i> تصفح المنتجات
      </button>
    </div>`;
    return;
  }

  grid.innerHTML = purchases.map(pid => {
    const p = state.products.find(pr => pr.id === pid);
    if (!p) return "";
    return `
      <div class="purchase-card">
        <div class="pc-header">
          <div class="pc-icon">${escHtml(p.emoji || catEmojiFallback[p.category])}</div>
          <div class="pc-info">
            <h4>${escHtml(p.name)}</h4>
            <span>${p.price.toLocaleString("ar")} عملة</span>
          </div>
        </div>
        <div class="pc-date">
          <i class="fas fa-calendar"></i> تم الشراء مؤخراً
        </div>
        <div class="pc-content-box">
          ${escHtml(p.content || "— لا يوجد محتوى —")}
        </div>
      </div>
    `;
  }).join("");
}

// ══════════════════════════════════════
//  ADMIN
// ══════════════════════════════════════
function switchAdminTab(tab) {
  document.querySelectorAll(".admin-tab-btn").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".admin-panel").forEach(p => {
    p.classList.remove("active");
    p.classList.add("hidden");
  });

  const tabMap = { stats: "adminStats", products: "adminProducts", users: "adminUsers" };
  document.getElementById(tabMap[tab]).classList.remove("hidden");
  document.getElementById(tabMap[tab]).classList.add("active");

  // Activate button
  const btnMap = { stats: 0, products: 1, users: 2 };
  document.querySelectorAll(".admin-tab-btn")[btnMap[tab]]?.classList.add("active");
}

function renderAdminStats() {
  const totalSales = state.products.reduce((a, p) => a + (p.sales || 0), 0);
  const totalCoins = state.users.reduce((a, u) => a + (u.coins || 0), 0);

  document.getElementById("totalSales").textContent = totalSales.toLocaleString("ar");
  document.getElementById("totalUsers").textContent = state.users.length;
  document.getElementById("totalCoinsInCirc").textContent = totalCoins.toLocaleString("ar");
  document.getElementById("totalProductsCount").textContent = state.products.length;

  // Recent sales table
  const tbody = document.getElementById("recentSalesBody");
  tbody.innerHTML = state.recentSales.slice(0, 10).map(s => `
    <tr>
      <td>${escHtml(s.username)}</td>
      <td>${escHtml(s.product)}</td>
      <td style="color:var(--gold);font-weight:700">
        <i class="fas fa-coins" style="color:var(--gold)"></i> ${s.price}
      </td>
      <td style="color:var(--text-muted)">${escHtml(s.date)}</td>
    </tr>
  `).join("") || `<tr><td colspan="4" style="text-align:center;color:var(--text-muted)">لا توجد مبيعات بعد</td></tr>`;
}

function renderAdminProducts() {
  const list = document.getElementById("adminProductsList");
  list.innerHTML = state.products.map(p => `
    <div class="admin-product-row">
      <div class="apr-info">
        <h4>${escHtml(p.emoji || "")} ${escHtml(p.name)}</h4>
        <span>${catLabels[p.category]} · ${(p.sales || 0)} مبيعة</span>
      </div>
      <div class="apr-price">
        <i class="fas fa-coins"></i> ${p.price}
      </div>
      <button class="btn-delete" onclick="deleteProduct('${p.id}')">
        <i class="fas fa-trash"></i> حذف
      </button>
    </div>
  `).join("") || `<p style="color:var(--text-muted);text-align:center;padding:2rem">لا توجد منتجات</p>`;
}

function renderAdminUsers() {
  const tbody = document.getElementById("usersTableBody");
  tbody.innerHTML = state.users.map(u => `
    <tr>
      <td>
        <div style="display:flex;align-items:center;gap:0.5rem">
          <img src="${escHtml(u.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.username)}&background=6378ff&color=fff`)}"
               style="width:28px;height:28px;border-radius:50%;object-fit:cover" alt="" />
          ${escHtml(u.username)}
          ${u.isAdmin ? '<span style="color:var(--gold);font-size:0.75rem;margin-right:0.3rem">👑 أدمن</span>' : ""}
        </div>
      </td>
      <td style="color:var(--text-muted);font-family:monospace;font-size:0.8rem">${escHtml(u.discordId)}</td>
      <td>
        <span style="color:var(--gold);font-weight:700">
          <i class="fas fa-coins"></i> ${(u.coins || 0).toLocaleString("ar")}
        </span>
      </td>
      <td>${(u.purchases || []).length}</td>
      <td>
        <button class="btn-danger" style="font-size:0.78rem;padding:0.3rem 0.7rem"
          onclick="quickEditUserCoins('${u.discordId}')">
          <i class="fas fa-coins"></i>
        </button>
      </td>
    </tr>
  `).join("");
}

function quickEditUserCoins(discordId) {
  document.getElementById("adminTargetUser").value = discordId;
  switchAdminTab("users");
}

// Admin coin actions
function adminAddCoins() {
  const id = document.getElementById("adminTargetUser").value.trim();
  const amount = parseInt(document.getElementById("adminCoinAmount").value);
  if (!id || isNaN(amount) || amount <= 0) { showToast("بيانات غير صحيحة", "error"); return; }

  const user = state.users.find(u => u.discordId === id);
  if (!user) { showToast("المستخدم غير موجود", "error"); return; }

  user.coins += amount;
  saveStorage("hs_users", state.users);
  syncCurrentUserCoins();
  renderAdminUsers();
  renderAdminStats();
  showToast(`تمت إضافة ${amount} عملة لـ ${user.username}`, "success");
}

function adminRemoveCoins() {
  const id = document.getElementById("adminTargetUser").value.trim();
  const amount = parseInt(document.getElementById("adminCoinAmount").value);
  if (!id || isNaN(amount) || amount <= 0) { showToast("بيانات غير صحيحة", "error"); return; }

  const user = state.users.find(u => u.discordId === id);
  if (!user) { showToast("المستخدم غير موجود", "error"); return; }

  user.coins = Math.max(0, user.coins - amount);
  saveStorage("hs_users", state.users);
  syncCurrentUserCoins();
  renderAdminUsers();
  showToast(`تم خصم ${amount} عملة من ${user.username}`, "info");
}

function adminSetCoins() {
  const id = document.getElementById("adminTargetUser").value.trim();
  const amount = parseInt(document.getElementById("adminCoinAmount").value);
  if (!id || isNaN(amount) || amount < 0) { showToast("بيانات غير صحيحة", "error"); return; }

  const user = state.users.find(u => u.discordId === id);
  if (!user) { showToast("المستخدم غير موجود", "error"); return; }

  user.coins = amount;
  saveStorage("hs_users", state.users);
  syncCurrentUserCoins();
  renderAdminUsers();
  showToast(`تم تعيين رصيد ${user.username} إلى ${amount}`, "success");
}

// Products management
function showAddProductModal() {
  // Clear fields
  ["pName","pDesc","pPrice","pImage","pContent"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  openModal("addProductModal");
}

function addProduct() {
  const name = document.getElementById("pName").value.trim();
  const desc = document.getElementById("pDesc").value.trim();
  const price = parseInt(document.getElementById("pPrice").value);
  const category = document.getElementById("pCategory").value;
  const image = document.getElementById("pImage").value.trim();
  const content = document.getElementById("pContent").value.trim();

  if (!name || !desc || isNaN(price) || price < 1) {
    showToast("يرجى ملء الحقول المطلوبة", "error");
    return;
  }

  const newProduct = {
    id: "p" + Date.now(),
    name, desc, price, category, image, content,
    emoji: catEmojiFallback[category],
    sales: 0
  };

  state.products.push(newProduct);
  saveStorage("hs_products", state.products);

  closeModal("addProductModal");
  renderAdminProducts();
  renderAdminStats();
  renderProducts();

  showToast(`تمت إضافة "${name}" بنجاح`, "success");
}

function deleteProduct(id) {
  if (!confirm("هل أنت متأكد من حذف هذا المنتج؟")) return;
  state.products = state.products.filter(p => p.id !== id);
  saveStorage("hs_products", state.products);
  renderAdminProducts();
  renderAdminStats();
  renderProducts();
  showToast("تم حذف المنتج", "info");
}

// ══════════════════════════════════════
//  MODALS
// ══════════════════════════════════════
function openModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.add("hidden");
    document.body.style.overflow = "";
  }
}

// Close modal on overlay click
document.addEventListener("click", e => {
  if (e.target.classList.contains("modal-overlay")) {
    e.target.classList.add("hidden");
    document.body.style.overflow = "";
  }
});

// ══════════════════════════════════════
//  DISCORD
// ══════════════════════════════════════
function openDiscord() {
  if (DISCORD_CONFIG.serverInvite && !DISCORD_CONFIG.serverInvite.includes("YOUR_")) {
    window.open(DISCORD_CONFIG.serverInvite, "_blank");
  } else {
    showToast("يرجى إعداد رابط السيرفر في ملف data.js", "info");
  }
}

// ══════════════════════════════════════
//  TOAST
// ══════════════════════════════════════
function showToast(message, type = "info") {
  const container = document.getElementById("toastContainer");
  const icons = { success: "fa-circle-check", error: "fa-circle-xmark", info: "fa-circle-info" };
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<i class="fas ${icons[type]}"></i> ${escHtml(message)}`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

// ══════════════════════════════════════
//  HELPERS
// ══════════════════════════════════════
function escHtml(str) {
  if (str === undefined || str === null) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// ══════════════════════════════════════
//  START
// ══════════════════════════════════════
document.addEventListener("DOMContentLoaded", init);

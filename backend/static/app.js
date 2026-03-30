// ============================================
// TaskFlow — Simple Frontend (No React, No Build)
// ============================================
// Plain JavaScript that talks to the FastAPI backend.
// Just open index.html in browser — that's it!
// ============================================

// ── SVG Icons ──────────────────────────────────────────────
const ICONS = {
  edit: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
  trash: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
  plus: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  logout: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
};

// ── State ──────────────────────────────────────────────────
let token = localStorage.getItem("app_token");
let username = localStorage.getItem("app_user");
let items = [];
let editingItem = null;

// ── API Calls ──────────────────────────────────────────────

async function apiCall(endpoint, options = {}) {
  const { headers: extraHeaders, ...rest } = options;

  const config = {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...extraHeaders,
    },
  };

  try {
    const res = await fetch(endpoint, config);
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Request failed");
    return data;
  } catch (err) {
    if (err.message === "Failed to fetch") {
      throw new Error("Cannot connect to server. Check your connection.");
    }
    throw err;
  }
}

async function apiLogin(user, pass) {
  return apiCall("/api/login", {
    method: "POST",
    body: JSON.stringify({ username: user, password: pass }),
  });
}

async function apiGetItems() {
  return apiCall("/api/items", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

async function apiCreateItem(item) {
  return apiCall("/api/items", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(item),
  });
}

async function apiUpdateItem(id, item) {
  return apiCall(`/api/items/${id}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(item),
  });
}

async function apiDeleteItem(id) {
  return apiCall(`/api/items/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

// ── Render Functions ───────────────────────────────────────

function renderApp() {
  const app = document.getElementById("app");
  if (token) {
    renderDashboard(app);
  } else {
    renderLogin(app);
  }
}

// ── Login Screen ───────────────────────────────────────────

function renderLogin(container) {
  container.innerHTML = `
    <div class="login-container">
      <div class="login-box glass-card">
        <div class="text-center" style="margin-bottom: 2rem;">
          <h1 style="color: var(--text-primary)">TaskFlow</h1>
          <p>Sign in to manage your tasks</p>
        </div>

        <div id="login-error" class="error-box hidden"></div>

        <form id="login-form">
          <div class="input-group">
            <label class="input-label">Username</label>
            <input type="text" id="login-user" class="input-field" placeholder="e.g. admin" required>
          </div>
          <div class="input-group">
            <label class="input-label">Password</label>
            <input type="password" id="login-pass" class="input-field" placeholder="••••••••" required>
          </div>
          <button type="submit" id="login-btn" class="btn" style="width:100%;justify-content:center;margin-top:1rem;padding:1rem;">
            Sign In
          </button>
          <p style="margin-top:1.5rem;font-size:0.875rem;text-align:center;opacity:0.7;">
            Demo: admin / password123
          </p>
        </form>
      </div>
    </div>
  `;

  document.getElementById("login-form").addEventListener("submit", handleLogin);
}

async function handleLogin(e) {
  e.preventDefault();
  const user = document.getElementById("login-user").value;
  const pass = document.getElementById("login-pass").value;
  const btn = document.getElementById("login-btn");
  const errBox = document.getElementById("login-error");

  btn.disabled = true;
  btn.innerHTML = '<div class="spinner"></div>';
  errBox.classList.add("hidden");

  try {
    const result = await apiLogin(user, pass);
    token = result.token;
    username = result.username;
    localStorage.setItem("app_token", token);
    localStorage.setItem("app_user", username);
    renderApp();
  } catch (err) {
    errBox.textContent = err.message || "Invalid credentials. Use admin / password123";
    errBox.classList.remove("hidden");
    btn.disabled = false;
    btn.textContent = "Sign In";
  }
}

// ── Dashboard ──────────────────────────────────────────────

function renderDashboard(container) {
  container.innerHTML = `
    <div class="container" style="padding-top: 1.5rem;">
      <header class="dashboard-header">
        <div>
          <h2>TaskFlow</h2>
          <p>Manage your tasks and projects</p>
        </div>
        <div class="header-actions flex-center" style="gap:1rem;flex-wrap:wrap;">
          <span style="font-size:0.875rem;color:var(--text-secondary)">Welcome, ${username}</span>
          <button id="logout-btn" class="btn btn-outline">${ICONS.logout} Logout</button>
          <button id="new-btn" class="btn">${ICONS.plus} New Item</button>
        </div>
      </header>

      <div id="items-area">
        <div class="flex-center" style="height:300px">
          <div class="spinner spinner-lg"></div>
        </div>
      </div>
    </div>

    <!-- Modal -->
    <div id="modal-overlay" class="modal-overlay hidden">
      <div class="modal-content glass-card" id="modal-box">
        <h3 id="modal-title" style="margin-bottom:1.5rem;color:var(--text-primary)">Create New Item</h3>
        <form id="item-form">
          <div class="input-group">
            <label class="input-label">Item Name</label>
            <input id="item-name" class="input-field" required placeholder="Enter item name">
          </div>
          <div class="input-group">
            <label class="input-label">Description</label>
            <input id="item-desc" class="input-field" required placeholder="Brief description">
          </div>
          <div class="input-group">
            <label class="input-label">Status</label>
            <select id="item-status" class="input-field" style="appearance:none;">
              <option value="Active" style="background:var(--bg-primary)">Active</option>
              <option value="Pending" style="background:var(--bg-primary)">Pending</option>
              <option value="Inactive" style="background:var(--bg-primary)">Inactive</option>
            </select>
          </div>
          <div style="display:flex;gap:1rem;margin-top:2rem">
            <button type="button" id="cancel-btn" class="btn btn-outline" style="flex:1">Cancel</button>
            <button type="submit" class="btn" style="flex:1;justify-content:center" id="save-btn">Create</button>
          </div>
        </form>
      </div>
    </div>
  `;

  // Event listeners
  document.getElementById("logout-btn").addEventListener("click", handleLogout);
  document.getElementById("new-btn").addEventListener("click", () => openModal());
  document.getElementById("cancel-btn").addEventListener("click", closeModal);
  document.getElementById("modal-overlay").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeModal();
  });
  document.getElementById("item-form").addEventListener("submit", handleSave);

  // Load items
  loadItems();
}

async function loadItems() {
  try {
    items = await apiGetItems();
    renderTable();
  } catch (err) {
    console.error("Failed to load items:", err);
    if (err.message.includes("token") || err.message.includes("expired")) {
      handleLogout();
    }
  }
}

function renderTable() {
  const area = document.getElementById("items-area");

  let rows = "";
  if (items.length === 0) {
    rows = `<tr><td colspan="4" class="text-center" style="padding:3rem;color:var(--text-secondary)">
      No items available. Click "New Item" to get started.</td></tr>`;
  } else {
    rows = items
      .map(
        (item) => `
      <tr>
        <td style="font-weight:500;color:var(--text-primary)">${escapeHtml(item.name)}</td>
        <td>${escapeHtml(item.description)}</td>
        <td><span class="badge badge-${item.status.toLowerCase()}">${item.status}</span></td>
        <td style="text-align:right">
          <div style="display:flex;gap:0.5rem;justify-content:flex-end">
            <button class="icon-btn icon-btn-edit" onclick="openModal(${item.id})" title="Edit">${ICONS.edit}</button>
            <button class="icon-btn icon-btn-delete" onclick="handleDelete(${item.id})" title="Delete">${ICONS.trash}</button>
          </div>
        </td>
      </tr>`
      )
      .join("");
  }

  area.innerHTML = `
    <div class="data-table-container">
      <table class="data-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Description</th>
            <th>Status</th>
            <th style="text-align:right">Actions</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

// ── Modal ──────────────────────────────────────────────────

function openModal(itemId = null) {
  const modal = document.getElementById("modal-overlay");
  const title = document.getElementById("modal-title");
  const saveBtn = document.getElementById("save-btn");
  const nameInput = document.getElementById("item-name");
  const descInput = document.getElementById("item-desc");
  const statusInput = document.getElementById("item-status");

  if (itemId) {
    editingItem = items.find((i) => i.id === itemId);
    title.textContent = "Edit Item";
    saveBtn.textContent = "Save Changes";
    nameInput.value = editingItem.name;
    descInput.value = editingItem.description;
    statusInput.value = editingItem.status;
  } else {
    editingItem = null;
    title.textContent = "Create New Item";
    saveBtn.textContent = "Create";
    nameInput.value = "";
    descInput.value = "";
    statusInput.value = "Active";
  }

  modal.classList.remove("hidden");
}

function closeModal() {
  document.getElementById("modal-overlay").classList.add("hidden");
  editingItem = null;
}

async function handleSave(e) {
  e.preventDefault();
  const payload = {
    name: document.getElementById("item-name").value,
    description: document.getElementById("item-desc").value,
    status: document.getElementById("item-status").value,
  };

  try {
    if (editingItem) {
      await apiUpdateItem(editingItem.id, payload);
    } else {
      await apiCreateItem(payload);
    }
    closeModal();
    loadItems();
  } catch (err) {
    console.error("Save failed:", err);
    alert("Failed to save: " + err.message);
  }
}

// ── Delete ─────────────────────────────────────────────────

async function handleDelete(id) {
  if (!confirm("Are you sure you want to delete this item?")) return;
  try {
    await apiDeleteItem(id);
    loadItems();
  } catch (err) {
    console.error("Delete failed:", err);
    alert("Failed to delete: " + err.message);
  }
}

// ── Logout ─────────────────────────────────────────────────

function handleLogout() {
  token = null;
  username = null;
  localStorage.removeItem("app_token");
  localStorage.removeItem("app_user");
  renderApp();
}

// ── Utility ────────────────────────────────────────────────

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// ── Start the App ──────────────────────────────────────────
renderApp();

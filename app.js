const FEEDBACK_KEY = "segercup_nusantara_feedback_v1";
const WINNER_KEY = "segercup_nusantara_winner_v1";
const ADMIN_SESSION_KEY = "segercup_nusantara_admin_session";
const ADMIN_PASSWORD = "admin123";

const variantNames = ["Semangka Mint", "Lemon Tea", "Leci Tea"];

const elements = {
  publicView: document.getElementById("publicView"),
  adminView: document.getElementById("adminView"),
  navLinks: document.getElementById("navLinks"),
  navToggle: document.getElementById("navToggle"),
  feedbackForm: document.getElementById("feedbackForm"),
  formSuccess: document.getElementById("formSuccess"),
  submitAnother: document.getElementById("submitAnother"),
  contactMethodRadios: document.querySelectorAll('input[name="contactMethod"]'),
  contactInputField: document.getElementById("contactInputField"),
  contactInputLabel: document.getElementById("contactInputLabel"),
  contactInput: document.getElementById("customerContact"),
  publicWinnerMount: document.getElementById("publicWinnerMount"),
  loginPanel: document.getElementById("loginPanel"),
  dashboardPanel: document.getElementById("dashboardPanel"),
  loginForm: document.getElementById("loginForm"),
  loginError: document.getElementById("loginError"),
  logoutBtn: document.getElementById("logoutBtn"),
  searchInput: document.getElementById("searchInput"),
  exportCsvBtn: document.getElementById("exportCsvBtn"),
  pickWinnerBtn: document.getElementById("pickWinnerBtn"),
  rerollWinnerBtn: document.getElementById("rerollWinnerBtn"),
  pickerNote: document.getElementById("pickerNote"),
  adminWinnerMount: document.getElementById("adminWinnerMount"),
  feedbackTableBody: document.getElementById("feedbackTableBody"),
  mobileFeedbackList: document.getElementById("mobileFeedbackList"),
  feedbackEmptyState: document.getElementById("feedbackEmptyState"),
  tableCount: document.getElementById("tableCount"),
  statTotal: document.getElementById("statTotal"),
  statSemangka: document.getElementById("statSemangka"),
  statLemon: document.getElementById("statLemon"),
  statLeci: document.getElementById("statLeci"),
  statWinner: document.getElementById("statWinner")
};

// localStorage is the demo data layer for both public and admin views.
function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.warn(`Gagal membaca ${key}`, error);
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getFeedbacks() {
  const feedbacks = readJson(FEEDBACK_KEY, []);
  return Array.isArray(feedbacks) ? feedbacks : [];
}

function saveFeedbacks(feedbacks) {
  writeJson(FEEDBACK_KEY, feedbacks);
}

function getWinner() {
  return readJson(WINNER_KEY, null);
}

function saveWinner(winner) {
  writeJson(WINNER_KEY, winner);
}

function clearWinner() {
  localStorage.removeItem(WINNER_KEY);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function createId() {
  if (window.crypto && window.crypto.randomUUID) {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatDate(isoDate) {
  if (!isoDate) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(isoDate));
}

const contactInputConfig = {
  WhatsApp: {
    label: "Nomor WhatsApp",
    placeholder: "Contoh: 081234567890",
    autocomplete: "tel",
    inputMode: "tel"
  },
  Instagram: {
    label: "Username Instagram",
    placeholder: "Contoh: @username",
    autocomplete: "off",
    inputMode: "text"
  },
  TikTok: {
    label: "Username TikTok",
    placeholder: "Contoh: @username",
    autocomplete: "off",
    inputMode: "text"
  }
};

function updateContactInput(method) {
  const config = contactInputConfig[method];

  if (!config) {
    elements.contactInputField.classList.add("is-hidden");
    elements.contactInput.disabled = true;
    elements.contactInput.value = "";
    return;
  }

  elements.contactInputLabel.textContent = config.label;
  elements.contactInput.placeholder = config.placeholder;
  elements.contactInput.autocomplete = config.autocomplete;
  elements.contactInput.inputMode = config.inputMode;
  elements.contactInput.disabled = false;
  elements.contactInputField.classList.remove("is-hidden");
  elements.contactInput.focus();
}

function resetContactInput() {
  elements.contactInputField.classList.add("is-hidden");
  elements.contactInput.disabled = true;
  elements.contactInput.value = "";
  elements.contactInputLabel.textContent = "Detail kontak";
  elements.contactInput.placeholder = "Pilih jenis kontak dulu";
  elements.contactInput.autocomplete = "off";
  elements.contactInput.inputMode = "text";
}

function syncSelectedContactInput() {
  const selected = document.querySelector('input[name="contactMethod"]:checked');
  if (selected) updateContactInput(selected.value);
  else resetContactInput();
}

function normalizeContact(method, contact) {
  const value = String(contact || "").trim();

  if ((method === "Instagram" || method === "TikTok") && value && !value.startsWith("@")) {
    return `@${value}`;
  }

  return value;
}

// Public winner keeps contact details masked, while admin keeps full data.
function maskContact(contact) {
  const value = String(contact || "").trim();
  const digits = value.replace(/\D/g, "");

  if (value.startsWith("@")) {
    const username = value.slice(1);
    if (username.length <= 4) return "@****";
    return `@${username.slice(0, 2)}****${username.slice(-2)}`;
  }

  if (digits.length >= 8) {
    return `${digits.slice(0, 4)}****${digits.slice(-4)}`;
  }

  if (value.includes("@")) {
    const [name, domain] = value.split("@");
    return `${name.slice(0, 2)}****@${domain || "****"}`;
  }

  if (value.length <= 4) return "****";
  return `${value.slice(0, 3)}****${value.slice(-2)}`;
}

function formatContact(item) {
  if (!item.contactMethod) return item.contact;
  return `${item.contactMethod}: ${item.contact}`;
}

function formatMaskedContact(item) {
  const masked = maskContact(item.contact);
  if (!item.contactMethod) return masked;
  return `${item.contactMethod}: ${masked}`;
}

function getFilteredFeedbacks() {
  const query = elements.searchInput.value.trim().toLowerCase();
  const feedbacks = getFeedbacks();

  if (!query) return feedbacks;

  return feedbacks.filter((item) => {
    const searchable = [
      item.name,
      item.contact,
      item.contactMethod,
      item.variant,
      item.opinion,
      formatDate(item.submittedAt)
    ]
      .join(" ")
      .toLowerCase();
    return searchable.includes(query);
  });
}

// Renderers keep public feedback private and expose only the selected winner.
function renderPublicWinner() {
  const winner = getWinner();

  if (!winner) {
    elements.publicWinnerMount.innerHTML = `
      <div class="winner-empty">
        <strong>Belum ada pemenang yang dipilih.</strong>
      </div>
    `;
    return;
  }

  elements.publicWinnerMount.innerHTML = `
    <article class="winner-card">
      <div class="winner-badge" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M18 4h3v3a5 5 0 0 1-4.4 5A6 6 0 0 1 13 15.9V18h3v2H8v-2h3v-2.1A6 6 0 0 1 7.4 12 5 5 0 0 1 3 7V4h3V2h12zM6 6H5v1a3 3 0 0 0 2 2.8V6zm13 0h-1v3.8A3 3 0 0 0 20 7V6zM8 4v5a4 4 0 0 0 8 0V4z"></path>
        </svg>
      </div>
      <div class="winner-content">
        <span class="winner-pill">Pemenang</span>
        <h3>${escapeHtml(winner.name)}</h3>
        <div class="winner-meta">
          <span>${escapeHtml(winner.variant)}</span>
          <span>${escapeHtml(formatMaskedContact(winner))}</span>
        </div>
        <p class="winner-quote">${escapeHtml(winner.opinion)}</p>
      </div>
    </article>
  `;
}

function renderStats() {
  const feedbacks = getFeedbacks();
  const counts = Object.fromEntries(variantNames.map((variant) => [variant, 0]));

  feedbacks.forEach((item) => {
    if (counts[item.variant] !== undefined) {
      counts[item.variant] += 1;
    }
  });

  elements.statTotal.textContent = feedbacks.length;
  elements.statSemangka.textContent = counts["Semangka Mint"];
  elements.statLemon.textContent = counts["Lemon Tea"];
  elements.statLeci.textContent = counts["Leci Tea"];
  elements.statWinner.textContent = getWinner() ? "Sudah dipilih" : "Belum dipilih";
}

function renderAdminWinner() {
  const winner = getWinner();
  const total = getFeedbacks().length;

  elements.pickWinnerBtn.disabled = total === 0;
  elements.rerollWinnerBtn.classList.toggle("is-hidden", !winner);
  elements.pickWinnerBtn.classList.toggle("is-hidden", Boolean(winner));

  if (!winner) {
    elements.adminWinnerMount.innerHTML = `
      <p>Belum ada pemenang yang dipilih.</p>
    `;
    elements.pickerNote.textContent =
      total === 0 ? "Belum ada data pendapat untuk dipilih." : `${total} data siap diundi.`;
    return;
  }

  elements.adminWinnerMount.innerHTML = `
    <h3>${escapeHtml(winner.name)}</h3>
    <dl>
      <dt>Kontak</dt>
      <dd>${escapeHtml(formatContact(winner))}</dd>
      <dt>Varian</dt>
      <dd>${escapeHtml(winner.variant)}</dd>
      <dt>Pendapat</dt>
      <dd>${escapeHtml(winner.opinion)}</dd>
      <dt>Dipilih</dt>
      <dd>${escapeHtml(formatDate(winner.pickedAt))}</dd>
    </dl>
  `;
  elements.pickerNote.textContent = "Pemenang ini tampil otomatis di halaman publik.";
}

function renderFeedbackList() {
  const filtered = getFilteredFeedbacks();
  const feedbacks = getFeedbacks();
  const empty = feedbacks.length === 0 || filtered.length === 0;

  elements.tableCount.textContent = `${filtered.length} data`;
  elements.feedbackEmptyState.textContent =
    feedbacks.length === 0 ? "Belum ada pendapat yang masuk." : "Tidak ada data yang cocok.";
  elements.feedbackEmptyState.classList.toggle("is-hidden", !empty);

  elements.feedbackTableBody.innerHTML = filtered
    .map(
      (item) => `
        <tr>
          <td><strong>${escapeHtml(item.name)}</strong></td>
          <td>${escapeHtml(formatContact(item))}</td>
          <td>${escapeHtml(item.variant)}</td>
          <td class="td-opinion"><span>${escapeHtml(item.opinion)}</span></td>
          <td>${escapeHtml(formatDate(item.submittedAt))}</td>
          <td>
            <button class="button button-danger" type="button" data-delete-id="${escapeHtml(item.id)}">
              Hapus
            </button>
          </td>
        </tr>
      `
    )
    .join("");

  elements.mobileFeedbackList.innerHTML = filtered
    .map(
      (item) => `
        <article class="feedback-mobile-card">
          <div>
            <strong>${escapeHtml(item.name)}</strong>
            <p>${escapeHtml(item.opinion)}</p>
          </div>
          <div class="meta">
            <span>${escapeHtml(formatContact(item))}</span>
            <span>${escapeHtml(item.variant)}</span>
            <span>${escapeHtml(formatDate(item.submittedAt))}</span>
          </div>
          <button class="button button-danger" type="button" data-delete-id="${escapeHtml(item.id)}">
            Hapus
          </button>
        </article>
      `
    )
    .join("");
}

function renderDashboard() {
  renderStats();
  renderAdminWinner();
  renderFeedbackList();
}

function renderAll() {
  renderPublicWinner();
  if (!elements.dashboardPanel.classList.contains("is-hidden")) {
    renderDashboard();
  }
}

// Form submissions are saved locally so data survives page refreshes.
function handleFeedbackSubmit(event) {
  event.preventDefault();
  const formData = new FormData(elements.feedbackForm);
  const contactMethod = formData.get("contactMethod");
  const feedback = {
    id: createId(),
    name: formData.get("customerName").trim(),
    contactMethod,
    contact: normalizeContact(contactMethod, formData.get("customerContact")),
    variant: formData.get("variant"),
    opinion: formData.get("customerOpinion").trim(),
    submittedAt: new Date().toISOString()
  };

  const feedbacks = getFeedbacks();
  feedbacks.unshift(feedback);
  saveFeedbacks(feedbacks);

  elements.feedbackForm.reset();
  resetContactInput();
  elements.feedbackForm.classList.add("is-hidden");
  elements.formSuccess.classList.remove("is-hidden");
  renderAll();
}

function handleLogin(event) {
  event.preventDefault();
  const password = new FormData(elements.loginForm).get("adminPassword");

  if (password !== ADMIN_PASSWORD) {
    elements.loginError.classList.remove("is-hidden");
    return;
  }

  sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
  elements.loginError.classList.add("is-hidden");
  elements.loginForm.reset();
  if (window.location.hash !== "#admin") {
    window.location.hash = "#admin";
    return;
  }
  showDashboard();
}

function showDashboard() {
  document.body.classList.remove("admin-login-open");
  elements.loginPanel.classList.add("is-hidden");
  elements.dashboardPanel.classList.remove("is-hidden");
  renderDashboard();
}

function showLogin() {
  document.body.classList.add("admin-login-open");
  elements.dashboardPanel.classList.add("is-hidden");
  elements.loginPanel.classList.remove("is-hidden");
}

function handleLogout() {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
  if (window.location.hash !== "#admin-login") {
    window.location.hash = "#admin-login";
    return;
  }
  showLogin();
}

// Winner picker intentionally samples from all saved feedback entries.
function pickWinner({ confirmReroll = false } = {}) {
  const feedbacks = getFeedbacks();
  const currentWinner = getWinner();

  if (feedbacks.length === 0) {
    elements.pickerNote.textContent = "Belum ada data pendapat untuk dipilih.";
    return;
  }

  if (currentWinner && confirmReroll) {
    const approved = window.confirm("Pilih ulang pemenang dan ganti pemenang sebelumnya?");
    if (!approved) return;
  }

  const selected = feedbacks[Math.floor(Math.random() * feedbacks.length)];
  saveWinner({
    ...selected,
    pickedAt: new Date().toISOString()
  });
  renderAll();
}

function deleteFeedback(id) {
  const approved = window.confirm("Hapus data pendapat ini?");
  if (!approved) return;

  const nextFeedbacks = getFeedbacks().filter((item) => item.id !== id);
  const winner = getWinner();

  saveFeedbacks(nextFeedbacks);

  if (winner && winner.id === id) {
    clearWinner();
  }

  renderAll();
}

function handleDeleteClick(event) {
  const button = event.target.closest("[data-delete-id]");
  if (!button) return;
  deleteFeedback(button.dataset.deleteId);
}

function exportCsv() {
  const feedbacks = getFeedbacks();
  const rows = [
    ["Nama Pelanggan", "Jenis Kontak", "Kontak", "Varian", "Pendapat", "Waktu Pengiriman"],
    ...feedbacks.map((item) => [
      item.name,
      item.contactMethod || "",
      item.contact,
      item.variant,
      item.opinion,
      formatDate(item.submittedAt)
    ])
  ];

  const csv = rows
    .map((row) =>
      row
        .map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`)
        .join(",")
    )
    .join("\r\n");

  const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `feedback-segercup-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function closeMobileNav() {
  elements.navLinks.classList.remove("is-open");
  elements.navToggle.classList.remove("is-open");
  elements.navToggle.setAttribute("aria-expanded", "false");
}

function updateActiveNav(route) {
  document.querySelectorAll("[data-nav-link]").forEach((link) => {
    link.classList.toggle("is-active", link.dataset.navLink === route);
  });
}

function handleRoute() {
  const hash = window.location.hash || "#feedback";
  const isAdminLogin = hash === "#admin-login";
  const isAdminDashboard = hash === "#admin";
  const isAdmin = isAdminLogin || isAdminDashboard;

  document.body.classList.toggle("admin-open", isAdmin);
  document.body.classList.toggle("admin-login-open", false);
  elements.publicView.classList.toggle("is-hidden", isAdmin);
  elements.adminView.classList.toggle("is-hidden", !isAdmin);

  if (isAdmin) {
    updateActiveNav("admin");
    if (isAdminLogin) {
      showLogin();
    } else if (sessionStorage.getItem(ADMIN_SESSION_KEY) === "true") {
      showDashboard();
    } else {
      showLogin();
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  sessionStorage.removeItem(ADMIN_SESSION_KEY);
  const route = hash === "#winner" ? "winner" : "feedback";
  updateActiveNav(route);
  renderPublicWinner();

  requestAnimationFrame(() => {
    const target = document.querySelector(hash === "#winner" ? "#winner" : "#feedback");
    if (target) target.scrollIntoView({ block: "start" });
  });
}

function bindEvents() {
  elements.feedbackForm.addEventListener("submit", handleFeedbackSubmit);
  elements.contactMethodRadios.forEach((radio) => {
    radio.addEventListener("change", (event) => updateContactInput(event.target.value));
  });
  elements.submitAnother.addEventListener("click", () => {
    elements.formSuccess.classList.add("is-hidden");
    elements.feedbackForm.classList.remove("is-hidden");
    document.getElementById("customerName").focus();
  });
  elements.loginForm.addEventListener("submit", handleLogin);
  elements.logoutBtn.addEventListener("click", handleLogout);
  elements.searchInput.addEventListener("input", renderFeedbackList);
  elements.exportCsvBtn.addEventListener("click", exportCsv);
  elements.pickWinnerBtn.addEventListener("click", () => pickWinner());
  elements.rerollWinnerBtn.addEventListener("click", () => pickWinner({ confirmReroll: true }));
  elements.feedbackTableBody.addEventListener("click", handleDeleteClick);
  elements.mobileFeedbackList.addEventListener("click", handleDeleteClick);
  document.querySelectorAll("[data-admin-scroll]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-admin-scroll]").forEach((item) => {
        item.classList.toggle("is-active", item === button);
      });
      document.getElementById(button.dataset.adminScroll)?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    });
  });
  elements.navToggle.addEventListener("click", () => {
    const open = !elements.navLinks.classList.contains("is-open");
    elements.navLinks.classList.toggle("is-open", open);
    elements.navToggle.classList.toggle("is-open", open);
    elements.navToggle.setAttribute("aria-expanded", String(open));
  });
  document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", closeMobileNav);
  });
  window.addEventListener("hashchange", handleRoute);
}

bindEvents();
syncSelectedContactInput();
renderAll();
handleRoute();

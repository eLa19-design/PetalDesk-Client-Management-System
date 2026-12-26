/* ==========================================================================
   PetalDesk — Client Management System
   Pure Vanilla JavaScript · LocalStorage Persistence · Zero Frameworks
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Storage Keys & App State
     ------------------------------------------------------------------------ */
  const STORAGE_KEYS = {
    clients: "petaldesk_clients_v1",
    projects: "petaldesk_projects_v1",
    payments: "petaldesk_payments_v1",
    followups: "petaldesk_followups_v1",
    activities: "petaldesk_activities_v1",
    settings: "petaldesk_settings_v1",
    meta: "petaldesk_meta_v1",
  };

  const DEFAULT_SETTINGS = {
    ownerName: "Clara Bennett",
    ownerRole: "Studio Owner",
    studioName: "PetalDesk Studio",
    ownerAvatar: "./assets/avatar-owner.jpg",
    currency: "$",
    dateFormat: "MMM D, YYYY",
    glassOpacity: 0.84,
    customBackground: "",
  };

  const CLIENT_STATUSES = ["Active", "Inactive", "Potential"];
  const PROJECT_STATUSES = ["Not Started", "In Progress", "Completed", "On Hold", "Cancelled"];
  const PAYMENT_STATUSES = ["Paid", "Pending", "Overdue", "Partially Paid"];
  const CLIENT_CATEGORIES = [
    "Boutique Retail",
    "Creative Agency",
    "Wellness & Beauty",
    "Tech & SaaS",
    "Hospitality",
    "Coaching & Consulting",
    "E-Commerce",
    "Other",
  ];
  const PAYMENT_METHODS = ["Bank Transfer", "Credit Card", "PayPal", "Stripe", "Cash", "Check"];
  const FOLLOWUP_CHANNELS = ["Email", "Call", "Meeting", "Message"];
  const FOLLOWUP_PRIORITIES = ["Low", "Normal", "High"];

  const state = {
    clients: [],
    projects: [],
    payments: [],
    followups: [],
    activities: [],
    settings: { ...DEFAULT_SETTINGS },
    meta: { initialized: false, nextClientSeq: 1007, nextInvoiceSeq: 2048 },

    // Navigation & UI state
    activeView: "dashboard",
    selectedClientId: null,
    activeDetailTab: "overview",

    // View filters & modes
    clientsFilter: { search: "", status: "All", category: "All", sort: "newest", mode: "table" },
    projectsFilter: { search: "", status: "All", sort: "deadline", mode: "cards" },
    paymentsFilter: { search: "", status: "All", sort: "due_asc" },
    followupsFilter: { search: "", status: "All" },

    // Active chart instances
    charts: [],
    pendingConfirm: null,
  };

  /* ------------------------------------------------------------------------
     2. Lucide Inline Icon Paths (zero external dependency failure)
     ------------------------------------------------------------------------ */
  const ICON_PATHS = {
    "layout-dashboard":
      '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    users:
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    "user-check":
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/>',
    "user-x":
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="17" y1="8" x2="22" y2="13"/><line x1="22" y1="8" x2="17" y2="13"/>',
    "user-plus":
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>',
    "folder-kanban":
      '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/><path d="M8 10v4"/><path d="M12 10v2"/><path d="M16 10v6"/>',
    wallet:
      '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    "calendar-clock":
      '<path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h5"/><circle cx="16" cy="16" r="6"/><path d="M16 14v2.2l1.6 1"/>',
    "bar-chart-3":
      '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    settings:
      '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    search:
      '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    bell:
      '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    menu: '<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    edit:
      '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
    trash:
      '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    "check-circle":
      '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    "alert-circle":
      '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    download:
      '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    upload:
      '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    "arrow-left":
      '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    clock:
      '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    "trending-up":
      '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    "file-text":
      '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    "layout-grid":
      '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
    printer:
      '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    "refresh-cw":
      '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    image:
      '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  };

  function icon(name, sizeClass = "") {
    const path = ICON_PATHS[name] || ICON_PATHS.info;
    return `<svg class="icon-svg ${sizeClass}" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
  }

  /* ------------------------------------------------------------------------
     3. Security, Formatting & Utility Helpers
     ------------------------------------------------------------------------ */
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeUrl(raw) {
    const str = String(raw ?? "").trim();
    if (!str) return "";
    if (
      str.startsWith("./") ||
      str.startsWith("/") ||
      str.startsWith("data:image/") ||
      str.startsWith("https://") ||
      str.startsWith("http://")
    ) {
      return str;
    }
    if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(str)) {
      return "https://" + str;
    }
    return "";
  }

  function uid(prefix = "id") {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function todayISO() {
    const d = new Date();
    return toISODate(d);
  }

  function toISODate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function daysFromToday(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return toISODate(d);
  }

  function monthsAgoISO(monthsAgo, day = 15) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - monthsAgo);
    const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, maxDay));
    return toISODate(d);
  }

  function formatDate(isoStr) {
    if (!isoStr) return "—";
    const parsed = new Date(isoStr.length === 10 ? isoStr + "T12:00:00" : isoStr);
    if (Number.isNaN(parsed.getTime())) return isoStr;
    const fmt = state.settings.dateFormat || "MMM D, YYYY";
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const d = parsed.getDate();
    const dd = String(d).padStart(2, "0");
    const m = parsed.getMonth();
    const mm = String(m + 1).padStart(2, "0");
    const y = parsed.getFullYear();
    if (fmt === "YYYY-MM-DD") return `${y}-${mm}-${dd}`;
    if (fmt === "DD/MM/YYYY") return `${dd}/${mm}/${y}`;
    if (fmt === "MM/DD/YYYY") return `${mm}/${dd}/${y}`;
    return `${months[m]} ${d}, ${y}`;
  }

  function formatRelativeDate(isoStr) {
    if (!isoStr) return "";
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(isoStr.length === 10 ? isoStr + "T00:00:00" : isoStr);
    if (Number.isNaN(target.getTime())) return "";
    const diff = Math.round((target - today) / (1000 * 60 * 60 * 24));
    if (diff === 0) return "Today";
    if (diff === 1) return "Tomorrow";
    if (diff === -1) return "Yesterday";
    if (diff < 0) return `${Math.abs(diff)}d overdue`;
    return `In ${diff}d`;
  }

  function formatTimeAgo(isoStr) {
    if (!isoStr) return "";
    const parsed = new Date(isoStr);
    if (Number.isNaN(parsed.getTime())) return "";
    const sec = Math.floor((Date.now() - parsed.getTime()) / 1000);
    if (sec < 60) return "Just now";
    if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
    if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
    const days = Math.floor(sec / 86400);
    if (days === 1) return "Yesterday";
    if (days < 7) return `${days}d ago`;
    return formatDate(isoStr);
  }

  function formatMoney(amount) {
    const num = Number(amount) || 0;
    const sym = state.settings.currency || "$";
    const formatted = Math.abs(num).toLocaleString("en-US", {
      minimumFractionDigits: num % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    });
    return num < 0 ? `-${sym}${formatted}` : `${sym}${formatted}`;
  }

  function getInitials(name) {
    const parts = String(name || "?")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function avatarToneClass(seed) {
    let hash = 0;
    const s = String(seed || "");
    for (let i = 0; i < s.length; i++) hash = (hash + s.charCodeAt(i)) % 4;
    return `tone-${hash + 1}`;
  }

  function renderAvatar(client, large = false) {
    const sizeCls = large ? "avatar avatar-lg" : "avatar";
    const initials = escapeHtml(getInitials(client?.fullName));
    const tone = avatarToneClass(client?.clientId || client?.fullName);
    const imgUrl = safeUrl(client?.profileImage);
    if (imgUrl) {
      return `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(client?.fullName || "Client")}" class="${sizeCls}" referrerpolicy="no-referrer" data-initials="${initials}" data-tone="${tone}" />`;
    }
    return `<span class="${sizeCls} avatar-fallback ${tone}" aria-hidden="true">${initials}</span>`;
  }

  function attachAvatarFallbacks(root = document) {
    root.querySelectorAll("img[data-initials]").forEach((img) => {
      img.addEventListener(
        "error",
        () => {
          const span = document.createElement("span");
          const isLg = img.classList.contains("avatar-lg");
          span.className = `${isLg ? "avatar avatar-lg" : "avatar"} avatar-fallback ${img.dataset.tone || "tone-1"}`;
          span.setAttribute("aria-hidden", "true");
          span.textContent = img.dataset.initials || "?";
          img.replaceWith(span);
        },
        { once: true }
      );
    });
  }

  function statusToneClass(status) {
    switch (status) {
      case "Active":
      case "Paid":
      case "Completed":
        return "status-success";
      case "Pending":
      case "In Progress":
      case "Potential":
      case "On Hold":
        return "status-warn";
      case "Overdue":
      case "Cancelled":
      case "Inactive":
      case "High":
        return "status-danger";
      case "Partially Paid":
      case "Not Started":
      case "Normal":
        return "status-info";
      default:
        return "status-neutral";
    }
  }

  function emptyIllustrationSVG() {
    return `<svg class="empty-illustration" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="60" cy="60" r="46" fill="#FFF5DE" fill-opacity="0.85"/>
      <path d="M60 22C71 36 71 52 60 60C49 52 49 36 60 22Z" fill="#F4C9D0" fill-opacity="0.82"/>
      <path d="M98 60C84 71 68 71 60 60C68 49 84 49 98 60Z" fill="#D8C9E8" fill-opacity="0.82"/>
      <path d="M60 98C49 84 49 68 60 60C71 68 71 84 60 98Z" fill="#F8DCCF" fill-opacity="0.9"/>
      <path d="M22 60C36 49 52 49 60 60C52 71 36 71 22 60Z" fill="#DDA8B8" fill-opacity="0.68"/>
      <circle cx="60" cy="60" r="10" fill="#FFFDF9" stroke="#DDA8B8" stroke-width="2"/>
    </svg>`;
  }

  function getClientById(id) {
    return state.clients.find((c) => c.id === id) || null;
  }

  function getProjectById(id) {
    return state.projects.find((p) => p.id === id) || null;
  }

  function getClientPaidTotal(clientId) {
    return state.payments
      .filter((p) => p.clientId === clientId)
      .reduce((sum, p) => {
        if (p.status === "Paid") return sum + (Number(p.amount) || 0);
        return sum + (Number(p.amountPaid) || 0);
      }, 0);
  }

  function getClientPendingTotal(clientId) {
    return state.payments
      .filter((p) => p.clientId === clientId)
      .reduce((sum, p) => {
        const total = Number(p.amount) || 0;
        const paid = p.status === "Paid" ? total : Number(p.amountPaid) || 0;
        return sum + Math.max(0, total - paid);
      }, 0);
  }

  function getEffectivePaymentStatus(p) {
    const total = Number(p.amount) || 0;
    const paid = p.status === "Paid" ? total : Number(p.amountPaid) || 0;
    if (p.status === "Paid" || (total > 0 && paid >= total)) return "Paid";
    if (p.dueDate && p.dueDate < todayISO() && paid < total) return "Overdue";
    if (paid > 0 && paid < total) return "Partially Paid";
    return p.status || "Pending";
  }

  function isFollowupOverdue(f) {
    return !f.completed && Boolean(f.dueDate) && f.dueDate < todayISO();
  }

  /* ------------------------------------------------------------------------
     4. LocalStorage Persistence (Safe JSON Parse & Quota Handling)
     ------------------------------------------------------------------------ */
  function readStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch (err) {
      console.warn(`Could not read "${key}" from LocalStorage:`, err);
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.error(`Failed saving "${key}" to LocalStorage:`, err);
      showToast("Storage limit reached. Try smaller images or export a backup.", "error");
      return false;
    }
  }

  function saveAll() {
    writeStorage(STORAGE_KEYS.clients, state.clients);
    writeStorage(STORAGE_KEYS.projects, state.projects);
    writeStorage(STORAGE_KEYS.payments, state.payments);
    writeStorage(STORAGE_KEYS.followups, state.followups);
    writeStorage(STORAGE_KEYS.activities, state.activities.slice(0, 60));
    writeStorage(STORAGE_KEYS.settings, state.settings);
    writeStorage(STORAGE_KEYS.meta, state.meta);
  }

  function logActivity(text, type = "info") {
    state.activities.unshift({
      id: uid("act"),
      text,
      type,
      timestamp: new Date().toISOString(),
    });
    if (state.activities.length > 60) state.activities.length = 60;
    writeStorage(STORAGE_KEYS.activities, state.activities);
  }

  function estimateStorageKB() {
    let bytes = 0;
    Object.values(STORAGE_KEYS).forEach((k) => {
      const val = localStorage.getItem(k);
      if (val) bytes += val.length * 2;
    });
    return (bytes / 1024).toFixed(1);
  }

  function buildSampleData() {
    const c1 = "cl_amelia";
    const c2 = "cl_daniel";
    const c3 = "cl_maya";
    const c4 = "cl_sophia";
    const c5 = "cl_oliver";
    const c6 = "cl_nina";

    const clients = [
      {
        id: c1,
        clientId: "CL-1001",
        fullName: "Amelia Laurent",
        profileImage: "./assets/client-1.jpg",
        email: "amelia@maisonlaurent.com",
        phone: "+1 (415) 555-0192",
        companyName: "Maison Laurent",
        companyWebsite: "https://maisonlaurent.com",
        address: "418 Hayes St, San Francisco, CA",
        category: "Boutique Retail",
        projectName: "Seasonal Lookbook Refresh",
        serviceType: "Brand & Web Design",
        budget: 8400,
        paymentStatus: "Paid",
        status: "Active",
        registrationDate: monthsAgoISO(4, 12),
        notes: "Prefers soft editorial typography and bi-weekly Thursday review calls.",
        noteHistory: [
          { id: uid("note"), text: "Approved spring pastel color tokens and hero layout.", date: daysFromToday(-5) + "T14:20:00.000Z" },
          { id: uid("note"), text: "Kickoff workshop completed with creative team.", date: monthsAgoISO(4, 12) + "T10:00:00.000Z" },
        ],
      },
      {
        id: c2,
        clientId: "CL-1002",
        fullName: "Daniel Brooks",
        profileImage: "./assets/client-2.jpg",
        email: "daniel@northwoodcreative.co",
        phone: "+1 (212) 555-0148",
        companyName: "Northwood Creative",
        companyWebsite: "https://northwoodcreative.co",
        address: "92 Mercer St, New York, NY",
        category: "Creative Agency",
        projectName: "Client Portal Redesign",
        serviceType: "UI/UX Strategy",
        budget: 12500,
        paymentStatus: "Partially Paid",
        status: "Active",
        registrationDate: monthsAgoISO(3, 8),
        notes: "Looking to simplify onboarding forms and reporting exports for retainer accounts.",
        noteHistory: [
          { id: uid("note"), text: "Shared interactive wireframes for client feedback.", date: daysFromToday(-3) + "T16:45:00.000Z" },
        ],
      },
      {
        id: c3,
        clientId: "CL-1003",
        fullName: "Maya Lin",
        profileImage: "./assets/client-3.jpg",
        email: "maya@sereneskin.studio",
        phone: "+1 (310) 555-0175",
        companyName: "Serene Skin Studio",
        companyWebsite: "https://sereneskin.studio",
        address: "1105 Abbot Kinney Blvd, Venice, CA",
        category: "Wellness & Beauty",
        projectName: "Booking Flow & Packaging",
        serviceType: "E-Commerce Setup",
        budget: 6800,
        paymentStatus: "Pending",
        status: "Active",
        registrationDate: daysFromToday(-10),
        notes: "Wants gentle pastel packaging mockups alongside mobile appointment scheduling.",
        noteHistory: [
          { id: uid("note"), text: "Signed proposal and scheduled discovery call.", date: daysFromToday(-10) + "T11:30:00.000Z" },
        ],
      },
      {
        id: c4,
        clientId: "CL-1004",
        fullName: "Sophia Alvarez",
        profileImage: "",
        email: "sophia@roselaneconsulting.com",
        phone: "+1 (512) 555-0136",
        companyName: "Rose Lane Consulting",
        companyWebsite: "https://roselaneconsulting.com",
        address: "604 South Congress, Austin, TX",
        category: "Coaching & Consulting",
        projectName: "Newsletter & Landing Suite",
        serviceType: "Content & Webflow",
        budget: 4200,
        paymentStatus: "Overdue",
        status: "Active",
        registrationDate: monthsAgoISO(2, 19),
        notes: "Final invoice reminder pending accounting sign-off.",
        noteHistory: [],
      },
      {
        id: c5,
        clientId: "CL-1005",
        fullName: "Oliver Grant",
        profileImage: "",
        email: "oliver@harborhotelgroup.com",
        phone: "+1 (206) 555-0164",
        companyName: "Harbor Hotel Group",
        companyWebsite: "https://harborhotelgroup.com",
        address: "215 Pine St, Seattle, WA",
        category: "Hospitality",
        projectName: "Boutique Menu Identity",
        serviceType: "Brand Identity",
        budget: 5600,
        paymentStatus: "Pending",
        status: "Potential",
        registrationDate: daysFromToday(-4),
        notes: "Evaluating Q1 launch timeline and printed collateral scope.",
        noteHistory: [],
      },
      {
        id: c6,
        clientId: "CL-1006",
        fullName: "Nina Patel",
        profileImage: "",
        email: "nina@velvetbakery.co",
        phone: "+1 (617) 555-0121",
        companyName: "Velvet Bakery Co.",
        companyWebsite: "https://velvetbakery.co",
        address: "78 Newbury St, Boston, MA",
        category: "Hospitality",
        projectName: "Holiday Gift Box Store",
        serviceType: "E-Commerce Setup",
        budget: 4900,
        paymentStatus: "Paid",
        status: "Inactive",
        registrationDate: monthsAgoISO(5, 6),
        notes: "Completed holiday campaign; may return for autumn menu launch.",
        noteHistory: [],
      },
    ];

    const projects = [
      {
        id: "pr_lookbook",
        name: "Seasonal Lookbook Refresh",
        clientId: c1,
        serviceType: "Brand & Web Design",
        status: "In Progress",
        progress: 72,
        budget: 8400,
        startDate: monthsAgoISO(2, 1),
        deadline: daysFromToday(18),
        description: "Editorial storefront templates, typography system, and mobile product cards.",
      },
      {
        id: "pr_portal",
        name: "Client Portal Redesign",
        clientId: c2,
        serviceType: "UI/UX Strategy",
        status: "In Progress",
        progress: 48,
        budget: 12500,
        startDate: monthsAgoISO(1, 10),
        deadline: daysFromToday(29),
        description: "Interactive dashboards, invoice downloads, and shared milestone views.",
      },
      {
        id: "pr_booking",
        name: "Booking Flow & Packaging",
        clientId: c3,
        serviceType: "E-Commerce Setup",
        status: "Not Started",
        progress: 12,
        budget: 6800,
        startDate: daysFromToday(-5),
        deadline: daysFromToday(42),
        description: "Pastel treatment menu, box sleeves, and streamlined booking steps.",
      },
      {
        id: "pr_newsletter",
        name: "Newsletter & Landing Suite",
        clientId: c4,
        serviceType: "Content & Webflow",
        status: "Completed",
        progress: 100,
        budget: 4200,
        startDate: monthsAgoISO(2, 20),
        deadline: daysFromToday(-8),
        description: "Lead-capture landing page and three responsive email templates.",
      },
      {
        id: "pr_menu",
        name: "Boutique Menu Identity",
        clientId: c5,
        serviceType: "Brand Identity",
        status: "On Hold",
        progress: 25,
        budget: 5600,
        startDate: daysFromToday(-4),
        deadline: daysFromToday(55),
        description: "Awaiting seasonal tasting menu confirmation before print production.",
      },
      {
        id: "pr_holiday",
        name: "Holiday Gift Box Store",
        clientId: c6,
        serviceType: "E-Commerce Setup",
        status: "Completed",
        progress: 100,
        budget: 4900,
        startDate: monthsAgoISO(5, 8),
        deadline: monthsAgoISO(3, 28),
        description: "Limited-run online store for pastel pastry gift boxes.",
      },
    ];

    const payments = [
      {
        id: "pay_1",
        invoiceNumber: "INV-2041",
        clientId: c6,
        projectId: "pr_holiday",
        amount: 4900,
        amountPaid: 4900,
        status: "Paid",
        method: "Bank Transfer",
        paymentDate: monthsAgoISO(5, 18),
        dueDate: monthsAgoISO(5, 15),
        notes: "Paid in full prior to launch.",
      },
      {
        id: "pay_2",
        invoiceNumber: "INV-2042",
        clientId: c1,
        projectId: "pr_lookbook",
        amount: 4200,
        amountPaid: 4200,
        status: "Paid",
        method: "Stripe",
        paymentDate: monthsAgoISO(4, 15),
        dueDate: monthsAgoISO(4, 15),
        notes: "50% project deposit.",
      },
      {
        id: "pay_3",
        invoiceNumber: "INV-2043",
        clientId: c2,
        projectId: "pr_portal",
        amount: 6250,
        amountPaid: 6250,
        status: "Paid",
        method: "Bank Transfer",
        paymentDate: monthsAgoISO(3, 12),
        dueDate: monthsAgoISO(3, 10),
        notes: "Phase 1 discovery milestone.",
      },
      {
        id: "pay_4",
        invoiceNumber: "INV-2044",
        clientId: c1,
        projectId: "pr_lookbook",
        amount: 4200,
        amountPaid: 4200,
        status: "Paid",
        method: "Credit Card",
        paymentDate: monthsAgoISO(2, 22),
        dueDate: monthsAgoISO(2, 20),
        notes: "Final lookbook design balance.",
      },
      {
        id: "pay_5",
        invoiceNumber: "INV-2045",
        clientId: c2,
        projectId: "pr_portal",
        amount: 6250,
        amountPaid: 3100,
        status: "Partially Paid",
        method: "Bank Transfer",
        paymentDate: monthsAgoISO(1, 14),
        dueDate: daysFromToday(14),
        notes: "Remaining installment scheduled for next billing cycle.",
      },
      {
        id: "pay_6",
        invoiceNumber: "INV-2046",
        clientId: c4,
        projectId: "pr_newsletter",
        amount: 2100,
        amountPaid: 0,
        status: "Overdue",
        method: "PayPal",
        paymentDate: "",
        dueDate: daysFromToday(-7),
        notes: "Final launch balance awaiting accounting review.",
      },
      {
        id: "pay_7",
        invoiceNumber: "INV-2047",
        clientId: c3,
        projectId: "pr_booking",
        amount: 3400,
        amountPaid: 0,
        status: "Pending",
        method: "Stripe",
        paymentDate: "",
        dueDate: daysFromToday(9),
        notes: "50% deposit invoice sent after proposal signature.",
      },
    ];

    const followups = [
      {
        id: "fu_1",
        clientId: c4,
        title: "Check on overdue invoice INV-2046",
        dueDate: daysFromToday(-2),
        priority: "High",
        channel: "Email",
        notes: "Send a gentle reminder with the PDF receipt attached.",
        completed: false,
      },
      {
        id: "fu_2",
        clientId: c3,
        title: "Confirm pastel packaging proofs",
        dueDate: daysFromToday(0),
        priority: "Normal",
        channel: "Meeting",
        notes: "Walk through foil stamp and cream paper swatches.",
        completed: false,
      },
      {
        id: "fu_3",
        clientId: c2,
        title: "Prototype usability feedback call",
        dueDate: daysFromToday(3),
        priority: "Normal",
        channel: "Call",
        notes: "Review client portal filter controls with Daniel's team.",
        completed: false,
      },
      {
        id: "fu_4",
        clientId: c5,
        title: "Send revised Q1 project timeline",
        dueDate: daysFromToday(6),
        priority: "Low",
        channel: "Email",
        notes: "Include print lead times for boutique menu cards.",
        completed: false,
      },
      {
        id: "fu_5",
        clientId: c1,
        title: "Share finalized color palette doc",
        dueDate: daysFromToday(-5),
        priority: "Normal",
        channel: "Message",
        notes: "Delivered tokens and typography scale.",
        completed: true,
      },
    ];

    const activities = [
      {
        id: "act_1",
        text: "Added new client Maya Lin (Serene Skin Studio)",
        type: "client",
        timestamp: daysFromToday(-1) + "T10:15:00.000Z",
      },
      {
        id: "act_2",
        text: "Recorded partial payment of $3,100 on INV-2045",
        type: "payment",
        timestamp: daysFromToday(-2) + "T15:30:00.000Z",
      },
      {
        id: "act_3",
        text: "Completed follow-up with Amelia Laurent",
        type: "followup",
        timestamp: daysFromToday(-4) + "T09:40:00.000Z",
      },
      {
        id: "act_4",
        text: "Updated Seasonal Lookbook Refresh progress to 72%",
        type: "project",
        timestamp: daysFromToday(-5) + "T17:12:00.000Z",
      },
    ];

    return { clients, projects, payments, followups, activities };
  }

  function loadState() {
    state.settings = { ...DEFAULT_SETTINGS, ...readStorage(STORAGE_KEYS.settings, {}) };
    state.meta = {
      initialized: false,
      nextClientSeq: 1007,
      nextInvoiceSeq: 2048,
      ...readStorage(STORAGE_KEYS.meta, {}),
    };

    if (!state.meta.initialized) {
      const sample = buildSampleData();
      state.clients = sample.clients;
      state.projects = sample.projects;
      state.payments = sample.payments;
      state.followups = sample.followups;
      state.activities = sample.activities;
      state.meta.initialized = true;
      saveAll();
    } else {
      state.clients = Array.isArray(readStorage(STORAGE_KEYS.clients, []))
        ? readStorage(STORAGE_KEYS.clients, [])
        : [];
      state.projects = Array.isArray(readStorage(STORAGE_KEYS.projects, []))
        ? readStorage(STORAGE_KEYS.projects, [])
        : [];
      state.payments = Array.isArray(readStorage(STORAGE_KEYS.payments, []))
        ? readStorage(STORAGE_KEYS.payments, [])
        : [];
      state.followups = Array.isArray(readStorage(STORAGE_KEYS.followups, []))
        ? readStorage(STORAGE_KEYS.followups, [])
        : [];
      state.activities = Array.isArray(readStorage(STORAGE_KEYS.activities, []))
        ? readStorage(STORAGE_KEYS.activities, [])
        : [];
    }
  }

  function applyAppearanceSettings() {
    const opacity = Math.min(0.96, Math.max(0.55, Number(state.settings.glassOpacity) || 0.84));
    document.documentElement.style.setProperty("--glass-opacity", String(opacity));

    const customBg = safeUrl(state.settings.customBackground);
    if (customBg) {
      document.body.style.backgroundImage = `url("${customBg.replace(/"/g, "%22")}")`;
    } else {
      document.body.style.backgroundImage = 'url("./assets/background.jpg")';
    }

    const nameEl = document.getElementById("topbarUserName");
    const roleEl = document.getElementById("topbarUserRole");
    const avatarEl = document.getElementById("topbarAvatar");
    const studioEl = document.getElementById("sidebarStudioLabel");

    if (nameEl) nameEl.textContent = state.settings.ownerName || "Studio Owner";
    if (roleEl) roleEl.textContent = state.settings.ownerRole || "Workspace";
    if (studioEl) studioEl.textContent = state.settings.studioName || "Local browser workspace";
    if (avatarEl) {
      avatarEl.src = safeUrl(state.settings.ownerAvatar) || "./assets/avatar-owner.jpg";
    }
  }

  /* ------------------------------------------------------------------------
     5. Toast & Confirmation Dialogs (No window.alert / window.confirm)
     ------------------------------------------------------------------------ */
  function showToast(message, type = "success") {
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    const iconName =
      type === "error" ? "alert-circle" : type === "info" ? "info" : "check-circle";
    toast.innerHTML = `<span class="toast-icon">${icon(iconName)}</span><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add("leaving");
      setTimeout(() => toast.remove(), 220);
    }, 3200);
  }

  function showConfirm({ title, message, confirmLabel = "Delete", danger = true, onConfirm }) {
    const overlay = document.getElementById("confirmOverlay");
    const titleEl = document.getElementById("confirmTitle");
    const msgEl = document.getElementById("confirmMessage");
    const okBtn = document.getElementById("confirmOkBtn");

    titleEl.textContent = title || "Confirm Action";
    msgEl.textContent = message || "Are you sure you want to continue?";
    okBtn.textContent = confirmLabel;
    okBtn.className = danger ? "btn btn-danger" : "btn btn-primary";

    state.pendingConfirm = onConfirm;
    overlay.hidden = false;
    overlay.setAttribute("aria-hidden", "false");
    okBtn.focus();
  }

  function closeConfirm() {
    const overlay = document.getElementById("confirmOverlay");
    overlay.hidden = true;
    overlay.setAttribute("aria-hidden", "true");
    state.pendingConfirm = null;
  }

  /* ------------------------------------------------------------------------
     6. Modal Helper
     ------------------------------------------------------------------------ */
  function openModal({ title, subtitle = "", bodyHtml, footerHtml, onMount }) {
    const overlay = document.getElementById("modalOverlay");
    document.getElementById("modalTitle").textContent = title;
    const subEl = document.getElementById("modalSubtitle");
    if (subtitle) {
      subEl.textContent = subtitle;
      subEl.hidden = false;
    } else {
      subEl.hidden = true;
    }
    const body = document.getElementById("modalBody");
    const footer = document.getElementById("modalFooter");
    body.innerHTML = bodyHtml;
    footer.innerHTML = footerHtml || "";

    overlay.hidden = false;
    overlay.setAttribute("aria-hidden", "false");
    attachAvatarFallbacks(body);
    if (typeof onMount === "function") onMount(body, footer);
  }

  function closeModal() {
    const overlay = document.getElementById("modalOverlay");
    overlay.hidden = true;
    overlay.setAttribute("aria-hidden", "true");
    document.getElementById("modalBody").innerHTML = "";
    document.getElementById("modalFooter").innerHTML = "";
  }

  /* ------------------------------------------------------------------------
     7. Live Computed Statistics
     ------------------------------------------------------------------------ */
  function computeMetrics() {
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth();

    const totalClients = state.clients.length;
    const activeClients = state.clients.filter((c) => c.status === "Active").length;
    const inactiveClients = state.clients.filter((c) => c.status === "Inactive").length;
    const potentialClients = state.clients.filter((c) => c.status === "Potential").length;
    const newClientsThisMonth = state.clients.filter((c) => {
      if (!c.registrationDate) return false;
      const d = new Date(c.registrationDate + "T12:00:00");
      return d.getFullYear() === curYear && d.getMonth() === curMonth;
    }).length;

    let totalRevenue = 0;
    let pendingPayments = 0;
    let overduePayments = 0;
    let paidInvoicesCount = 0;
    let unpaidInvoicesCount = 0;

    state.payments.forEach((p) => {
      const total = Number(p.amount) || 0;
      const effStatus = getEffectivePaymentStatus(p);
      const paid = effStatus === "Paid" ? total : Number(p.amountPaid) || 0;
      const remaining = Math.max(0, total - paid);
      totalRevenue += paid;
      pendingPayments += remaining;
      if (effStatus === "Overdue") overduePayments += remaining;
      if (effStatus === "Paid") paidInvoicesCount += 1;
      else unpaidInvoicesCount += 1;
    });

    const overdueFollowups = state.followups.filter((f) => isFollowupOverdue(f)).length;
    const upcomingFollowups = state.followups.filter((f) => !f.completed && !isFollowupOverdue(f)).length;
    const totalPendingFollowups = state.followups.filter((f) => !f.completed).length;

    return {
      totalClients,
      activeClients,
      inactiveClients,
      potentialClients,
      newClientsThisMonth,
      totalRevenue,
      pendingPayments,
      overduePayments,
      paidInvoicesCount,
      unpaidInvoicesCount,
      overdueFollowups,
      upcomingFollowups,
      totalPendingFollowups,
    };
  }

  function computeLast6MonthsRevenue() {
    const labels = [];
    const collected = [];
    const pending = [];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      labels.push(`${monthNames[m]} '${String(y).slice(-2)}`);

      let colSum = 0;
      let penSum = 0;
      state.payments.forEach((p) => {
        const eff = getEffectivePaymentStatus(p);
        const total = Number(p.amount) || 0;
        const paid = eff === "Paid" ? total : Number(p.amountPaid) || 0;
        const rem = Math.max(0, total - paid);

        const dateRef = p.paymentDate || p.dueDate;
        if (!dateRef) return;
        const pd = new Date(dateRef + "T12:00:00");
        if (pd.getFullYear() === y && pd.getMonth() === m) {
          colSum += paid;
        }
        if (rem > 0 && p.dueDate) {
          const dd = new Date(p.dueDate + "T12:00:00");
          if (dd.getFullYear() === y && dd.getMonth() === m) {
            penSum += rem;
          }
        }
      });

      collected.push(Math.round(colSum));
      pending.push(Math.round(penSum));
    }

    return { labels, collected, pending };
  }

  /* ------------------------------------------------------------------------
     8. Chart Rendering (Chart.js primary + Canvas Fallback if CDN blocked)
     ------------------------------------------------------------------------ */
  function destroyCharts() {
    state.charts.forEach((c) => {
      if (c && typeof c.destroy === "function") c.destroy();
    });
    state.charts = [];
  }

  function renderBarLineChart(canvasId, { labels, datasets, stacked = false, horizontal = false }) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    if (typeof window.Chart === "function") {
      const chart = new window.Chart(canvas.getContext("2d"), {
        type: "bar",
        data: { labels, datasets },
        options: {
          indexAxis: horizontal ? "y" : "x",
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 380 },
          plugins: {
            legend: {
              display: datasets.length > 1,
              position: "bottom",
              labels: {
                color: "#625363",
                font: { family: "Nunito, sans-serif", weight: "700", size: 12 },
                boxWidth: 10,
                boxHeight: 10,
                usePointStyle: true,
                pointStyle: "rectRounded",
              },
            },
            tooltip: {
              backgroundColor: "rgba(67, 53, 69, 0.92)",
              titleFont: { family: "Quicksand, sans-serif", weight: "700" },
              bodyFont: { family: "Nunito, sans-serif" },
              cornerRadius: 10,
              padding: 10,
            },
          },
          scales: {
            x: {
              stacked,
              grid: { display: horizontal, color: "rgba(190,152,166,0.16)" },
              ticks: {
                color: "#786979",
                font: { family: "Nunito, sans-serif", size: 12, weight: "600" },
              },
              border: { display: false },
            },
            y: {
              stacked,
              beginAtZero: true,
              grid: { display: !horizontal, color: "rgba(190,152,166,0.16)" },
              ticks: {
                color: "#786979",
                font: { family: "Nunito, sans-serif", size: 12, weight: "600" },
                precision: 0,
              },
              border: { display: false },
            },
          },
        },
      });
      state.charts.push(chart);
      return;
    }

    // Crisp native canvas fallback if Chart.js CDN is unreachable
    drawFallbackBarChart(canvas, labels, datasets[0]);
  }

  function renderDoughnutChart(canvasId, { labels, values, colors }) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const total = values.reduce((a, b) => a + b, 0);

    if (typeof window.Chart === "function") {
      const chart = new window.Chart(canvas.getContext("2d"), {
        type: "doughnut",
        data: {
          labels: total === 0 ? ["No Data"] : labels,
          datasets: [
            {
              data: total === 0 ? [1] : values,
              backgroundColor: total === 0 ? ["rgba(216,201,232,0.4)"] : colors,
              borderColor: "#FFFDF9",
              borderWidth: 3,
              hoverOffset: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "66%",
          animation: { duration: 400 },
          plugins: {
            legend: { display: false },
            tooltip: {
              enabled: total > 0,
              backgroundColor: "rgba(67, 53, 69, 0.92)",
              cornerRadius: 10,
              padding: 10,
            },
          },
        },
      });
      state.charts.push(chart);
      return;
    }

    drawFallbackDoughnut(canvas, values, colors);
  }

  function drawFallbackBarChart(canvas, labels, dataset) {
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(280, Math.floor(rect.width));
    const h = Math.max(180, Math.floor(rect.height));
    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const data = dataset.data || [];
    const maxVal = Math.max(1, ...data);
    const padL = 44;
    const padB = 34;
    const padT = 16;
    const padR = 16;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const step = plotW / Math.max(1, labels.length);
    const barW = Math.min(40, step * 0.56);

    ctx.font = "600 11px Nunito, sans-serif";
    ctx.strokeStyle = "rgba(190,152,166,0.2)";
    for (let g = 0; g <= 3; g++) {
      const y = padT + (plotH * g) / 3;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
    }

    labels.forEach((lbl, i) => {
      const val = data[i] || 0;
      const bh = (val / maxVal) * plotH;
      const x = padL + step * i + (step - barW) / 2;
      const y = padT + plotH - bh;
      const color = Array.isArray(dataset.backgroundColor)
        ? dataset.backgroundColor[i % dataset.backgroundColor.length]
        : dataset.backgroundColor || "#DDA8B8";
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, y, barW, Math.max(3, bh), [8, 8, 2, 2]);
      ctx.fill();

      ctx.fillStyle = "#786979";
      ctx.textAlign = "center";
      ctx.fillText(lbl, x + barW / 2, h - 12);
    });
  }

  function drawFallbackDoughnut(canvas, values, colors) {
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(200, Math.floor(rect.width));
    const h = Math.max(180, Math.floor(rect.height));
    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    const total = values.reduce((a, b) => a + b, 0);
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(w, h) * 0.38;
    ctx.lineWidth = r * 0.36;

    if (total === 0) {
      ctx.strokeStyle = "rgba(216,201,232,0.45)";
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }

    let start = -Math.PI / 2;
    values.forEach((v, i) => {
      if (!v) return;
      const angle = (v / total) * Math.PI * 2;
      ctx.strokeStyle = colors[i];
      ctx.beginPath();
      ctx.arc(cx, cy, r, start, start + angle);
      ctx.stroke();
      start += angle;
    });
  }

  /* ------------------------------------------------------------------------
     9. Navigation, Sidebar Counts & Notification Popover
     ------------------------------------------------------------------------ */
  function updateChromeCounts() {
    const m = computeMetrics();
    const cCount = document.getElementById("navClientCount");
    const pCount = document.getElementById("navProjectCount");
    const fCount = document.getElementById("navFollowupCount");
    if (cCount) cCount.textContent = String(m.totalClients);
    if (pCount) pCount.textContent = String(state.projects.length);
    if (fCount) fCount.textContent = String(m.totalPendingFollowups);

    const alertCount = m.overdueFollowups + state.payments.filter((p) => getEffectivePaymentStatus(p) === "Overdue").length;
    const badge = document.getElementById("notificationCount");
    if (badge) {
      badge.textContent = String(alertCount);
      badge.hidden = alertCount === 0;
    }

    renderNotificationsPopover();
  }

  function renderNotificationsPopover() {
    const listEl = document.getElementById("notificationList");
    if (!listEl) return;

    const items = [];
    state.followups
      .filter((f) => !f.completed && isFollowupOverdue(f))
      .forEach((f) => {
        const client = getClientById(f.clientId);
        items.push({
          title: f.title,
          meta: `${client ? client.fullName : "Client"} · Overdue (${formatDate(f.dueDate)})`,
          tone: "status-danger",
          action: () => navigateTo("followups"),
        });
      });

    state.payments
      .filter((p) => getEffectivePaymentStatus(p) === "Overdue")
      .forEach((p) => {
        const client = getClientById(p.clientId);
        const rem = Math.max(0, (Number(p.amount) || 0) - (Number(p.amountPaid) || 0));
        items.push({
          title: `Overdue Invoice ${p.invoiceNumber}`,
          meta: `${client ? client.fullName : "Client"} · ${formatMoney(rem)} due`,
          tone: "status-danger",
          action: () => navigateTo("payments"),
        });
      });

    state.followups
      .filter((f) => !f.completed && !isFollowupOverdue(f))
      .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""))
      .slice(0, 3)
      .forEach((f) => {
        const client = getClientById(f.clientId);
        items.push({
          title: f.title,
          meta: `${client ? client.fullName : "Client"} · ${formatRelativeDate(f.dueDate)}`,
          tone: "status-warn",
          action: () => navigateTo("followups"),
        });
      });

    if (!items.length) {
      listEl.innerHTML = `<div class="empty-state empty-state-compact"><p>All caught up. No overdue reminders or invoices right now.</p></div>`;
      return;
    }

    listEl.innerHTML = items
      .map(
        (it, idx) => `
      <button type="button" class="notif-item" data-notif-idx="${idx}">
        <span class="notif-item-title ${it.tone}">${escapeHtml(it.title)}</span>
        <span class="notif-item-meta">${escapeHtml(it.meta)}</span>
      </button>`
      )
      .join("");

    listEl.querySelectorAll("[data-notif-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.notifIdx);
        toggleNotifications(false);
        if (items[idx]) items[idx].action();
      });
    });
  }

  function toggleNotifications(force) {
    const pop = document.getElementById("notificationPopover");
    const btn = document.getElementById("notificationBtn");
    const willOpen = typeof force === "boolean" ? force : pop.hidden;
    pop.hidden = !willOpen;
    btn.setAttribute("aria-expanded", String(willOpen));
  }

  function toggleMobileSidebar(force) {
    const sb = document.getElementById("sidebar");
    const bd = document.getElementById("sidebarBackdrop");
    const open = typeof force === "boolean" ? force : !sb.classList.contains("open");
    sb.classList.toggle("open", open);
    bd.classList.toggle("open", open);
  }

  function navigateTo(view, options = {}) {
    state.activeView = view;
    if (options.clientId) state.selectedClientId = options.clientId;
    if (options.detailTab) state.activeDetailTab = options.detailTab;

    const navActive = view === "client-detail" ? "clients" : view;
    document.querySelectorAll("#sidebarNav .nav-item").forEach((el) => {
      el.classList.toggle("active", el.dataset.nav === navActive);
    });

    toggleMobileSidebar(false);
    toggleNotifications(false);
    renderActiveView();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function renderActiveView() {
    destroyCharts();
    updateChromeCounts();

    const main = document.getElementById("mainContent");
    if (!main) return;

    main.classList.remove("view-enter");
    void main.offsetWidth;

    switch (state.activeView) {
      case "dashboard":
        renderDashboardView(main);
        break;
      case "clients":
        renderClientsView(main);
        break;
      case "client-detail":
        renderClientDetailView(main);
        break;
      case "projects":
        renderProjectsView(main);
        break;
      case "payments":
        renderPaymentsView(main);
        break;
      case "followups":
        renderFollowupsView(main);
        break;
      case "reports":
        renderReportsView(main);
        break;
      case "settings":
        renderSettingsView(main);
        break;
      default:
        renderDashboardView(main);
    }

    attachAvatarFallbacks(main);
    main.classList.add("view-enter");
  }

  /* ------------------------------------------------------------------------
     10. Global Search Dropdown
     ------------------------------------------------------------------------ */
  function handleGlobalSearch() {
    const input = document.getElementById("globalSearchInput");
    const clearBtn = document.getElementById("globalSearchClear");
    const box = document.getElementById("globalSearchResults");
    const q = input.value.trim().toLowerCase();

    clearBtn.hidden = !q;
    if (!q) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }

    const clientHits = state.clients.filter((c) =>
      [c.fullName, c.email, c.phone, c.companyName, c.clientId, c.projectName]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
    const projectHits = state.projects.filter((p) => {
      const c = getClientById(p.clientId);
      return [p.name, p.status, p.serviceType, c?.fullName].join(" ").toLowerCase().includes(q);
    });
    const paymentHits = state.payments.filter((p) => {
      const c = getClientById(p.clientId);
      return [p.invoiceNumber, p.status, c?.fullName, p.notes].join(" ").toLowerCase().includes(q);
    });
    const followupHits = state.followups.filter((f) => {
      const c = getClientById(f.clientId);
      return [f.title, f.notes, c?.fullName].join(" ").toLowerCase().includes(q);
    });

    const parts = [];
    if (clientHits.length) {
      parts.push(`<div class="search-group-title">Clients</div>`);
      clientHits.slice(0, 4).forEach((c) => {
        parts.push(`<button type="button" class="search-result-item" data-sr-type="client" data-sr-id="${escapeHtml(c.id)}">
          <div class="search-result-main">
            <div class="search-result-title">${escapeHtml(c.fullName)}</div>
            <div class="search-result-sub">${escapeHtml(c.companyName || c.email)} · ${escapeHtml(c.clientId)}</div>
          </div>
          <span class="search-result-type ${statusToneClass(c.status)}">${escapeHtml(c.status)}</span>
        </button>`);
      });
    }
    if (projectHits.length) {
      parts.push(`<div class="search-group-title">Projects</div>`);
      projectHits.slice(0, 3).forEach((p) => {
        parts.push(`<button type="button" class="search-result-item" data-sr-type="project" data-sr-id="${escapeHtml(p.id)}">
          <div class="search-result-main">
            <div class="search-result-title">${escapeHtml(p.name)}</div>
            <div class="search-result-sub">${escapeHtml(getClientById(p.clientId)?.fullName || "Unassigned")} · ${p.progress}%</div>
          </div>
          <span class="search-result-type">${escapeHtml(p.status)}</span>
        </button>`);
      });
    }
    if (paymentHits.length) {
      parts.push(`<div class="search-group-title">Payments</div>`);
      paymentHits.slice(0, 3).forEach((p) => {
        parts.push(`<button type="button" class="search-result-item" data-sr-type="payment" data-sr-id="${escapeHtml(p.id)}">
          <div class="search-result-main">
            <div class="search-result-title">${escapeHtml(p.invoiceNumber)} · ${formatMoney(p.amount)}</div>
            <div class="search-result-sub">${escapeHtml(getClientById(p.clientId)?.fullName || "Client")}</div>
          </div>
          <span class="search-result-type ${statusToneClass(getEffectivePaymentStatus(p))}">${escapeHtml(getEffectivePaymentStatus(p))}</span>
        </button>`);
      });
    }
    if (followupHits.length) {
      parts.push(`<div class="search-group-title">Follow-ups</div>`);
      followupHits.slice(0, 3).forEach((f) => {
        parts.push(`<button type="button" class="search-result-item" data-sr-type="followup" data-sr-id="${escapeHtml(f.id)}">
          <div class="search-result-main">
            <div class="search-result-title">${escapeHtml(f.title)}</div>
            <div class="search-result-sub">${escapeHtml(getClientById(f.clientId)?.fullName || "Client")} · ${formatDate(f.dueDate)}</div>
          </div>
          <span class="search-result-type">${f.completed ? "Done" : "Open"}</span>
        </button>`);
      });
    }

    if (!parts.length) {
      parts.push(`<div class="empty-state empty-state-compact"><p>No matches found for "${escapeHtml(input.value.trim())}".</p></div>`);
    }

    box.innerHTML = parts.join("");
    box.hidden = false;

    box.querySelectorAll("[data-sr-type]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const type = btn.dataset.srType;
        const id = btn.dataset.srId;
        box.hidden = true;
        input.value = "";
        clearBtn.hidden = true;
        if (type === "client") navigateTo("client-detail", { clientId: id, detailTab: "overview" });
        else if (type === "project") navigateTo("projects");
        else if (type === "payment") navigateTo("payments");
        else if (type === "followup") navigateTo("followups");
      });
    });
  }

  /* ------------------------------------------------------------------------
     11. VIEW 1 — Dashboard Overview
     ------------------------------------------------------------------------ */
  function renderDashboardView(container) {
    const m = computeMetrics();
    const firstName = (state.settings.ownerName || "there").split(" ")[0];
    const recentClients = [...state.clients]
      .sort((a, b) => (b.registrationDate || "").localeCompare(a.registrationDate || ""))
      .slice(0, 5);
    const upcomingFollowups = state.followups
      .filter((f) => !f.completed)
      .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""))
      .slice(0, 5);
    const recentActivities = state.activities.slice(0, 5);

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-wrap">
          <h1 class="page-title">Welcome back, ${escapeHtml(firstName)}</h1>
          <p class="page-subtitle">Here is your live overview of clients, projects, revenue, and upcoming reminders.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary" id="dashAddPaymentBtn">
            <span class="btn-icon">${icon("wallet", "icon-svg-sm")}</span>
            <span>Record Payment</span>
          </button>
          <button type="button" class="btn btn-primary" id="dashAddClientBtn">
            <span class="btn-icon">${icon("plus", "icon-svg-sm")}</span>
            <span>New Client</span>
          </button>
        </div>
      </div>

      <section class="kpi-grid" aria-label="Key metrics">
        <article class="kpi-card glass-surface">
          <div class="kpi-top">
            <span class="kpi-label">Total Clients</span>
            <span class="kpi-icon-box tint-pink">${icon("users")}</span>
          </div>
          <div class="kpi-value tabular-nums">${m.totalClients}</div>
          <div class="kpi-note">${m.potentialClients} potential lead${m.potentialClients === 1 ? "" : "s"}</div>
        </article>

        <article class="kpi-card glass-surface">
          <div class="kpi-top">
            <span class="kpi-label">Active Clients</span>
            <span class="kpi-icon-box tint-lavender">${icon("user-check")}</span>
          </div>
          <div class="kpi-value tabular-nums">${m.activeClients}</div>
          <div class="kpi-note">${m.totalClients ? Math.round((m.activeClients / m.totalClients) * 100) : 0}% of total roster</div>
        </article>

        <article class="kpi-card glass-surface">
          <div class="kpi-top">
            <span class="kpi-label">Inactive Clients</span>
            <span class="kpi-icon-box tint-rose">${icon("user-x")}</span>
          </div>
          <div class="kpi-value tabular-nums">${m.inactiveClients}</div>
          <div class="kpi-note">Archived or paused accounts</div>
        </article>

        <article class="kpi-card glass-surface">
          <div class="kpi-top">
            <span class="kpi-label">New This Month</span>
            <span class="kpi-icon-box tint-cream">${icon("user-plus")}</span>
          </div>
          <div class="kpi-value tabular-nums">${m.newClientsThisMonth}</div>
          <div class="kpi-note">Registered in current month</div>
        </article>

        <article class="kpi-card glass-surface">
          <div class="kpi-top">
            <span class="kpi-label">Total Revenue</span>
            <span class="kpi-icon-box tint-peach">${icon("trending-up")}</span>
          </div>
          <div class="kpi-value tabular-nums">${formatMoney(m.totalRevenue)}</div>
          <div class="kpi-note">${m.paidInvoicesCount} paid invoice${m.paidInvoicesCount === 1 ? "" : "s"}</div>
        </article>

        <article class="kpi-card glass-surface">
          <div class="kpi-top">
            <span class="kpi-label">Pending Payments</span>
            <span class="kpi-icon-box tint-pink">${icon("clock")}</span>
          </div>
          <div class="kpi-value tabular-nums">${formatMoney(m.pendingPayments)}</div>
          <div class="kpi-note">${m.overduePayments > 0 ? `<span class="status-danger">${formatMoney(m.overduePayments)} overdue</span>` : "All remaining invoices on schedule"}</div>
        </article>
      </section>

      <section class="charts-grid" aria-label="Revenue and client status charts">
        <div class="panel glass-surface">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Monthly Revenue</h2>
              <p class="panel-meta">Collected vs pending balances over the last 6 months</p>
            </div>
            <button type="button" class="text-link-btn" data-go="reports">Full analytics</button>
          </div>
          <div class="chart-canvas-wrap">
            <canvas id="dashRevenueChart" aria-label="Monthly revenue bar chart"></canvas>
          </div>
        </div>

        <div class="panel glass-surface">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Client Status Overview</h2>
              <p class="panel-meta">Live breakdown of your roster</p>
            </div>
          </div>
          <div class="chart-canvas-wrap chart-canvas-wrap-sm">
            <canvas id="dashStatusChart" aria-label="Client status doughnut chart"></canvas>
          </div>
          <div class="chart-legend-list">
            <span class="legend-item"><span class="legend-swatch" style="background:#9ad2b6"></span>Active (${m.activeClients})</span>
            <span class="legend-item"><span class="legend-swatch" style="background:#f2d194"></span>Potential (${m.potentialClients})</span>
            <span class="legend-item"><span class="legend-swatch" style="background:#dda8b8"></span>Inactive (${m.inactiveClients})</span>
          </div>
        </div>
      </section>

      <section class="dashboard-lower-grid" aria-label="Recent clients, follow-ups, and activities">
        <div class="panel glass-surface">
          <div class="panel-header">
            <h2 class="panel-title">Recent Clients</h2>
            <button type="button" class="text-link-btn" data-go="clients">View all</button>
          </div>
          ${
            recentClients.length
              ? `<div class="simple-list">${recentClients
                  .map(
                    (c) => `
                <div class="simple-list-row clickable" data-open-client="${escapeHtml(c.id)}" tabindex="0" role="button">
                  ${renderAvatar(c)}
                  <div class="row-main">
                    <div class="row-title">${escapeHtml(c.fullName)}</div>
                    <div class="row-meta">${escapeHtml(c.companyName || c.category || c.email)} · ${escapeHtml(c.clientId)}</div>
                  </div>
                  <div class="row-end">
                    <span class="tabular-nums" style="font-weight:700;color:var(--text-strong);font-size:13.5px">${formatMoney(c.budget)}</span>
                    <span class="status-text ${statusToneClass(c.status)}">${escapeHtml(c.status)}</span>
                  </div>
                </div>`
                  )
                  .join("")}</div>`
              : `<div class="empty-state empty-state-compact">${emptyIllustrationSVG()}<p>No clients yet. Add your first client to start tracking.</p></div>`
          }
        </div>

        <div class="panel glass-surface">
          <div class="panel-header">
            <h2 class="panel-title">Upcoming Follow-ups</h2>
            <button type="button" class="text-link-btn" data-go="followups">Manage</button>
          </div>
          ${
            upcomingFollowups.length
              ? `<div class="simple-list">${upcomingFollowups
                  .map((f) => {
                    const client = getClientById(f.clientId);
                    const overdue = isFollowupOverdue(f);
                    return `
                    <div class="simple-list-row">
                      <button type="button" class="followup-check" data-complete-fu="${escapeHtml(f.id)}" aria-label="Mark follow-up complete" title="Mark complete"></button>
                      <div class="row-main">
                        <div class="row-title">${escapeHtml(f.title)}</div>
                        <div class="row-meta">
                          <span>${escapeHtml(client ? client.fullName : "Client")}</span>
                          <span class="sep">·</span>
                          <span class="${overdue ? "status-danger" : ""}" style="font-weight:700">${escapeHtml(formatRelativeDate(f.dueDate))}</span>
                        </div>
                      </div>
                    </div>`;
                  })
                  .join("")}</div>`
              : `<div class="empty-state empty-state-compact"><p>No pending follow-ups. Everything is up to date.</p></div>`
          }
        </div>

        <div class="panel glass-surface">
          <div class="panel-header">
            <h2 class="panel-title">Recent Activities</h2>
            <span class="panel-meta tabular-nums">${state.activities.length} logged</span>
          </div>
          ${
            recentActivities.length
              ? `<div class="simple-list">${recentActivities
                  .map(
                    (a) => `
                <div class="simple-list-row">
                  <div class="row-main">
                    <div class="row-title" style="white-space:normal;font-weight:600;font-size:13.5px">${escapeHtml(a.text)}</div>
                    <div class="row-meta">${escapeHtml(formatTimeAgo(a.timestamp))}</div>
                  </div>
                </div>`
                  )
                  .join("")}</div>`
              : `<div class="empty-state empty-state-compact"><p>Activity updates appear as you add or edit records.</p></div>`
          }
        </div>
      </section>
    `;

    // Wire events
    document.getElementById("dashAddClientBtn")?.addEventListener("click", () => openClientModal());
    document.getElementById("dashAddPaymentBtn")?.addEventListener("click", () => openPaymentModal());
    container.querySelectorAll("[data-go]").forEach((el) =>
      el.addEventListener("click", () => navigateTo(el.dataset.go))
    );
    container.querySelectorAll("[data-open-client]").forEach((el) => {
      const go = () => navigateTo("client-detail", { clientId: el.dataset.openClient, detailTab: "overview" });
      el.addEventListener("click", go);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          go();
        }
      });
    });
    container.querySelectorAll("[data-complete-fu]").forEach((btn) => {
      btn.addEventListener("click", () => toggleFollowupComplete(btn.dataset.completeFu));
    });

    // Charts
    const monthly = computeLast6MonthsRevenue();
    renderBarLineChart("dashRevenueChart", {
      labels: monthly.labels,
      datasets: [
        {
          label: "Collected",
          data: monthly.collected,
          backgroundColor: "rgba(221, 168, 184, 0.85)",
          hoverBackgroundColor: "#c9869b",
          borderRadius: 8,
          maxBarThickness: 36,
        },
        {
          label: "Pending",
          data: monthly.pending,
          backgroundColor: "rgba(216, 201, 232, 0.85)",
          hoverBackgroundColor: "#b8a1d3",
          borderRadius: 8,
          maxBarThickness: 36,
        },
      ],
    });

    renderDoughnutChart("dashStatusChart", {
      labels: ["Active", "Potential", "Inactive"],
      values: [m.activeClients, m.potentialClients, m.inactiveClients],
      colors: ["#9ad2b6", "#f2d194", "#dda8b8"],
    });
  }

  /* ------------------------------------------------------------------------
     12. VIEW 2 — All Clients
     ------------------------------------------------------------------------ */
  function getFilteredClients() {
    const f = state.clientsFilter;
    const q = f.search.trim().toLowerCase();
    let list = [...state.clients];

    if (f.status !== "All") list = list.filter((c) => c.status === f.status);
    if (f.category !== "All") list = list.filter((c) => c.category === f.category);
    if (q) {
      list = list.filter((c) =>
        [c.fullName, c.email, c.phone, c.companyName, c.clientId, c.projectName, c.serviceType]
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    }

    list.sort((a, b) => {
      if (f.sort === "name_asc") return (a.fullName || "").localeCompare(b.fullName || "");
      if (f.sort === "name_desc") return (b.fullName || "").localeCompare(a.fullName || "");
      if (f.sort === "oldest") return (a.registrationDate || "").localeCompare(b.registrationDate || "");
      if (f.sort === "budget_desc") return (Number(b.budget) || 0) - (Number(a.budget) || 0);
      return (b.registrationDate || "").localeCompare(a.registrationDate || "");
    });
    return list;
  }

  function renderClientsView(container) {
    const f = state.clientsFilter;
    const filtered = getFilteredClients();
    const categories = Array.from(
      new Set([...CLIENT_CATEGORIES, ...state.clients.map((c) => c.category).filter(Boolean)])
    );

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-wrap">
          <h1 class="page-title">All Clients</h1>
          <p class="page-subtitle tabular-nums">${state.clients.length} total client${state.clients.length === 1 ? "" : "s"} · ${filtered.length} shown</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary" id="importClientsCsvBtn">
            <span class="btn-icon">${icon("upload", "icon-svg-sm")}</span>
            <span>Import CSV</span>
          </button>
          <button type="button" class="btn btn-secondary" id="exportClientsCsvBtn">
            <span class="btn-icon">${icon("download", "icon-svg-sm")}</span>
            <span>Export CSV</span>
          </button>
          <button type="button" class="btn btn-primary" id="addClientBtn">
            <span class="btn-icon">${icon("plus", "icon-svg-sm")}</span>
            <span>Add Client</span>
          </button>
        </div>
      </div>

      <section class="panel glass-surface">
        <div class="toolbar">
          <div class="toolbar-group" style="flex:1;min-width:220px">
            <div class="inline-search">
              <span class="search-icon">${icon("search", "icon-svg-sm")}</span>
              <input type="search" id="clientSearchInput" class="search-input" value="${escapeHtml(f.search)}" placeholder="Search name, email, or phone..." aria-label="Search clients" />
            </div>
            <div class="segmented-control" role="tablist" aria-label="Filter clients by status">
              ${["All", ...CLIENT_STATUSES]
                .map(
                  (st) =>
                    `<button type="button" class="seg-btn ${f.status === st ? "active" : ""}" data-client-status="${st}">${st}</button>`
                )
                .join("")}
            </div>
          </div>

          <div class="toolbar-group">
            <select id="clientCategoryFilter" class="select-input" aria-label="Filter by category">
              <option value="All">All categories</option>
              ${categories
                .map(
                  (cat) =>
                    `<option value="${escapeHtml(cat)}" ${f.category === cat ? "selected" : ""}>${escapeHtml(cat)}</option>`
                )
                .join("")}
            </select>
            <select id="clientSortSelect" class="select-input" aria-label="Sort clients">
              <option value="newest" ${f.sort === "newest" ? "selected" : ""}>Newest first</option>
              <option value="oldest" ${f.sort === "oldest" ? "selected" : ""}>Oldest first</option>
              <option value="name_asc" ${f.sort === "name_asc" ? "selected" : ""}>Name (A–Z)</option>
              <option value="name_desc" ${f.sort === "name_desc" ? "selected" : ""}>Name (Z–A)</option>
              <option value="budget_desc" ${f.sort === "budget_desc" ? "selected" : ""}>Highest budget</option>
            </select>
            <div class="segmented-control" aria-label="View mode">
              <button type="button" class="seg-btn ${f.mode === "table" ? "active" : ""}" data-client-mode="table" aria-label="Table view">${icon("list", "icon-svg-sm")}</button>
              <button type="button" class="seg-btn ${f.mode === "cards" ? "active" : ""}" data-client-mode="cards" aria-label="Cards view">${icon("layout-grid", "icon-svg-sm")}</button>
            </div>
          </div>
        </div>

        <div id="clientsListContainer">
          ${renderClientsCollection(filtered, f.mode)}
        </div>
      </section>
    `;

    document.getElementById("addClientBtn").addEventListener("click", () => openClientModal());
    document.getElementById("exportClientsCsvBtn").addEventListener("click", exportClientsToCSV);
    document.getElementById("importClientsCsvBtn").addEventListener("click", () => {
      document.getElementById("csvImportInput").click();
    });

    const searchInput = document.getElementById("clientSearchInput");
    searchInput.addEventListener("input", () => {
      state.clientsFilter.search = searchInput.value;
      const list = getFilteredClients();
      document.getElementById("clientsListContainer").innerHTML = renderClientsCollection(list, state.clientsFilter.mode);
      attachClientRowEvents(container);
      attachAvatarFallbacks(container);
    });

    container.querySelectorAll("[data-client-status]").forEach((btn) =>
      btn.addEventListener("click", () => {
        state.clientsFilter.status = btn.dataset.clientStatus;
        renderClientsView(container);
        attachAvatarFallbacks(container);
      })
    );
    document.getElementById("clientCategoryFilter").addEventListener("change", (e) => {
      state.clientsFilter.category = e.target.value;
      renderClientsView(container);
      attachAvatarFallbacks(container);
    });
    document.getElementById("clientSortSelect").addEventListener("change", (e) => {
      state.clientsFilter.sort = e.target.value;
      renderClientsView(container);
      attachAvatarFallbacks(container);
    });
    container.querySelectorAll("[data-client-mode]").forEach((btn) =>
      btn.addEventListener("click", () => {
        state.clientsFilter.mode = btn.dataset.clientMode;
        renderClientsView(container);
        attachAvatarFallbacks(container);
      })
    );

    attachClientRowEvents(container);
  }

  function renderClientsCollection(list, mode) {
    if (!list.length) {
      return `<div class="empty-state">
        ${emptyIllustrationSVG()}
        <h3>No clients found</h3>
        <p>${state.clients.length ? "Try clearing your search or adjusting the status filter." : "Add your first client to manage projects, invoices, and reminders in one calm workspace."}</p>
        <button type="button" class="btn btn-primary" data-empty-add-client>Add Client</button>
      </div>`;
    }

    if (mode === "cards") {
      return `<div class="cards-grid">
        ${list
          .map(
            (c) => `
          <article class="entity-card">
            <div class="entity-card-head">
              <div class="table-client-cell">
                ${renderAvatar(c)}
                <div style="min-width:0">
                  <button type="button" class="table-link entity-card-title" data-view-client="${escapeHtml(c.id)}">${escapeHtml(c.fullName)}</button>
                  <div class="entity-card-meta">${escapeHtml(c.companyName || c.category || "Independent")} · ${escapeHtml(c.clientId)}</div>
                </div>
              </div>
              <span class="status-text ${statusToneClass(c.status)}">${escapeHtml(c.status)}</span>
            </div>
            <div class="entity-card-meta">${escapeHtml(c.email)}${c.phone ? ` · ${escapeHtml(c.phone)}` : ""}</div>
            <div class="entity-card-stats">
              <div>
                <div class="mini-stat-label">Budget</div>
                <div class="mini-stat-value tabular-nums">${formatMoney(c.budget)}</div>
              </div>
              <div>
                <div class="mini-stat-label">Payment</div>
                <div class="mini-stat-value ${statusToneClass(c.paymentStatus)}">${escapeHtml(c.paymentStatus || "Pending")}</div>
              </div>
            </div>
            <div class="entity-card-footer">
              <span class="entity-card-meta">${escapeHtml(formatDate(c.registrationDate))}</span>
              <div class="row-actions">
                <button type="button" class="icon-btn icon-btn-sm" data-view-client="${escapeHtml(c.id)}" aria-label="View ${escapeHtml(c.fullName)}" title="View profile">${icon("eye", "icon-svg-sm")}</button>
                <button type="button" class="icon-btn icon-btn-sm" data-edit-client="${escapeHtml(c.id)}" aria-label="Edit ${escapeHtml(c.fullName)}" title="Edit">${icon("edit", "icon-svg-sm")}</button>
                <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-delete-client="${escapeHtml(c.id)}" aria-label="Delete ${escapeHtml(c.fullName)}" title="Delete">${icon("trash", "icon-svg-sm")}</button>
              </div>
            </div>
          </article>`
          )
          .join("")}
      </div>`;
    }

    return `<div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Client</th>
            <th>Contact</th>
            <th>Service / Project</th>
            <th>Registered</th>
            <th class="num">Budget</th>
            <th>Payment</th>
            <th>Status</th>
            <th class="num">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${list
            .map(
              (c) => `
            <tr>
              <td>
                <div class="table-client-cell">
                  ${renderAvatar(c)}
                  <div style="min-width:0">
                    <button type="button" class="table-link" data-view-client="${escapeHtml(c.id)}">${escapeHtml(c.fullName)}</button>
                    <span class="table-sub">${escapeHtml(c.clientId)}${c.companyName ? ` · ${escapeHtml(c.companyName)}` : ""}</span>
                  </div>
                </div>
              </td>
              <td>
                <div>${escapeHtml(c.email)}</div>
                <span class="table-sub">${escapeHtml(c.phone || "No phone")}</span>
              </td>
              <td>
                <div>${escapeHtml(c.projectName || "—")}</div>
                <span class="table-sub">${escapeHtml(c.serviceType || c.category || "")}</span>
              </td>
              <td class="tabular-nums">${escapeHtml(formatDate(c.registrationDate))}</td>
              <td class="num tabular-nums" style="font-weight:700;color:var(--text-strong)">${formatMoney(c.budget)}</td>
              <td><span class="status-text ${statusToneClass(c.paymentStatus)}">${escapeHtml(c.paymentStatus || "Pending")}</span></td>
              <td><span class="status-text ${statusToneClass(c.status)}">${escapeHtml(c.status)}</span></td>
              <td class="num">
                <div class="row-actions">
                  <button type="button" class="icon-btn icon-btn-sm" data-view-client="${escapeHtml(c.id)}" aria-label="View profile" title="View profile">${icon("eye", "icon-svg-sm")}</button>
                  <button type="button" class="icon-btn icon-btn-sm" data-edit-client="${escapeHtml(c.id)}" aria-label="Edit client" title="Edit">${icon("edit", "icon-svg-sm")}</button>
                  <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-delete-client="${escapeHtml(c.id)}" aria-label="Delete client" title="Delete">${icon("trash", "icon-svg-sm")}</button>
                </div>
              </td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>
    </div>`;
  }

  function attachClientRowEvents(root) {
    root.querySelectorAll("[data-empty-add-client]").forEach((btn) =>
      btn.addEventListener("click", () => openClientModal())
    );
    root.querySelectorAll("[data-view-client]").forEach((btn) =>
      btn.addEventListener("click", () =>
        navigateTo("client-detail", { clientId: btn.dataset.viewClient, detailTab: "overview" })
      )
    );
    root.querySelectorAll("[data-edit-client]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const c = getClientById(btn.dataset.editClient);
        if (c) openClientModal(c);
      })
    );
    root.querySelectorAll("[data-delete-client]").forEach((btn) =>
      btn.addEventListener("click", () => confirmDeleteClient(btn.dataset.deleteClient))
    );
  }

  function openClientModal(existing = null) {
    const isEdit = Boolean(existing);
    const nextCode = isEdit ? existing.clientId : `CL-${state.meta.nextClientSeq}`;
    let tempAvatar = isEdit ? existing.profileImage || "" : "";

    openModal({
      title: isEdit ? "Edit Client" : "Add New Client",
      subtitle: isEdit ? `Update details for ${existing.clientId}` : "All details save immediately to your browser.",
      bodyHtml: `
        <form id="clientForm" class="form-grid" novalidate>
          <div class="form-section-title">Personal & Profile</div>

          <div class="form-group full">
            <label class="form-label">Profile Image (optional)</label>
            <div class="avatar-upload-row">
              <div id="clientAvatarPreview">${renderAvatar({ fullName: existing?.fullName || "New Client", clientId: nextCode, profileImage: tempAvatar }, true)}</div>
              <div class="avatar-upload-controls">
                <input type="url" id="cfImageUrl" class="form-input" value="${escapeHtml(tempAvatar.startsWith("data:") ? "" : tempAvatar)}" placeholder="Paste image URL or upload a photo below" />
                <div class="avatar-upload-actions">
                  <label class="btn btn-secondary btn-sm" style="cursor:pointer">
                    ${icon("image", "icon-svg-sm")}<span>Upload Photo</span>
                    <input type="file" id="cfImageFile" accept="image/*" hidden />
                  </label>
                  <button type="button" class="btn btn-soft btn-sm" id="cfImageClear">Remove</button>
                </div>
              </div>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="cfClientId">Client ID</label>
            <input type="text" id="cfClientId" class="form-input" value="${escapeHtml(nextCode)}" readonly />
          </div>

          <div class="form-group">
            <label class="form-label" for="cfFullName">Full Name<span class="req">*</span></label>
            <input type="text" id="cfFullName" class="form-input" value="${escapeHtml(existing?.fullName || "")}" placeholder="e.g. Amelia Laurent" required />
            <span class="form-error" id="errFullName" hidden></span>
          </div>

          <div class="form-group">
            <label class="form-label" for="cfEmail">Email Address<span class="req">*</span></label>
            <input type="email" id="cfEmail" class="form-input" value="${escapeHtml(existing?.email || "")}" placeholder="name@company.com" required />
            <span class="form-error" id="errEmail" hidden></span>
          </div>

          <div class="form-group">
            <label class="form-label" for="cfPhone">Phone Number</label>
            <input type="tel" id="cfPhone" class="form-input" value="${escapeHtml(existing?.phone || "")}" placeholder="+1 (555) 000-0000" />
          </div>

          <div class="form-section-title">Company Details</div>

          <div class="form-group">
            <label class="form-label" for="cfCompany">Company Name</label>
            <input type="text" id="cfCompany" class="form-input" value="${escapeHtml(existing?.companyName || "")}" placeholder="e.g. Maison Laurent" />
          </div>

          <div class="form-group">
            <label class="form-label" for="cfWebsite">Company Website</label>
            <input type="url" id="cfWebsite" class="form-input" value="${escapeHtml(existing?.companyWebsite || "")}" placeholder="https://example.com" />
            <span class="form-error" id="errWebsite" hidden></span>
          </div>

          <div class="form-group full">
            <label class="form-label" for="cfAddress">Address</label>
            <input type="text" id="cfAddress" class="form-input" value="${escapeHtml(existing?.address || "")}" placeholder="Street, City, State / Country" />
          </div>

          <div class="form-section-title">Engagement & Status</div>

          <div class="form-group">
            <label class="form-label" for="cfCategory">Client Category</label>
            <select id="cfCategory" class="form-select">
              ${CLIENT_CATEGORIES.map((c) => `<option value="${escapeHtml(c)}" ${(existing?.category || "Boutique Retail") === c ? "selected" : ""}>${escapeHtml(c)}</option>`).join("")}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="cfServiceType">Service Type</label>
            <input type="text" id="cfServiceType" class="form-input" value="${escapeHtml(existing?.serviceType || "")}" placeholder="e.g. Brand & Web Design" />
          </div>

          <div class="form-group">
            <label class="form-label" for="cfProjectName">Project Name</label>
            <input type="text" id="cfProjectName" class="form-input" value="${escapeHtml(existing?.projectName || "")}" placeholder="e.g. Seasonal Lookbook" />
          </div>

          <div class="form-group">
            <label class="form-label" for="cfBudget">Budget (${escapeHtml(state.settings.currency)})</label>
            <input type="number" min="0" step="0.01" id="cfBudget" class="form-input tabular-nums" value="${escapeHtml(existing?.budget ?? "")}" placeholder="0" />
          </div>

          <div class="form-group">
            <label class="form-label" for="cfPaymentStatus">Payment Status</label>
            <select id="cfPaymentStatus" class="form-select">
              ${PAYMENT_STATUSES.map((s) => `<option value="${s}" ${(existing?.paymentStatus || "Pending") === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="cfStatus">Client Status</label>
            <select id="cfStatus" class="form-select">
              ${CLIENT_STATUSES.map((s) => `<option value="${s}" ${(existing?.status || "Active") === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="cfRegDate">Registration Date</label>
            <input type="date" id="cfRegDate" class="form-input tabular-nums" value="${escapeHtml(existing?.registrationDate || todayISO())}" />
          </div>

          <div class="form-group full">
            <label class="form-label" for="cfNotes">Notes</label>
            <textarea id="cfNotes" class="form-textarea" placeholder="Preferences, goals, or important account context...">${escapeHtml(existing?.notes || "")}</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="cfCancelBtn">Cancel</button>
        <button type="submit" form="clientForm" class="btn btn-primary">${isEdit ? "Save Changes" : "Add Client"}</button>
      `,
      onMount: (body) => {
        const preview = body.querySelector("#clientAvatarPreview");
        const urlInput = body.querySelector("#cfImageUrl");
        const fileInput = body.querySelector("#cfImageFile");
        const clearBtn = body.querySelector("#cfImageClear");
        const nameInput = body.querySelector("#cfFullName");

        const refreshPreview = () => {
          preview.innerHTML = renderAvatar(
            { fullName: nameInput.value || "New Client", clientId: nextCode, profileImage: tempAvatar },
            true
          );
          attachAvatarFallbacks(preview);
        };

        urlInput.addEventListener("input", () => {
          tempAvatar = urlInput.value.trim();
          refreshPreview();
        });
        nameInput.addEventListener("input", () => {
          if (!tempAvatar) refreshPreview();
        });
        fileInput.addEventListener("change", (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          resizeImageFile(file, 240, 0.82, (dataUrl) => {
            tempAvatar = dataUrl;
            urlInput.value = "";
            refreshPreview();
          });
        });
        clearBtn.addEventListener("click", () => {
          tempAvatar = "";
          urlInput.value = "";
          fileInput.value = "";
          refreshPreview();
        });

        body.querySelector("#cfCancelBtn")?.addEventListener("click", closeModal);
        document.getElementById("cfCancelBtn")?.addEventListener("click", closeModal);

        body.querySelector("#clientForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const fullName = body.querySelector("#cfFullName").value.trim();
          const email = body.querySelector("#cfEmail").value.trim();
          const websiteRaw = body.querySelector("#cfWebsite").value.trim();
          const budget = Math.max(0, Number(body.querySelector("#cfBudget").value) || 0);

          let valid = true;
          const setErr = (inputId, errId, msg) => {
            const inp = body.querySelector(`#${inputId}`);
            const err = body.querySelector(`#${errId}`);
            if (msg) {
              inp.classList.add("invalid");
              err.textContent = msg;
              err.hidden = false;
              valid = false;
            } else {
              inp.classList.remove("invalid");
              err.hidden = true;
            }
          };

          setErr("cfFullName", "errFullName", fullName ? "" : "Full name is required.");
          const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
          setErr("cfEmail", "errEmail", !email ? "Email address is required." : !emailOk ? "Enter a valid email address." : "");
          if (websiteRaw && !safeUrl(websiteRaw)) {
            setErr("cfWebsite", "errWebsite", "Enter a valid website URL (e.g. https://example.com).");
          } else {
            setErr("cfWebsite", "errWebsite", "");
          }

          if (!valid) return;

          const record = {
            id: isEdit ? existing.id : uid("cl"),
            clientId: nextCode,
            fullName,
            profileImage: tempAvatar,
            email,
            phone: body.querySelector("#cfPhone").value.trim(),
            companyName: body.querySelector("#cfCompany").value.trim(),
            companyWebsite: websiteRaw ? safeUrl(websiteRaw) : "",
            address: body.querySelector("#cfAddress").value.trim(),
            category: body.querySelector("#cfCategory").value,
            serviceType: body.querySelector("#cfServiceType").value.trim(),
            projectName: body.querySelector("#cfProjectName").value.trim(),
            budget,
            paymentStatus: body.querySelector("#cfPaymentStatus").value,
            status: body.querySelector("#cfStatus").value,
            registrationDate: body.querySelector("#cfRegDate").value || todayISO(),
            notes: body.querySelector("#cfNotes").value.trim(),
            noteHistory: isEdit ? existing.noteHistory || [] : [],
          };

          if (isEdit) {
            const idx = state.clients.findIndex((c) => c.id === existing.id);
            if (idx !== -1) state.clients[idx] = record;
            logActivity(`Updated client ${record.fullName}`, "client");
            showToast(`${record.fullName} updated.`);
          } else {
            state.clients.unshift(record);
            state.meta.nextClientSeq += 1;
            logActivity(`Added new client ${record.fullName}`, "client");
            showToast(`${record.fullName} added to your clients.`);
          }

          saveAll();
          closeModal();
          renderActiveView();
        });
      },
    });
  }

  function confirmDeleteClient(clientId) {
    const client = getClientById(clientId);
    if (!client) return;
    const projCount = state.projects.filter((p) => p.clientId === clientId).length;
    const payCount = state.payments.filter((p) => p.clientId === clientId).length;
    const fuCount = state.followups.filter((f) => f.clientId === clientId).length;
    const extra = projCount + payCount + fuCount;

    showConfirm({
      title: "Delete Client",
      message: `Are you sure you want to delete ${client.fullName} (${client.clientId})?${extra ? ` This will also remove ${projCount} project(s), ${payCount} payment(s), and ${fuCount} follow-up(s) assigned to this client.` : ""}`,
      confirmLabel: "Delete Client",
      danger: true,
      onConfirm: () => {
        state.clients = state.clients.filter((c) => c.id !== clientId);
        state.projects = state.projects.filter((p) => p.clientId !== clientId);
        state.payments = state.payments.filter((p) => p.clientId !== clientId);
        state.followups = state.followups.filter((f) => f.clientId !== clientId);
        logActivity(`Deleted client ${client.fullName}`, "client");
        saveAll();
        showToast(`${client.fullName} removed.`, "info");
        if (state.activeView === "client-detail" && state.selectedClientId === clientId) {
          navigateTo("clients");
        } else {
          renderActiveView();
        }
      },
    });
  }

  /* ------------------------------------------------------------------------
     13. VIEW 3 — Detailed Client Profile Page
     ------------------------------------------------------------------------ */
  function renderClientDetailView(container) {
    const client = getClientById(state.selectedClientId);
    if (!client) {
      navigateTo("clients");
      return;
    }

    const projects = state.projects.filter((p) => p.clientId === client.id);
    const payments = state.payments.filter((p) => p.clientId === client.id);
    const followups = state.followups.filter((f) => f.clientId === client.id);
    const paidTotal = getClientPaidTotal(client.id);
    const pendingTotal = getClientPendingTotal(client.id);
    const tab = state.activeDetailTab || "overview";

    container.innerHTML = `
      <div>
        <button type="button" class="back-link" id="backToClientsBtn">
          ${icon("arrow-left", "icon-svg-sm")}<span>Back to All Clients</span>
        </button>
      </div>

      <section class="panel glass-surface">
        <div class="profile-hero">
          <div class="profile-hero-main">
            ${renderAvatar(client, true)}
            <div>
              <h1 class="profile-hero-name">${escapeHtml(client.fullName)}</h1>
              <div class="profile-hero-meta">
                <span class="tabular-nums">${escapeHtml(client.clientId)}</span>
                <span class="sep">·</span>
                <span>${escapeHtml(client.companyName || client.category || "Independent")}</span>
                <span class="sep">·</span>
                <span class="status-text ${statusToneClass(client.status)}">${escapeHtml(client.status)}</span>
              </div>
              <div class="profile-hero-meta" style="margin-top:6px">
                <span>Total Spent: <strong class="tabular-nums" style="color:var(--text-strong)">${formatMoney(paidTotal)}</strong></span>
                <span class="sep">·</span>
                <span>Pending: <strong class="tabular-nums" style="color:var(--text-strong)">${formatMoney(pendingTotal)}</strong></span>
              </div>
            </div>
          </div>

          <div class="page-actions">
            <button type="button" class="btn btn-secondary btn-sm" id="cdEditBtn">${icon("edit", "icon-svg-sm")}<span>Edit</span></button>
            <button type="button" class="btn btn-danger-outline btn-sm" id="cdDeleteBtn">${icon("trash", "icon-svg-sm")}<span>Delete</span></button>
          </div>
        </div>

        <div class="toolbar" style="margin-top:18px;padding-bottom:12px;border-bottom:1px solid var(--hairline)">
          <div class="segmented-control" role="tablist">
            <button type="button" class="seg-btn ${tab === "overview" ? "active" : ""}" data-cd-tab="overview">Overview</button>
            <button type="button" class="seg-btn ${tab === "projects" ? "active" : ""}" data-cd-tab="projects">Projects (${projects.length})</button>
            <button type="button" class="seg-btn ${tab === "payments" ? "active" : ""}" data-cd-tab="payments">Payments (${payments.length})</button>
            <button type="button" class="seg-btn ${tab === "followups" ? "active" : ""}" data-cd-tab="followups">Follow-ups (${followups.length})</button>
          </div>
          <div class="toolbar-group">
            <button type="button" class="btn btn-soft btn-sm" id="cdAddProjectBtn">${icon("plus", "icon-svg-sm")}<span>Project</span></button>
            <button type="button" class="btn btn-soft btn-sm" id="cdAddPaymentBtn">${icon("plus", "icon-svg-sm")}<span>Payment</span></button>
            <button type="button" class="btn btn-soft btn-sm" id="cdAddFollowupBtn">${icon("plus", "icon-svg-sm")}<span>Follow-up</span></button>
          </div>
        </div>

        <div style="margin-top:18px">
          ${renderClientDetailTabContent(client, tab, projects, payments, followups)}
        </div>
      </section>
    `;

    document.getElementById("backToClientsBtn").addEventListener("click", () => navigateTo("clients"));
    document.getElementById("cdEditBtn").addEventListener("click", () => openClientModal(client));
    document.getElementById("cdDeleteBtn").addEventListener("click", () => confirmDeleteClient(client.id));
    document.getElementById("cdAddProjectBtn").addEventListener("click", () => openProjectModal(null, client.id));
    document.getElementById("cdAddPaymentBtn").addEventListener("click", () => openPaymentModal(null, client.id));
    document.getElementById("cdAddFollowupBtn").addEventListener("click", () => openFollowupModal(null, client.id));

    container.querySelectorAll("[data-cd-tab]").forEach((btn) =>
      btn.addEventListener("click", () => {
        state.activeDetailTab = btn.dataset.cdTab;
        renderClientDetailView(container);
        attachAvatarFallbacks(container);
      })
    );

    // Note composer on overview
    const noteForm = document.getElementById("cdNoteForm");
    if (noteForm) {
      noteForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const input = document.getElementById("cdNoteInput");
        const text = input.value.trim();
        if (!text) return;
        client.noteHistory = client.noteHistory || [];
        client.noteHistory.unshift({ id: uid("note"), text, date: new Date().toISOString() });
        logActivity(`Added communication note for ${client.fullName}`, "client");
        saveAll();
        showToast("Note added to history.");
        renderClientDetailView(container);
      });
    }

    container.querySelectorAll("[data-del-note]").forEach((btn) =>
      btn.addEventListener("click", () => {
        client.noteHistory = (client.noteHistory || []).filter((n) => n.id !== btn.dataset.delNote);
        saveAll();
        renderClientDetailView(container);
      })
    );

    // Wire nested actions
    container.querySelectorAll("[data-edit-proj]").forEach((btn) =>
      btn.addEventListener("click", () => openProjectModal(getProjectById(btn.dataset.editProj)))
    );
    container.querySelectorAll("[data-del-proj]").forEach((btn) =>
      btn.addEventListener("click", () => confirmDeleteProject(btn.dataset.delProj))
    );
    container.querySelectorAll("[data-mark-paid]").forEach((btn) =>
      btn.addEventListener("click", () => markPaymentPaid(btn.dataset.markPaid))
    );
    container.querySelectorAll("[data-edit-pay]").forEach((btn) =>
      btn.addEventListener("click", () => openPaymentModal(state.payments.find((p) => p.id === btn.dataset.editPay)))
    );
    container.querySelectorAll("[data-del-pay]").forEach((btn) =>
      btn.addEventListener("click", () => confirmDeletePayment(btn.dataset.delPay))
    );
    container.querySelectorAll("[data-toggle-fu]").forEach((btn) =>
      btn.addEventListener("click", () => toggleFollowupComplete(btn.dataset.toggleFu))
    );
    container.querySelectorAll("[data-del-fu]").forEach((btn) =>
      btn.addEventListener("click", () => confirmDeleteFollowup(btn.dataset.delFu))
    );
  }

  function renderClientDetailTabContent(client, tab, projects, payments, followups) {
    if (tab === "projects") {
      if (!projects.length) {
        return `<div class="empty-state empty-state-compact"><p>No projects assigned to this client yet.</p></div>`;
      }
      return `<div class="cards-grid" style="padding-top:0">
        ${projects
          .map(
            (p) => `
          <article class="entity-card">
            <div class="entity-card-head">
              <div>
                <div class="entity-card-title">${escapeHtml(p.name)}</div>
                <div class="entity-card-meta">${escapeHtml(p.serviceType || "Project")} · Due ${escapeHtml(formatDate(p.deadline))}</div>
              </div>
              <span class="status-text ${statusToneClass(p.status)}">${escapeHtml(p.status)}</span>
            </div>
            <div class="progress-wrap">
              <div class="progress-header"><span>Progress</span><span class="tabular-nums">${p.progress}%</span></div>
              <div class="progress-track"><div class="progress-fill ${p.status === "Completed" ? "done" : p.status === "On Hold" ? "hold" : ""}" style="width:${Math.min(100, Math.max(0, p.progress))}%"></div></div>
            </div>
            <div class="entity-card-footer">
              <span class="tabular-nums" style="font-weight:700;color:var(--text-strong)">${formatMoney(p.budget)}</span>
              <div class="row-actions">
                <button type="button" class="icon-btn icon-btn-sm" data-edit-proj="${escapeHtml(p.id)}" aria-label="Edit project">${icon("edit", "icon-svg-sm")}</button>
                <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-proj="${escapeHtml(p.id)}" aria-label="Delete project">${icon("trash", "icon-svg-sm")}</button>
              </div>
            </div>
          </article>`
          )
          .join("")}
      </div>`;
    }

    if (tab === "payments") {
      if (!payments.length) {
        return `<div class="empty-state empty-state-compact"><p>No payments recorded for this client yet.</p></div>`;
      }
      return `<div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Invoice</th><th>Project</th><th>Due Date</th><th class="num">Total</th><th class="num">Paid</th><th>Status</th><th class="num">Actions</th></tr></thead>
          <tbody>
            ${payments
              .map((p) => {
                const eff = getEffectivePaymentStatus(p);
                const proj = getProjectById(p.projectId);
                return `<tr>
                  <td style="font-weight:700;color:var(--text-strong)">${escapeHtml(p.invoiceNumber)}</td>
                  <td>${escapeHtml(proj ? proj.name : "—")}</td>
                  <td class="tabular-nums">${escapeHtml(formatDate(p.dueDate))}</td>
                  <td class="num tabular-nums">${formatMoney(p.amount)}</td>
                  <td class="num tabular-nums">${formatMoney(eff === "Paid" ? p.amount : p.amountPaid)}</td>
                  <td><span class="status-text ${statusToneClass(eff)}">${escapeHtml(eff)}</span></td>
                  <td class="num">
                    <div class="row-actions">
                      ${eff !== "Paid" ? `<button type="button" class="btn btn-soft btn-sm" data-mark-paid="${escapeHtml(p.id)}">Mark Paid</button>` : ""}
                      <button type="button" class="icon-btn icon-btn-sm" data-edit-pay="${escapeHtml(p.id)}" aria-label="Edit payment">${icon("edit", "icon-svg-sm")}</button>
                      <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-pay="${escapeHtml(p.id)}" aria-label="Delete payment">${icon("trash", "icon-svg-sm")}</button>
                    </div>
                  </td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>`;
    }

    if (tab === "followups") {
      if (!followups.length) {
        return `<div class="empty-state empty-state-compact"><p>No follow-ups scheduled for this client.</p></div>`;
      }
      return `<div class="simple-list">
        ${followups
          .sort((a, b) => Number(a.completed) - Number(b.completed) || (a.dueDate || "").localeCompare(b.dueDate || ""))
          .map((f) => {
            const overdue = isFollowupOverdue(f);
            return `<div class="followup-row ${f.completed ? "completed" : ""}">
              <button type="button" class="followup-check ${f.completed ? "checked" : ""}" data-toggle-fu="${escapeHtml(f.id)}" aria-label="Toggle completed">${f.completed ? icon("check", "icon-svg-sm") : ""}</button>
              <div class="followup-body">
                <div class="followup-title">${escapeHtml(f.title)}</div>
                <div class="row-meta">
                  <span>${escapeHtml(f.channel || "Email")}</span><span class="sep">·</span>
                  <span class="${overdue ? "status-danger" : ""}">${escapeHtml(formatDate(f.dueDate))} (${escapeHtml(formatRelativeDate(f.dueDate))})</span>
                  <span class="sep">·</span>
                  <span class="${statusToneClass(f.priority)}">${escapeHtml(f.priority)} priority</span>
                </div>
                ${f.notes ? `<div class="followup-note">${escapeHtml(f.notes)}</div>` : ""}
              </div>
              <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-fu="${escapeHtml(f.id)}" aria-label="Delete follow-up">${icon("trash", "icon-svg-sm")}</button>
            </div>`;
          })
          .join("")}
      </div>`;
    }

    // Overview Tab
    const webUrl = safeUrl(client.companyWebsite);
    return `
      <div class="detail-grid">
        <div>
          <h3 class="panel-title" style="margin-bottom:14px">Personal &amp; Company Information</h3>
          <div class="info-list">
            <div><div class="info-item-label">Email Address</div><div class="info-item-value">${escapeHtml(client.email)}</div></div>
            <div><div class="info-item-label">Phone Number</div><div class="info-item-value">${escapeHtml(client.phone || "—")}</div></div>
            <div><div class="info-item-label">Company</div><div class="info-item-value">${escapeHtml(client.companyName || "—")}</div></div>
            <div><div class="info-item-label">Website</div><div class="info-item-value">${webUrl ? `<a href="${escapeHtml(webUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(client.companyWebsite)}</a>` : "—"}</div></div>
            <div><div class="info-item-label">Address</div><div class="info-item-value">${escapeHtml(client.address || "—")}</div></div>
            <div><div class="info-item-label">Category</div><div class="info-item-value">${escapeHtml(client.category || "—")}</div></div>
            <div><div class="info-item-label">Primary Service</div><div class="info-item-value">${escapeHtml(client.serviceType || "—")}</div></div>
            <div><div class="info-item-label">Primary Project</div><div class="info-item-value">${escapeHtml(client.projectName || "—")}</div></div>
            <div><div class="info-item-label">Registered</div><div class="info-item-value tabular-nums">${escapeHtml(formatDate(client.registrationDate))}</div></div>
            <div><div class="info-item-label">Budget / Payment</div><div class="info-item-value tabular-nums">${formatMoney(client.budget)} · <span class="${statusToneClass(client.paymentStatus)}">${escapeHtml(client.paymentStatus || "Pending")}</span></div></div>
          </div>
          ${client.notes ? `<div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--hairline)"><div class="info-item-label">Account Notes</div><p style="font-size:14px;color:var(--text-main)">${escapeHtml(client.notes)}</p></div>` : ""}
        </div>

        <div class="detail-notes-col">
          <h3 class="panel-title" style="margin-bottom:14px">Communication History</h3>
          <form id="cdNoteForm" class="note-composer">
            <input type="text" id="cdNoteInput" class="form-input" placeholder="Log a call summary, update, or note..." aria-label="New note" />
            <button type="submit" class="btn btn-primary btn-sm">Log Note</button>
          </form>
          ${
            (client.noteHistory || []).length
              ? `<div>${client.noteHistory
                  .map(
                    (n) => `
                  <div class="note-entry">
                    <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">
                      <div class="note-entry-text">${escapeHtml(n.text)}</div>
                      <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-note="${escapeHtml(n.id)}" aria-label="Delete note">${icon("x", "icon-svg-sm")}</button>
                    </div>
                    <div class="note-entry-time">${escapeHtml(formatDate(n.date))} · ${escapeHtml(formatTimeAgo(n.date))}</div>
                  </div>`
                  )
                  .join("")}</div>`
              : `<p style="font-size:13.5px;color:var(--text-muted)">No communication logs yet. Add your first note above.</p>`
          }
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     14. VIEW 4 — Projects Management
     ------------------------------------------------------------------------ */
  function getFilteredProjects() {
    const f = state.projectsFilter;
    const q = f.search.trim().toLowerCase();
    let list = [...state.projects];
    if (f.status !== "All") list = list.filter((p) => p.status === f.status);
    if (q) {
      list = list.filter((p) => {
        const c = getClientById(p.clientId);
        return [p.name, p.serviceType, p.description, p.status, c?.fullName].join(" ").toLowerCase().includes(q);
      });
    }
    list.sort((a, b) => {
      if (f.sort === "progress_desc") return (Number(b.progress) || 0) - (Number(a.progress) || 0);
      if (f.sort === "budget_desc") return (Number(b.budget) || 0) - (Number(a.budget) || 0);
      if (f.sort === "name_asc") return (a.name || "").localeCompare(b.name || "");
      return (a.deadline || "9999").localeCompare(b.deadline || "9999");
    });
    return list;
  }

  function renderProjectsView(container) {
    const f = state.projectsFilter;
    const list = getFilteredProjects();
    const inProgress = state.projects.filter((p) => p.status === "In Progress").length;
    const completed = state.projects.filter((p) => p.status === "Completed").length;
    const totalBudget = state.projects.reduce((s, p) => s + (Number(p.budget) || 0), 0);

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-wrap">
          <h1 class="page-title">Projects</h1>
          <p class="page-subtitle">Track deliverables, deadlines, budgets, and completion progress.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="addProjectBtn">
            <span class="btn-icon">${icon("plus", "icon-svg-sm")}</span>
            <span>New Project</span>
          </button>
        </div>
      </div>

      <section class="kpi-grid kpi-grid-4">
        <article class="kpi-card glass-surface"><div class="kpi-label">Total Projects</div><div class="kpi-value tabular-nums">${state.projects.length}</div></article>
        <article class="kpi-card glass-surface"><div class="kpi-label">In Progress</div><div class="kpi-value tabular-nums">${inProgress}</div></article>
        <article class="kpi-card glass-surface"><div class="kpi-label">Completed</div><div class="kpi-value tabular-nums">${completed}</div></article>
        <article class="kpi-card glass-surface"><div class="kpi-label">Total Project Budgets</div><div class="kpi-value tabular-nums">${formatMoney(totalBudget)}</div></article>
      </section>

      <section class="panel glass-surface">
        <div class="toolbar">
          <div class="toolbar-group" style="flex:1;min-width:220px">
            <div class="inline-search">
              <span class="search-icon">${icon("search", "icon-svg-sm")}</span>
              <input type="search" id="projSearchInput" class="search-input" value="${escapeHtml(f.search)}" placeholder="Search project or client..." />
            </div>
            <div class="segmented-control" role="tablist">
              ${["All", ...PROJECT_STATUSES]
                .map(
                  (st) =>
                    `<button type="button" class="seg-btn ${f.status === st ? "active" : ""}" data-proj-status="${st}">${st}</button>`
                )
                .join("")}
            </div>
          </div>
          <div class="toolbar-group">
            <select id="projSortSelect" class="select-input" aria-label="Sort projects">
              <option value="deadline" ${f.sort === "deadline" ? "selected" : ""}>Soonest deadline</option>
              <option value="progress_desc" ${f.sort === "progress_desc" ? "selected" : ""}>Highest progress</option>
              <option value="budget_desc" ${f.sort === "budget_desc" ? "selected" : ""}>Highest budget</option>
              <option value="name_asc" ${f.sort === "name_asc" ? "selected" : ""}>Name (A–Z)</option>
            </select>
            <div class="segmented-control">
              <button type="button" class="seg-btn ${f.mode === "cards" ? "active" : ""}" data-proj-mode="cards" aria-label="Cards view">${icon("layout-grid", "icon-svg-sm")}</button>
              <button type="button" class="seg-btn ${f.mode === "table" ? "active" : ""}" data-proj-mode="table" aria-label="Table view">${icon("list", "icon-svg-sm")}</button>
            </div>
          </div>
        </div>

        <div id="projectsListContainer">${renderProjectsCollection(list, f.mode)}</div>
      </section>
    `;

    document.getElementById("addProjectBtn").addEventListener("click", () => openProjectModal());
    document.getElementById("projSearchInput").addEventListener("input", (e) => {
      state.projectsFilter.search = e.target.value;
      document.getElementById("projectsListContainer").innerHTML = renderProjectsCollection(
        getFilteredProjects(),
        state.projectsFilter.mode
      );
      attachProjectEvents(container);
    });
    container.querySelectorAll("[data-proj-status]").forEach((btn) =>
      btn.addEventListener("click", () => {
        state.projectsFilter.status = btn.dataset.projStatus;
        renderProjectsView(container);
      })
    );
    document.getElementById("projSortSelect").addEventListener("change", (e) => {
      state.projectsFilter.sort = e.target.value;
      renderProjectsView(container);
    });
    container.querySelectorAll("[data-proj-mode]").forEach((btn) =>
      btn.addEventListener("click", () => {
        state.projectsFilter.mode = btn.dataset.projMode;
        renderProjectsView(container);
      })
    );
    attachProjectEvents(container);
  }

  function renderProjectsCollection(list, mode) {
    if (!list.length) {
      return `<div class="empty-state">
        ${emptyIllustrationSVG()}
        <h3>No projects yet</h3>
        <p>${state.projects.length ? "Adjust your filters or search query." : "Create your first project and assign it to a client."}</p>
        <button type="button" class="btn btn-primary" data-empty-add-proj>New Project</button>
      </div>`;
    }

    if (mode === "table") {
      return `<div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Project</th><th>Client</th><th>Deadline</th><th>Progress</th><th class="num">Budget</th><th>Status</th><th class="num">Actions</th></tr></thead>
          <tbody>
            ${list
              .map((p) => {
                const client = getClientById(p.clientId);
                return `<tr>
                  <td><strong>${escapeHtml(p.name)}</strong><span class="table-sub">${escapeHtml(p.serviceType || "")}</span></td>
                  <td>${client ? `<button type="button" class="table-link" data-jump-client="${escapeHtml(client.id)}">${escapeHtml(client.fullName)}</button>` : "—"}</td>
                  <td class="tabular-nums">${escapeHtml(formatDate(p.deadline))}</td>
                  <td style="min-width:150px">
                    <div class="progress-wrap">
                      <div class="progress-header"><span class="tabular-nums">${p.progress}%</span></div>
                      <div class="progress-track"><div class="progress-fill ${p.status === "Completed" ? "done" : p.status === "On Hold" ? "hold" : ""}" style="width:${Math.min(100, Math.max(0, p.progress))}%"></div></div>
                    </div>
                  </td>
                  <td class="num tabular-nums" style="font-weight:700">${formatMoney(p.budget)}</td>
                  <td><span class="status-text ${statusToneClass(p.status)}">${escapeHtml(p.status)}</span></td>
                  <td class="num">
                    <div class="row-actions">
                      <button type="button" class="icon-btn icon-btn-sm" data-edit-proj="${escapeHtml(p.id)}" aria-label="Edit project">${icon("edit", "icon-svg-sm")}</button>
                      <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-proj="${escapeHtml(p.id)}" aria-label="Delete project">${icon("trash", "icon-svg-sm")}</button>
                    </div>
                  </td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>`;
    }

    return `<div class="cards-grid">
      ${list
        .map((p) => {
          const client = getClientById(p.clientId);
          const overdue = p.status !== "Completed" && p.status !== "Cancelled" && p.deadline && p.deadline < todayISO();
          return `<article class="entity-card">
            <div class="entity-card-head">
              <div>
                <div class="entity-card-title">${escapeHtml(p.name)}</div>
                <div class="entity-card-meta">${client ? `<button type="button" class="text-link-btn" style="padding:0;font-size:12.5px" data-jump-client="${escapeHtml(client.id)}">${escapeHtml(client.fullName)}</button>` : "Unassigned"} · ${escapeHtml(p.serviceType || "Project")}</div>
              </div>
              <span class="status-text ${statusToneClass(p.status)}">${escapeHtml(p.status)}</span>
            </div>
            ${p.description ? `<p style="font-size:13px;color:var(--text-main)">${escapeHtml(p.description)}</p>` : ""}
            <div class="progress-wrap">
              <div class="progress-header"><span>Progress</span><span class="tabular-nums">${p.progress}%</span></div>
              <div class="progress-track"><div class="progress-fill ${p.status === "Completed" ? "done" : p.status === "On Hold" ? "hold" : ""}" style="width:${Math.min(100, Math.max(0, p.progress))}%"></div></div>
            </div>
            <div class="entity-card-stats">
              <div>
                <div class="mini-stat-label">Deadline</div>
                <div class="mini-stat-value tabular-nums ${overdue ? "status-danger" : ""}">${escapeHtml(formatDate(p.deadline))}</div>
              </div>
              <div>
                <div class="mini-stat-label">Budget</div>
                <div class="mini-stat-value tabular-nums">${formatMoney(p.budget)}</div>
              </div>
            </div>
            <div class="entity-card-footer">
              <span class="entity-card-meta">${escapeHtml(formatRelativeDate(p.deadline))}</span>
              <div class="row-actions">
                <button type="button" class="icon-btn icon-btn-sm" data-edit-proj="${escapeHtml(p.id)}" aria-label="Edit project">${icon("edit", "icon-svg-sm")}</button>
                <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-proj="${escapeHtml(p.id)}" aria-label="Delete project">${icon("trash", "icon-svg-sm")}</button>
              </div>
            </div>
          </article>`;
        })
        .join("")}
    </div>`;
  }

  function attachProjectEvents(root) {
    root.querySelectorAll("[data-empty-add-proj]").forEach((btn) =>
      btn.addEventListener("click", () => openProjectModal())
    );
    root.querySelectorAll("[data-jump-client]").forEach((btn) =>
      btn.addEventListener("click", () =>
        navigateTo("client-detail", { clientId: btn.dataset.jumpClient, detailTab: "projects" })
      )
    );
    root.querySelectorAll("[data-edit-proj]").forEach((btn) =>
      btn.addEventListener("click", () => openProjectModal(getProjectById(btn.dataset.editProj)))
    );
    root.querySelectorAll("[data-del-proj]").forEach((btn) =>
      btn.addEventListener("click", () => confirmDeleteProject(btn.dataset.delProj))
    );
  }

  function openProjectModal(existing = null, defaultClientId = "") {
    if (!state.clients.length) {
      showToast("Please add a client first before creating a project.", "info");
      openClientModal();
      return;
    }
    const isEdit = Boolean(existing);
    const selectedClient = existing?.clientId || defaultClientId || state.clients[0].id;

    openModal({
      title: isEdit ? "Edit Project" : "New Project",
      subtitle: "Assign to a client and track progress toward the deadline.",
      bodyHtml: `
        <form id="projectForm" class="form-grid" novalidate>
          <div class="form-group full">
            <label class="form-label" for="pfName">Project Name<span class="req">*</span></label>
            <input type="text" id="pfName" class="form-input" value="${escapeHtml(existing?.name || "")}" placeholder="e.g. Autumn Brand Refresh" required />
            <span class="form-error" id="errProjName" hidden></span>
          </div>

          <div class="form-group">
            <label class="form-label" for="pfClient">Assigned Client<span class="req">*</span></label>
            <select id="pfClient" class="form-select">
              ${state.clients.map((c) => `<option value="${escapeHtml(c.id)}" ${c.id === selectedClient ? "selected" : ""}>${escapeHtml(c.fullName)} (${escapeHtml(c.clientId)})</option>`).join("")}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="pfService">Service Type</label>
            <input type="text" id="pfService" class="form-input" value="${escapeHtml(existing?.serviceType || "")}" placeholder="e.g. Web Design" />
          </div>

          <div class="form-group">
            <label class="form-label" for="pfStatus">Project Status</label>
            <select id="pfStatus" class="form-select">
              ${PROJECT_STATUSES.map((s) => `<option value="${s}" ${(existing?.status || "In Progress") === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="pfBudget">Budget (${escapeHtml(state.settings.currency)})</label>
            <input type="number" min="0" step="0.01" id="pfBudget" class="form-input tabular-nums" value="${escapeHtml(existing?.budget ?? "")}" placeholder="0" />
          </div>

          <div class="form-group full">
            <label class="form-label" for="pfProgressRange">Completion Progress: <span id="pfProgressVal" class="tabular-nums">${existing?.progress ?? 0}%</span></label>
            <input type="range" id="pfProgressRange" min="0" max="100" value="${existing?.progress ?? 0}" />
          </div>

          <div class="form-group">
            <label class="form-label" for="pfStart">Start Date</label>
            <input type="date" id="pfStart" class="form-input tabular-nums" value="${escapeHtml(existing?.startDate || todayISO())}" />
          </div>

          <div class="form-group">
            <label class="form-label" for="pfDeadline">Deadline</label>
            <input type="date" id="pfDeadline" class="form-input tabular-nums" value="${escapeHtml(existing?.deadline || daysFromToday(30))}" />
          </div>

          <div class="form-group full">
            <label class="form-label" for="pfDesc">Description</label>
            <textarea id="pfDesc" class="form-textarea" placeholder="Scope, deliverables, or key milestones...">${escapeHtml(existing?.description || "")}</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="pfCancelBtn">Cancel</button>
        <button type="submit" form="projectForm" class="btn btn-primary">${isEdit ? "Save Project" : "Create Project"}</button>
      `,
      onMount: (body) => {
        const range = body.querySelector("#pfProgressRange");
        const valEl = body.querySelector("#pfProgressVal");
        const statusSel = body.querySelector("#pfStatus");
        range.addEventListener("input", () => (valEl.textContent = `${range.value}%`));
        statusSel.addEventListener("change", () => {
          if (statusSel.value === "Completed") {
            range.value = "100";
            valEl.textContent = "100%";
          }
        });
        document.getElementById("pfCancelBtn")?.addEventListener("click", closeModal);

        body.querySelector("#projectForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const name = body.querySelector("#pfName").value.trim();
          const err = body.querySelector("#errProjName");
          if (!name) {
            body.querySelector("#pfName").classList.add("invalid");
            err.textContent = "Project name is required.";
            err.hidden = false;
            return;
          }

          const record = {
            id: isEdit ? existing.id : uid("pr"),
            name,
            clientId: body.querySelector("#pfClient").value,
            serviceType: body.querySelector("#pfService").value.trim(),
            status: statusSel.value,
            progress: Math.min(100, Math.max(0, Number(range.value) || 0)),
            budget: Math.max(0, Number(body.querySelector("#pfBudget").value) || 0),
            startDate: body.querySelector("#pfStart").value || todayISO(),
            deadline: body.querySelector("#pfDeadline").value || "",
            description: body.querySelector("#pfDesc").value.trim(),
          };

          if (isEdit) {
            const idx = state.projects.findIndex((p) => p.id === existing.id);
            if (idx !== -1) state.projects[idx] = record;
            logActivity(`Updated project ${record.name} (${record.progress}%)`, "project");
            showToast(`Project "${record.name}" updated.`);
          } else {
            state.projects.unshift(record);
            logActivity(`Created project ${record.name}`, "project");
            showToast(`Project "${record.name}" created.`);
          }

          saveAll();
          closeModal();
          renderActiveView();
        });
      },
    });
  }

  function confirmDeleteProject(projectId) {
    const p = getProjectById(projectId);
    if (!p) return;
    showConfirm({
      title: "Delete Project",
      message: `Are you sure you want to delete "${p.name}"?`,
      confirmLabel: "Delete Project",
      onConfirm: () => {
        state.projects = state.projects.filter((item) => item.id !== projectId);
        logActivity(`Deleted project ${p.name}`, "project");
        saveAll();
        showToast("Project deleted.", "info");
        renderActiveView();
      },
    });
  }

  /* ------------------------------------------------------------------------
     15. VIEW 5 — Payments & Revenue Management
     ------------------------------------------------------------------------ */
  function getFilteredPayments() {
    const f = state.paymentsFilter;
    const q = f.search.trim().toLowerCase();
    let list = [...state.payments];
    if (f.status !== "All") list = list.filter((p) => getEffectivePaymentStatus(p) === f.status);
    if (q) {
      list = list.filter((p) => {
        const c = getClientById(p.clientId);
        const pr = getProjectById(p.projectId);
        return [p.invoiceNumber, p.method, p.notes, c?.fullName, pr?.name].join(" ").toLowerCase().includes(q);
      });
    }
    list.sort((a, b) => {
      if (f.sort === "amount_desc") return (Number(b.amount) || 0) - (Number(a.amount) || 0);
      if (f.sort === "due_desc") return (b.dueDate || "").localeCompare(a.dueDate || "");
      return (a.dueDate || "9999").localeCompare(b.dueDate || "9999");
    });
    return list;
  }

  function renderPaymentsView(container) {
    const m = computeMetrics();
    const f = state.paymentsFilter;
    const list = getFilteredPayments();

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-wrap">
          <h1 class="page-title">Payments</h1>
          <p class="page-subtitle">Record invoices, track balances, and monitor revenue health.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="addPaymentBtn">
            <span class="btn-icon">${icon("plus", "icon-svg-sm")}</span>
            <span>Record Payment</span>
          </button>
        </div>
      </div>

      <section class="kpi-grid kpi-grid-4">
        <article class="kpi-card glass-surface"><div class="kpi-label">Total Collected</div><div class="kpi-value tabular-nums">${formatMoney(m.totalRevenue)}</div><div class="kpi-note">${m.paidInvoicesCount} paid invoice${m.paidInvoicesCount === 1 ? "" : "s"}</div></article>
        <article class="kpi-card glass-surface"><div class="kpi-label">Pending Balance</div><div class="kpi-value tabular-nums">${formatMoney(m.pendingPayments)}</div><div class="kpi-note">${m.unpaidInvoicesCount} open invoice${m.unpaidInvoicesCount === 1 ? "" : "s"}</div></article>
        <article class="kpi-card glass-surface"><div class="kpi-label">Overdue Amount</div><div class="kpi-value tabular-nums ${m.overduePayments > 0 ? "status-danger" : ""}">${formatMoney(m.overduePayments)}</div><div class="kpi-note">Past due date</div></article>
        <article class="kpi-card glass-surface"><div class="kpi-label">Collection Rate</div><div class="kpi-value tabular-nums">${m.totalRevenue + m.pendingPayments > 0 ? Math.round((m.totalRevenue / (m.totalRevenue + m.pendingPayments)) * 100) : 0}%</div><div class="kpi-note">Collected vs billed</div></article>
      </section>

      <section class="panel glass-surface">
        <div class="toolbar">
          <div class="toolbar-group" style="flex:1;min-width:220px">
            <div class="inline-search">
              <span class="search-icon">${icon("search", "icon-svg-sm")}</span>
              <input type="search" id="paySearchInput" class="search-input" value="${escapeHtml(f.search)}" placeholder="Search invoice, client, project..." />
            </div>
            <div class="segmented-control" role="tablist">
              ${["All", ...PAYMENT_STATUSES]
                .map(
                  (st) =>
                    `<button type="button" class="seg-btn ${f.status === st ? "active" : ""}" data-pay-status="${st}">${st}</button>`
                )
                .join("")}
            </div>
          </div>
          <select id="paySortSelect" class="select-input" aria-label="Sort payments">
            <option value="due_asc" ${f.sort === "due_asc" ? "selected" : ""}>Due soonest</option>
            <option value="due_desc" ${f.sort === "due_desc" ? "selected" : ""}>Due latest</option>
            <option value="amount_desc" ${f.sort === "amount_desc" ? "selected" : ""}>Highest amount</option>
          </select>
        </div>

        <div id="paymentsListContainer">${renderPaymentsTable(list)}</div>
      </section>
    `;

    document.getElementById("addPaymentBtn").addEventListener("click", () => openPaymentModal());
    document.getElementById("paySearchInput").addEventListener("input", (e) => {
      state.paymentsFilter.search = e.target.value;
      document.getElementById("paymentsListContainer").innerHTML = renderPaymentsTable(getFilteredPayments());
      attachPaymentEvents(container);
    });
    container.querySelectorAll("[data-pay-status]").forEach((btn) =>
      btn.addEventListener("click", () => {
        state.paymentsFilter.status = btn.dataset.payStatus;
        renderPaymentsView(container);
      })
    );
    document.getElementById("paySortSelect").addEventListener("change", (e) => {
      state.paymentsFilter.sort = e.target.value;
      renderPaymentsView(container);
    });
    attachPaymentEvents(container);
  }

  function renderPaymentsTable(list) {
    if (!list.length) {
      return `<div class="empty-state">
        ${emptyIllustrationSVG()}
        <h3>No payments recorded</h3>
        <p>${state.payments.length ? "No invoices match your active filter." : "Record your first invoice or payment to track revenue automatically."}</p>
        <button type="button" class="btn btn-primary" data-empty-add-pay>Record Payment</button>
      </div>`;
    }

    return `<div class="table-wrap">
      <table class="data-table">
        <thead><tr><th>Invoice</th><th>Client / Project</th><th>Method</th><th>Due Date</th><th class="num">Total</th><th class="num">Paid</th><th class="num">Balance</th><th>Status</th><th class="num">Actions</th></tr></thead>
        <tbody>
          ${list
            .map((p) => {
              const eff = getEffectivePaymentStatus(p);
              const client = getClientById(p.clientId);
              const proj = getProjectById(p.projectId);
              const total = Number(p.amount) || 0;
              const paid = eff === "Paid" ? total : Number(p.amountPaid) || 0;
              const rem = Math.max(0, total - paid);
              return `<tr>
                <td style="font-weight:700;color:var(--text-strong)" class="tabular-nums">${escapeHtml(p.invoiceNumber)}</td>
                <td>
                  ${client ? `<button type="button" class="table-link" data-jump-client="${escapeHtml(client.id)}">${escapeHtml(client.fullName)}</button>` : "—"}
                  <span class="table-sub">${escapeHtml(proj ? proj.name : "General invoice")}</span>
                </td>
                <td>${escapeHtml(p.method || "—")}</td>
                <td class="tabular-nums">${escapeHtml(formatDate(p.dueDate))}</td>
                <td class="num tabular-nums" style="font-weight:700">${formatMoney(total)}</td>
                <td class="num tabular-nums">${formatMoney(paid)}</td>
                <td class="num tabular-nums ${rem > 0 && eff === "Overdue" ? "status-danger" : ""}">${formatMoney(rem)}</td>
                <td><span class="status-text ${statusToneClass(eff)}">${escapeHtml(eff)}</span></td>
                <td class="num">
                  <div class="row-actions">
                    ${eff !== "Paid" ? `<button type="button" class="btn btn-soft btn-sm" data-mark-paid="${escapeHtml(p.id)}">Mark Paid</button>` : ""}
                    <button type="button" class="icon-btn icon-btn-sm" data-receipt-pay="${escapeHtml(p.id)}" aria-label="View invoice receipt" title="View receipt">${icon("file-text", "icon-svg-sm")}</button>
                    <button type="button" class="icon-btn icon-btn-sm" data-edit-pay="${escapeHtml(p.id)}" aria-label="Edit payment" title="Edit">${icon("edit", "icon-svg-sm")}</button>
                    <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-pay="${escapeHtml(p.id)}" aria-label="Delete payment" title="Delete">${icon("trash", "icon-svg-sm")}</button>
                  </div>
                </td>
              </tr>`;
            })
            .join("")}
        </tbody>
      </table>
    </div>`;
  }

  function attachPaymentEvents(root) {
    root.querySelectorAll("[data-empty-add-pay]").forEach((btn) =>
      btn.addEventListener("click", () => openPaymentModal())
    );
    root.querySelectorAll("[data-jump-client]").forEach((btn) =>
      btn.addEventListener("click", () =>
        navigateTo("client-detail", { clientId: btn.dataset.jumpClient, detailTab: "payments" })
      )
    );
    root.querySelectorAll("[data-mark-paid]").forEach((btn) =>
      btn.addEventListener("click", () => markPaymentPaid(btn.dataset.markPaid))
    );
    root.querySelectorAll("[data-receipt-pay]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const pay = state.payments.find((p) => p.id === btn.dataset.receiptPay);
        if (pay) openReceiptModal(pay);
      })
    );
    root.querySelectorAll("[data-edit-pay]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const pay = state.payments.find((p) => p.id === btn.dataset.editPay);
        if (pay) openPaymentModal(pay);
      })
    );
    root.querySelectorAll("[data-del-pay]").forEach((btn) =>
      btn.addEventListener("click", () => confirmDeletePayment(btn.dataset.delPay))
    );
  }

  function openPaymentModal(existing = null, defaultClientId = "") {
    if (!state.clients.length) {
      showToast("Please add a client first before recording a payment.", "info");
      openClientModal();
      return;
    }
    const isEdit = Boolean(existing);
    const invNo = isEdit ? existing.invoiceNumber : `INV-${state.meta.nextInvoiceSeq}`;
    const selectedClient = existing?.clientId || defaultClientId || state.clients[0].id;

    const projectOptions = (clientId, selectedProj) => {
      const list = state.projects.filter((p) => p.clientId === clientId);
      return `<option value="">General / Unlinked</option>${list
        .map((p) => `<option value="${escapeHtml(p.id)}" ${p.id === selectedProj ? "selected" : ""}>${escapeHtml(p.name)}</option>`)
        .join("")}`;
    };

    openModal({
      title: isEdit ? "Edit Payment" : "Record Payment",
      subtitle: `Invoice ${invNo}`,
      bodyHtml: `
        <form id="paymentForm" class="form-grid" novalidate>
          <div class="form-group">
            <label class="form-label" for="pmInvoice">Invoice Number</label>
            <input type="text" id="pmInvoice" class="form-input tabular-nums" value="${escapeHtml(invNo)}" readonly />
          </div>
          <div class="form-group">
            <label class="form-label" for="pmClient">Client<span class="req">*</span></label>
            <select id="pmClient" class="form-select">
              ${state.clients.map((c) => `<option value="${escapeHtml(c.id)}" ${c.id === selectedClient ? "selected" : ""}>${escapeHtml(c.fullName)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group full">
            <label class="form-label" for="pmProject">Assigned Project</label>
            <select id="pmProject" class="form-select">${projectOptions(selectedClient, existing?.projectId || "")}</select>
          </div>
          <div class="form-group">
            <label class="form-label" for="pmAmount">Total Amount (${escapeHtml(state.settings.currency)})<span class="req">*</span></label>
            <input type="number" min="0.01" step="0.01" id="pmAmount" class="form-input tabular-nums" value="${escapeHtml(existing?.amount ?? "")}" placeholder="0.00" required />
            <span class="form-error" id="errPmAmount" hidden></span>
          </div>
          <div class="form-group">
            <label class="form-label" for="pmPaid">Amount Paid (${escapeHtml(state.settings.currency)})</label>
            <input type="number" min="0" step="0.01" id="pmPaid" class="form-input tabular-nums" value="${escapeHtml(existing?.amountPaid ?? 0)}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="pmStatus">Payment Status</label>
            <select id="pmStatus" class="form-select">
              ${PAYMENT_STATUSES.map((s) => `<option value="${s}" ${(existing?.status || "Pending") === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="pmMethod">Payment Method</label>
            <select id="pmMethod" class="form-select">
              ${PAYMENT_METHODS.map((m) => `<option value="${m}" ${(existing?.method || "Bank Transfer") === m ? "selected" : ""}>${m}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="pmDue">Due Date</label>
            <input type="date" id="pmDue" class="form-input tabular-nums" value="${escapeHtml(existing?.dueDate || daysFromToday(14))}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="pmDate">Payment Date</label>
            <input type="date" id="pmDate" class="form-input tabular-nums" value="${escapeHtml(existing?.paymentDate || "")}" />
          </div>
          <div class="form-group full">
            <label class="form-label" for="pmNotes">Notes</label>
            <textarea id="pmNotes" class="form-textarea" placeholder="Milestone details, transaction ref, etc.">${escapeHtml(existing?.notes || "")}</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="pmCancelBtn">Cancel</button>
        <button type="submit" form="paymentForm" class="btn btn-primary">${isEdit ? "Save Payment" : "Save Invoice"}</button>
      `,
      onMount: (body) => {
        const clientSel = body.querySelector("#pmClient");
        const projSel = body.querySelector("#pmProject");
        const statusSel = body.querySelector("#pmStatus");
        const amountInp = body.querySelector("#pmAmount");
        const paidInp = body.querySelector("#pmPaid");
        const payDateInp = body.querySelector("#pmDate");

        clientSel.addEventListener("change", () => {
          projSel.innerHTML = projectOptions(clientSel.value, "");
        });
        statusSel.addEventListener("change", () => {
          if (statusSel.value === "Paid") {
            paidInp.value = amountInp.value || "0";
            if (!payDateInp.value) payDateInp.value = todayISO();
          } else if (statusSel.value === "Pending") {
            paidInp.value = "0";
          }
        });
        document.getElementById("pmCancelBtn")?.addEventListener("click", closeModal);

        body.querySelector("#paymentForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const amount = Number(amountInp.value);
          const err = body.querySelector("#errPmAmount");
          if (!amount || amount <= 0) {
            amountInp.classList.add("invalid");
            err.textContent = "Enter an invoice amount greater than 0.";
            err.hidden = false;
            return;
          }
          let status = statusSel.value;
          let amountPaid = Math.max(0, Math.min(amount, Number(paidInp.value) || 0));
          if (status === "Paid") amountPaid = amount;
          if (amountPaid >= amount) status = "Paid";
          else if (amountPaid > 0 && status === "Pending") status = "Partially Paid";

          const record = {
            id: isEdit ? existing.id : uid("pay"),
            invoiceNumber: invNo,
            clientId: clientSel.value,
            projectId: projSel.value,
            amount,
            amountPaid,
            status,
            method: body.querySelector("#pmMethod").value,
            dueDate: body.querySelector("#pmDue").value || todayISO(),
            paymentDate: status === "Paid" || amountPaid > 0 ? payDateInp.value || todayISO() : "",
            notes: body.querySelector("#pmNotes").value.trim(),
          };

          if (isEdit) {
            const idx = state.payments.findIndex((p) => p.id === existing.id);
            if (idx !== -1) state.payments[idx] = record;
            logActivity(`Updated invoice ${record.invoiceNumber}`, "payment");
            showToast(`Invoice ${record.invoiceNumber} updated.`);
          } else {
            state.payments.unshift(record);
            state.meta.nextInvoiceSeq += 1;
            logActivity(`Recorded ${record.invoiceNumber} (${formatMoney(record.amount)})`, "payment");
            showToast(`Invoice ${record.invoiceNumber} saved.`);
          }

          saveAll();
          closeModal();
          renderActiveView();
        });
      },
    });
  }

  function markPaymentPaid(paymentId) {
    const p = state.payments.find((x) => x.id === paymentId);
    if (!p) return;
    p.status = "Paid";
    p.amountPaid = Number(p.amount) || 0;
    p.paymentDate = todayISO();
    logActivity(`Marked invoice ${p.invoiceNumber} as Paid`, "payment");
    saveAll();
    showToast(`${p.invoiceNumber} marked as Paid.`);
    renderActiveView();
  }

  function confirmDeletePayment(paymentId) {
    const p = state.payments.find((x) => x.id === paymentId);
    if (!p) return;
    showConfirm({
      title: "Delete Payment Record",
      message: `Remove invoice ${p.invoiceNumber} (${formatMoney(p.amount)})? Dashboard totals will recalculate automatically.`,
      confirmLabel: "Delete Invoice",
      onConfirm: () => {
        state.payments = state.payments.filter((x) => x.id !== paymentId);
        logActivity(`Deleted invoice ${p.invoiceNumber}`, "payment");
        saveAll();
        showToast("Payment record deleted.", "info");
        renderActiveView();
      },
    });
  }

  function openReceiptModal(payment) {
    const client = getClientById(payment.clientId);
    const project = getProjectById(payment.projectId);
    const eff = getEffectivePaymentStatus(payment);
    const total = Number(payment.amount) || 0;
    const paid = eff === "Paid" ? total : Number(payment.amountPaid) || 0;
    const balance = Math.max(0, total - paid);

    openModal({
      title: `Invoice ${payment.invoiceNumber}`,
      subtitle: "Printable payment summary",
      bodyHtml: `
        <div class="invoice-sheet">
          <div class="invoice-sheet-top">
            <div>
              <h3 style="font-size:20px">${escapeHtml(state.settings.studioName || "PetalDesk Studio")}</h3>
              <p class="panel-meta">${escapeHtml(state.settings.ownerName)} · ${escapeHtml(state.settings.ownerRole)}</p>
            </div>
            <div style="text-align:right">
              <div class="tabular-nums" style="font-weight:700;font-size:16px">${escapeHtml(payment.invoiceNumber)}</div>
              <div class="status-text ${statusToneClass(eff)}">${escapeHtml(eff)}</div>
            </div>
          </div>

          <div class="info-list">
            <div><div class="info-item-label">Billed To</div><div class="info-item-value">${escapeHtml(client?.fullName || "—")}<br><span style="font-weight:400;font-size:13px;color:var(--text-muted)">${escapeHtml(client?.companyName || client?.email || "")}</span></div></div>
            <div><div class="info-item-label">Project</div><div class="info-item-value">${escapeHtml(project?.name || "General Services")}</div></div>
            <div><div class="info-item-label">Due Date</div><div class="info-item-value tabular-nums">${escapeHtml(formatDate(payment.dueDate))}</div></div>
            <div><div class="info-item-label">Payment Method</div><div class="info-item-value">${escapeHtml(payment.method || "—")}</div></div>
          </div>

          ${payment.notes ? `<p style="font-size:13.5px;color:var(--text-main)">${escapeHtml(payment.notes)}</p>` : ""}

          <div class="invoice-total-box">
            <div class="panel-meta tabular-nums">Invoice Total: <strong>${formatMoney(total)}</strong></div>
            <div class="panel-meta tabular-nums">Amount Paid: <strong>${formatMoney(paid)}</strong></div>
            <div style="font-size:18px;font-weight:700;color:var(--text-strong)" class="tabular-nums">Balance Due: ${formatMoney(balance)}</div>
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="rcCloseBtn">Close</button>
        <button type="button" class="btn btn-primary" id="rcPrintBtn">${icon("printer", "icon-svg-sm")}<span>Print</span></button>
      `,
      onMount: () => {
        document.getElementById("rcCloseBtn")?.addEventListener("click", closeModal);
        document.getElementById("rcPrintBtn")?.addEventListener("click", () => window.print());
      },
    });
  }

  /* ------------------------------------------------------------------------
     16. VIEW 6 — Follow-ups & Reminders
     ------------------------------------------------------------------------ */
  function getFilteredFollowups() {
    const f = state.followupsFilter;
    const q = f.search.trim().toLowerCase();
    let list = [...state.followups];
    if (f.status === "Overdue") list = list.filter((x) => isFollowupOverdue(x));
    else if (f.status === "Upcoming") list = list.filter((x) => !x.completed && !isFollowupOverdue(x));
    else if (f.status === "Completed") list = list.filter((x) => x.completed);

    if (q) {
      list = list.filter((x) => {
        const c = getClientById(x.clientId);
        return [x.title, x.notes, x.channel, c?.fullName].join(" ").toLowerCase().includes(q);
      });
    }

    list.sort(
      (a, b) => Number(a.completed) - Number(b.completed) || (a.dueDate || "").localeCompare(b.dueDate || "")
    );
    return list;
  }

  function renderFollowupsView(container) {
    const f = state.followupsFilter;
    const list = getFilteredFollowups();
    const overdueCount = state.followups.filter((x) => isFollowupOverdue(x)).length;
    const todayCount = state.followups.filter((x) => !x.completed && x.dueDate === todayISO()).length;
    const upcomingCount = state.followups.filter((x) => !x.completed && x.dueDate > todayISO()).length;
    const doneCount = state.followups.filter((x) => x.completed).length;

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-wrap">
          <h1 class="page-title">Follow-ups &amp; Reminders</h1>
          <p class="page-subtitle">Stay thoughtful and timely with every client check-in.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="addFollowupBtn">
            <span class="btn-icon">${icon("plus", "icon-svg-sm")}</span>
            <span>Schedule Follow-up</span>
          </button>
        </div>
      </div>

      <section class="kpi-grid kpi-grid-4">
        <article class="kpi-card glass-surface"><div class="kpi-label">Overdue</div><div class="kpi-value tabular-nums ${overdueCount ? "status-danger" : ""}">${overdueCount}</div></article>
        <article class="kpi-card glass-surface"><div class="kpi-label">Due Today</div><div class="kpi-value tabular-nums">${todayCount}</div></article>
        <article class="kpi-card glass-surface"><div class="kpi-label">Upcoming</div><div class="kpi-value tabular-nums">${upcomingCount}</div></article>
        <article class="kpi-card glass-surface"><div class="kpi-label">Completed</div><div class="kpi-value tabular-nums">${doneCount}</div></article>
      </section>

      <section class="panel glass-surface">
        <div class="toolbar">
          <div class="toolbar-group" style="flex:1;min-width:220px">
            <div class="inline-search">
              <span class="search-icon">${icon("search", "icon-svg-sm")}</span>
              <input type="search" id="fuSearchInput" class="search-input" value="${escapeHtml(f.search)}" placeholder="Search reminders or client..." />
            </div>
            <div class="segmented-control" role="tablist">
              ${["All", "Overdue", "Upcoming", "Completed"]
                .map(
                  (st) =>
                    `<button type="button" class="seg-btn ${f.status === st ? "active" : ""}" data-fu-status="${st}">${st}</button>`
                )
                .join("")}
            </div>
          </div>
        </div>

        <div id="followupsListContainer">${renderFollowupsList(list)}</div>
      </section>
    `;

    document.getElementById("addFollowupBtn").addEventListener("click", () => openFollowupModal());
    document.getElementById("fuSearchInput").addEventListener("input", (e) => {
      state.followupsFilter.search = e.target.value;
      document.getElementById("followupsListContainer").innerHTML = renderFollowupsList(getFilteredFollowups());
      attachFollowupEvents(container);
    });
    container.querySelectorAll("[data-fu-status]").forEach((btn) =>
      btn.addEventListener("click", () => {
        state.followupsFilter.status = btn.dataset.fuStatus;
        renderFollowupsView(container);
      })
    );
    attachFollowupEvents(container);
  }

  function renderFollowupsList(list) {
    if (!list.length) {
      return `<div class="empty-state">
        ${emptyIllustrationSVG()}
        <h3>No follow-ups here</h3>
        <p>${state.followups.length ? "Try switching status filters or clearing the search box." : "Schedule your next client check-in so nothing slips through."}</p>
        <button type="button" class="btn btn-primary" data-empty-add-fu>Schedule Follow-up</button>
      </div>`;
    }

    return `<div class="simple-list">
      ${list
        .map((f) => {
          const client = getClientById(f.clientId);
          const overdue = isFollowupOverdue(f);
          return `<div class="followup-row ${f.completed ? "completed" : ""}">
            <button type="button" class="followup-check ${f.completed ? "checked" : ""}" data-toggle-fu="${escapeHtml(f.id)}" aria-label="${f.completed ? "Reopen reminder" : "Mark completed"}">${f.completed ? icon("check", "icon-svg-sm") : ""}</button>
            <div class="followup-body">
              <div class="followup-title">${escapeHtml(f.title)}</div>
              <div class="row-meta">
                ${client ? `<button type="button" class="text-link-btn" style="padding:0;font-size:12.5px" data-jump-client="${escapeHtml(client.id)}">${escapeHtml(client.fullName)}</button>` : "<span>Client</span>"}
                <span class="sep">·</span>
                <span>${escapeHtml(f.channel || "Email")}</span>
                <span class="sep">·</span>
                <span class="${overdue ? "status-danger" : ""}" style="font-weight:700">${escapeHtml(formatDate(f.dueDate))} (${escapeHtml(formatRelativeDate(f.dueDate))})</span>
                <span class="sep">·</span>
                <span class="${statusToneClass(f.priority)}">${escapeHtml(f.priority)} priority</span>
              </div>
              ${f.notes ? `<div class="followup-note">${escapeHtml(f.notes)}</div>` : ""}
            </div>
            <div class="row-actions">
              <button type="button" class="icon-btn icon-btn-sm" data-edit-fu="${escapeHtml(f.id)}" aria-label="Edit follow-up">${icon("edit", "icon-svg-sm")}</button>
              <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-fu="${escapeHtml(f.id)}" aria-label="Delete follow-up">${icon("trash", "icon-svg-sm")}</button>
            </div>
          </div>`;
        })
        .join("")}
    </div>`;
  }

  function attachFollowupEvents(root) {
    root.querySelectorAll("[data-empty-add-fu]").forEach((btn) =>
      btn.addEventListener("click", () => openFollowupModal())
    );
    root.querySelectorAll("[data-jump-client]").forEach((btn) =>
      btn.addEventListener("click", () =>
        navigateTo("client-detail", { clientId: btn.dataset.jumpClient, detailTab: "followups" })
      )
    );
    root.querySelectorAll("[data-toggle-fu]").forEach((btn) =>
      btn.addEventListener("click", () => toggleFollowupComplete(btn.dataset.toggleFu))
    );
    root.querySelectorAll("[data-edit-fu]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const fu = state.followups.find((x) => x.id === btn.dataset.editFu);
        if (fu) openFollowupModal(fu);
      })
    );
    root.querySelectorAll("[data-del-fu]").forEach((btn) =>
      btn.addEventListener("click", () => confirmDeleteFollowup(btn.dataset.delFu))
    );
  }

  function openFollowupModal(existing = null, defaultClientId = "") {
    if (!state.clients.length) {
      showToast("Please add a client first before scheduling a follow-up.", "info");
      openClientModal();
      return;
    }
    const isEdit = Boolean(existing);
    const selectedClient = existing?.clientId || defaultClientId || state.clients[0].id;

    openModal({
      title: isEdit ? "Edit Follow-up" : "Schedule Follow-up",
      subtitle: "Add a date and reminder linked to a client.",
      bodyHtml: `
        <form id="followupForm" class="form-grid" novalidate>
          <div class="form-group full">
            <label class="form-label" for="fuTitle">Reminder Title<span class="req">*</span></label>
            <input type="text" id="fuTitle" class="form-input" value="${escapeHtml(existing?.title || "")}" placeholder="e.g. Check on spring design approval" required />
            <span class="form-error" id="errFuTitle" hidden></span>
          </div>
          <div class="form-group">
            <label class="form-label" for="fuClient">Client</label>
            <select id="fuClient" class="form-select">
              ${state.clients.map((c) => `<option value="${escapeHtml(c.id)}" ${c.id === selectedClient ? "selected" : ""}>${escapeHtml(c.fullName)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="fuDate">Follow-up Date<span class="req">*</span></label>
            <input type="date" id="fuDate" class="form-input tabular-nums" value="${escapeHtml(existing?.dueDate || daysFromToday(3))}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="fuChannel">Channel</label>
            <select id="fuChannel" class="form-select">
              ${FOLLOWUP_CHANNELS.map((ch) => `<option value="${ch}" ${(existing?.channel || "Email") === ch ? "selected" : ""}>${ch}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="fuPriority">Priority</label>
            <select id="fuPriority" class="form-select">
              ${FOLLOWUP_PRIORITIES.map((pr) => `<option value="${pr}" ${(existing?.priority || "Normal") === pr ? "selected" : ""}>${pr}</option>`).join("")}
            </select>
          </div>
          <div class="form-group full">
            <label class="form-label" for="fuNotes">Notes &amp; Reminder Details</label>
            <textarea id="fuNotes" class="form-textarea" placeholder="Agenda points or link to assets...">${escapeHtml(existing?.notes || "")}</textarea>
          </div>
          <div class="form-group full">
            <label class="checkbox-row">
              <input type="checkbox" id="fuCompleted" ${existing?.completed ? "checked" : ""} />
              <span>Mark as completed</span>
            </label>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="fuCancelBtn">Cancel</button>
        <button type="submit" form="followupForm" class="btn btn-primary">${isEdit ? "Save Changes" : "Schedule"}</button>
      `,
      onMount: (body) => {
        document.getElementById("fuCancelBtn")?.addEventListener("click", closeModal);
        body.querySelector("#followupForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const title = body.querySelector("#fuTitle").value.trim();
          const err = body.querySelector("#errFuTitle");
          if (!title) {
            body.querySelector("#fuTitle").classList.add("invalid");
            err.textContent = "Please enter a reminder title.";
            err.hidden = false;
            return;
          }

          const record = {
            id: isEdit ? existing.id : uid("fu"),
            clientId: body.querySelector("#fuClient").value,
            title,
            dueDate: body.querySelector("#fuDate").value || todayISO(),
            channel: body.querySelector("#fuChannel").value,
            priority: body.querySelector("#fuPriority").value,
            notes: body.querySelector("#fuNotes").value.trim(),
            completed: body.querySelector("#fuCompleted").checked,
          };

          if (isEdit) {
            const idx = state.followups.findIndex((x) => x.id === existing.id);
            if (idx !== -1) state.followups[idx] = record;
            logActivity(`Updated follow-up "${record.title}"`, "followup");
            showToast("Follow-up updated.");
          } else {
            state.followups.unshift(record);
            logActivity(`Scheduled follow-up "${record.title}"`, "followup");
            showToast("Follow-up scheduled.");
          }

          saveAll();
          closeModal();
          renderActiveView();
        });
      },
    });
  }

  function toggleFollowupComplete(id) {
    const f = state.followups.find((x) => x.id === id);
    if (!f) return;
    f.completed = !f.completed;
    logActivity(`${f.completed ? "Completed" : "Reopened"} follow-up "${f.title}"`, "followup");
    saveAll();
    showToast(f.completed ? "Marked follow-up as completed." : "Follow-up reopened.");
    renderActiveView();
  }

  function confirmDeleteFollowup(id) {
    const f = state.followups.find((x) => x.id === id);
    if (!f) return;
    showConfirm({
      title: "Delete Follow-up",
      message: `Remove reminder "${f.title}"?`,
      confirmLabel: "Delete",
      onConfirm: () => {
        state.followups = state.followups.filter((x) => x.id !== id);
        logActivity(`Deleted follow-up "${f.title}"`, "followup");
        saveAll();
        showToast("Follow-up deleted.", "info");
        renderActiveView();
      },
    });
  }

  /* ------------------------------------------------------------------------
     17. VIEW 7 — Reports & Analytics
     ------------------------------------------------------------------------ */
  function renderReportsView(container) {
    const m = computeMetrics();
    const totalBilled = m.totalRevenue + m.pendingPayments;
    const collectionRate = totalBilled > 0 ? Math.round((m.totalRevenue / totalBilled) * 100) : 0;
    const avgClientValue = m.totalClients > 0 ? m.totalRevenue / m.totalClients : 0;
    const completedProjects = state.projects.filter((p) => p.status === "Completed").length;
    const completionRate = state.projects.length ? Math.round((completedProjects / state.projects.length) * 100) : 0;

    const topClients = [...state.clients]
      .map((c) => ({
        client: c,
        paid: getClientPaidTotal(c.id),
        pending: getClientPendingTotal(c.id),
      }))
      .sort((a, b) => b.paid - a.paid)
      .slice(0, 6);

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-wrap">
          <h1 class="page-title">Reports &amp; Analytics</h1>
          <p class="page-subtitle">Real-time insights computed from your saved LocalStorage records.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary" id="exportReportCsvBtn">
            <span class="btn-icon">${icon("download", "icon-svg-sm")}</span>
            <span>Export Revenue CSV</span>
          </button>
        </div>
      </div>

      <section class="kpi-grid kpi-grid-4">
        <article class="kpi-card glass-surface"><div class="kpi-label">Collection Rate</div><div class="kpi-value tabular-nums">${collectionRate}%</div><div class="kpi-note">${formatMoney(m.totalRevenue)} of ${formatMoney(totalBilled)}</div></article>
        <article class="kpi-card glass-surface"><div class="kpi-label">Avg. Revenue / Client</div><div class="kpi-value tabular-nums">${formatMoney(avgClientValue)}</div><div class="kpi-note">Across ${m.totalClients} client(s)</div></article>
        <article class="kpi-card glass-surface"><div class="kpi-label">Project Completion</div><div class="kpi-value tabular-nums">${completionRate}%</div><div class="kpi-note">${completedProjects} of ${state.projects.length} projects done</div></article>
        <article class="kpi-card glass-surface"><div class="kpi-label">Total Billed</div><div class="kpi-value tabular-nums">${formatMoney(totalBilled)}</div><div class="kpi-note">${state.payments.length} invoice(s) total</div></article>
      </section>

      <section class="charts-grid-2">
        <div class="panel glass-surface">
          <div class="panel-header"><div><h2 class="panel-title">Revenue vs Pending (6 Months)</h2><p class="panel-meta">Grouped monthly comparison</p></div></div>
          <div class="chart-canvas-wrap"><canvas id="repRevenueChart"></canvas></div>
        </div>

        <div class="panel glass-surface">
          <div class="panel-header"><div><h2 class="panel-title">Client Status Breakdown</h2><p class="panel-meta">Active, potential, and inactive accounts</p></div></div>
          <div class="chart-canvas-wrap chart-canvas-wrap-sm"><canvas id="repClientChart"></canvas></div>
          <div class="chart-legend-list">
            <span class="legend-item"><span class="legend-swatch" style="background:#9ad2b6"></span>Active (${m.activeClients})</span>
            <span class="legend-item"><span class="legend-swatch" style="background:#f2d194"></span>Potential (${m.potentialClients})</span>
            <span class="legend-item"><span class="legend-swatch" style="background:#dda8b8"></span>Inactive (${m.inactiveClients})</span>
          </div>
        </div>

        <div class="panel glass-surface">
          <div class="panel-header"><div><h2 class="panel-title">Projects by Status</h2><p class="panel-meta">Current workflow pipeline</p></div></div>
          <div class="chart-canvas-wrap"><canvas id="repProjectChart"></canvas></div>
        </div>

        <div class="panel glass-surface">
          <div class="panel-header"><div><h2 class="panel-title">Revenue by Category</h2><p class="panel-meta">Collected payments grouped by client category</p></div></div>
          <div class="chart-canvas-wrap"><canvas id="repCategoryChart"></canvas></div>
        </div>
      </section>

      <section class="panel glass-surface">
        <div class="panel-header">
          <h2 class="panel-title">Top Clients by Revenue</h2>
          <span class="panel-meta">Ranked by collected payments</span>
        </div>
        ${
          topClients.length
            ? `<div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Client</th><th>Category</th><th>Status</th><th class="num">Collected</th><th class="num">Pending</th></tr></thead>
                <tbody>
                  ${topClients
                    .map(
                      ({ client, paid, pending }) => `
                    <tr>
                      <td>
                        <div class="table-client-cell">
                          ${renderAvatar(client)}
                          <div>
                            <button type="button" class="table-link" data-jump-client="${escapeHtml(client.id)}">${escapeHtml(client.fullName)}</button>
                            <span class="table-sub">${escapeHtml(client.companyName || client.clientId)}</span>
                          </div>
                        </div>
                      </td>
                      <td>${escapeHtml(client.category || "—")}</td>
                      <td><span class="status-text ${statusToneClass(client.status)}">${escapeHtml(client.status)}</span></td>
                      <td class="num tabular-nums" style="font-weight:700;color:var(--text-strong)">${formatMoney(paid)}</td>
                      <td class="num tabular-nums">${formatMoney(pending)}</td>
                    </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>`
            : `<div class="empty-state empty-state-compact"><p>No client revenue data available yet.</p></div>`
        }
      </section>
    `;

    document.getElementById("exportReportCsvBtn").addEventListener("click", exportRevenueReportCSV);
    container.querySelectorAll("[data-jump-client]").forEach((btn) =>
      btn.addEventListener("click", () =>
        navigateTo("client-detail", { clientId: btn.dataset.jumpClient, detailTab: "overview" })
      )
    );

    // Draw Charts
    const monthly = computeLast6MonthsRevenue();
    renderBarLineChart("repRevenueChart", {
      labels: monthly.labels,
      datasets: [
        {
          label: "Collected",
          data: monthly.collected,
          backgroundColor: "rgba(221, 168, 184, 0.85)",
          borderRadius: 8,
        },
        {
          label: "Pending",
          data: monthly.pending,
          backgroundColor: "rgba(216, 201, 232, 0.85)",
          borderRadius: 8,
        },
      ],
    });

    renderDoughnutChart("repClientChart", {
      labels: ["Active", "Potential", "Inactive"],
      values: [m.activeClients, m.potentialClients, m.inactiveClients],
      colors: ["#9ad2b6", "#f2d194", "#dda8b8"],
    });

    const projCounts = PROJECT_STATUSES.map(
      (st) => state.projects.filter((p) => p.status === st).length
    );
    renderBarLineChart("repProjectChart", {
      labels: PROJECT_STATUSES,
      horizontal: true,
      datasets: [
        {
          label: "Projects",
          data: projCounts,
          backgroundColor: ["#d8c9e8", "#f4c9d0", "#9ad2b6", "#f2d59b", "#dda8b8"],
          borderRadius: 7,
          maxBarThickness: 26,
        },
      ],
    });

    const catTotals = {};
    state.payments.forEach((p) => {
      const c = getClientById(p.clientId);
      const cat = c?.category || "Other";
      const eff = getEffectivePaymentStatus(p);
      const paid = eff === "Paid" ? Number(p.amount) || 0 : Number(p.amountPaid) || 0;
      catTotals[cat] = (catTotals[cat] || 0) + paid;
    });
    const catLabels = Object.keys(catTotals);
    const catValues = catLabels.map((k) => Math.round(catTotals[k]));
    renderBarLineChart("repCategoryChart", {
      labels: catLabels.length ? catLabels : ["No data"],
      datasets: [
        {
          label: "Collected",
          data: catValues.length ? catValues : [0],
          backgroundColor: "rgba(248, 220, 207, 0.92)",
          borderRadius: 8,
          maxBarThickness: 40,
        },
      ],
    });
  }

  /* ------------------------------------------------------------------------
     18. VIEW 8 — Settings & Data Management
     ------------------------------------------------------------------------ */
  function renderSettingsView(container) {
    const s = state.settings;
    const opacityPct = Math.round((Number(s.glassOpacity) || 0.84) * 100);

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-wrap">
          <h1 class="page-title">Settings</h1>
          <p class="page-subtitle">Customize your workspace, export backups, and manage browser storage.</p>
        </div>
      </div>

      <div class="settings-grid">
        <section class="panel glass-surface">
          <div class="panel-header"><h2 class="panel-title">Profile &amp; Workspace</h2></div>
          <form id="settingsProfileForm" class="form-grid">
            <div class="form-group full">
              <label class="form-label">Your Avatar</label>
              <div class="avatar-upload-row">
                <img src="${escapeHtml(safeUrl(s.ownerAvatar) || "./assets/avatar-owner.jpg")}" alt="Owner avatar" class="avatar avatar-lg" id="setAvatarPreview" referrerpolicy="no-referrer" />
                <div class="avatar-upload-actions">
                  <label class="btn btn-secondary btn-sm" style="cursor:pointer">${icon("image", "icon-svg-sm")}<span>Upload Photo</span><input type="file" id="setAvatarFile" accept="image/*" hidden /></label>
                  <button type="button" class="btn btn-soft btn-sm" id="setAvatarReset">Reset Default</button>
                </div>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="setOwnerName">Your Name</label>
              <input type="text" id="setOwnerName" class="form-input" value="${escapeHtml(s.ownerName)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="setOwnerRole">Role / Title</label>
              <input type="text" id="setOwnerRole" class="form-input" value="${escapeHtml(s.ownerRole)}" />
            </div>
            <div class="form-group full">
              <label class="form-label" for="setStudioName">Studio / Business Name</label>
              <input type="text" id="setStudioName" class="form-input" value="${escapeHtml(s.studioName)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="setCurrency">Currency Symbol</label>
              <select id="setCurrency" class="form-select">
                ${["$", "€", "£", "¥", "৳", "₹", "CA$", "A$"]
                  .map((sym) => `<option value="${sym}" ${s.currency === sym ? "selected" : ""}>${sym}</option>`)
                  .join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="setDateFormat">Date Format</label>
              <select id="setDateFormat" class="form-select">
                ${["MMM D, YYYY", "DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"]
                  .map((fmt) => `<option value="${fmt}" ${s.dateFormat === fmt ? "selected" : ""}>${fmt}</option>`)
                  .join("")}
              </select>
            </div>
            <div class="form-group full" style="align-items:flex-end">
              <button type="submit" class="btn btn-primary">Save Preferences</button>
            </div>
          </form>
        </section>

        <section class="panel glass-surface">
          <div class="panel-header"><h2 class="panel-title">Appearance &amp; Background</h2></div>
          <div class="setting-row">
            <div>
              <div class="setting-title">Card Surface Opacity</div>
              <div class="setting-desc">Adjust how softly glass cards blend over your background image.</div>
            </div>
            <div class="range-wrap">
              <input type="range" id="setGlassOpacity" min="60" max="96" value="${opacityPct}" />
              <span class="tabular-nums" id="setOpacityVal" style="font-weight:700;min-width:38px">${opacityPct}%</span>
            </div>
          </div>

          <div class="setting-row">
            <div>
              <div class="setting-title">Custom Background Image</div>
              <div class="setting-desc">Upload your own wallpaper locally or keep the default pastel backdrop in <code>assets/background.jpg</code>.</div>
            </div>
            <div class="toolbar-group">
              <label class="btn btn-secondary btn-sm" style="cursor:pointer">${icon("upload", "icon-svg-sm")}<span>Choose Image</span><input type="file" id="setBgFile" accept="image/*" hidden /></label>
              <button type="button" class="btn btn-soft btn-sm" id="setBgReset">Reset Default</button>
            </div>
          </div>
        </section>

        <section class="panel glass-surface settings-full">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Data Backup, Import &amp; Reset</h2>
              <p class="panel-meta">Everything is stored locally in your browser using LocalStorage.</p>
            </div>
          </div>

          <div class="setting-row">
            <div>
              <div class="setting-title">Clients CSV Export / Import</div>
              <div class="setting-desc">Export your client list to a spreadsheet or import clients from a CSV file.</div>
            </div>
            <div class="toolbar-group">
              <button type="button" class="btn btn-secondary btn-sm" id="setExportCsv">${icon("download", "icon-svg-sm")}<span>Export Clients CSV</span></button>
              <button type="button" class="btn btn-secondary btn-sm" id="setImportCsv">${icon("upload", "icon-svg-sm")}<span>Import Clients CSV</span></button>
            </div>
          </div>

          <div class="setting-row">
            <div>
              <div class="setting-title">Full Workspace Backup (JSON)</div>
              <div class="setting-desc">Save or restore all clients, projects, payments, follow-ups, activities, and settings.</div>
            </div>
            <div class="toolbar-group">
              <button type="button" class="btn btn-secondary btn-sm" id="setBackupJson">${icon("download", "icon-svg-sm")}<span>Backup JSON</span></button>
              <button type="button" class="btn btn-secondary btn-sm" id="setRestoreJson">${icon("upload", "icon-svg-sm")}<span>Restore JSON</span></button>
            </div>
          </div>

          <div class="setting-row">
            <div>
              <div class="setting-title">Sample Records</div>
              <div class="setting-desc">Load a starter set of sample clients, projects, and payments to explore features.</div>
            </div>
            <button type="button" class="btn btn-soft btn-sm" id="setLoadSample">${icon("refresh-cw", "icon-svg-sm")}<span>Load Sample Data</span></button>
          </div>

          <div class="setting-row">
            <div>
              <div class="setting-title" style="color:var(--state-danger-text)">Clear All Data</div>
              <div class="setting-desc">Permanently delete all clients, projects, payments, follow-ups, and activity history from LocalStorage.</div>
            </div>
            <button type="button" class="btn btn-danger-outline btn-sm" id="setClearAll">${icon("trash", "icon-svg-sm")}<span>Clear All Data</span></button>
          </div>

          <div class="storage-summary-line tabular-nums">
            <span>Clients: ${state.clients.length}</span>
            <span class="sep">·</span>
            <span>Projects: ${state.projects.length}</span>
            <span class="sep">·</span>
            <span>Payments: ${state.payments.length}</span>
            <span class="sep">·</span>
            <span>Follow-ups: ${state.followups.length}</span>
            <span class="sep">·</span>
            <span>Approx. storage used: ${estimateStorageKB()} KB</span>
          </div>
        </section>
      </div>
    `;

    // Profile form
    document.getElementById("settingsProfileForm").addEventListener("submit", (e) => {
      e.preventDefault();
      state.settings.ownerName = document.getElementById("setOwnerName").value.trim() || "Studio Owner";
      state.settings.ownerRole = document.getElementById("setOwnerRole").value.trim() || "Workspace";
      state.settings.studioName = document.getElementById("setStudioName").value.trim() || "PetalDesk Studio";
      state.settings.currency = document.getElementById("setCurrency").value;
      state.settings.dateFormat = document.getElementById("setDateFormat").value;
      saveAll();
      applyAppearanceSettings();
      updateTopbarDate();
      showToast("Settings saved.");
    });

    // Owner Avatar upload/reset
    document.getElementById("setAvatarFile").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      resizeImageFile(file, 200, 0.85, (dataUrl) => {
        state.settings.ownerAvatar = dataUrl;
        saveAll();
        applyAppearanceSettings();
        document.getElementById("setAvatarPreview").src = dataUrl;
        showToast("Profile avatar updated.");
      });
    });
    document.getElementById("setAvatarReset").addEventListener("click", () => {
      state.settings.ownerAvatar = "./assets/avatar-owner.jpg";
      saveAll();
      applyAppearanceSettings();
      document.getElementById("setAvatarPreview").src = "./assets/avatar-owner.jpg";
      showToast("Avatar reset to default.", "info");
    });

    // Glass opacity slider
    const opRange = document.getElementById("setGlassOpacity");
    const opVal = document.getElementById("setOpacityVal");
    opRange.addEventListener("input", () => {
      const pct = Number(opRange.value);
      opVal.textContent = `${pct}%`;
      state.settings.glassOpacity = pct / 100;
      applyAppearanceSettings();
    });
    opRange.addEventListener("change", () => {
      saveAll();
      showToast("Surface opacity saved.", "info");
    });

    // Background image upload/reset
    document.getElementById("setBgFile").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 4 * 1024 * 1024) {
        showToast("Please choose an image smaller than 4 MB.", "error");
        return;
      }
      resizeImageFile(file, 1600, 0.82, (dataUrl) => {
        state.settings.customBackground = dataUrl;
        if (writeStorage(STORAGE_KEYS.settings, state.settings)) {
          applyAppearanceSettings();
          showToast("Custom background applied.");
        }
      });
    });
    document.getElementById("setBgReset").addEventListener("click", () => {
      state.settings.customBackground = "";
      saveAll();
      applyAppearanceSettings();
      showToast("Default pastel background restored.", "info");
    });

    // Data buttons
    document.getElementById("setExportCsv").addEventListener("click", exportClientsToCSV);
    document.getElementById("setImportCsv").addEventListener("click", () =>
      document.getElementById("csvImportInput").click()
    );
    document.getElementById("setBackupJson").addEventListener("click", exportBackupJSON);
    document.getElementById("setRestoreJson").addEventListener("click", () =>
      document.getElementById("jsonImportInput").click()
    );
    document.getElementById("setLoadSample").addEventListener("click", () => {
      showConfirm({
        title: "Load Sample Data",
        message: "Replace your current records with the starter sample dataset?",
        confirmLabel: "Load Sample Data",
        danger: false,
        onConfirm: () => {
          const sample = buildSampleData();
          state.clients = sample.clients;
          state.projects = sample.projects;
          state.payments = sample.payments;
          state.followups = sample.followups;
          state.activities = sample.activities;
          state.meta.nextClientSeq = 1007;
          state.meta.nextInvoiceSeq = 2048;
          state.meta.initialized = true;
          saveAll();
          showToast("Sample data loaded.");
          renderActiveView();
        },
      });
    });
    document.getElementById("setClearAll").addEventListener("click", () => {
      showConfirm({
        title: "Clear All Data",
        message: "This will permanently delete all clients, projects, payments, follow-ups, and activity history stored in this browser. Consider downloading a JSON backup first.",
        confirmLabel: "Clear Everything",
        danger: true,
        onConfirm: () => {
          state.clients = [];
          state.projects = [];
          state.payments = [];
          state.followups = [];
          state.activities = [];
          state.meta.initialized = true;
          state.meta.nextClientSeq = 1001;
          state.meta.nextInvoiceSeq = 2001;
          saveAll();
          showToast("All workspace data cleared.", "info");
          renderActiveView();
        },
      });
    });
  }

  /* ------------------------------------------------------------------------
     19. Image Resizer, CSV Export/Import & JSON Backup/Restore
     ------------------------------------------------------------------------ */
  function resizeImageFile(file, maxDim, quality, callback) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        callback(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => showToast("Could not read that image file.", "error");
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function csvCell(val) {
    const s = String(val ?? "");
    return `"${s.replace(/"/g, '""')}"`;
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportClientsToCSV() {
    if (!state.clients.length) {
      showToast("No clients to export yet.", "info");
      return;
    }
    const headers = [
      "Client ID",
      "Full Name",
      "Email",
      "Phone",
      "Company",
      "Website",
      "Address",
      "Category",
      "Project Name",
      "Service Type",
      "Budget",
      "Payment Status",
      "Client Status",
      "Registration Date",
      "Notes",
    ];
    const rows = state.clients.map((c) =>
      [
        c.clientId,
        c.fullName,
        c.email,
        c.phone,
        c.companyName,
        c.companyWebsite,
        c.address,
        c.category,
        c.projectName,
        c.serviceType,
        c.budget,
        c.paymentStatus,
        c.status,
        c.registrationDate,
        c.notes,
      ]
        .map(csvCell)
        .join(",")
    );
    downloadFile(`petaldesk-clients-${todayISO()}.csv`, [headers.map(csvCell).join(","), ...rows].join("\n"), "text/csv;charset=utf-8");
    logActivity(`Exported ${state.clients.length} client(s) to CSV`, "info");
    showToast(`Exported ${state.clients.length} clients to CSV.`);
  }

  function exportRevenueReportCSV() {
    const headers = ["Invoice", "Client", "Project", "Total", "Paid", "Balance", "Status", "Due Date", "Payment Date", "Method"];
    const rows = state.payments.map((p) => {
      const eff = getEffectivePaymentStatus(p);
      const total = Number(p.amount) || 0;
      const paid = eff === "Paid" ? total : Number(p.amountPaid) || 0;
      return [
        p.invoiceNumber,
        getClientById(p.clientId)?.fullName || "",
        getProjectById(p.projectId)?.name || "",
        total,
        paid,
        Math.max(0, total - paid),
        eff,
        p.dueDate,
        p.paymentDate,
        p.method,
      ]
        .map(csvCell)
        .join(",");
    });
    downloadFile(`petaldesk-revenue-${todayISO()}.csv`, [headers.map(csvCell).join(","), ...rows].join("\n"), "text/csv;charset=utf-8");
    showToast("Revenue report exported.");
  }

  function parseCSV(text) {
    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(cell);
        cell = "";
      } else if (ch === "\n" || (ch === "\r" && next === "\n")) {
        if (ch === "\r") i++;
        row.push(cell);
        if (row.some((v) => v.trim() !== "")) rows.push(row);
        row = [];
        cell = "";
      } else if (ch === "\r") {
        row.push(cell);
        if (row.some((v) => v.trim() !== "")) rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += ch;
      }
    }
    row.push(cell);
    if (row.some((v) => v.trim() !== "")) rows.push(row);
    return rows;
  }

  function handleCSVImport(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const rows = parseCSV(String(e.target.result || ""));
        if (rows.length < 2) {
          showToast("CSV file appears empty or missing data rows.", "error");
          return;
        }
        const headers = rows[0].map((h) => h.trim().toLowerCase());
        const findCol = (keywords) => headers.findIndex((h) => keywords.some((k) => h.includes(k)));
        const idxName = findCol(["full name", "name"]);
        const idxEmail = findCol(["email"]);
        const idxPhone = findCol(["phone"]);
        const idxCompany = findCol(["company"]);
        const idxWeb = findCol(["website"]);
        const idxAddr = findCol(["address"]);
        const idxCat = findCol(["category"]);
        const idxProj = findCol(["project"]);
        const idxServ = findCol(["service"]);
        const idxBudget = findCol(["budget"]);
        const idxPay = findCol(["payment"]);
        const idxStatus = findCol(["client status", "status"]);
        const idxReg = findCol(["registration", "date"]);
        const idxNotes = findCol(["notes", "note"]);

        if (idxName === -1) {
          showToast('CSV must include a "Full Name" or "Name" column.', "error");
          return;
        }

        let imported = 0;
        rows.slice(1).forEach((r) => {
          const fullName = (r[idxName] || "").trim();
          if (!fullName) return;
          const statusVal = (r[idxStatus] || "Active").trim();
          const payVal = (r[idxPay] || "Pending").trim();
          state.clients.unshift({
            id: uid("cl"),
            clientId: `CL-${state.meta.nextClientSeq++}`,
            fullName,
            profileImage: "",
            email: (r[idxEmail] || "").trim() || `${fullName.toLowerCase().replace(/[^a-z0-9]/g, "")}@example.com`,
            phone: (r[idxPhone] || "").trim(),
            companyName: (r[idxCompany] || "").trim(),
            companyWebsite: safeUrl(r[idxWeb] || ""),
            address: (r[idxAddr] || "").trim(),
            category: (r[idxCat] || "Other").trim(),
            projectName: (r[idxProj] || "").trim(),
            serviceType: (r[idxServ] || "").trim(),
            budget: Math.max(0, Number(String(r[idxBudget] || "0").replace(/[^0-9.-]/g, "")) || 0),
            paymentStatus: PAYMENT_STATUSES.includes(payVal) ? payVal : "Pending",
            status: CLIENT_STATUSES.includes(statusVal) ? statusVal : "Active",
            registrationDate: (r[idxReg] || "").trim() || todayISO(),
            notes: (r[idxNotes] || "").trim(),
            noteHistory: [],
          });
          imported++;
        });

        if (!imported) {
          showToast("No valid client rows found in CSV.", "error");
          return;
        }
        logActivity(`Imported ${imported} client(s) from CSV`, "client");
        saveAll();
        showToast(`Imported ${imported} client${imported === 1 ? "" : "s"}.`);
        renderActiveView();
      } catch (err) {
        console.error("CSV import error:", err);
        showToast("Could not parse CSV file.", "error");
      }
    };
    reader.readAsText(file);
  }

  function exportBackupJSON() {
    const payload = {
      app: "PetalDesk",
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {
        clients: state.clients,
        projects: state.projects,
        payments: state.payments,
        followups: state.followups,
        activities: state.activities,
        settings: state.settings,
        meta: state.meta,
      },
    };
    downloadFile(`petaldesk-backup-${todayISO()}.json`, JSON.stringify(payload, null, 2), "application/json");
    logActivity("Downloaded full JSON workspace backup", "info");
    showToast("Backup JSON downloaded.");
  }

  function handleJSONRestore(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(String(e.target.result || ""));
        const data = parsed?.data || parsed;
        if (!Array.isArray(data?.clients)) {
          showToast("Invalid backup file format.", "error");
          return;
        }
        showConfirm({
          title: "Restore Backup",
          message: `Restore ${data.clients.length} client(s), ${(data.projects || []).length} project(s), ${(data.payments || []).length} payment(s), and ${(data.followups || []).length} follow-up(s)? Current data will be replaced.`,
          confirmLabel: "Restore Backup",
          danger: false,
          onConfirm: () => {
            state.clients = Array.isArray(data.clients) ? data.clients : [];
            state.projects = Array.isArray(data.projects) ? data.projects : [];
            state.payments = Array.isArray(data.payments) ? data.payments : [];
            state.followups = Array.isArray(data.followups) ? data.followups : [];
            state.activities = Array.isArray(data.activities) ? data.activities : [];
            if (data.settings) state.settings = { ...DEFAULT_SETTINGS, ...data.settings };
            if (data.meta) state.meta = { ...state.meta, ...data.meta, initialized: true };
            saveAll();
            applyAppearanceSettings();
            showToast("Workspace restored from backup.");
            navigateTo("dashboard");
          },
        });
      } catch (err) {
        console.error("JSON restore error:", err);
        showToast("Could not read JSON backup file.", "error");
      }
    };
    reader.readAsText(file);
  }

  /* ------------------------------------------------------------------------
     20. App Initialization & Global Event Bindings
     ------------------------------------------------------------------------ */
  function updateTopbarDate() {
    const el = document.getElementById("topbarDate");
    if (!el) return;
    const now = new Date();
    el.textContent = now.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function hydrateStaticIcons() {
    document.querySelectorAll("[data-icon]").forEach((el) => {
      el.innerHTML = icon(el.dataset.icon);
    });
    const mobileBtn = document.getElementById("mobileMenuBtn");
    const closeSbBtn = document.getElementById("sidebarCloseBtn");
    const clearSearch = document.getElementById("globalSearchClear");
    const modalClose = document.getElementById("modalCloseBtn");
    const confirmClose = document.getElementById("confirmCloseBtn");

    if (mobileBtn) mobileBtn.innerHTML = icon("menu");
    if (closeSbBtn) closeSbBtn.innerHTML = icon("x");
    if (clearSearch) clearSearch.innerHTML = icon("x", "icon-svg-sm");
    if (modalClose) modalClose.innerHTML = icon("x");
    if (confirmClose) confirmClose.innerHTML = icon("x");
  }

  function bindGlobalEvents() {
    // Nav items
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => navigateTo(btn.dataset.nav));
    });

    document.getElementById("sidebarAddClientBtn")?.addEventListener("click", () => openClientModal());
    document.getElementById("mobileMenuBtn")?.addEventListener("click", () => toggleMobileSidebar(true));
    document.getElementById("sidebarCloseBtn")?.addEventListener("click", () => toggleMobileSidebar(false));
    document.getElementById("sidebarBackdrop")?.addEventListener("click", () => toggleMobileSidebar(false));

    // Global Search
    const searchInput = document.getElementById("globalSearchInput");
    const searchClear = document.getElementById("globalSearchClear");
    searchInput?.addEventListener("input", handleGlobalSearch);
    searchInput?.addEventListener("focus", () => {
      if (searchInput.value.trim()) handleGlobalSearch();
    });
    searchClear?.addEventListener("click", () => {
      searchInput.value = "";
      handleGlobalSearch();
      searchInput.focus();
    });

    // Notifications popover
    document.getElementById("notificationBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleNotifications();
    });

    // Close popovers on outside click
    document.addEventListener("click", (e) => {
      const notifWrap = document.querySelector(".notification-wrap");
      if (notifWrap && !notifWrap.contains(e.target)) toggleNotifications(false);

      const searchWrap = document.getElementById("globalSearchWrap");
      const results = document.getElementById("globalSearchResults");
      if (searchWrap && results && !searchWrap.contains(e.target)) results.hidden = true;
    });

    // Modal controls
    document.getElementById("modalCloseBtn")?.addEventListener("click", closeModal);
    document.getElementById("modalOverlay")?.addEventListener("click", (e) => {
      if (e.target.id === "modalOverlay") closeModal();
    });

    // Confirm controls
    document.getElementById("confirmCloseBtn")?.addEventListener("click", closeConfirm);
    document.getElementById("confirmCancelBtn")?.addEventListener("click", closeConfirm);
    document.getElementById("confirmOverlay")?.addEventListener("click", (e) => {
      if (e.target.id === "confirmOverlay") closeConfirm();
    });
    document.getElementById("confirmOkBtn")?.addEventListener("click", () => {
      const fn = state.pendingConfirm;
      closeConfirm();
      if (typeof fn === "function") fn();
    });

    // Keyboard Escape closes dialogs & popovers
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!document.getElementById("confirmOverlay").hidden) closeConfirm();
        else if (!document.getElementById("modalOverlay").hidden) closeModal();
        else {
          toggleNotifications(false);
          toggleMobileSidebar(false);
          const res = document.getElementById("globalSearchResults");
          if (res) res.hidden = true;
        }
      }
    });

    // File import inputs
    document.getElementById("csvImportInput")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (file) handleCSVImport(file);
      e.target.value = "";
    });
    document.getElementById("jsonImportInput")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (file) handleJSONRestore(file);
      e.target.value = "";
    });
  }

  function init() {
    hydrateStaticIcons();
    loadState();
    applyAppearanceSettings();
    updateTopbarDate();
    bindGlobalEvents();
    renderActiveView();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

/* ════════════════════════════════════
   data.js — Store Data & Config
════════════════════════════════════ */

// ── DISCORD CONFIG ──────────────────
const DISCORD_CONFIG = {
  serverId: "1490450575962279988",          // ← عدّل هذا
  serverInvite: "https://discord.gg/Ak7XfMr5k",  // ← عدّل هذا
  botClientId: "1503321023238373376",   // ← عدّل هذا
  adminRoleId: "1503314251106750554",   // ← عدّل هذا
  // IDs للأعضاء الذين لديهم صلاحية الإدارة
  adminUserIds: ["", "1242248726555263066"]
};

// ── DEFAULT PRODUCTS ─────────────────
const defaultProducts = [];

// ── DEFAULT USERS (DEMO) ─────────────
const defaultUsers = [
  {
    discordId: "111111111",
    username: "أدمن الهيرا",
    avatar: "",
    coins: 9999,
    purchases: ["p1", "p3"],
    isAdmin: true
  },
  {
    discordId: "222222222",
    username: "محمد_خالد",
    avatar: "",
    coins: 500,
    purchases: ["p2"],
    isAdmin: false
  },
  {
    discordId: "333333333",
    username: "فيصل_99",
    avatar: "",
    coins: 200,
    purchases: [],
    isAdmin: false
  }
];

// ── RECENT SALES (DEMO) ──────────────
const defaultRecentSales = [
  ];

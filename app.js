const DB_KEY = "boxrewards_db_v1";
const MAX_FAILS = 5;
const WINDOW_MS = 60000;

function seedDB() {
  return {
    customers: {
      "alex@example.com": { email: "alex@example.com", points: 150, failedAttempts: [] }
    },
    batches: [
      { id: "B-2026-01", product: "Organic Matcha Box 250g", points: 100, qty: 3, createdAt: "2026-12-20" }
    ],
    codes: [
      { code: "BOX-9K4M-2X7P", batchId: "B-2026-01", product: "Organic Matcha Box 250g", points: 100, status: "active", redeemedBy: null, redeemedAt: null },
      { code: "BOX-7T2Q-8L5N", batchId: "B-2026-01", product: "Organic Matcha Box 250g", points: 100, status: "active", redeemedBy: null, redeemedAt: null },
      { code: "BOX-USED-0001", batchId: "B-2026-01", product: "Organic Matcha Box 250g", points: 100, status: "redeemed", redeemedBy: "alex@example.com", redeemedAt: "2026-12-22 14:10" }
    ],
    rewards: [
      { id: "R1", title: "$5 Off Next Box", cost: 150 },
      { id: "R2", title: "Free Travel Pack", cost: 300 },
      { id: "R3", title: "VIP Factory Gift Box", cost: 600 }
    ],
    redemptions: [
      { code: "BOX-USED-0001", email: "alex@example.com", product: "Organic Matcha Box 250g", points: 100, at: "2026-12-22 14:10", status: "OK" }
    ],
    auditLogs: [
      { at: "2026-12-20 09:00", actor: "owner", event: "BATCH_CREATED", details: "Batch B-2026-01 (3 codes)" },
      { at: "2026-12-22 14:10", actor: "alex@example.com", event: "CODE_REDEEMED", details: "BOX-USED-0001 (+100 pts)" }
    ],
    fraudBlocks: 0
  };
}

let db = JSON.parse(localStorage.getItem(DB_KEY)) || seedDB();
function saveDB() {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
  renderAll();
}
function nowStr() {
  return new Date().toLocaleString();
}
function logAudit(actor, event, details) {
  db.auditLogs.unshift({ at: nowStr(), actor, event, details });
  db.auditLogs = db.auditLogs.slice(0, 40);
}
function ensureCustomer(email) {
  const key = email.trim().toLowerCase();
  if (!db.customers[key]) {
    db.customers[key] = { email: key, points: 0, failedAttempts: [] };
  }
  return db.customers[key];
}

// Theme & Tabs
document.getElementById("theme-toggle").onclick = () => {
  const cur = document.documentElement.getAttribute("data-theme");
  document.documentElement.setAttribute("data-theme", cur === "dark" ? "light" : "dark");
};
const tabs = {
  customer: document.getElementById("view-customer"),
  owner: document.getElementById("view-owner"),
  db: document.getElementById("view-db")
};
function switchTab(name) {
  Object.entries(tabs).forEach(([k, el]) => el.classList.toggle("hidden", k !== name));
  document.getElementById("tab-customer").classList.toggle("active", name === "customer");
  document.getElementById("tab-owner").classList.toggle("active", name === "owner");
  document.getElementById("tab-db").classList.toggle("active", name === "db");
  renderAll();
}
document.getElementById("tab-customer").onclick = () => switchTab("customer");
document.getElementById("tab-owner").onclick = () => switchTab("owner");
document.getElementById("tab-db").onclick = () => switchTab("db");

// Quick demo code pills
document.querySelectorAll(".pill").forEach((btn) => {
  btn.onclick = () => {
    document.getElementById("code-input").value = btn.dataset.code;
  };
});

// Redeem logic with anti-fraud rate limiting
document.getElementById("btn-redeem").onclick = () => {
  const email = document.getElementById("cust-email").value.trim().toLowerCase();
  const rawCode = document.getElementById("code-input").value.trim().toUpperCase();
  const fb = document.getElementById("redeem-feedback");
  fb.classList.remove("hidden", "error");

  if (!email || !rawCode) {
    fb.classList.add("error");
    fb.textContent = "Please enter both your email and a box code.";
    return;
  }

  const cust = ensureCustomer(email);
  const now = Date.now();
  cust.failedAttempts = cust.failedAttempts.filter((t) => now - t < WINDOW_MS);
  if (cust.failedAttempts.length >= MAX_FAILS) {
    db.fraudBlocks++;
    logAudit(email, "RATE_LIMIT_BLOCK", `Temporarily locked after ${MAX_FAILS} invalid attempts`);
    saveDB();
    fb.classList.add("error");
    fb.textContent = "Too many failed attempts. Please wait 60 seconds before trying again.";
    return;
  }

  const record = db.codes.find((c) => c.code === rawCode);
  if (!record) {
    cust.failedAttempts.push(now);
    db.fraudBlocks++;
    logAudit(email, "INVALID_CODE", `Rejected unknown code ${rawCode}`);
    saveDB();
    fb.classList.add("error");
    fb.textContent = `Invalid code (${cust.failedAttempts.length}/${MAX_FAILS} attempts used in window).`;
    return;
  }
  if (record.status === "redeemed") {
    cust.failedAttempts.push(now);
    db.fraudBlocks++;
    logAudit(email, "REUSE_BLOCKED", `Duplicate attempt on ${rawCode}`);
    saveDB();
    fb.classList.add("error");
    fb.textContent = `Code ${rawCode} was already redeemed and cannot be reused.`;
    return;
  }
  if (record.status === "revoked") {
    db.fraudBlocks++;
    logAudit(email, "REVOKED_CODE", `Blocked revoked code ${rawCode}`);
    saveDB();
    fb.classList.add("error");
    fb.textContent = `Code ${rawCode} has been revoked by the factory owner.`;
    return;
  }

  // Atomic redemption update
  record.status = "redeemed";
  record.redeemedBy = email;
  record.redeemedAt = nowStr();
  cust.points += record.points;
  db.redemptions.unshift({ code: record.code, email, product: record.product, points: record.points, at: record.redeemedAt, status: "OK" });
  logAudit(email, "CODE_REDEEMED", `${record.code} (+${record.points} pts)`);
  saveDB();

  fb.textContent = `Success! Added +${record.points} points for ${record.product}.`;
  document.getElementById("code-input").value = "";
};

// Generate new batch
document.getElementById("btn-gen-batch").onclick = () => {
  const product = document.getElementById("batch-product").value.trim() || "Factory Product Box";
  const qty = Math.min(50, Math.max(1, Number(document.getElementById("batch-qty").value) || 5));
  const points = Math.max(10, Number(document.getElementById("batch-pts").value) || 100);
  const batchId = `B-2026-0${db.batches.length + 1}`;
  db.batches.push({ id: batchId, product, points, qty, createdAt: new Date().toISOString().slice(0, 10) });

  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const randPart = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  for (let i = 0; i < qty; i++) {
    db.codes.unshift({
      code: `BOX-${randPart()}-${randPart()}`,
      batchId, product, points, status: "active", redeemedBy: null, redeemedAt: null
    });
  }
  logAudit("owner", "BATCH_CREATED", `${batchId}: ${qty} codes for ${product}`);
  saveDB();
  const bf = document.getElementById("batch-feedback");
  bf.classList.remove("hidden");
  bf.textContent = `Created batch ${batchId} with ${qty} unique one-time codes.`;
};

// Export CSV
document.getElementById("btn-export-csv").onclick = () => {
  const rows = [["code", "batchId", "product", "points", "status", "redeemedBy", "redeemedAt"]];
  db.codes.forEach((c) => rows.push([c.code, c.batchId, `"${c.product}"`, c.points, c.status, c.redeemedBy || "", c.redeemedAt || ""]));
  const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "boxrewards-codes.csv";
  a.click();
};

// Reset DB
document.getElementById("btn-reset-db").onclick = () => {
  db = seedDB();
  saveDB();
};

// Revoke / claim helpers
window.revokeCode = (code) => {
  const rec = db.codes.find((c) => c.code === code);
  if (!rec || rec.status !== "active") return;
  rec.status = "revoked";
  logAudit("owner", "CODE_REVOKED", `Revoked ${code}`);
  saveDB();
};
window.claimReward = (id) => {
  const email = document.getElementById("cust-email").value.trim().toLowerCase();
  const cust = ensureCustomer(email);
  const reward = db.rewards.find((r) => r.id === id);
  if (!reward || cust.points < reward.cost) return;
  cust.points -= reward.cost;
  logAudit(email, "REWARD_CLAIMED", `${reward.title} (-${reward.cost} pts)`);
  saveDB();
};

function renderAll() {
  const email = document.getElementById("cust-email").value.trim().toLowerCase() || "alex@example.com";
  const cust = ensureCustomer(email);
  document.getElementById("cust-points").textContent = `${cust.points} pts`;
  const tier = cust.points >= 600 ? "Gold Member" : cust.points >= 300 ? "Silver Member" : "Bronze Member";
  document.getElementById("cust-tier").textContent = `Tier: ${tier}`;
  document.getElementById("tier-progress").style.width = `${Math.min(100, (cust.points / 600) * 100)}%`;

  document.getElementById("rewards-catalog").innerHTML = db.rewards.map((r) => `
    <div class="reward-item">
      <div><strong>${r.title}</strong><div class="muted">${r.cost} pts</div></div>
      <button onclick="claimReward('${r.id}')" ${cust.points < r.cost ? "disabled" : ""}>Claim</button>
    </div>
  `).join("");

  const hist = db.redemptions.filter((h) => h.email === email);
  document.getElementById("cust-history").innerHTML = hist.length
    ? hist.map((h) => `<tr><td><code>${h.code}</code></td><td>${h.product}</td><td>+${h.points}</td><td>${h.at}</td><td><span class="badge active">${h.status}</span></td></tr>`).join("")
    : `<tr><td colspan="5" class="muted">No redemptions yet for ${email}.</td></tr>`;

  // Owner KPIs
  const issued = db.codes.length;
  const redeemed = db.codes.filter((c) => c.status === "redeemed").length;
  document.getElementById("stat-issued").textContent = issued;
  document.getElementById("stat-redeemed").textContent = redeemed;
  document.getElementById("stat-rate").textContent = issued ? `${Math.round((redeemed / issued) * 100)}%` : "0%";
  document.getElementById("stat-fraud").textContent = db.fraudBlocks;

  // Simple SVG bar chart
  const maxVal = Math.max(1, redeemed, db.fraudBlocks);
  const rW = Math.round((redeemed / maxVal) * 200);
  const fW = Math.round((db.fraudBlocks / maxVal) * 200);
  document.getElementById("owner-chart").innerHTML = `
    <svg width="100%" height="140" viewBox="0 0 360 140">
      <text x="10" y="38" fill="currentColor" font-size="13">Redeemed</text>
      <rect x="110" y="22" width="${rW}" height="24" rx="6" fill="#10b981"/>
      <text x="${120 + rW}" y="39" fill="currentColor" font-size="13">${redeemed}</text>
      <text x="10" y="88" fill="currentColor" font-size="13">Fraud Blocks</text>
      <rect x="110" y="72" width="${fW}" height="24" rx="6" fill="#ef4444"/>
      <text x="${120 + fW}" y="89" fill="currentColor" font-size="13">${db.fraudBlocks}</text>
    </svg>
  `;

  document.getElementById("owner-codes-body").innerHTML = db.codes.slice(0, 25).map((c) => `
    <tr>
      <td><code>${c.code}</code></td>
      <td>${c.batchId}</td>
      <td>${c.product}</td>
      <td>${c.points}</td>
      <td><span class="badge ${c.status}">${c.status}</span></td>
      <td>${c.status === "active" ? `<button class="btn-danger" onclick="revokeCode('${c.code}')">Revoke</button>` : "-"}</td>
    </tr>
  `).join("");

  document.getElementById("owner-audit-body").innerHTML = db.auditLogs.map((l) => `
    <tr><td>${l.at}</td><td>${l.actor}</td><td><code>${l.event}</code></td><td>${l.details}</td></tr>
  `).join("");

  document.getElementById("db-dump").textContent = JSON.stringify(db, null, 2);
}

renderAll();

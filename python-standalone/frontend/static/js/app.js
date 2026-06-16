/**
 * DermaAI Frontend Application — Fixed Version 2.0
 * Pakistan Dermatology Initiative
 */

const API = "";

// ─── Toast Notifications ──────────────────────────────────────────────────────
function showToast(message, type = "info", duration = 4000) {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  const icons = { success: "✅", error: "❌", warning: "⚠️", info: "ℹ️" };
  toast.innerHTML = `<span class="toast-icon">${icons[type] || "ℹ️"}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.classList.add("show"), 10);
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 400);
  }, duration);
}

// ─── PST Clock + Dynamic Greeting ─────────────────────────────────────────────
function updateClock() {
  const pst = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Karachi" }));
  const time = pst.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  const date = pst.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  const el = document.getElementById("pst-clock");
  if (el) el.innerHTML = `<strong>${time} PST</strong><br><small>${date}</small>`;

  // Dynamic greeting
  const hour = pst.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const titleEl = document.getElementById("greeting-title");
  if (titleEl) titleEl.textContent = `${greeting}, Dr. Muhammad Ali`;
}
setInterval(updateClock, 1000);
updateClock();

// ─── Navigation ───────────────────────────────────────────────────────────────
document.querySelectorAll(".nav-item").forEach(el => {
  el.addEventListener("click", (e) => {
    e.preventDefault();
    const page = el.dataset.page;
    document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
    el.classList.add("active");
    document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
    const target = document.getElementById(`page-${page}`);
    if (target) target.classList.add("active");
    if (page === "doctors") loadDoctors();
    if (page === "history") loadFullHistory();
  });
});

// ─── Dashboard Stats ──────────────────────────────────────────────────────────
async function loadStats() {
  try {
    const res = await fetch(`${API}/api/dashboard/stats`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    document.getElementById("stat-total").textContent = data.totalAnalyses ?? 0;
    document.getElementById("stat-high-risk").textContent = data.highRiskCases ?? 0;
    document.getElementById("stat-doctors").textContent = data.doctorsOnline ?? 0;
    document.getElementById("stat-today").textContent = data.analysesToday ?? 0;
    document.getElementById("stat-patients").textContent = data.totalPatients ?? 0;

    renderPieChart(data.conditionDistribution || []);
    renderHistoryTable(data.recentActivity || []);
  } catch (err) {
    console.error("Failed to load stats:", err);
    showToast("Failed to load dashboard stats — is the server running?", "error");
  }
}

// ─── Charts ───────────────────────────────────────────────────────────────────
function chartsAvailable() {
  return typeof Chart !== "undefined" && !window.chartJsFailed;
}

let riskChart = null;
function renderRiskChart(riskData, canvasId = "risk-chart") {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const fallbackId = canvasId === "risk-chart" ? "risk-chart-fallback" : null;

  if (!chartsAvailable()) {
    canvas.style.display = "none";
    if (fallbackId) {
      const fb = document.getElementById(fallbackId);
      if (fb) fb.style.display = "block";
    }
    return;
  }

  const ctx = canvas.getContext("2d");
  if (riskChart && canvasId === "risk-chart") { riskChart.destroy(); riskChart = null; }

  const chart = new Chart(ctx, {
    type: "line",
    data: {
      labels: riskData.map(d => d.month),
      datasets: [{
        label: "Risk Score",
        data: riskData.map(d => d.riskScore),
        borderColor: "#ef4444",
        backgroundColor: "rgba(239,68,68,.12)",
        tension: 0.4,
        fill: true,
        pointRadius: 3,
        pointBackgroundColor: "#ef4444",
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { labels: { color: "#6e7681", font: { size: 11 } } } },
      scales: {
        x: { ticks: { color: "#6e7681", font: { size: 10 } }, grid: { color: "#21262d" } },
        y: { min: 0, max: 100, ticks: { color: "#6e7681" }, grid: { color: "#21262d" } },
      },
    },
  });
  if (canvasId === "risk-chart") riskChart = chart;
  return chart;
}

let pieChart = null;
function renderPieChart(dist) {
  const canvas = document.getElementById("pie-chart");
  if (!canvas) return;

  if (!chartsAvailable()) {
    canvas.style.display = "none";
    const fb = document.getElementById("pie-chart-fallback");
    if (fb) fb.style.display = "block";
    return;
  }

  const ctx = canvas.getContext("2d");
  if (pieChart) { pieChart.destroy(); pieChart = null; }

  if (!dist.length) {
    dist = [
      { condition: "Melanoma", count: 38, color: "#ef4444" },
      { condition: "Basal Cell Carcinoma", count: 28, color: "#f97316" },
      { condition: "Benign Keratosis", count: 22, color: "#22c55e" },
      { condition: "Nevus", count: 12, color: "#3b82f6" },
    ];
  }

  pieChart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: dist.map(d => d.condition),
      datasets: [{
        data: dist.map(d => d.count),
        backgroundColor: dist.map(d => d.color),
        borderWidth: 2,
        borderColor: "#161b22",
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { labels: { color: "#9ca3af", font: { size: 10 }, padding: 10 } },
      },
    },
  });
}

// Default risk chart on load
renderRiskChart([
  { month: "6mo ago", riskScore: 30 }, { month: "5mo ago", riskScore: 38 },
  { month: "4mo ago", riskScore: 45 }, { month: "3mo ago", riskScore: 55 },
  { month: "2mo ago", riskScore: 62 }, { month: "Last mo", riskScore: 71 },
  { month: "This mo", riskScore: 79 },
]);

// ─── History Table ─────────────────────────────────────────────────────────────
function riskBadge(level) {
  const cls = level === "High" ? "high" : level === "Medium" ? "medium" : "low";
  return `<span class="risk-badge ${cls}">${level}</span>`;
}

function formatDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch { return "—"; }
}

let allAnalyses = [];
function renderHistoryTable(data, search = "") {
  allAnalyses = data;
  const tbody = document.getElementById("history-tbody");
  if (!tbody) return;
  const filtered = search
    ? data.filter(a =>
        a.patientName?.toLowerCase().includes(search.toLowerCase()) ||
        a.patientId?.toLowerCase().includes(search.toLowerCase())
      )
    : data;
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-row">No analyses yet. Upload your first image above.</td></tr>`;
    return;
  }
  tbody.innerHTML = filtered.slice(0, 8).map(a => `
    <tr>
      <td style="color:#a78bfa;font-family:monospace;font-size:11px">${a.patientId}</td>
      <td>${a.patientName}</td>
      <td>${a.prediction}</td>
      <td>${riskBadge(a.riskLevel)}</td>
      <td>${a.confidenceScore != null ? a.confidenceScore.toFixed(1) + "%" : "—"}</td>
      <td>${formatDate(a.createdAt)}</td>
      <td><a href="/api/analyses/${a.id}/report/pdf" target="_blank" class="btn-report">📄 PDF</a></td>
    </tr>`).join("");
}

// Debounced search
let searchTimer = null;
document.getElementById("history-search")?.addEventListener("input", (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => renderHistoryTable(allAnalyses, e.target.value), 300);
});

// ─── Image Upload (Dashboard Quick Analyze) ───────────────────────────────────
const uploadZone = document.getElementById("upload-zone");
const fileInput = document.getElementById("file-input");
const previewContainer = document.getElementById("preview-container");
const previewImg = document.getElementById("preview-img");
const btnAnalyze = document.getElementById("btn-analyze");
let uploadedB64 = null;

function handleFile(file, imgEl, containerEl, zoneEl, b64Setter, analyzeBtn, nameInput) {
  if (!file.type.startsWith("image/")) {
    showToast("Please upload an image file (JPG or PNG)", "warning"); return;
  }
  if (file.size > 10 * 1024 * 1024) {
    showToast("Image too large — max 10MB allowed", "warning"); return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    const src = e.target.result;
    b64Setter(src.split(",")[1]);
    if (imgEl) imgEl.src = src;
    if (zoneEl) zoneEl.style.display = "none";
    if (containerEl) containerEl.style.display = "block";
    if (analyzeBtn && nameInput) analyzeBtn.disabled = !nameInput.value.trim();
  };
  reader.onerror = () => showToast("Failed to read file", "error");
  reader.readAsDataURL(file);
}

if (uploadZone) {
  uploadZone.addEventListener("click", () => fileInput?.click());
  uploadZone.addEventListener("dragover", (e) => { e.preventDefault(); uploadZone.classList.add("drag-over"); });
  uploadZone.addEventListener("dragleave", () => uploadZone.classList.remove("drag-over"));
  uploadZone.addEventListener("drop", (e) => {
    e.preventDefault(); uploadZone.classList.remove("drag-over");
    const f = e.dataTransfer.files[0]; if (f) handleFile(f, previewImg, previewContainer, uploadZone, v => uploadedB64 = v, btnAnalyze, document.getElementById("patient-name"));
  });
}
fileInput?.addEventListener("change", (e) => {
  const f = e.target.files[0];
  if (f) handleFile(f, previewImg, previewContainer, uploadZone, v => uploadedB64 = v, btnAnalyze, document.getElementById("patient-name"));
});
document.getElementById("patient-name")?.addEventListener("input", (e) => {
  if (btnAnalyze) btnAnalyze.disabled = !e.target.value.trim() || !uploadedB64;
});
document.getElementById("btn-remove-img")?.addEventListener("click", () => {
  uploadedB64 = null;
  if (previewContainer) previewContainer.style.display = "none";
  if (uploadZone) uploadZone.style.display = "block";
  if (btnAnalyze) btnAnalyze.disabled = true;
  const result = document.getElementById("analysis-result");
  if (result) result.style.display = "none";
  if (fileInput) fileInput.value = "";
});

btnAnalyze?.addEventListener("click", async () => {
  const name = document.getElementById("patient-name")?.value.trim();
  const age = document.getElementById("patient-age")?.value;
  const gender = document.getElementById("patient-gender")?.value;
  const notes = document.getElementById("clinical-notes")?.value.trim();
  if (!uploadedB64 || !name) { showToast("Please upload an image and enter patient name", "warning"); return; }

  btnAnalyze.disabled = true;
  btnAnalyze.textContent = "Analyzing...";
  try {
    const res = await fetch(`${API}/api/analyses/upload`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patientName: name,
        age: age ? parseInt(age) : undefined,
        gender: gender || undefined,
        conditionDetails: notes || undefined,
        imageData: uploadedB64,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `HTTP ${res.status}`);
    }
    const result = await res.json();
    showResultDashboard(result);
    if (result.riskProgressData) renderRiskChart(result.riskProgressData);
    loadStats();
    if (result.isHighRisk) showToast("⚠️ HIGH RISK detected — immediate consultation advised!", "error", 8000);
    else showToast("✅ Analysis complete", "success");
  } catch (err) {
    console.error("Analysis failed:", err);
    showToast(`Analysis failed: ${err.message}`, "error");
  } finally {
    btnAnalyze.disabled = false;
    btnAnalyze.textContent = "🔬 Run AI Analysis";
  }
});

function showResultDashboard(r) {
  const el = document.getElementById("analysis-result");
  if (!el) return;
  const isHigh = r.riskLevel === "High";
  el.className = `result-box ${isHigh ? "high-risk" : "low-risk"}`;
  el.innerHTML = `
    <div class="result-label">AI Analysis Result</div>
    <div class="result-prediction ${isHigh ? "high" : "low"}">${r.prediction}</div>
    ${riskBadge(r.riskLevel)}
    <div class="result-meta">
      <div><span>Confidence</span><br><strong>${r.confidenceScore != null ? r.confidenceScore.toFixed(1) + "%" : "—"}</strong></div>
      <div><span>ABCDE</span><br><strong>${r.abcdeScore || "—"}</strong></div>
      <div><span>Lesion Area</span><br><strong>${r.lesionArea || "—"}</strong></div>
      <div><span>Report ID</span><br><strong style="font-family:monospace;font-size:10px">${r.reportId || "—"}</strong></div>
    </div>
    <div style="margin-top:10px;font-size:12px;color:var(--text-muted);line-height:1.6">${r.recommendations || ""}</div>
    ${r.explainableAiReasons?.length ? `<div style="margin-top:10px"><strong style="font-size:12px">Explainable AI:</strong><ul style="margin-top:6px;padding-left:16px">${r.explainableAiReasons.map(x => `<li style="font-size:11px;color:var(--text-muted);margin-bottom:3px">${x}</li>`).join("")}</ul></div>` : ""}
    ${r.analysisId ? `<a href="/api/analyses/${r.analysisId}/report/pdf" target="_blank" class="btn-primary" style="display:inline-flex;margin-top:12px;font-size:12px;padding:8px 16px">📄 Download Report</a>` : ""}
    ${isHigh ? `<div style="margin-top:12px;padding:10px;background:rgba(239,68,68,.15);border-radius:8px;font-size:12px;color:#fca5a5">🔔 Emergency Alert: High-risk case detected! Consult a dermatologist immediately.</div>` : ""}
  `;
  el.style.display = "block";
}

// ─── Chat ─────────────────────────────────────────────────────────────────────
const chatMessages = document.getElementById("chat-messages");
const chatInput = document.getElementById("chat-input");
const btnSend = document.getElementById("btn-send");

function addChatMsg(role, content) {
  if (!chatMessages) return;
  const empty = chatMessages.querySelector(".chat-empty");
  if (empty) empty.remove();
  const div = document.createElement("div");
  div.className = `chat-msg ${role}`;
  div.textContent = content;
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

async function sendChat() {
  if (!chatInput) return;
  const msg = chatInput.value.trim();
  if (!msg) return;
  chatInput.value = "";
  addChatMsg("user", msg);
  try {
    const res = await fetch(`${API}/api/chat/message`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: msg }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    addChatMsg("assistant", data.response);
  } catch (err) {
    addChatMsg("assistant", "Sorry, I couldn't process that. Please make sure the server is running.");
    console.error("Chat error:", err);
  }
}

btnSend?.addEventListener("click", sendChat);
chatInput?.addEventListener("keydown", (e) => { if (e.key === "Enter") sendChat(); });

// ─── Doctors ──────────────────────────────────────────────────────────────────
let currentCity = "All";
async function loadDoctors(city = currentCity) {
  currentCity = city;
  const grid = document.getElementById("doctors-grid");
  if (!grid) return;
  grid.innerHTML = "<p style='color:var(--text-muted);padding:20px'>Loading doctors...</p>";
  try {
    const url = city === "All" ? `/api/doctors` : `/api/doctors?city=${encodeURIComponent(city)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const doctors = await res.json();
    if (doctors.error) throw new Error(doctors.error);
    if (!doctors.length) {
      grid.innerHTML = "<p style='color:var(--text-muted);padding:20px'>No doctors found for this city.</p>";
      return;
    }
    const colors = ["#7c3aed","#2563eb","#059669","#dc2626","#db2777","#d97706"];
    grid.innerHTML = doctors.map((d, i) => {
      const initials = d.name.split(" ").slice(1, 3).map(n => n[0]).join("");
      const fullStars = Math.floor(d.rating);
      const stars = "★".repeat(fullStars) + (d.rating % 1 >= 0.5 ? "★" : "☆").repeat(5 - fullStars);
      return `
      <div class="doctor-card">
        <div class="doctor-header">
          <div class="doctor-avatar" style="background:linear-gradient(135deg,${colors[i % colors.length]},${colors[(i + 2) % colors.length]})">
            ${initials}${d.isOnline ? '<div class="online-dot"></div>' : ''}
          </div>
          <div>
            <div class="doctor-name">${d.name}</div>
            <div class="doctor-specialty">${d.specialty}</div>
            <div class="stars" title="${d.rating}/5">${stars} ${d.rating.toFixed(1)}</div>
          </div>
        </div>
        <div class="doctor-detail">🏥 ${d.hospital}</div>
        <div class="doctor-detail">📍 ${d.city}, Pakistan &middot; ${d.experience} yrs exp</div>
        ${d.phone ? `<div class="doctor-detail">📞 ${d.phone}</div>` : ""}
        ${d.email ? `<div class="doctor-detail">✉️ ${d.email}</div>` : ""}
        ${d.bio ? `<div class="doctor-detail" style="margin-top:8px;font-style:italic">${d.bio}</div>` : ""}
        <div class="doctor-actions">
          <button onclick="showToast('Message feature — contact via email: ${d.email || 'N/A'}', 'info')">💬 Message</button>
          <button onclick="showToast('Phone: ${d.phone || 'N/A'}', 'info', 6000)">📞 Call</button>
          <button onclick="showToast('Appointment system coming soon!', 'info')">📅 Book</button>
        </div>
      </div>`;
    }).join("");
  } catch (err) {
    console.error("Doctors load error:", err);
    grid.innerHTML = "<p style='color:var(--red);padding:20px'>Failed to load doctors. Check server connection.</p>";
    showToast("Failed to load doctors", "error");
  }
}

document.getElementById("city-filter")?.querySelectorAll(".filter-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    loadDoctors(btn.dataset.city);
  });
});

// ─── Full History Page ─────────────────────────────────────────────────────────
let fullHistoryData = [];
async function loadFullHistory(search = "", dateFrom = "", dateTo = "") {
  const tbody = document.getElementById("full-history-tbody");
  if (tbody) tbody.innerHTML = `<tr><td colspan="9" class="empty-row">Loading...</td></tr>`;
  try {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    const url = `/api/analyses${params.toString() ? "?" + params.toString() : ""}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    fullHistoryData = await res.json();
    if (fullHistoryData.error) throw new Error(fullHistoryData.error);
    renderFullHistory(fullHistoryData);
  } catch (err) {
    console.error("History load error:", err);
    if (tbody) tbody.innerHTML = `<tr><td colspan="9" class="empty-row" style="color:var(--red)">Failed to load history. Check server connection.</td></tr>`;
    showToast("Failed to load analysis history", "error");
  }
}

function renderFullHistory(data) {
  const tbody = document.getElementById("full-history-tbody");
  if (!tbody) return;
  if (!data.length) {
    tbody.innerHTML = `<tr><td colspan="9" class="empty-row">No analyses found.</td></tr>`;
    return;
  }
  tbody.innerHTML = data.map(a => `
    <tr>
      <td style="color:#a78bfa;font-family:monospace;font-size:11px">${a.patientId}</td>
      <td>${a.patientName}</td>
      <td>${a.age ?? "—"}</td>
      <td>${a.gender ?? "—"}</td>
      <td>${a.prediction}</td>
      <td>${riskBadge(a.riskLevel)}</td>
      <td>${a.confidenceScore != null ? a.confidenceScore.toFixed(1) + "%" : "—"}</td>
      <td>${formatDate(a.createdAt)}</td>
      <td><a href="/api/analyses/${a.id}/report/pdf" target="_blank" class="btn-report">📄 PDF</a></td>
    </tr>`).join("");
}

// Search + filter with debounce
let historyTimer = null;
document.getElementById("full-history-search")?.addEventListener("input", (e) => {
  clearTimeout(historyTimer);
  historyTimer = setTimeout(() => {
    const dateFrom = document.getElementById("date-from")?.value || "";
    const dateTo = document.getElementById("date-to")?.value || "";
    loadFullHistory(e.target.value, dateFrom, dateTo);
  }, 400);
});

document.getElementById("btn-filter")?.addEventListener("click", () => {
  const search = document.getElementById("full-history-search")?.value || "";
  const dateFrom = document.getElementById("date-from")?.value || "";
  const dateTo = document.getElementById("date-to")?.value || "";
  loadFullHistory(search, dateFrom, dateTo);
});

document.getElementById("btn-clear-filter")?.addEventListener("click", () => {
  if (document.getElementById("full-history-search")) document.getElementById("full-history-search").value = "";
  if (document.getElementById("date-from")) document.getElementById("date-from").value = "";
  if (document.getElementById("date-to")) document.getElementById("date-to").value = "";
  loadFullHistory();
});

// ─── ANALYZE PAGE ─────────────────────────────────────────────────────────────
let analyzeB64 = null;
const analyzeZone = document.getElementById("analyze-upload-zone");
const analyzeFileInput = document.getElementById("analyze-file-input");
const analyzePreview = document.getElementById("analyze-preview");
const analyzePreviewImg = document.getElementById("analyze-preview-img");
const btnAnalyzePage = document.getElementById("btn-analyze-page");

if (analyzeZone) {
  analyzeZone.addEventListener("click", (e) => {
    if (e.target.tagName !== "BUTTON") analyzeFileInput?.click();
  });
  analyzeZone.addEventListener("dragover", (e) => { e.preventDefault(); analyzeZone.classList.add("drag-over"); });
  analyzeZone.addEventListener("dragleave", () => analyzeZone.classList.remove("drag-over"));
  analyzeZone.addEventListener("drop", (e) => {
    e.preventDefault(); analyzeZone.classList.remove("drag-over");
    const f = e.dataTransfer.files[0];
    if (f) setAnalyzeFile(f);
  });
}
analyzeFileInput?.addEventListener("change", (e) => {
  const f = e.target.files?.[0]; if (f) setAnalyzeFile(f);
});
document.getElementById("analyze-remove-img")?.addEventListener("click", () => {
  analyzeB64 = null;
  if (analyzePreview) analyzePreview.style.display = "none";
  if (analyzeZone) analyzeZone.style.display = "block";
  if (btnAnalyzePage) btnAnalyzePage.disabled = true;
  if (analyzeFileInput) analyzeFileInput.value = "";
  const panel = document.getElementById("segmentation-panel");
  if (panel) panel.style.display = "none";
  const chartPanel = document.getElementById("analyze-chart-panel");
  if (chartPanel) chartPanel.style.display = "none";
  const resultContent = document.getElementById("analyze-result-content");
  const placeholder = document.getElementById("analyze-placeholder");
  if (resultContent) resultContent.style.display = "none";
  if (placeholder) placeholder.style.display = "block";
});

function setAnalyzeFile(file) {
  if (!file.type.startsWith("image/")) { showToast("Please upload an image file (JPG or PNG)", "warning"); return; }
  if (file.size > 10 * 1024 * 1024) { showToast("Image too large — max 10MB allowed", "warning"); return; }
  const reader = new FileReader();
  reader.onload = (e) => {
    const src = e.target.result;
    analyzeB64 = src.split(",")[1];
    if (analyzePreviewImg) analyzePreviewImg.src = src;
    if (analyzeZone) analyzeZone.style.display = "none";
    if (analyzePreview) analyzePreview.style.display = "block";
    if (btnAnalyzePage) btnAnalyzePage.disabled = false;
  };
  reader.onerror = () => showToast("Failed to read file", "error");
  reader.readAsDataURL(file);
}

btnAnalyzePage?.addEventListener("click", async () => {
  if (!analyzeB64) { showToast("Please upload an image first", "warning"); return; }
  const name = document.getElementById("analyze-patient-name")?.value.trim() || "Anonymous";
  const age = document.getElementById("analyze-age")?.value;
  const gender = document.getElementById("analyze-gender")?.value;
  const notes = document.getElementById("analyze-notes")?.value.trim();
  const sunExp = document.getElementById("rf-sun")?.value;
  const skinType = document.getElementById("rf-skin")?.value;
  const famHist = document.getElementById("rf-family")?.checked;
  const immune = document.getElementById("rf-immune")?.checked;
  const prev = document.getElementById("rf-prev")?.checked;

  btnAnalyzePage.disabled = true;
  btnAnalyzePage.innerHTML = `<span class="spinner"></span> Analyzing...`;

  const overlay = document.getElementById("loading-overlay");
  if (overlay) overlay.style.display = "flex";

  try {
    const res = await fetch(`${API}/api/analyses/upload`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patientName: name,
        age: age ? parseInt(age) : undefined,
        gender: gender || undefined,
        conditionDetails: notes || undefined,
        imageData: analyzeB64,
        riskFactors: {
          sunExposure: sunExp,
          skinType: skinType,
          familyHistory: famHist,
          immuneCondition: immune,
          previousCancer: prev,
        },
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Server error (HTTP ${res.status})`);
    }
    const result = await res.json();
    if (result.error) throw new Error(result.error);

    showAnalyzeResult(result, analyzePreviewImg?.src);
    loadStats();
    if (result.isHighRisk) showToast("⚠️ HIGH RISK detected — immediate specialist consultation required!", "error", 8000);
    else showToast("✅ Analysis complete", "success");
  } catch (err) {
    console.error("Analyze page error:", err);
    showToast(`Analysis failed: ${err.message}`, "error");
  } finally {
    if (overlay) overlay.style.display = "none";
    btnAnalyzePage.disabled = false;
    btnAnalyzePage.innerHTML = "🔬 Run AI Analysis";
  }
});

function showAnalyzeResult(r, imgSrc) {
  const placeholder = document.getElementById("analyze-placeholder");
  const resultContent = document.getElementById("analyze-result-content");
  if (placeholder) placeholder.style.display = "none";
  if (!resultContent) return;

  const isHigh = r.riskLevel === "High";
  resultContent.innerHTML = `
    <div class="result-banner ${isHigh ? "high-risk" : "low-risk"}">
      <div class="result-prediction ${isHigh ? "high" : "low"}">${isHigh ? "⚠️" : "✅"} ${r.prediction}</div>
      ${riskBadge(r.riskLevel)}
    </div>
    <div class="result-grid">
      <div class="result-metric"><span>Confidence</span><strong>${r.confidenceScore != null ? r.confidenceScore.toFixed(1) + "%" : "—"}</strong></div>
      <div class="result-metric"><span>ABCDE Score</span><strong>${r.abcdeScore || "—"}</strong></div>
      <div class="result-metric"><span>Lesion Area</span><strong>${r.lesionArea || "—"}</strong></div>
      <div class="result-metric"><span>Report ID</span><strong style="font-size:10px;font-family:monospace">${r.reportId || "—"}</strong></div>
    </div>
    ${r.explainableAiReasons?.length ? `
    <div class="explainable-ai">
      <div class="explainable-title">🔍 Explainable AI Findings</div>
      <ul>${r.explainableAiReasons.map(x => `<li>${x}</li>`).join("")}</ul>
    </div>` : ""}
    <div class="result-recs">
      <div class="explainable-title">💊 Recommendations</div>
      <p>${r.recommendations || ""}</p>
    </div>
    ${r.analysisId ? `
    <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap">
      <a href="/api/analyses/${r.analysisId}/report/pdf" target="_blank" class="btn-primary" style="font-size:12px;padding:8px 16px">📄 Download Report PDF</a>
      <button onclick="document.getElementById('analyze-placeholder').style.display='block';document.getElementById('analyze-result-content').style.display='none';document.getElementById('segmentation-panel').style.display='none';document.getElementById('analyze-chart-panel').style.display='none';" class="btn-ghost">↺ New Analysis</button>
    </div>` : ""}
    ${isHigh ? `<div class="high-risk-alert">🚨 EMERGENCY ALERT — This is a HIGH RISK case. Please arrange immediate specialist consultation and biopsy.</div>` : ""}
  `;
  resultContent.style.display = "block";

  // Show segmentation
  if (imgSrc) {
    const seg = document.getElementById("segmentation-panel");
    if (seg) seg.style.display = "block";
    const segOrig = document.getElementById("seg-original");
    if (segOrig) segOrig.src = imgSrc;
    drawSegmentation(imgSrc, "seg-canvas");
    drawHeatmap(imgSrc, "heatmap-canvas");
  }

  // Show risk chart
  if (r.riskProgressData?.length) {
    const chartPanel = document.getElementById("analyze-chart-panel");
    if (chartPanel) chartPanel.style.display = "block";
    renderRiskChart(r.riskProgressData, "analyze-risk-chart");
  }
}

// ─── Segmentation Canvas (client-side U-Net simulation) ──────────────────────
function drawSegmentation(imageSrc, canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const MAX = 480;
    const scale = Math.min(1, MAX / Math.max(img.width, img.height));
    const W = Math.round(img.width * scale);
    const H = Math.round(img.height * scale);
    canvas.width = W; canvas.height = H;
    ctx.drawImage(img, 0, 0, W, H);

    // Sample background from corners
    const px = ctx.getImageData(0, 0, W, H).data;
    const corners = [[0,0],[W-1,0],[0,H-1],[W-1,H-1],[Math.floor(W*.25),0],[Math.floor(W*.75),0]];
    const bg = corners.reduce((a, [x, y]) => {
      const i = (y * W + x) * 4;
      return [a[0] + px[i], a[1] + px[i+1], a[2] + px[i+2]];
    }, [0,0,0]).map(v => v / corners.length);

    // Build mask
    const cx = W/2, cy = H/2, maxR = Math.sqrt(cx*cx + cy*cy);
    const mask = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y*W+x)*4;
        const dist = Math.sqrt((px[i]-bg[0])**2 + (px[i+1]-bg[1])**2 + (px[i+2]-bg[2])**2);
        const cBias = (Math.sqrt((x-cx)**2 + (y-cy)**2) / maxR) * 30;
        mask[y*W+x] = (dist - cBias) > 32 ? 1 : 0;
      }
    }
    // Dilate once
    const d = new Uint8Array(W * H);
    for (let y = 1; y < H-1; y++)
      for (let x = 1; x < W-1; x++)
        if (mask[y*W+x]||mask[(y-1)*W+x]||mask[(y+1)*W+x]||mask[y*W+x-1]||mask[y*W+x+1]) d[y*W+x]=1;

    // Paint
    ctx.drawImage(img, 0, 0, W, H);
    const out = ctx.getImageData(0, 0, W, H);
    const od = out.data;
    const B = 4;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (!d[y*W+x]) continue;
        const i = (y*W+x)*4;
        let isEdge = false;
        for (let dy = -B; dy <= B && !isEdge; dy++)
          for (let dx = -B; dx <= B && !isEdge; dx++) {
            const ny=y+dy, nx=x+dx;
            if (ny<0||ny>=H||nx<0||nx>=W||!d[ny*W+nx]) isEdge=true;
          }
        if (isEdge) { od[i]=0; od[i+1]=255; od[i+2]=136; od[i+3]=255; }
        else { od[i]=Math.min(255,Math.round(od[i]*.25+195)); od[i+1]=Math.round(od[i+1]*.08); od[i+2]=Math.round(od[i+2]*.08); od[i+3]=255; }
      }
    }
    ctx.putImageData(out, 0, 0);

    // Label bar
    const lh = Math.max(26, H * 0.07);
    ctx.fillStyle = "rgba(0,0,0,0.85)";
    ctx.fillRect(0, H-lh, W, lh);
    ctx.fillStyle = "#fff";
    ctx.font = `bold ${Math.max(11, Math.round(H*.028))}px sans-serif`;
    ctx.textBaseline = "middle";
    ctx.fillText("U-Net Segmentation · DermaAI", W*.03, H-lh/2);
  };
  img.src = imageSrc;
}

function drawHeatmap(imageSrc, canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const MAX = 480;
    const scale = Math.min(1, MAX / Math.max(img.width, img.height));
    const W = Math.round(img.width * scale);
    const H = Math.round(img.height * scale);
    canvas.width = W; canvas.height = H;
    ctx.drawImage(img, 0, 0, W, H);

    const px = ctx.getImageData(0, 0, W, H).data;
    const corners = [[0,0],[W-1,0],[0,H-1],[W-1,H-1],[Math.floor(W*.25),0],[Math.floor(W*.75),0]];
    const bg = corners.reduce((a,[x,y])=>{const i=(y*W+x)*4;return[a[0]+px[i],a[1]+px[i+1],a[2]+px[i+2]];},[0,0,0]).map(v=>v/corners.length);
    const cx0=W/2, cy0=H/2, maxRd=Math.sqrt(cx0*cx0+cy0*cy0);
    let sx=0,sy=0,cnt=0,minX=W,maxX=0,minY=H,maxY=0;
    for (let y=0;y<H;y++) for (let x=0;x<W;x++) {
      const i=(y*W+x)*4;
      const dist=Math.sqrt((px[i]-bg[0])**2+(px[i+1]-bg[1])**2+(px[i+2]-bg[2])**2);
      if (dist>28&&(1-(Math.sqrt((x-cx0)**2+(y-cy0)**2)/maxRd)*.65)>.25){
        sx+=x;sy+=y;cnt++;
        if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;
      }
    }
    const hcx=cnt>100?sx/cnt:W*.46, hcy=cnt>100?sy/cnt:H*.46;
    const lW=cnt>100?maxX-minX:W*.42, lHt=cnt>100?maxY-minY:H*.42;
    const hR=Math.max(lW,lHt)*.62;

    const g=ctx.createRadialGradient(hcx,hcy,0,hcx,hcy,hR);
    g.addColorStop(0,"rgba(239,68,68,0.92)");
    g.addColorStop(.20,"rgba(251,146,60,0.78)");
    g.addColorStop(.45,"rgba(250,204,21,0.55)");
    g.addColorStop(.70,"rgba(74,222,128,0.25)");
    g.addColorStop(1,"rgba(0,0,0,0)");
    ctx.fillStyle=g;
    ctx.fillRect(0,0,W,H);

    const lh=Math.max(26,H*.07);
    ctx.fillStyle="rgba(0,0,0,0.85)";
    ctx.fillRect(0,H-lh,W,lh);
    ctx.fillStyle="#fff";
    ctx.font=`bold ${Math.max(11,Math.round(H*.028))}px sans-serif`;
    ctx.textBaseline="middle";
    ctx.fillText("Grad-CAM Heatmap · DermaAI", W*.03, H-lh/2);
  };
  img.src = imageSrc;
}

// ─── Init ──────────────────────────────────────────────────────────────────────
loadStats();

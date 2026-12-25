const $ = id => document.getElementById(id);
let currentRecord = null;
let library = [];

function normalize(value) {
  return (value || "").toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ").trim();
}

function similarity(a, b) {
  const A = new Set(normalize(a).split(" ").filter(Boolean));
  const B = new Set(normalize(b).split(" ").filter(Boolean));
  if (!A.size || !B.size) return 0;
  let intersection = 0;
  for (const token of A) if (B.has(token)) intersection++;
  return (2 * intersection) / (A.size + B.size);
}

function findBestMatch(record) {
  const candidates = library.map(item => {
    const sameKey = item.course && item.session && item.level && item.challenge &&
      record.course && record.session && record.level && record.challenge &&
      normalize([item.course, item.session, item.level, item.challenge].join(" ")) ===
      normalize([record.course, record.session, record.level, record.challenge].join(" "));
    const score = sameKey ? 1 : similarity(item.problem || item.pageText, record.problem || record.pageText);
    return { item, score, sameKey };
  }).sort((a, b) => b.score - a.score);
  return candidates[0] || null;
}

function renderMatch() {
  const best = findBestMatch(currentRecord);
  if (!best || best.score < 0.35) {
    $("matchResult").textContent = "No likely match in your local library yet.";
    return;
  }
  const pct = Math.round(best.score * 100);
  const code = best.item.referenceCode || "(No reference code was captured.)";
  $("matchResult").innerHTML = `
    <div class="matchTitle">Possible reference match — ${pct}% text similarity</div>
    <div class="small">${best.sameKey ? "Metadata key matched." : "Text similarity only; verify manually."}</div>
    <p>${escapeHtml(best.item.course || "")} / ${escapeHtml(best.item.session || "")}
    / ${escapeHtml(best.item.level || "")} / ${escapeHtml(best.item.challenge || "")}</p>
    <pre>${escapeHtml((best.item.problem || best.item.pageText || "").slice(0, 900))}</pre>
    <div class="small">Reference code (review before using):</div>
    <pre class="solution" id="solutionCode">${escapeHtml(code)}</pre>
    <button id="copyCode">Copy reference code</button>
  `;
  $("copyCode")?.addEventListener("click", async () => {
    await navigator.clipboard.writeText(code);
    $("status").textContent = "Reference code copied. Review it before using.";
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

async function loadLibrary() {
  const result = await chrome.storage.local.get({ library: [] });
  library = Array.isArray(result.library) ? result.library : [];
}

$("capture").addEventListener("click", async () => {
  $("status").textContent = "Reading the current tab...";
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    $("status").textContent = "Could not find the active tab.";
    return;
  }
  try {
    // Inject only after the user clicks Capture; activeTab limits access to this tab.
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
    const response = await chrome.tabs.sendMessage(tab.id, { type: "ELAB_EXTRACT" });
    if (!response?.ok) throw new Error(response?.error || "Extraction failed");
    currentRecord = response.record;
    $("preview").textContent = JSON.stringify({
      course: currentRecord.course,
      session: currentRecord.session,
      level: currentRecord.level,
      challenge: currentRecord.challenge,
      problem: (currentRecord.problem || currentRecord.pageText).slice(0, 1000),
      referenceCodeFound: Boolean(currentRecord.referenceCode)
    }, null, 2);
    $("save").disabled = false;
    $("exportCurrent").disabled = false;
    $("status").textContent = "Captured. Check the preview before saving.";
    renderMatch();
  } catch (error) {
    $("status").textContent = "Could not read this page. Refresh it and try again. " + error.message;
  }
});

$("save").addEventListener("click", async () => {
  if (!currentRecord) return;
  await loadLibrary();
  const key = normalize([
    currentRecord.course, currentRecord.session, currentRecord.level,
    currentRecord.challenge, currentRecord.problem
  ].join(" "));
  const index = library.findIndex(item => normalize([
    item.course, item.session, item.level, item.challenge, item.problem
  ].join(" ")) === key);
  if (index >= 0) library[index] = currentRecord;
  else library.push(currentRecord);
  await chrome.storage.local.set({ library });
  $("status").textContent = `Saved locally. Library contains ${library.length} record(s).`;
  renderMatch();
});

function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

$("exportCurrent").addEventListener("click", () => {
  if (currentRecord) downloadJson("elab-challenge.json", currentRecord);
});

$("exportLibrary").addEventListener("click", async () => {
  await loadLibrary();
  downloadJson("elab-reference-library.json", {
    schemaVersion: 1, exportedAt: new Date().toISOString(), records: library
  });
});

$("importFile").addEventListener("change", async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const incoming = Array.isArray(data) ? data : data.records;
    if (!Array.isArray(incoming)) throw new Error("Expected an array or { records: [...] }");
    await loadLibrary();
    library = [...library, ...incoming.filter(x => x && typeof x === "object")];
    await chrome.storage.local.set({ library });
    $("status").textContent = `Imported ${incoming.length} record(s). Total: ${library.length}.`;
    if (currentRecord) renderMatch();
  } catch (error) {
    $("status").textContent = "Import failed: " + error.message;
  }
  event.target.value = "";
});

loadLibrary();
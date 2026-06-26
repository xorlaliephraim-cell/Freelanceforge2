import { useState, useRef, useEffect } from "react";
import { track } from "@vercel/analytics";
// pdf-lib is loaded on demand (see generateInvoicePDF below), not bundled
// into the initial page load — it's a sizable library and most visits won't
// touch the invoice-PDF feature.

const API_URL = "/api/generate";

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=Inter:wght@400;500;600&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --navy:   #0F1623;
    --navy2:  #1A2333;
    --navy3:  #232F42;
    --amber:  #F5A623;
    --amber2: #FFB940;
    --white:  #F7F4EE;
    --muted:  #8892A4;
    --border: rgba(255,255,255,0.08);
    --radius: 14px;
    --green:  #22C55E;
    --red:    #EF4444;
  }

  html, body { background: var(--navy); color: var(--white); font-family: 'Inter', sans-serif; }
  .app { min-height: 100vh; display: flex; flex-direction: column; }

  /* ── Top nav ── */
  .topnav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 28px;
    border-bottom: 1px solid var(--border);
    background: var(--navy2);
    position: sticky;
    top: 0;
    z-index: 100;
  }
  .logo {
    font-family: 'Syne', sans-serif;
    font-size: 20px;
    font-weight: 800;
    letter-spacing: -0.02em;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .logo-dot { color: var(--amber); }
  .nav-right { display: flex; align-items: center; gap: 16px; }
  .usage-badge {
    font-size: 12px;
    font-weight: 600;
    color: var(--muted);
    background: var(--navy3);
    border: 1px solid var(--border);
    padding: 5px 12px;
    border-radius: 100px;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .usage-dot { width: 6px; height: 6px; background: var(--green); border-radius: 50%; }
  .history-nav-btn {
    font-family: 'Inter', sans-serif;
    font-size: 13px;
    font-weight: 600;
    color: var(--muted);
    background: transparent;
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 6px 14px;
    cursor: pointer;
    transition: all 0.18s;
  }
  .history-nav-btn:hover, .history-nav-btn.active { color: var(--amber); border-color: rgba(245,166,35,0.4); }

  /* ── Hero ── */
  .hero {
    padding: 52px 24px 44px;
    text-align: center;
    background: linear-gradient(160deg, #1a2333 0%, #0f1623 60%);
    border-bottom: 1px solid var(--border);
  }
  .hero-badge {
    display: inline-block;
    background: rgba(245,166,35,0.15);
    border: 1px solid rgba(245,166,35,0.4);
    color: var(--amber);
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    padding: 5px 14px;
    border-radius: 100px;
    margin-bottom: 22px;
  }
  .hero h1 {
    font-family: 'Syne', sans-serif;
    font-size: clamp(34px, 7vw, 64px);
    font-weight: 800;
    line-height: 1.05;
    letter-spacing: -0.02em;
    margin-bottom: 14px;
  }
  .hero h1 span { color: var(--amber); }
  .hero p {
    color: var(--muted);
    font-size: 16px;
    max-width: 500px;
    margin: 0 auto 32px;
    line-height: 1.65;
  }
  .hero-stats { display: flex; justify-content: center; gap: 36px; flex-wrap: wrap; }
  .stat { text-align: center; }
  .stat-num { font-family: 'Syne', sans-serif; font-size: 26px; font-weight: 700; color: var(--amber); }
  .stat-label { font-size: 12px; color: var(--muted); margin-top: 2px; }

  /* ── How it works ── */
  .how-it-works {
    max-width: 920px;
    margin: 0 auto;
    padding: 32px 20px 0;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 20px;
  }
  .hiw-step { text-align: center; padding: 0 8px; }
  .hiw-num {
    width: 28px; height: 28px;
    border-radius: 50%;
    background: rgba(245,166,35,0.15);
    border: 1px solid rgba(245,166,35,0.4);
    color: var(--amber);
    font-family: 'Syne', sans-serif;
    font-weight: 700;
    font-size: 13px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 10px;
  }
  .hiw-title { font-family: 'Syne', sans-serif; font-size: 14px; font-weight: 700; margin-bottom: 5px; }
  .hiw-text { font-size: 13px; color: var(--muted); line-height: 1.5; }

  /* ── Main ── */
  .main { flex: 1; max-width: 920px; width: 100%; margin: 0 auto; padding: 36px 20px 60px; }

  /* ── Mode tabs ── */
  .mode-tabs {
    display: flex;
    background: var(--navy2);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 5px;
    margin-bottom: 28px;
    gap: 4px;
  }
  .tab-btn {
    flex: 1;
    padding: 11px 10px;
    border: none;
    border-radius: 10px;
    cursor: pointer;
    font-family: 'Inter', sans-serif;
    font-size: 14px;
    font-weight: 600;
    transition: all 0.2s ease;
    background: transparent;
    color: var(--muted);
    white-space: nowrap;
  }
  .tab-btn.active { background: var(--amber); color: var(--navy); }
  .tab-icon { margin-right: 6px; }

  /* ── Card ── */
  .card {
    background: var(--navy2);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 28px;
    margin-bottom: 20px;
  }
  .card-title {
    font-family: 'Syne', sans-serif;
    font-size: 17px;
    font-weight: 700;
    margin-bottom: 18px;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .card-title-icon {
    width: 30px; height: 30px;
    background: rgba(245,166,35,0.15);
    border-radius: 8px;
    display: flex; align-items: center; justify-content: center;
    font-size: 14px;
  }

  /* ── Fields ── */
  .field-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .field-grid.single { grid-template-columns: 1fr; }
  .field-grid.triple { grid-template-columns: 1fr 1fr 1fr; }
  .field { display: flex; flex-direction: column; gap: 6px; }
  .field label { font-size: 12px; font-weight: 600; color: var(--muted); letter-spacing: 0.05em; text-transform: uppercase; }
  .field input, .field textarea, .field select {
    background: var(--navy3);
    border: 1px solid var(--border);
    border-radius: 9px;
    color: var(--white);
    font-family: 'Inter', sans-serif;
    font-size: 14px;
    padding: 10px 13px;
    outline: none;
    transition: border-color 0.18s;
    resize: vertical;
    -webkit-appearance: none;
    appearance: none;
  }
  .field select {
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%238892A4' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 12px center;
    padding-right: 32px;
    cursor: pointer;
  }
  .field select option { background: var(--navy2); }
  .field input:focus, .field textarea:focus, .field select:focus { border-color: var(--amber); }
  .field input::placeholder, .field textarea::placeholder { color: var(--muted); opacity: 0.55; }

  /* ── Invoice line items ── */
  .line-items { display: flex; flex-direction: column; gap: 8px; margin-bottom: 12px; }
  .line-item { display: grid; grid-template-columns: 1fr 72px 88px 32px; gap: 8px; align-items: center; }
  .line-item input {
    background: var(--navy3);
    border: 1px solid var(--border);
    border-radius: 9px;
    color: var(--white);
    font-family: 'Inter', sans-serif;
    font-size: 13px;
    padding: 8px 11px;
    outline: none;
    transition: border-color 0.18s;
    width: 100%;
  }
  .line-item input:focus { border-color: var(--amber); }
  .remove-btn {
    width: 30px; height: 30px;
    border: 1px solid var(--border);
    border-radius: 7px;
    background: transparent;
    color: var(--muted);
    cursor: pointer;
    font-size: 16px;
    display: flex; align-items: center; justify-content: center;
    transition: all 0.15s;
  }
  .remove-btn:hover { border-color: var(--red); color: var(--red); }
  .add-line-btn {
    background: transparent;
    border: 1px dashed var(--border);
    border-radius: 9px;
    color: var(--muted);
    font-family: 'Inter', sans-serif;
    font-size: 13px;
    font-weight: 500;
    padding: 9px;
    cursor: pointer;
    transition: all 0.18s;
    width: 100%;
  }
  .add-line-btn:hover { border-color: var(--amber); color: var(--amber); }
  .invoice-total {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 12px;
    padding-top: 12px;
    border-top: 1px solid var(--border);
    font-size: 14px;
    font-weight: 600;
  }
  .total-amount { font-family: 'Syne', sans-serif; font-size: 20px; font-weight: 700; color: var(--amber); }

  /* ── Generate button ── */
  .gen-btn {
    width: 100%;
    padding: 15px 24px;
    background: var(--amber);
    color: var(--navy);
    border: none;
    border-radius: var(--radius);
    font-family: 'Syne', sans-serif;
    font-size: 16px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.2s;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
  }
  .gen-btn:hover { background: var(--amber2); transform: translateY(-1px); box-shadow: 0 4px 20px rgba(245,166,35,0.3); }
  .gen-btn:active { transform: none; }
  .gen-btn:disabled { opacity: 0.55; cursor: not-allowed; transform: none; box-shadow: none; }
  .spinner { width: 17px; height: 17px; border: 2px solid rgba(15,22,35,0.25); border-top-color: var(--navy); border-radius: 50%; animation: spin 0.7s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }

  /* ── Output ── */
  .output-wrap { margin-top: 24px; animation: fadeUp 0.3s ease; }
  @keyframes fadeUp { from { opacity:0; transform: translateY(10px); } to { opacity:1; transform:none; } }
  .output-card { background: var(--navy2); border: 1px solid rgba(245,166,35,0.28); border-radius: var(--radius); overflow: hidden; }
  .output-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 22px;
    border-bottom: 1px solid var(--border);
    background: var(--navy3);
  }
  .output-title { font-family: 'Syne', sans-serif; font-size: 14px; font-weight: 700; display: flex; align-items: center; gap: 8px; }
  .output-dot { width: 7px; height: 7px; background: var(--amber); border-radius: 50%; animation: pulse 2s ease-in-out infinite; }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.35} }
  .output-actions { display: flex; gap: 8px; }
  .out-btn {
    background: rgba(255,255,255,0.06);
    border: 1px solid var(--border);
    color: var(--muted);
    font-family: 'Inter', sans-serif;
    font-size: 12px;
    font-weight: 600;
    padding: 6px 13px;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.18s;
  }
  .out-btn:hover { color: var(--white); border-color: rgba(255,255,255,0.2); }
  .out-btn.amber { color: var(--amber); border-color: rgba(245,166,35,0.3); background: rgba(245,166,35,0.08); }
  .out-btn.amber:hover { background: rgba(245,166,35,0.18); }
  .output-body {
    padding: 24px;
    font-size: 14px;
    line-height: 1.78;
    color: var(--white);
    white-space: pre-wrap;
    font-family: 'Inter', sans-serif;
    max-height: 500px;
    overflow-y: auto;
  }
  .output-body::-webkit-scrollbar { width: 4px; }
  .output-body::-webkit-scrollbar-track { background: transparent; }
  .output-body::-webkit-scrollbar-thumb { background: var(--navy3); border-radius: 10px; }
  .cursor { display: inline-block; width: 2px; height: 1em; background: var(--amber); animation: blink 1s step-end infinite; vertical-align: text-bottom; margin-left: 2px; }
  @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }

  /* ── Error card ── */
  .error-card {
    background: var(--navy2);
    border: 1px solid rgba(239,68,68,0.3);
    border-radius: var(--radius);
    padding: 32px 28px;
    text-align: center;
    animation: fadeUp 0.3s ease;
  }
  .error-icon { font-size: 28px; margin-bottom: 10px; }
  .error-title { font-family: 'Syne', sans-serif; font-size: 17px; font-weight: 700; margin-bottom: 8px; }
  .error-body { font-size: 14px; color: var(--muted); line-height: 1.6; max-width: 420px; margin: 0 auto 18px; }
  .error-retry-btn {
    background: rgba(239,68,68,0.12);
    border: 1px solid rgba(239,68,68,0.35);
    color: #f87171;
    font-family: 'Inter', sans-serif;
    font-size: 14px;
    font-weight: 600;
    padding: 9px 22px;
    border-radius: 9px;
    cursor: pointer;
    transition: all 0.18s;
  }
  .error-retry-btn:hover { background: rgba(239,68,68,0.2); }

  /* ── History view ── */
  .history-view { padding: 36px 20px 60px; max-width: 920px; margin: 0 auto; }
  .history-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; }
  .history-header h2 { font-family: 'Syne', sans-serif; font-size: 22px; font-weight: 700; }
  .clear-btn {
    background: transparent;
    border: 1px solid rgba(239,68,68,0.3);
    color: rgba(239,68,68,0.8);
    font-family: 'Inter', sans-serif;
    font-size: 13px;
    font-weight: 600;
    padding: 7px 14px;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.18s;
  }
  .clear-btn:hover { background: rgba(239,68,68,0.1); }
  .history-empty { text-align: center; padding: 60px 20px; color: var(--muted); font-size: 15px; }
  .history-empty .big { font-size: 40px; margin-bottom: 12px; }
  .history-list { display: flex; flex-direction: column; gap: 14px; }
  .history-item {
    background: var(--navy2);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
    transition: border-color 0.18s;
  }
  .history-item:hover { border-color: rgba(245,166,35,0.25); }
  .history-item-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 20px;
    cursor: pointer;
    user-select: none;
  }
  .history-item-meta { display: flex; align-items: center; gap: 12px; }
  .history-type-badge {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    padding: 3px 10px;
    border-radius: 100px;
  }
  .badge-proposal { background: rgba(245,166,35,0.15); color: var(--amber); }
  .badge-invoice { background: rgba(34,197,94,0.12); color: var(--green); }
  .badge-email { background: rgba(139,92,246,0.15); color: #a78bfa; }
  .history-title { font-size: 14px; font-weight: 600; color: var(--white); }
  .history-date { font-size: 12px; color: var(--muted); }
  .history-chevron { color: var(--muted); font-size: 12px; transition: transform 0.2s; }
  .history-chevron.open { transform: rotate(180deg); }
  .history-body { border-top: 1px solid var(--border); padding: 20px; }
  .history-text {
    font-size: 13px;
    line-height: 1.7;
    color: var(--muted);
    white-space: pre-wrap;
    font-family: 'Inter', sans-serif;
    max-height: 280px;
    overflow-y: auto;
  }
  .history-body-actions { display: flex; gap: 8px; margin-top: 14px; }

  /* ── Tips ── */
  .tips {
    background: rgba(245,166,35,0.05);
    border: 1px solid rgba(245,166,35,0.13);
    border-radius: var(--radius);
    padding: 18px 22px;
    margin-top: 24px;
  }
  .tips-title { font-family: 'Syne', sans-serif; font-size: 13px; font-weight: 700; color: var(--amber); margin-bottom: 10px; letter-spacing: 0.06em; text-transform: uppercase; }
  .tips ul { padding-left: 16px; }
  .tips li { font-size: 13px; color: var(--muted); margin-bottom: 5px; line-height: 1.55; }
  .tips li strong { color: var(--white); }

  /* ── Footer ── */
  .footer { text-align: center; padding: 24px; border-top: 1px solid var(--border); color: var(--muted); font-size: 12px; }
  .footer-share-btn {
    background: none;
    border: none;
    color: var(--amber);
    font-family: 'Inter', sans-serif;
    font-size: 12px;
    cursor: pointer;
    padding: 0;
    text-decoration: none;
  }
  .footer-share-btn:hover { text-decoration: underline; }

  /* ── Char counter ── */
  .char-hint { font-size: 11px; color: var(--muted); text-align: right; margin-top: 3px; }

  /* ── Section divider ── */
  .divider { height: 1px; background: var(--border); margin: 4px 0 20px; }

  @media (max-width: 640px) {
    .field-grid, .field-grid.triple { grid-template-columns: 1fr; }
    .line-item { grid-template-columns: 1fr 60px 76px 28px; }
    .hero-stats { gap: 20px; }
    .card { padding: 18px; }
    .topnav { padding: 12px 16px; }
    .tab-btn { font-size: 12px; padding: 10px 6px; }
    .how-it-works { grid-template-columns: 1fr; gap: 24px; }
  }
`;

// Streaming helper. Sends only a provider-agnostic messages array — which
// model answers it, and how, is entirely the proxy's concern. Accepts an
// optional AbortSignal to cancel in-flight requests (e.g. on tab switch or
// unmount) and avoid writing stale results into the wrong form.
async function streamCompletion(prompt, onChunk, onDone, onError, signal) {
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify({
        messages: [{ role: "user", content: prompt }],
      }),
    });
    if (!res.ok) {
      let serverMessage = "";
      try {
        const errBody = await res.json();
        serverMessage = errBody?.error || "";
      } catch {
        // Response wasn't JSON (e.g. a Vercel platform error page) — fall back to status only
      }
      const err = new Error(serverMessage || `Request failed with status ${res.status}`);
      err.status = res.status;
      throw err;
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let full = "";
    let stopReason = null;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value);
      for (const line of chunk.split("\n")) {
        if (!line.startsWith("data: ")) continue;
        const d = line.slice(6).trim();
        if (d === "[DONE]") break;
        try {
          const parsed = JSON.parse(d);
          const delta = parsed?.delta?.text || "";
          if (delta) { full += delta; onChunk(full); }
          if (parsed?.stop_reason) stopReason = parsed.stop_reason;
        } catch {
          // Malformed SSE line — skip it rather than aborting the whole stream
        }
      }
    }
    onDone(full, stopReason);
  } catch (e) {
    if (e.name === "AbortError") return; // cancelled intentionally, not a real error
    onError(e.message, e.status);
  }
}

// Builds a real invoice PDF directly from structured form data (not from the
// AI-generated text) — parsing freeform AI output back into precise layout
// fields is brittle, so this works straight from the same numbers the
// invoice form already has on screen.
async function generateInvoicePDF({ freelancerName, freelancerEmail, clientName, clientEmail, invoiceNum, dueDate, currency, notes, items, total }) {
  const { PDFDocument, rgb, StandardFonts } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]); // A4
  const { width, height } = page.getSize();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const navy = rgb(0.06, 0.09, 0.14);
  const amber = rgb(0.96, 0.65, 0.14);
  const muted = rgb(0.53, 0.57, 0.64);
  const margin = 50;
  let y = height - 60;

  // Header
  page.drawText("INVOICE", { x: margin, y, size: 26, font: fontBold, color: navy });
  page.drawText(`#${invoiceNum || "INV-001"}`, { x: width - margin - 100, y, size: 13, font, color: muted });
  y -= 8;
  page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: 2, color: amber });
  y -= 35;

  // From / To
  page.drawText("FROM", { x: margin, y, size: 9, font: fontBold, color: muted });
  page.drawText("TO", { x: width / 2, y, size: 9, font: fontBold, color: muted });
  y -= 16;
  page.drawText(freelancerName || "Freelancer", { x: margin, y, size: 12, font: fontBold, color: navy });
  page.drawText(clientName || "Client", { x: width / 2, y, size: 12, font: fontBold, color: navy });
  y -= 16;
  if (freelancerEmail) page.drawText(freelancerEmail, { x: margin, y, size: 10, font, color: muted });
  if (clientEmail) page.drawText(clientEmail, { x: width / 2, y, size: 10, font, color: muted });
  y -= 35;

  // Due date
  page.drawText(`Due: ${dueDate || "Upon receipt"}`, { x: margin, y, size: 10, font, color: muted });
  y -= 30;

  // Table header
  const col = { desc: margin, qty: 330, rate: 400, amount: 480 };
  page.drawRectangle({ x: margin, y: y - 6, width: width - margin * 2, height: 22, color: rgb(0.95, 0.95, 0.95) });
  page.drawText("Description", { x: col.desc + 6, y, size: 9, font: fontBold, color: navy });
  page.drawText("Qty", { x: col.qty, y, size: 9, font: fontBold, color: navy });
  page.drawText("Rate", { x: col.rate, y, size: 9, font: fontBold, color: navy });
  page.drawText("Amount", { x: col.amount, y, size: 9, font: fontBold, color: navy });
  y -= 28;

  // Line items
  for (const item of items.filter(i => i.desc.trim())) {
    const qty = parseFloat(item.qty) || 0;
    const rate = parseFloat(item.rate) || 0;
    const amount = qty * rate;
    page.drawText(item.desc.slice(0, 45), { x: col.desc + 6, y, size: 10, font, color: navy });
    page.drawText(String(qty), { x: col.qty, y, size: 10, font, color: navy });
    page.drawText(rate.toFixed(2), { x: col.rate, y, size: 10, font, color: navy });
    page.drawText(amount.toFixed(2), { x: col.amount, y, size: 10, font, color: navy });
    y -= 22;
    if (y < 150) break; // simple overflow guard — a long invoice would need pagination, out of scope here
  }

  y -= 10;
  page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: 1, color: rgb(0.85, 0.85, 0.85) });
  y -= 30;

  // Total
  page.drawText("TOTAL", { x: col.rate, y, size: 12, font: fontBold, color: navy });
  page.drawText(`${currency} ${total.toFixed(2)}`, { x: col.amount, y, size: 14, font: fontBold, color: amber });
  y -= 45;

  if (notes && notes.trim()) {
    page.drawText("Notes", { x: margin, y, size: 9, font: fontBold, color: muted });
    y -= 16;
    // Wrap notes naively at ~90 chars/line — good enough for short payment-terms text
    const words = notes.trim().split(/\s+/);
    let line = "";
    for (const word of words) {
      if ((line + " " + word).trim().length > 90) {
        page.drawText(line.trim(), { x: margin, y, size: 10, font, color: navy });
        y -= 14;
        line = word;
      } else {
        line += " " + word;
      }
    }
    if (line.trim()) page.drawText(line.trim(), { x: margin, y, size: 10, font, color: navy });
  }

  page.drawText("Generated with FreelanceForge", { x: margin, y: 30, size: 8, font, color: muted });

  return await doc.save();
}

function downloadPDFBytes(bytes, filename) {
  const blob = new Blob([bytes], { type: "application/pdf" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

// Translates a raw error message/status from streamCompletion into something
// a non-technical user can actually act on. Falls back to a generic message
// for anything unrecognized rather than ever showing a raw stack trace or
// provider-specific error string in the UI.
function friendlyError(message, status) {
  const m = (message || "").toLowerCase();
  if (status === 429 || m.includes("too many requests")) {
    return { title: "You've hit the usage limit", body: "This app uses a free AI tier with a request limit. Wait about a minute and try again.", retry: true };
  }
  if (m.includes("gemini_api_key") || m.includes("missing")) {
    return { title: "Setup incomplete", body: "The AI key hasn't been configured yet for this deployment. If you're the site owner, check the README's setup steps.", retry: false };
  }
  if (status >= 500 || m.includes("gemini api error")) {
    return { title: "The AI service is temporarily unavailable", body: "This is usually short-lived. Wait a moment and try again.", retry: true };
  }
  if (m.includes("failed to fetch") || m.includes("network")) {
    return { title: "Connection problem", body: "Check your internet connection and try again.", retry: true };
  }
  return { title: "Something went wrong", body: "Please try again. If this keeps happening, try refreshing the page.", retry: true };
}

// If Gemini cut generation short (hit the output-length cap, tripped a
// safety filter, etc.) rather than finishing naturally, say so visibly
// instead of silently handing back text that trails off mid-sentence.
function appendTruncationNotice(text, stopReason) {
  if (!stopReason || stopReason === "STOP") return text;
  const reasons = {
    MAX_TOKENS: "[Cut off — this ran longer than expected. Try regenerating, or shorten the project description.]",
    SAFETY: "[Generation stopped by a safety filter. Try rephrasing the input.]",
    RECITATION: "[Generation stopped — the response was too close to existing text. Try rephrasing the input.]",
  };
  const notice = reasons[stopReason] || `[Generation stopped early (${stopReason}). Try regenerating.]`;
  return `${text}\n\n${notice}`;
}

// Proposal form
function ProposalForm({ onResult, onSave, onRegisterRetry }) {
  const [f, setF] = useState({ name: "", skills: "", experience: "", jobTitle: "", clientName: "", projectDesc: "", budget: "", tone: "professional" });
  const [loading, setLoading] = useState(false);
  const abortRef = useRef(null);
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const generate = async () => {
    if (!f.jobTitle.trim() || !f.projectDesc.trim()) return alert("Job title and project description are required.");
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    setLoading(true);
    onResult("", "start");
    const prompt = `You are an expert freelance proposal writer. Write a compelling, conversion-optimised winning proposal.

Freelancer:
- Name: ${f.name || "the freelancer"}
- Skills: ${f.skills || "not specified"}
- Experience: ${f.experience || "not specified"}

Job:
- Title: ${f.jobTitle}
- Client: ${f.clientName || "the client"}
- Description: ${f.projectDesc}
- Budget: ${f.budget || "not specified"}

Tone: ${f.tone}

Rules:
1. Open with a hook showing you understand their exact problem — NOT "I saw your posting"
2. If the freelancer's experience/skills suggest a relevant angle, reference it concretely; otherwise focus on approach and process rather than invented track record
3. Lay out a 3-step delivery plan
4. Pre-empt one likely concern
5. Close with clear CTA + availability
6. 260–340 words. No filler. Be confident and direct.
7. Do not invent specific clients, companies, metrics, or past results that weren't provided — vague confidence beats a fabricated case study a client could ask about.`;

    await streamCompletion(
      prompt,
      (text) => onResult(text, "chunk"),
      (final, stopReason) => {
        const finalText = appendTruncationNotice(final, stopReason);
        onResult(finalText, "done");
        onSave({ type: "proposal", title: f.jobTitle || "Proposal", text: finalText });
        setLoading(false);
      },
      (msg, status) => { onResult(friendlyError(msg, status), "error"); setLoading(false); },
      abortRef.current.signal
    );
  };

  useEffect(() => { onRegisterRetry(generate); });

  return (
    <>
      <div className="card">
        <div className="card-title"><div className="card-title-icon">👤</div>Your Profile</div>
        <div className="field-grid" style={{ marginBottom: 14 }}>
          <div className="field"><label>Your Name</label><input placeholder="Alex Johnson" value={f.name} onChange={e => set("name", e.target.value)} /></div>
          <div className="field"><label>Main Skills</label><input placeholder="React, Node.js, UI/UX" value={f.skills} onChange={e => set("skills", e.target.value)} /></div>
        </div>
        <div className="field-grid single">
          <div className="field"><label>Years of Experience</label><input placeholder="e.g. 3 years building SaaS products" value={f.experience} onChange={e => set("experience", e.target.value)} /></div>
        </div>
      </div>

      <div className="card">
        <div className="card-title"><div className="card-title-icon">📋</div>Job Details</div>
        <div className="field-grid" style={{ marginBottom: 14 }}>
          <div className="field"><label>Job Title *</label><input placeholder="e.g. Build a Shopify Store" value={f.jobTitle} onChange={e => set("jobTitle", e.target.value)} /></div>
          <div className="field"><label>Client / Company</label><input placeholder="e.g. GrowthStartup Inc." value={f.clientName} onChange={e => set("clientName", e.target.value)} /></div>
        </div>
        <div className="field-grid single" style={{ marginBottom: 14 }}>
          <div className="field">
            <label>Project Description *</label>
            <textarea rows={4} placeholder="Paste the job post or describe what the client needs in detail..." value={f.projectDesc} onChange={e => set("projectDesc", e.target.value)} />
            <div className="char-hint">{f.projectDesc.length} chars · more detail = better proposal</div>
          </div>
        </div>
        <div className="field-grid">
          <div className="field"><label>Budget / Rate</label><input placeholder="e.g. $500 fixed or $40/hr" value={f.budget} onChange={e => set("budget", e.target.value)} /></div>
          <div className="field">
            <label>Tone</label>
            <select value={f.tone} onChange={e => set("tone", e.target.value)}>
              <option value="professional">Professional & Confident</option>
              <option value="friendly">Friendly & Approachable</option>
              <option value="bold">Bold & Direct</option>
              <option value="consultative">Consultative & Strategic</option>
            </select>
          </div>
        </div>
      </div>

      <button className="gen-btn" onClick={generate} disabled={loading}>
        {loading ? <><div className="spinner" />Writing Proposal...</> : <>✦ Generate Winning Proposal</>}
      </button>
    </>
  );
}

// Invoice form
function InvoiceForm({ onResult, onSave, onInvoiceData, onRegisterRetry }) {
  const [f, setF] = useState({ freelancerName: "", freelancerEmail: "", clientName: "", clientEmail: "", invoiceNum: "INV-001", dueDate: "", currency: "USD", notes: "" });
  const [items, setItems] = useState([{ desc: "", qty: 1, rate: "" }]);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef(null);
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const updateItem = (i, k, v) => setItems(p => p.map((it, idx) => idx === i ? { ...it, [k]: v } : it));
  const addItem = () => setItems(p => [...p, { desc: "", qty: 1, rate: "" }]);
  const removeItem = (i) => setItems(p => p.filter((_, idx) => idx !== i));
  const total = items.reduce((s, it) => s + (parseFloat(it.qty) || 0) * (parseFloat(it.rate) || 0), 0);

  const generate = async () => {
    if (!f.clientName.trim() || items.every(i => !i.desc.trim())) return alert("Client name and at least one line item are required.");
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    setLoading(true);
    onInvoiceData(null);
    onResult("", "start");
    const lineText = items.filter(i => i.desc).map(i =>
      `- ${i.desc}: ${i.qty} × ${f.currency} ${parseFloat(i.rate || 0).toFixed(2)} = ${f.currency} ${((parseFloat(i.qty)||0)*(parseFloat(i.rate)||0)).toFixed(2)}`
    ).join("\n");

    const prompt = `Generate a clean, professional plain-text invoice — well-formatted with ASCII alignment so it looks great when pasted into email or a PDF.

FROM: ${f.freelancerName || "Freelancer"} ${f.freelancerEmail ? `<${f.freelancerEmail}>` : ""}
TO: ${f.clientName} ${f.clientEmail ? `<${f.clientEmail}>` : ""}
INVOICE #: ${f.invoiceNum}
DUE: ${f.dueDate || "Upon receipt"}
CURRENCY: ${f.currency}

LINE ITEMS:
${lineText}

TOTAL: ${f.currency} ${total.toFixed(2)}
${f.notes ? `\nNOTES: ${f.notes}` : ""}

Format with:
1. Header block (Invoice title, number, dates)
2. From / To block
3. Itemised table with right-aligned amounts
4. Total section
5. Payment instructions placeholder
6. Professional thank-you close`;

    await streamCompletion(
      prompt,
      (text) => onResult(text, "chunk"),
      (final, stopReason) => {
        const finalText = appendTruncationNotice(final, stopReason);
        onResult(finalText, "done");
        onSave({ type: "invoice", title: `Invoice for ${f.clientName}`, text: finalText });
        onInvoiceData({ ...f, items, total });
        setLoading(false);
      },
      (msg, status) => { onResult(friendlyError(msg, status), "error"); setLoading(false); },
      abortRef.current.signal
    );
  };

  useEffect(() => { onRegisterRetry(generate); });

  return (
    <>
      <div className="card">
        <div className="card-title"><div className="card-title-icon">👤</div>Your Info</div>
        <div className="field-grid">
          <div className="field"><label>Your Name / Business</label><input placeholder="Alex Johnson" value={f.freelancerName} onChange={e => set("freelancerName", e.target.value)} /></div>
          <div className="field"><label>Your Email</label><input type="email" placeholder="alex@example.com" value={f.freelancerEmail} onChange={e => set("freelancerEmail", e.target.value)} /></div>
        </div>
      </div>

      <div className="card">
        <div className="card-title"><div className="card-title-icon">🏢</div>Client & Invoice</div>
        <div className="field-grid" style={{ marginBottom: 14 }}>
          <div className="field"><label>Client Name *</label><input placeholder="Acme Corp" value={f.clientName} onChange={e => set("clientName", e.target.value)} /></div>
          <div className="field"><label>Client Email</label><input type="email" placeholder="client@company.com" value={f.clientEmail} onChange={e => set("clientEmail", e.target.value)} /></div>
        </div>
        <div className="field-grid triple">
          <div className="field"><label>Invoice #</label><input value={f.invoiceNum} onChange={e => set("invoiceNum", e.target.value)} /></div>
          <div className="field"><label>Due Date</label><input type="date" value={f.dueDate} onChange={e => set("dueDate", e.target.value)} style={{ colorScheme: "dark" }} /></div>
          <div className="field">
            <label>Currency</label>
            <select value={f.currency} onChange={e => set("currency", e.target.value)}>
              {["USD","GHS","EUR","GBP","CAD","AUD","NGN","KES","ZAR"].map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title"><div className="card-title-icon">📦</div>Line Items</div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 72px 88px 32px", gap:8, marginBottom:8, padding:"0 2px" }}>
          {["Description","Qty","Rate",""].map((h,i) => <div key={i} style={{ fontSize:11, fontWeight:600, color:"var(--muted)", textTransform:"uppercase", letterSpacing:"0.06em" }}>{h}</div>)}
        </div>
        <div className="line-items">
          {items.map((item, i) => (
            <div key={i} className="line-item">
              <input placeholder="e.g. Website design" value={item.desc} onChange={e => updateItem(i, "desc", e.target.value)} />
              <input type="number" min="1" value={item.qty} onChange={e => updateItem(i, "qty", e.target.value)} />
              <input type="number" min="0" placeholder="0.00" value={item.rate} onChange={e => updateItem(i, "rate", e.target.value)} />
              {items.length > 1 ? <button className="remove-btn" onClick={() => removeItem(i)}>×</button> : <div />}
            </div>
          ))}
        </div>
        <button className="add-line-btn" onClick={addItem}>+ Add Line Item</button>
        <div className="invoice-total">
          <span style={{ color:"var(--muted)", fontSize:13 }}>Total</span>
          <span className="total-amount">{f.currency} {total.toFixed(2)}</span>
        </div>
      </div>

      <div className="card">
        <div className="card-title" style={{ marginBottom: 12 }}><div className="card-title-icon">📝</div>Notes</div>
        <div className="field"><textarea rows={3} placeholder="Payment terms, bank details, thank-you message..." value={f.notes} onChange={e => set("notes", e.target.value)} /></div>
      </div>

      <button className="gen-btn" onClick={generate} disabled={loading}>
        {loading ? <><div className="spinner" />Building Invoice...</> : <>✦ Generate Professional Invoice</>}
      </button>
    </>
  );
}

// Cold email form
function ColdEmailForm({ onResult, onSave, onRegisterRetry }) {
  const [f, setF] = useState({ yourName: "", yourSkill: "", prospect: "", prospectRole: "", painPoint: "", offer: "", cta: "schedule a quick call" });
  const [loading, setLoading] = useState(false);
  const abortRef = useRef(null);
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const generate = async () => {
    if (!f.prospect.trim() || !f.yourSkill.trim()) return alert("Your skill and prospect name are required.");
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    setLoading(true);
    onResult("", "start");
    const prompt = `Write a cold outreach email for a freelancer trying to land a client. Make it human, specific, and non-salesy.

Freelancer:
- Name: ${f.yourName || "the freelancer"}
- Skill / Service: ${f.yourSkill}

Prospect:
- Name / Company: ${f.prospect}
- Role: ${f.prospectRole || "decision maker"}

Pain point to address: ${f.painPoint || "growing their business and saving time"}
Offer: ${f.offer || "a free audit or consultation"}
Desired CTA: ${f.cta}

Write an email that:
1. Subject line that gets opened (not generic)
2. Opens with something specific about THEM (not about you)
3. Identifies their pain in one sentence
4. Shows social proof without bragging
5. Makes a low-friction offer
6. CTA is ONE clear action
7. Entire email under 130 words (short = higher reply rate)

Format: Subject: [line] then blank line then body.`;

    await streamCompletion(
      prompt,
      (text) => onResult(text, "chunk"),
      (final, stopReason) => {
        const finalText = appendTruncationNotice(final, stopReason);
        onResult(finalText, "done");
        onSave({ type: "email", title: `Cold email to ${f.prospect}`, text: finalText });
        setLoading(false);
      },
      (msg, status) => { onResult(friendlyError(msg, status), "error"); setLoading(false); },
      abortRef.current.signal
    );
  };

  useEffect(() => { onRegisterRetry(generate); });

  return (
    <>
      <div className="card">
        <div className="card-title"><div className="card-title-icon">✉️</div>Your Details</div>
        <div className="field-grid">
          <div className="field"><label>Your Name</label><input placeholder="Alex Johnson" value={f.yourName} onChange={e => set("yourName", e.target.value)} /></div>
          <div className="field"><label>Your Skill / Service *</label><input placeholder="e.g. Shopify development, SEO, copywriting" value={f.yourSkill} onChange={e => set("yourSkill", e.target.value)} /></div>
        </div>
      </div>

      <div className="card">
        <div className="card-title"><div className="card-title-icon">🎯</div>Your Target</div>
        <div className="field-grid" style={{ marginBottom: 14 }}>
          <div className="field"><label>Prospect Name / Company *</label><input placeholder="e.g. Sarah at GrowthBrand" value={f.prospect} onChange={e => set("prospect", e.target.value)} /></div>
          <div className="field"><label>Their Role</label><input placeholder="e.g. Founder, Marketing Manager" value={f.prospectRole} onChange={e => set("prospectRole", e.target.value)} /></div>
        </div>
        <div className="field-grid single" style={{ marginBottom: 14 }}>
          <div className="field"><label>Their Pain Point</label><input placeholder="e.g. slow website hurting conversions, no social content" value={f.painPoint} onChange={e => set("painPoint", e.target.value)} /></div>
        </div>
        <div className="field-grid">
          <div className="field"><label>Your Offer</label><input placeholder="e.g. free 15-min site audit" value={f.offer} onChange={e => set("offer", e.target.value)} /></div>
          <div className="field">
            <label>Call to Action</label>
            <select value={f.cta} onChange={e => set("cta", e.target.value)}>
              <option value="schedule a quick call">Schedule a quick call</option>
              <option value="reply to this email">Reply to this email</option>
              <option value="check out a demo">Check out a demo</option>
              <option value="book a free audit">Book a free audit</option>
            </select>
          </div>
        </div>
      </div>

      <button className="gen-btn" onClick={generate} disabled={loading}>
        {loading ? <><div className="spinner" />Crafting Email...</> : <>✦ Generate Cold Email</>}
      </button>
    </>
  );
}

// History view
function HistoryView({ history, onClear }) {
  const [open, setOpen] = useState(null);
  const [copied, setCopied] = useState(null);

  const copy = (i, text) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(i);
      setTimeout(() => setCopied(null), 2000);
    });
  };

  const download = (item) => {
    const blob = new Blob([item.text], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${item.title.replace(/\s+/g, "_")}.txt`;
    a.click();
  };

  return (
    <div className="history-view">
      <div className="history-header">
        <h2>📂 Saved History</h2>
        {history.length > 0 && <button className="clear-btn" onClick={onClear}>Clear all</button>}
      </div>
      {history.length === 0 ? (
        <div className="history-empty">
          <div className="big">🗂️</div>
          <div>Nothing saved yet. Generate a proposal, invoice, or email and it'll appear here.</div>
        </div>
      ) : (
        <div className="history-list">
          {history.map((item, i) => (
            <div key={i} className="history-item">
              <div className="history-item-header" onClick={() => setOpen(open === i ? null : i)}>
                <div className="history-item-meta">
                  <span className={`history-type-badge badge-${item.type}`}>{item.type}</span>
                  <span className="history-title">{item.title}</span>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:14 }}>
                  <span className="history-date">{item.date}</span>
                  <span className={`history-chevron ${open === i ? "open" : ""}`}>▼</span>
                </div>
              </div>
              {open === i && (
                <div className="history-body">
                  <div className="history-text">{item.text}</div>
                  <div className="history-body-actions">
                    <button className="out-btn amber" onClick={() => copy(i, item.text)}>{copied === i ? "✓ Copied!" : "Copy"}</button>
                    <button className="out-btn" onClick={() => download(item)}>⬇ Download .txt</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Main app
export default function FreelanceForge() {
  const [mode, setMode] = useState("proposal");
  const [view, setView] = useState("generator"); // "generator" | "history"
  const [result, setResult] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState([]);
  const [totalGenerated, setTotalGenerated] = useState(0);
  const outputRef = useRef(null);
  const [invoiceData, setInvoiceData] = useState(null);
  const [pdfStatus, setPdfStatus] = useState("");
  const [error, setError] = useState(null);
  const retryFnRef = useRef(null);

  const handleResult = (text, phase) => {
    if (phase === "start") {
      setResult("");
      setError(null);
      setStreaming(true);
      return;
    }
    if (phase === "error") {
      setError(text); // text is a { title, body, retry } object in this phase
      setStreaming(false);
      track("generation_failed", { mode, reason: text.title });
      setTimeout(() => outputRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
      return;
    }
    setResult(text);
    if (phase === "done") {
      setStreaming(false);
      setTimeout(() => outputRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    }
  };

  const handleSave = (item) => {
    const dated = { ...item, date: new Date().toLocaleDateString("en-GB", { day:"numeric", month:"short", hour:"2-digit", minute:"2-digit" }) };
    setHistory(h => [dated, ...h].slice(0, 50));
    setTotalGenerated(n => n + 1);
    track("generation_succeeded", { type: item.type });
  };

  const copy = () => {
    navigator.clipboard.writeText(result).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const download = () => {
    const label = mode === "proposal" ? "proposal" : mode === "invoice" ? "invoice" : "cold-email";
    const blob = new Blob([result], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `freelanceforge-${label}.txt`;
    a.click();
  };

  const handleDownloadPDF = async () => {
    if (!invoiceData) return;
    setPdfStatus("Building PDF...");
    try {
      const bytes = await generateInvoicePDF(invoiceData);
      downloadPDFBytes(bytes, `invoice-${invoiceData.invoiceNum || "draft"}.pdf`);
      setPdfStatus("");
    } catch (e) {
      setPdfStatus("Couldn't build PDF — try the .txt version instead");
      setTimeout(() => setPdfStatus(""), 3500);
    }
  };

  const [shareStatus, setShareStatus] = useState("");

  const handleShare = async () => {
    const shareData = {
      title: "FreelanceForge",
      text: "I use FreelanceForge to write proposals, invoices, and cold emails in 30 seconds — thought you might find it useful too.",
      url: window.location.href,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // User cancelled the native share sheet — not an error, do nothing
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
      setShareStatus("Link copied!");
      setTimeout(() => setShareStatus(""), 2000);
    } catch {
      setShareStatus("Couldn't copy — copy the URL from your address bar");
      setTimeout(() => setShareStatus(""), 3000);
    }
  };

  const modeLabel = { proposal: "Your Proposal", invoice: "Your Invoice", email: "Your Cold Email" }[mode];

  return (
    <>
      <style>{styles}</style>
      <div className="app">

        {/* Top Nav */}
        <nav className="topnav">
          <div className="logo">Freelance<span className="logo-dot">Forge</span></div>
          <div className="nav-right">
            <div className="usage-badge">
              <div className="usage-dot" />
              {totalGenerated} generated this session
            </div>
            <button className={`history-nav-btn ${view === "history" ? "active" : ""}`} onClick={() => setView(v => v === "history" ? "generator" : "history")}>
              {view === "history" ? "← Back" : `📂 History (${history.length})`}
            </button>
          </div>
        </nav>

        {view === "history" ? (
          <HistoryView history={history} onClear={() => setHistory([])} />
        ) : (
          <>
            {/* Hero */}
            <div className="hero">
              <div className="hero-badge">✦ AI-Powered · Free</div>
              <h1>Win More.<br /><span>Get Paid Faster.</span></h1>
              <p>Proposals, invoices, and cold emails that land clients — generated in 30 seconds, not 2 hours.</p>
              <div className="hero-stats">
                <div className="stat"><div className="stat-num">30s</div><div className="stat-label">Generation time</div></div>
                <div className="stat"><div className="stat-num">3</div><div className="stat-label">Tools in one</div></div>
                <div className="stat"><div className="stat-num">9+</div><div className="stat-label">Currencies</div></div>
              </div>
            </div>

            {/* How it works */}
            <div className="how-it-works">
              <div className="hiw-step">
                <div className="hiw-num">1</div>
                <div className="hiw-title">Pick a tool</div>
                <div className="hiw-text">Proposal, invoice, or cold email — whichever you need right now.</div>
              </div>
              <div className="hiw-step">
                <div className="hiw-num">2</div>
                <div className="hiw-title">Fill in the details</div>
                <div className="hiw-text">Job description, client info, or who you're reaching out to.</div>
              </div>
              <div className="hiw-step">
                <div className="hiw-num">3</div>
                <div className="hiw-title">Copy, download, or export</div>
                <div className="hiw-text">Get it as text, a .txt file, or — for invoices — a real PDF.</div>
              </div>
            </div>

            {/* Generator */}
            <div className="main">
              <div className="mode-tabs">
                {[
                  { id: "proposal", icon: "📄", label: "Proposal Writer" },
                  { id: "invoice",  icon: "🧾", label: "Invoice Generator" },
                  { id: "email",    icon: "✉️", label: "Cold Email" },
                ].map(t => (
                  <button key={t.id} className={`tab-btn ${mode === t.id ? "active" : ""}`} onClick={() => { setMode(t.id); setResult(""); setStreaming(false); setInvoiceData(null); setError(null); track("tab_switched", { tab: t.id }); }}>
                    <span className="tab-icon">{t.icon}</span>{t.label}
                  </button>
                ))}
              </div>

              {mode === "proposal" && <ProposalForm onResult={handleResult} onSave={handleSave} onRegisterRetry={fn => { retryFnRef.current = fn; }} />}
              {mode === "invoice"  && <InvoiceForm  onResult={handleResult} onSave={handleSave} onInvoiceData={setInvoiceData} onRegisterRetry={fn => { retryFnRef.current = fn; }} />}
              {mode === "email"    && <ColdEmailForm onResult={handleResult} onSave={handleSave} onRegisterRetry={fn => { retryFnRef.current = fn; }} />}

              {/* Output */}
              {error && !streaming && (
                <div className="output-wrap" ref={outputRef}>
                  <div className="error-card">
                    <div className="error-icon">⚠</div>
                    <div className="error-title">{error.title}</div>
                    <div className="error-body">{error.body}</div>
                    {error.retry && (
                      <button className="error-retry-btn" onClick={() => { setError(null); retryFnRef.current?.(); }}>
                        Try Again
                      </button>
                    )}
                  </div>
                </div>
              )}

              {!error && (result || streaming) && (
                <div className="output-wrap" ref={outputRef}>
                  <div className="output-card">
                    <div className="output-header">
                      <div className="output-title">
                        <div className="output-dot" />
                        {modeLabel}
                      </div>
                      {result && (
                        <div className="output-actions">
                          {mode === "invoice" && invoiceData && (
                            <button className="out-btn amber" onClick={handleDownloadPDF}>
                              {pdfStatus || "⬇ PDF"}
                            </button>
                          )}
                          <button className="out-btn" onClick={download}>⬇ .txt</button>
                          <button className="out-btn amber" onClick={copy}>{copied ? "✓ Copied!" : "Copy"}</button>
                        </div>
                      )}
                    </div>
                    <div className="output-body">
                      {result}
                      {streaming && <span className="cursor" />}
                    </div>
                  </div>
                </div>
              )}

              {/* Tips */}
              <div className="tips">
                <div className="tips-title">🚀 7-Day $2,000 Playbook</div>
                <ul>
                  <li><strong>Day 1–2 · List on Gumroad at $12.</strong> Title: "AI Proposal + Invoice Writer for Freelancers". Add a before/after screenshot.</li>
                  <li><strong>Day 2–3 · Post a 60-sec Loom demo</strong> on Twitter/X, LinkedIn, r/freelance, r/Upwork. Show a real proposal being generated live.</li>
                  <li><strong>Day 3–4 · DM 30 freelancers.</strong> "I built a tool that writes Upwork proposals in 30s — want a free trial?" Link your Gumroad.</li>
                  <li><strong>Day 4–5 · Drop in Facebook groups.</strong> Ghana Freelancers, Upwork Community, Digital Nomads — share value first, tool second.</li>
                  <li><strong>Day 5–7 · Launch affiliate deal.</strong> 30% commission per referral. 10 affiliates × 5 sales each = 50 extra sales.</li>
                </ul>
              </div>
            </div>
          </>
        )}

        <div className="footer">
          FreelanceForge ·{" "}
          <button className="footer-share-btn" onClick={handleShare}>
            {shareStatus || "Share with a freelancer"}
          </button>
        </div>
      </div>
    </>
  );
}

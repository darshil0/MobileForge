import type { FrameworkConfigState, SimulatedTestCase, SimulatedTestRun } from './types';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildFailureSvgDataUri(tc: SimulatedTestCase, explicitWaitSec: number): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 320" width="180" height="320">
    <rect width="180" height="320" fill="#ffffff"/>
    <rect width="180" height="24" fill="#0f172a"/>
    <text x="12" y="16" fill="#f8fafc" font-size="9" font-family="monospace">9:41 - ${escapeHtml(tc.platform.toUpperCase())}</text>
    <rect x="14" y="38" width="152" height="28" rx="6" fill="#f1f5f9" stroke="#cbd5e1"/>
    <text x="24" y="56" fill="#334155" font-size="9" font-family="sans-serif">Cart - Studio Wireless Headset</text>
    <rect x="14" y="78" width="152" height="28" rx="6" fill="#ffffff" stroke="#94a3b8"/>
    <text x="24" y="96" fill="#0f172a" font-size="9" font-family="monospace">MOBILE15 (Applied)</text>
    <rect x="14" y="122" width="152" height="62" rx="6" fill="#fef2f2" stroke="#dc2626" stroke-dasharray="3 2"/>
    <text x="22" y="144" fill="#b91c1c" font-size="8.5" font-weight="bold" font-family="sans-serif">Missing: txt_order_confirmed</text>
    <text x="22" y="160" fill="#991b1b" font-size="7.5" font-family="monospace">Timeout after ${explicitWaitSec}s</text>
    <rect x="14" y="268" width="152" height="32" rx="6" fill="#2563eb"/>
    <text x="52" y="288" fill="#ffffff" font-size="9.5" font-weight="bold" font-family="sans-serif">Complete Order</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function buildExtentSparkHtml(run: SimulatedTestRun, config: FrameworkConfigState): string {
  const testCards = run.testCases
    .map((tc) => {
      const badgeClass =
        tc.status === 'FAIL'
          ? 'fail'
          : tc.status === 'RETRIED_PASS'
            ? 'warn'
            : tc.status === 'SKIP'
              ? 'skip'
              : 'pass';
      const statusLabel =
        tc.status === 'RETRIED_PASS' ? 'PASS (RETRIED)' : tc.status;

      const stepRows = tc.steps
        .map(
          (step) =>
            `<tr>
              <td class="mono muted">${escapeHtml(step.timestamp)}</td>
              <td class="lvl lvl-${escapeHtml(step.level.toLowerCase())}">${escapeHtml(step.level)}</td>
              <td class="mono">${escapeHtml(step.pageClass)}</td>
              <td>${escapeHtml(step.message)}</td>
            </tr>`,
        )
        .join('\n');

      const failureBlock = tc.errorMessage
        ? `<div class="failure-grid">
            <pre class="stack"><code>${escapeHtml(tc.stackTrace ?? tc.errorMessage)}</code></pre>
            ${
              tc.screenshotAttached
                ? `<figure class="shot">
                    <figcaption>Extent Base64 Failure Capture (${escapeHtml(tc.methodName)}_${escapeHtml(tc.deviceName.replace(/[^a-zA-Z0-9._-]/g, '_'))}.png)</figcaption>
                    <img src="${buildFailureSvgDataUri(tc, config.explicitWaitSec)}" alt="Failure screenshot on ${escapeHtml(tc.deviceName)}" />
                  </figure>`
                : `<div class="shot-disabled">Failure screenshot disabled (<code>screenshotOnFailure=false</code>)</div>`
            }
          </div>`
        : '';

      return `<section class="card">
        <header class="card-head">
          <div>
            <h2>${escapeHtml(tc.methodName)} [${escapeHtml(tc.deviceName)}]</h2>
            <p class="meta">${escapeHtml(tc.className)} · ${escapeHtml(tc.platform.toUpperCase())} · <span class="mono">${escapeHtml(tc.threadName)}</span></p>
          </div>
          <div class="status-wrap">
            <span class="mono">${tc.durationMs}ms</span>
            <span class="badge ${badgeClass}">${statusLabel}</span>
          </div>
        </header>
        <table class="steps">
          <tbody>${stepRows}</tbody>
        </table>
        ${failureBlock}
      </section>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(config.projectName)} Execution Report</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; }
    .topbar { background: #0f172a; color: #f8fafc; padding: 14px 24px; display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
    .topbar h1 { margin: 0; font-size: 16px; }
    .topbar .sys { font-size: 12px; color: #cbd5e1; }
    .wrap { max-width: 1120px; margin: 24px auto; padding: 0 20px; display: grid; gap: 16px; }
    .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; }
    .metric-label { font-size: 12px; color: #64748b; }
    .metric-val { font-size: 20px; font-weight: 700; margin-top: 4px; }
    .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; }
    .card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 12px; }
    .card-head h2 { margin: 0; font-size: 14px; font-family: ui-monospace, SFMono-Regular, monospace; }
    .meta { margin: 4px 0 0; font-size: 12px; color: #64748b; }
    .status-wrap { display: flex; align-items: center; gap: 10px; font-size: 12px; }
    .badge { padding: 3px 8px; border-radius: 6px; font-weight: 700; font-size: 11px; }
    .badge.pass { background: #ecfdf5; color: #047857; }
    .badge.warn { background: #fffbeb; color: #b45309; }
    .badge.fail { background: #fef2f2; color: #b91c1c; }
    .badge.skip { background: #f1f5f9; color: #475569; }
    .steps { width: 100%; border-collapse: collapse; font-size: 12px; background: #f8fafc; border-radius: 6px; overflow: hidden; }
    .steps td { padding: 6px 8px; border-top: 1px solid #e2e8f0; vertical-align: top; }
    .mono { font-family: ui-monospace, SFMono-Regular, monospace; }
    .muted { color: #64748b; white-space: nowrap; }
    .lvl { font-weight: 700; white-space: nowrap; }
    .lvl-pass { color: #047857; }
    .lvl-warn { color: #b45309; }
    .lvl-fail { color: #b91c1c; }
    .lvl-info { color: #1d4ed8; }
    .failure-grid { margin-top: 12px; padding-top: 12px; border-top: 1px solid #e2e8f0; display: grid; grid-template-columns: minmax(0, 1fr) 210px; gap: 14px; align-items: start; }
    .stack { margin: 0; padding: 12px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; font-size: 11px; color: #7f1d1d; white-space: pre-wrap; word-break: break-word; }
    .shot { margin: 0; padding: 10px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; }
    .shot figcaption { font-size: 11px; color: #334155; margin-bottom: 8px; word-break: break-all; }
    .shot img { width: 100%; height: auto; border: 1px solid #cbd5e1; border-radius: 4px; display: block; }
    .shot-disabled { padding: 12px; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px; font-size: 12px; color: #475569; }
    @media (max-width: 720px) { .failure-grid { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <header class="topbar">
    <h1>${escapeHtml(config.projectName)} · ExtentSpark Execution Report</h1>
    <div class="sys">Java ${escapeHtml(config.javaVersion)} · ${escapeHtml(config.automationMode)} · ${escapeHtml(config.parallelMode)} (${config.threadCount} threads) · screenshotOnFailure=${String(config.screenshotOnFailure)}</div>
  </header>
  <main class="wrap">
    <section class="summary">
      <div><div class="metric-label">Run ID</div><div class="metric-val mono">${escapeHtml(run.runId)}</div></div>
      <div><div class="metric-label">Total Tests</div><div class="metric-val">${run.testCases.length}</div></div>
      <div><div class="metric-label">Passed</div><div class="metric-val" style="color:#047857">${run.passed}</div></div>
      <div><div class="metric-label">Failed</div><div class="metric-val" style="color:#b91c1c">${run.failed}</div></div>
      <div><div class="metric-label">Retried</div><div class="metric-val" style="color:#b45309">${run.retried}</div></div>
    </section>
    ${testCards}
  </main>
</body>
</html>
`;
}

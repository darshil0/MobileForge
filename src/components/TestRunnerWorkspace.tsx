import { useState } from 'react';
import { Play, Sparkles, Camera, Download } from 'lucide-react';
import type { FrameworkConfigState, SimulatedTestCase, SimulatedTestRun } from '../framework/types';
import { simulateTestNgRun } from '../framework/simulator';
import { buildExtentSparkHtml } from '../framework/extentHtml';

interface TestRunnerWorkspaceProps {
  config: FrameworkConfigState;
}

interface FailureDiagnosis {
  rootCause: string;
  fixSteps: string[];
  patchedJavaSnippet: string;
}

export function TestRunnerWorkspace({ config }: TestRunnerWorkspaceProps) {
  const [runCount, setRunCount] = useState(1);
  const [latestRun, setLatestRun] = useState<SimulatedTestRun>(() => simulateTestNgRun(config, 1));
  const [selectedTestId, setSelectedTestId] = useState<string>(
    () => latestRun.testCases.find((tc) => tc.status === 'FAIL')?.id ?? latestRun.testCases[0]?.id ?? '',
  );
  const [subView, setSubView] = useState<'logs' | 'extent'>('logs');
  const [isRunning, setIsRunning] = useState(false);

  const [diagnosingId, setDiagnosingId] = useState<string | null>(null);
  const [diagnosesById, setDiagnosesById] = useState<Record<string, FailureDiagnosis>>({});
  const [diagnosisError, setDiagnosisError] = useState<string | null>(null);

  const handleRunSuite = () => {
    setIsRunning(true);
    setDiagnosisError(null);
    const nextIdx = runCount + 1;
    setTimeout(() => {
      const nextRun = simulateTestNgRun(config, nextIdx);
      setRunCount(nextIdx);
      setLatestRun(nextRun);
      setSelectedTestId(
        nextRun.testCases.find((tc) => tc.status === 'FAIL')?.id ?? nextRun.testCases[0]?.id ?? '',
      );
      setIsRunning(false);
    }, 280);
  };

  const selectedTest: SimulatedTestCase | undefined =
    latestRun.testCases.find((t) => t.id === selectedTestId) ?? latestRun.testCases[0];

  const handleDownloadExtentHtml = () => {
    const html = buildExtentSparkHtml(latestRun, config);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'ExtentReport.html';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const handleDiagnoseFailure = async (tc: SimulatedTestCase) => {
    if (!tc.errorMessage) return;
    setDiagnosingId(tc.id);
    setDiagnosisError(null);
    try {
      const response = await fetch('/api/ai/diagnose-failure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testName: `${tc.className}.${tc.methodName}`,
          errorMessage: tc.errorMessage,
          stackTrace: tc.stackTrace ?? '',
          automationMode: config.automationMode,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to diagnose TestNG failure.');
      }
      setDiagnosesById((prev) => ({ ...prev, [tc.id]: data }));
    } catch (err) {
      setDiagnosisError(err instanceof Error ? err.message : 'Unable to reach AI diagnostics endpoint.');
    } finally {
      setDiagnosingId(null);
    }
  };

  const statusText = (status: SimulatedTestCase['status']) => {
    switch (status) {
      case 'PASS':
        return { label: 'Passed', className: 'text-emerald-700' };
      case 'RETRIED_PASS':
        return { label: 'Passed (Retried)', className: 'text-amber-700' };
      case 'FAIL':
        return { label: 'Failed', className: 'text-red-700' };
      case 'SKIP':
        return { label: 'Skipped', className: 'text-slate-500' };
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Suite Execution Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-base font-semibold text-slate-900">
            TestNG Runner &amp; ExtentReports Preview
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
            <span className="font-mono text-slate-700">{latestRun.runId}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums text-emerald-700 font-medium">{latestRun.passed} passed</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums text-red-700 font-medium">{latestRun.failed} failed</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums text-amber-700 font-medium">{latestRun.retried} retried</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums font-mono">
              {(latestRun.totalDurationMs / 1000).toFixed(2)}s
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setSubView('logs')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subView === 'logs'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Execution Logs
            </button>
            <button
              type="button"
              onClick={() => setSubView('extent')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subView === 'extent'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ExtentSpark HTML Preview
            </button>
          </div>

          <button
            type="button"
            onClick={handleRunSuite}
            disabled={isRunning}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isRunning ? 'Executing Suite...' : 'Run TestNG Suite'}</span>
          </button>
        </div>
      </section>

      {subView === 'logs' ? (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] gap-6 items-start">
          {/* Test Case Results Table */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">Suite Test Methods</h2>
            </div>
            <ul className="divide-y divide-slate-100">
              {latestRun.testCases.map((tc) => {
                const isSelected = selectedTest?.id === tc.id;
                const status = statusText(tc.status);
                return (
                  <li key={tc.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedTestId(tc.id)}
                      className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                        isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-900 truncate">
                          {tc.className}.{tc.methodName}
                        </span>
                        <span className={`text-xs font-semibold shrink-0 ${status.className}`}>
                          {status.label}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-1">
                        <span>{tc.deviceName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{tc.durationMs} ms</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">attempts: {tc.attempts}</span>
                        {tc.screenshotAttached && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-red-700 font-medium">Screenshot attached</span>
                          </>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Selected Test Detail + Failure Screenshot + Gemini Diagnosis */}
          {selectedTest && (
            <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h2 className="font-mono text-sm font-semibold text-slate-900 break-all">
                    {selectedTest.className}.{selectedTest.methodName}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                    <span>{selectedTest.suiteTestName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{selectedTest.threadName}</span>
                  </div>
                </div>

                {selectedTest.status === 'FAIL' && (
                  <button
                    type="button"
                    onClick={() => handleDiagnoseFailure(selectedTest)}
                    disabled={diagnosingId === selectedTest.id}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {diagnosingId === selectedTest.id ? 'Diagnosing...' : 'Diagnose Failure with AI'}
                    </span>
                  </button>
                )}
              </div>

              {diagnosisError && (
                <div
                  role="alert"
                  className="px-3 py-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg"
                >
                  {diagnosisError}
                </div>
              )}

              {/* Step Logs */}
              <div className="bg-slate-900 text-slate-100 rounded-lg p-3.5 space-y-1.5 overflow-x-auto">
                {selectedTest.steps.map((step, i) => (
                  <div key={i} className="font-mono text-xs leading-5 flex gap-2.5">
                    <span className="text-slate-500 tabular-nums shrink-0">{step.timestamp}</span>
                    <span
                      className={`shrink-0 font-semibold ${
                        step.level === 'FAIL'
                          ? 'text-red-400'
                          : step.level === 'WARN'
                            ? 'text-amber-400'
                            : step.level === 'PASS'
                              ? 'text-emerald-400'
                              : 'text-blue-400'
                      }`}
                    >
                      [{step.level}]
                    </span>
                    <span className="text-slate-400 shrink-0">{step.pageClass}:</span>
                    <span className="text-slate-200">{step.message}</span>
                  </div>
                ))}
              </div>

              {/* Failure Stack Trace + OutputType.BYTES Screenshot Preview */}
              {selectedTest.errorMessage && (
                <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_220px] gap-4 items-start pt-2 border-t border-slate-100">
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-red-700">
                      Failure Stack Trace
                    </h3>
                    <pre className="p-3 bg-red-50 border border-red-200 rounded-lg font-mono text-[11px] leading-5 text-red-900 whitespace-pre-wrap break-all">
                      <code>{selectedTest.stackTrace}</code>
                    </pre>
                  </div>

                  {selectedTest.screenshotAttached ? (
                    <FailureScreenshotCard tc={selectedTest} explicitWaitSec={config.explicitWaitSec} />
                  ) : (
                    <ScreenshotDisabledCard />
                  )}
                </div>
              )}

              {/* Gemini AI Diagnosis Result */}
              {diagnosesById[selectedTest.id] && (
                <DiagnosisResultPanel diagnosis={diagnosesById[selectedTest.id]} />
              )}
            </section>
          )}
        </div>
      ) : (
        /* ExtentSpark HTML Preview */
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="bg-slate-900 text-slate-100 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="font-mono text-xs">
              target/extent-reports/ExtentReport.html
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
              <span>Java {config.javaVersion}</span>
              <span aria-hidden="true">·</span>
              <span>{config.automationMode}</span>
              <span aria-hidden="true">·</span>
              <span>{config.parallelMode} ({config.threadCount} threads)</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{latestRun.passed}/{latestRun.testCases.length} passed</span>
              <button
                type="button"
                onClick={handleDownloadExtentHtml}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-900 bg-white hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download ExtentReport.html</span>
              </button>
            </div>
          </div>

          <div className="p-5 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="text-xs text-slate-500">Total Tests</div>
                <div className="text-xl font-semibold tabular-nums text-slate-900 mt-0.5">
                  {latestRun.testCases.length}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Passed</div>
                <div className="text-xl font-semibold tabular-nums text-emerald-700 mt-0.5">
                  {latestRun.passed}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Failed</div>
                <div className="text-xl font-semibold tabular-nums text-red-700 mt-0.5">
                  {latestRun.failed}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Retried</div>
                <div className="text-xl font-semibold tabular-nums text-amber-700 mt-0.5">
                  {latestRun.retried}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Suite Duration</div>
                <div className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {(latestRun.totalDurationMs / 1000).toFixed(2)}s
                </div>
              </div>
            </div>

            {diagnosisError && (
              <div
                role="alert"
                className="px-3 py-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg"
              >
                {diagnosisError}
              </div>
            )}

            <div className="space-y-4">
              {latestRun.testCases.map((tc) => {
                const status = statusText(tc.status);
                const artifactFile = `${tc.methodName}_${tc.deviceName.replace(/[^a-zA-Z0-9._-]/g, '_')}.png`;
                return (
                  <article key={tc.id} className="border border-slate-200 rounded-lg p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="font-mono text-xs font-semibold text-slate-900 break-all">
                          {tc.methodName} [{tc.deviceName}]
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                          <span>{tc.className}</span>
                          <span aria-hidden="true">·</span>
                          <span>{tc.platform.toUpperCase()}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{tc.threadName}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-xs shrink-0">
                        <span className="text-slate-500 font-mono tabular-nums">{tc.durationMs}ms</span>
                        <span className={`font-semibold ${status.className}`}>{status.label}</span>
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-1.5">
                      {tc.steps.map((s, idx) => (
                        <div key={idx} className="font-mono text-[11px] leading-5 flex flex-wrap gap-2">
                          <span className="text-slate-400 tabular-nums shrink-0">{s.timestamp}</span>
                          <span
                            className={`font-semibold shrink-0 ${
                              s.level === 'FAIL'
                                ? 'text-red-700'
                                : s.level === 'WARN'
                                  ? 'text-amber-700'
                                  : s.level === 'PASS'
                                    ? 'text-emerald-700'
                                    : 'text-blue-700'
                            }`}
                          >
                            [{s.level}]
                          </span>
                          <span className="text-slate-500 shrink-0">{s.pageClass}</span>
                          <span className="text-slate-800 break-all">{s.message}</span>
                        </div>
                      ))}
                    </div>

                    {tc.errorMessage && (
                      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_220px] gap-4 items-start pt-2 border-t border-slate-100">
                        <div className="space-y-2.5 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-[11px] text-slate-600 break-all">
                              screenshots/{artifactFile}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDiagnoseFailure(tc)}
                              disabled={diagnosingId === tc.id}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {diagnosingId === tc.id ? 'Diagnosing...' : 'Diagnose Failure with AI'}
                              </span>
                            </button>
                          </div>
                          <pre className="p-3 bg-red-50 border border-red-200 rounded-lg font-mono text-[11px] leading-5 text-red-900 whitespace-pre-wrap break-all">
                            <code>{tc.stackTrace}</code>
                          </pre>
                          {diagnosesById[tc.id] && (
                            <DiagnosisResultPanel diagnosis={diagnosesById[tc.id]} />
                          )}
                        </div>

                        {tc.screenshotAttached ? (
                          <FailureScreenshotCard tc={tc} explicitWaitSec={config.explicitWaitSec} />
                        ) : (
                          <ScreenshotDisabledCard />
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function FailureScreenshotCard({
  tc,
  explicitWaitSec,
}: {
  tc: SimulatedTestCase;
  explicitWaitSec: number;
}) {
  return (
    <div className="border border-slate-200 rounded-lg p-2.5 bg-slate-50 space-y-2">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-700">
        <Camera className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
        <span>Extent Base64 Capture</span>
      </div>
      <svg
        viewBox="0 0 180 320"
        role="img"
        aria-label={`Failure screenshot on ${tc.deviceName}`}
        className="w-full rounded border border-slate-300 bg-white"
      >
        <rect width="180" height="24" fill="#0f172a" />
        <text x="12" y="16" fill="#f8fafc" fontSize="9" fontFamily="monospace">
          9:41 · {tc.platform.toUpperCase()}
        </text>
        <rect x="14" y="38" width="152" height="28" rx="6" fill="#f1f5f9" stroke="#cbd5e1" />
        <text x="24" y="56" fill="#334155" fontSize="9" fontFamily="sans-serif">
          Cart · Studio Wireless Headset
        </text>
        <rect x="14" y="78" width="152" height="28" rx="6" fill="#ffffff" stroke="#94a3b8" />
        <text x="24" y="96" fill="#0f172a" fontSize="9" fontFamily="monospace">
          MOBILE15 (Applied)
        </text>
        <rect x="14" y="122" width="152" height="62" rx="6" fill="#fef2f2" stroke="#dc2626" strokeDasharray="3 2" />
        <text x="22" y="144" fill="#b91c1c" fontSize="8.5" fontWeight="bold" fontFamily="sans-serif">
          Missing: txt_order_confirmed
        </text>
        <text x="22" y="160" fill="#991b1b" fontSize="7.5" fontFamily="monospace">
          Timeout after {explicitWaitSec}s
        </text>
        <rect x="14" y="268" width="152" height="32" rx="6" fill="#2563eb" />
        <text x="52" y="288" fill="#ffffff" fontSize="9.5" fontWeight="bold" fontFamily="sans-serif">
          Complete Order
        </text>
      </svg>
    </div>
  );
}

function ScreenshotDisabledCard() {
  return (
    <div className="border border-dashed border-slate-300 rounded-lg p-3 bg-slate-50 text-xs text-slate-600 space-y-1">
      <div className="font-medium text-slate-800">Screenshot Capture Disabled</div>
      <p className="leading-relaxed">
        <span className="font-mono">TestListener</span> skipped PNG capture because{' '}
        <span className="font-mono">screenshotOnFailure</span> is disabled.
      </p>
    </div>
  );
}

function DiagnosisResultPanel({ diagnosis }: { diagnosis: FailureDiagnosis }) {
  return (
    <div className="pt-4 border-t border-slate-200 space-y-3">
      <h3 className="text-sm font-semibold text-slate-900">AI Root-Cause Diagnosis</h3>
      <p className="text-xs text-slate-700 leading-relaxed">{diagnosis.rootCause}</p>
      <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
        {diagnosis.fixSteps.map((step, idx) => (
          <li key={idx}>{step}</li>
        ))}
      </ul>
      <pre className="p-3.5 bg-slate-900 text-slate-100 rounded-lg font-mono text-xs leading-5 overflow-x-auto">
        <code>{diagnosis.patchedJavaSnippet}</code>
      </pre>
    </div>
  );
}

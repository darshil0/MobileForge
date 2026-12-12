import { useMemo, useState } from 'react';
import { Check, Copy, RotateCcw, ShieldCheck, AlertTriangle, FileCode2 } from 'lucide-react';
import type {
  AuditInvariant,
  AutomationMode,
  BuildTool,
  FrameworkConfigState,
  GeneratedFile,
  JavaVersion,
  ReportingTool,
} from '../framework/types';
import { FRAMEWORK_PRESETS } from '../framework/defaults';

interface ArchitectWorkspaceProps {
  config: FrameworkConfigState;
  files: GeneratedFile[];
  auditResults: AuditInvariant[];
  selectedFilePath: string;
  onSelectFile: (path: string) => void;
  onUpdateConfig: (patch: Partial<FrameworkConfigState>) => void;
  onResetDefaults: () => void;
}

type CategoryFilter = 'all' | 'pages' | 'reporting' | 'driver' | 'tests' | 'build' | 'ci';

const CATEGORY_FILTERS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'All Files' },
  { id: 'pages', label: 'Pages (POM)' },
  { id: 'reporting', label: 'Extent & Listeners' },
  { id: 'driver', label: 'Driver & Utils' },
  { id: 'tests', label: 'Tests & Unit' },
  { id: 'build', label: 'Build & Config' },
  { id: 'ci', label: 'CI & Docs' },
];

export function ArchitectWorkspace({
  config,
  files,
  auditResults,
  selectedFilePath,
  onSelectFile,
  onUpdateConfig,
  onResetDefaults,
}: ArchitectWorkspaceProps) {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [showAuditDrawer, setShowAuditDrawer] = useState(false);

  const filteredFiles = useMemo(() => {
    return files.filter((file) => {
      const matchesCategory =
        categoryFilter === 'all'
          ? true
          : categoryFilter === 'build'
            ? file.category === 'build' || file.category === 'config'
            : categoryFilter === 'tests'
              ? file.category === 'tests' || file.category === 'unit'
              : file.category === categoryFilter;

      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        file.path.toLowerCase().includes(q) ||
        file.description.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [files, categoryFilter, searchQuery]);

  const activeFile = useMemo(() => {
    return files.find((f) => f.path === selectedFilePath) ?? filteredFiles[0] ?? files[0];
  }, [files, filteredFiles, selectedFilePath]);

  const passedCount = auditResults.filter((r) => r.status === 'passed').length;
  const warningCount = auditResults.length - passedCount;

  const handleCopyFile = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedPath(activeFile.path);
      setTimeout(() => setCopiedPath(null), 1800);
    } catch {
      setCopiedPath(null);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-[296px_minmax(0,1fr)] gap-6 items-start">
      {/* Left Configuration Rail */}
      <aside
        aria-label="Framework settings"
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-6"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-base font-semibold text-slate-900">Framework Stack</h1>
            <p className="text-xs text-slate-500 mt-0.5">Java, TestNG &amp; Selenium</p>
          </div>
          <button
            type="button"
            onClick={onResetDefaults}
            aria-label="Reset framework configuration to defaults"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        {/* Presets */}
        <div className="space-y-2">
          <label htmlFor="preset-select" className="block text-xs font-medium text-slate-700">
            Architecture Preset
          </label>
          <select
            id="preset-select"
            value=""
            onChange={(e) => {
              const preset = FRAMEWORK_PRESETS.find((p) => p.id === e.target.value);
              if (preset) onUpdateConfig(preset.patch);
            }}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
          >
            <option value="" disabled>
              Apply a verified preset...
            </option>
            {FRAMEWORK_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
        </div>

        <div className="border-t border-slate-100 pt-4 space-y-4">
          <div>
            <label htmlFor="artifact-id-input" className="block text-xs font-medium text-slate-700 mb-1.5">
              Project Artifact ID
            </label>
            <input
              id="artifact-id-input"
              type="text"
              value={config.artifactId}
              onChange={(e) =>
                onUpdateConfig({
                  artifactId: e.target.value,
                  projectName: e.target.value,
                })
              }
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="base-package-input" className="block text-xs font-medium text-slate-700 mb-1.5">
              Base Java Package
            </label>
            <input
              id="base-package-input"
              type="text"
              value={config.basePackage}
              onChange={(e) =>
                onUpdateConfig({
                  basePackage: e.target.value,
                  groupId: e.target.value,
                })
              }
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="build-tool-select" className="block text-xs font-medium text-slate-700 mb-1.5">
                Build Tool
              </label>
              <select
                id="build-tool-select"
                value={config.buildTool}
                onChange={(e) => onUpdateConfig({ buildTool: e.target.value as BuildTool })}
                className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
              >
                <option value="maven">Maven</option>
                <option value="gradle">Gradle</option>
              </select>
            </div>

            <div>
              <label htmlFor="java-version-select" className="block text-xs font-medium text-slate-700 mb-1.5">
                Java LTS
              </label>
              <select
                id="java-version-select"
                value={config.javaVersion}
                onChange={(e) => onUpdateConfig({ javaVersion: e.target.value as JavaVersion })}
                className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
              >
                <option value="21">Java 21</option>
                <option value="17">Java 17</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="automation-mode-select" className="block text-xs font-medium text-slate-700 mb-1.5">
              Driver Strategy
            </label>
            <select
              id="automation-mode-select"
              value={config.automationMode}
              onChange={(e) => onUpdateConfig({ automationMode: e.target.value as AutomationMode })}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
            >
              <option value="appium-hybrid">Appium 9.4 (Android + iOS)</option>
              <option value="selenium-mobile-web">Selenium 4 Mobile Web Emulation</option>
            </select>
          </div>

          <div>
            <label htmlFor="reporting-tool-select" className="block text-xs font-medium text-slate-700 mb-1.5">
              HTML Test Reporting
            </label>
            <select
              id="reporting-tool-select"
              value={config.reportingTool}
              onChange={(e) => onUpdateConfig({ reportingTool: e.target.value as ReportingTool })}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
            >
              <option value="extent">ExtentReports 5 + Screenshot Listener</option>
              <option value="both">ExtentReports + Allure TestNG</option>
              <option value="allure">Allure TestNG</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="explicit-wait-input" className="block text-xs font-medium text-slate-700 mb-1.5">
                Explicit Wait (s)
              </label>
              <input
                id="explicit-wait-input"
                type="number"
                min={3}
                max={60}
                value={config.explicitWaitSec}
                onChange={(e) =>
                  onUpdateConfig({ explicitWaitSec: Math.max(3, Math.min(60, Number(e.target.value) || 15)) })
                }
                className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="retry-count-input" className="block text-xs font-medium text-slate-700 mb-1.5">
                Retry Budget
              </label>
              <input
                id="retry-count-input"
                type="number"
                min={0}
                max={3}
                value={config.retryCount}
                onChange={(e) =>
                  onUpdateConfig({ retryCount: Math.max(0, Math.min(3, Number(e.target.value) || 0)) })
                }
                className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>
        </div>

        {/* Reliability Toggles */}
        <div className="border-t border-slate-100 pt-4 space-y-3">
          <p className="text-xs font-medium text-slate-700">Reliability Guardrails</p>

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={config.redactSensitiveLogs}
              onChange={(e) => onUpdateConfig({ redactSensitiveLogs: e.target.checked })}
              className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span className="text-xs text-slate-600 leading-relaxed">
              Mask sensitive fields in Extent &amp; SLF4J logs
            </span>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={config.screenshotOnFailure}
              onChange={(e) => onUpdateConfig({ screenshotOnFailure: e.target.checked })}
              className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span className="text-xs text-slate-600 leading-relaxed">
              Capture failure screenshots in TestListener
            </span>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={config.reuseHealthyServer}
              onChange={(e) => onUpdateConfig({ reuseHealthyServer: e.target.checked })}
              className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span className="text-xs text-slate-600 leading-relaxed">
              Probe /status &amp; reuse healthy Appium server
            </span>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={config.updateBaselines}
              onChange={(e) => onUpdateConfig({ updateBaselines: e.target.checked })}
              className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span className="text-xs text-slate-600 leading-relaxed">
              Allow missing visual baselines (-DupdateBaselines)
            </span>
          </label>
        </div>
      </aside>

      {/* Main Blueprint & Code Inspector */}
      <div className="space-y-4 min-w-0">
        {/* Guardrail Audit Strip */}
        <section
          aria-label="Framework architectural audit summary"
          className="bg-white border border-slate-200 rounded-xl px-5 py-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              {warningCount === 0 ? (
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
              )}
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Framework Architecture &amp; Reliability Invariants
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                  <span className="tabular-nums font-medium text-emerald-700">
                    {passedCount} passed
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className={`tabular-nums font-medium ${warningCount > 0 ? 'text-amber-700' : 'text-slate-600'}`}>
                    {warningCount} warnings
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{files.length} generated files</span>
                  <span aria-hidden="true">·</span>
                  <span>POM + ExtentReports + ThreadLocal</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowAuditDrawer((prev) => !prev)}
              aria-expanded={showAuditDrawer}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showAuditDrawer ? 'Hide Audit Matrix' : 'Inspect Audit Matrix'}
            </button>
          </div>

          {showAuditDrawer && (
            <div className="mt-4 pt-4 border-t border-slate-100 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 pr-4 font-medium">Check</th>
                    <th className="py-2 pr-4 font-medium">Status</th>
                    <th className="py-2 pr-4 font-medium">Verification Detail</th>
                    <th className="py-2 font-medium text-right">Target File</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {auditResults.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-4 font-medium text-slate-900 whitespace-nowrap">
                        {item.title}
                      </td>
                      <td className="py-2.5 pr-4 whitespace-nowrap">
                        <span
                          className={`font-medium ${
                            item.status === 'passed' ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {item.status === 'passed' ? 'Passed' : 'Attention'}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 text-slate-600">{item.detail}</td>
                      <td className="py-2.5 text-right font-mono text-slate-500 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectFile(item.targetFile);
                            setShowAuditDrawer(false);
                          }}
                          className="text-blue-600 hover:underline cursor-pointer"
                        >
                          {item.targetFile.split('/').pop()}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Category Filter Tabs + Search */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 overflow-x-auto" role="tablist" aria-label="Filter framework files">
              {CATEGORY_FILTERS.map((tab) => {
                const active = categoryFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategoryFilter(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <input
              type="search"
              aria-label="Filter files by name"
              placeholder="Filter files..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-52 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          {/* Virtual File Explorer + Code Editor */}
          <div className="grid grid-cols-1 xl:grid-cols-[280px_minmax(0,1fr)] min-h-[560px]">
            {/* File Tree List */}
            <div className="border-b xl:border-b-0 xl:border-r border-slate-200 bg-slate-50/70 p-2 max-h-[300px] xl:max-h-[620px] overflow-y-auto">
              {filteredFiles.length === 0 ? (
                <div className="p-6 text-center">
                  <p className="text-xs text-slate-500">No files match your filter.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('all');
                      setSearchQuery('');
                    }}
                    className="mt-2 text-xs font-medium text-blue-600 hover:underline cursor-pointer"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                <ul className="space-y-0.5">
                  {filteredFiles.map((file) => {
                    const isSelected = activeFile?.path === file.path;
                    const shortName = file.path.split('/').pop() ?? file.path;
                    const folderHint = file.path.includes('/')
                      ? file.path.slice(0, file.path.lastIndexOf('/'))
                      : 'root';
                    return (
                      <li key={file.path}>
                        <button
                          type="button"
                          onClick={() => onSelectFile(file.path)}
                          className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex items-start gap-2.5 cursor-pointer ${
                            isSelected
                              ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                              : 'text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <FileCode2
                            className={`w-4 h-4 mt-0.5 shrink-0 ${
                              isSelected ? 'text-blue-600' : 'text-slate-400'
                            }`}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-medium truncate font-mono">
                              {shortName}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate mt-0.5">
                              {folderHint}
                            </div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Code Inspector Pane */}
            {activeFile && (
              <div className="flex flex-col min-w-0 bg-slate-900 text-slate-100">
                <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-medium text-slate-100 truncate">
                      {activeFile.path}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">
                      {activeFile.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-mono tabular-nums text-slate-400">
                      {activeFile.content.split('\n').length} lines
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyFile}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedPath === activeFile.path ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy Code</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-auto p-4 max-h-[560px]">
                  <pre className="font-mono text-xs leading-6 text-slate-200 whitespace-pre">
                    <code>{activeFile.content}</code>
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

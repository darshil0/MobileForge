import { useState, type FormEvent } from 'react';
import { Check, Copy, Plus, Wand2 } from 'lucide-react';
import type { CustomGeneratedFile, FrameworkConfigState } from '../framework/types';

interface AiGeneratorWorkspaceProps {
  config: FrameworkConfigState;
  onAddCustomFiles: (files: CustomGeneratedFile[]) => void;
  onInspectGeneratedFile: (path: string) => void;
}

interface PomResult {
  pageClassName: string;
  pageFilePath: string;
  pageCode: string;
  testClassName: string;
  testFilePath: string;
  testCode: string;
  summary: string;
}

interface LocatorRecommendation {
  strategy: string;
  expression: string;
  stabilityNote: string;
}

interface LocatorAnalysisResult {
  diagnosis: string;
  recommendedLocators: LocatorRecommendation[];
}

export function AiGeneratorWorkspace({
  config,
  onAddCustomFiles,
  onInspectGeneratedFile,
}: AiGeneratorWorkspaceProps) {
  // POM Generator State
  const [screenName, setScreenName] = useState('');
  const [description, setDescription] = useState('');
  const [domSnippet, setDomSnippet] = useState('');
  const [isGeneratingPom, setIsGeneratingPom] = useState(false);
  const [pomError, setPomError] = useState<string | null>(null);
  const [pomResult, setPomResult] = useState<PomResult | null>(null);
  const [addedToProject, setAddedToProject] = useState(false);

  // Locator Strategist State
  const [elementSnippet, setElementSnippet] = useState('');
  const [locatorPlatform, setLocatorPlatform] = useState<'both' | 'android' | 'ios'>('both');
  const [isAnalyzingLocator, setIsAnalyzingLocator] = useState(false);
  const [locatorError, setLocatorError] = useState<string | null>(null);
  const [locatorResult, setLocatorResult] = useState<LocatorAnalysisResult | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const loadSampleScreen = () => {
    setScreenName('BiometricVerificationPage');
    setDescription(
      'Mobile MFA verification screen with 6-digit OTP input (sensitive masked), Resend Code timer button, FaceID / Fingerprint fallback button, and inline error banner.',
    );
    setDomSnippet(
      `<android.widget.EditText resource-id="com.mobileforge.shop:id/input_otp" content-desc="OTP Code Input"/>
<android.widget.Button resource-id="com.mobileforge.shop:id/btn_verify_otp" text="Verify Code"/>
<android.widget.Button resource-id="com.mobileforge.shop:id/btn_biometric_fallback" content-desc="Use Biometrics"/>`,
    );
    setPomError(null);
  };

  const handleGeneratePom = async (e: FormEvent) => {
    e.preventDefault();
    if (!screenName.trim() || !description.trim()) {
      setPomError('Screen name and behavior description are required.');
      return;
    }

    setPomError(null);
    setAddedToProject(false);
    setIsGeneratingPom(true);

    try {
      const response = await fetch('/api/ai/generate-pom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          screenName: screenName.trim(),
          description: description.trim(),
          domSnippet: domSnippet.trim(),
          basePackage: config.basePackage,
          automationMode: config.automationMode,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate Page Object.');
      }
      setPomResult(data);
    } catch (err) {
      setPomError(err instanceof Error ? err.message : 'Unable to reach AI generator endpoint.');
    } finally {
      setIsGeneratingPom(false);
    }
  };

  const handleCommitToProject = () => {
    if (!pomResult) return;
    const filesToAdd: CustomGeneratedFile[] = [
      {
        path: pomResult.pageFilePath,
        language: 'java',
        category: 'pages',
        content: pomResult.pageCode,
        description: `AI-generated Page Object: ${pomResult.summary}`,
      },
      {
        path: pomResult.testFilePath,
        language: 'java',
        category: 'tests',
        content: pomResult.testCode,
        description: `AI-generated TestNG suite for ${pomResult.pageClassName}`,
      },
    ];
    onAddCustomFiles(filesToAdd);
    setAddedToProject(true);
  };

  const handleAnalyzeLocators = async (e: FormEvent) => {
    e.preventDefault();
    if (!elementSnippet.trim()) {
      setLocatorError('Paste a fragile XPath or mobile XML element snippet first.');
      return;
    }

    setLocatorError(null);
    setIsAnalyzingLocator(true);

    try {
      const response = await fetch('/api/ai/analyze-locators', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          elementSnippet: elementSnippet.trim(),
          platform: locatorPlatform,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze locator.');
      }
      setLocatorResult(data);
    } catch (err) {
      setLocatorError(err instanceof Error ? err.message : 'Unable to analyze locators.');
    } finally {
      setIsAnalyzingLocator(false);
    }
  };

  const handleCopyLocator = async (expr: string, index: number) => {
    try {
      await navigator.clipboard.writeText(expr);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 1600);
    } catch {
      setCopiedIndex(null);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-6 items-start">
      {/* Page Object & TestNG Generator */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-base font-semibold text-slate-900">
              Page Object &amp; TestNG Generator
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Synthesizes BasePage and BaseTest subclasses that obey sensitive log redaction and ThreadLocal isolation.
            </p>
          </div>
          <button
            type="button"
            onClick={loadSampleScreen}
            className="self-start px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Load Sample Screen
          </button>
        </div>

        <form onSubmit={handleGeneratePom} className="space-y-4">
          {pomError && (
            <div
              role="alert"
              className="px-3 py-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg"
            >
              {pomError}
            </div>
          )}

          <div>
            <label htmlFor="ai-screen-name" className="block text-xs font-medium text-slate-700 mb-1.5">
              Screen / Page Object Class Name
            </label>
            <input
              id="ai-screen-name"
              type="text"
              placeholder="e.g. BiometricVerificationPage"
              value={screenName}
              onChange={(e) => setScreenName(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="ai-screen-desc" className="block text-xs font-medium text-slate-700 mb-1.5">
              User Flow &amp; Assertions
            </label>
            <textarea
              id="ai-screen-desc"
              rows={3}
              placeholder="Describe elements, inputs, sensitive fields, and expected TestNG assertions..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="ai-dom-snippet" className="block text-xs font-medium text-slate-700 mb-1.5">
              Mobile XML / HTML Snippet (Optional)
            </label>
            <textarea
              id="ai-dom-snippet"
              rows={4}
              placeholder="<android.widget.EditText resource-id=... />"
              value={domSnippet}
              onChange={(e) => setDomSnippet(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isGeneratingPom}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isGeneratingPom ? 'Generating Java Classes...' : 'Generate POM & TestNG Class'}</span>
            </button>
          </div>
        </form>

        {isGeneratingPom && (
          <div className="space-y-3 pt-2 border-t border-slate-100" aria-busy="true">
            <div className="h-4 w-48 bg-slate-200 rounded animate-pulse" />
            <div className="h-36 bg-slate-100 rounded-lg animate-pulse" />
          </div>
        )}

        {pomResult && !isGeneratingPom && (
          <div className="pt-4 border-t border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Generated {pomResult.pageClassName} &amp; {pomResult.testClassName}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">{pomResult.summary}</p>
              </div>
              <div className="flex items-center gap-2">
                {addedToProject ? (
                  <button
                    type="button"
                    onClick={() => onInspectGeneratedFile(pomResult.pageFilePath)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Open in Architect</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCommitToProject}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Both to Project</span>
                  </button>
                )}
              </div>
            </div>

            <div className="bg-slate-900 text-slate-100 rounded-lg overflow-hidden">
              <div className="px-3.5 py-2 border-b border-slate-800 font-mono text-xs text-slate-300">
                {pomResult.pageFilePath}
              </div>
              <pre className="p-3.5 font-mono text-xs leading-5 overflow-x-auto max-h-64">
                <code>{pomResult.pageCode}</code>
              </pre>
            </div>

            <div className="bg-slate-900 text-slate-100 rounded-lg overflow-hidden">
              <div className="px-3.5 py-2 border-b border-slate-800 font-mono text-xs text-slate-300">
                {pomResult.testFilePath}
              </div>
              <pre className="p-3.5 font-mono text-xs leading-5 overflow-x-auto max-h-64">
                <code>{pomResult.testCode}</code>
              </pre>
            </div>
          </div>
        )}
      </section>

      {/* Fast Locator Strategist */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Mobile Locator Strategist</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Converts fragile positional XPaths or raw mobile view hierarchy nodes into resilient Selenium and Appium selectors.
          </p>
        </div>

        <form onSubmit={handleAnalyzeLocators} className="space-y-4">
          {locatorError && (
            <div
              role="alert"
              className="px-3 py-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg"
            >
              {locatorError}
            </div>
          )}

          <div>
            <label htmlFor="locator-platform" className="block text-xs font-medium text-slate-700 mb-1.5">
              Target Platform
            </label>
            <select
              id="locator-platform"
              value={locatorPlatform}
              onChange={(e) => setLocatorPlatform(e.target.value as 'both' | 'android' | 'ios')}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
            >
              <option value="both">Cross-Platform (Android + iOS)</option>
              <option value="android">Android (UiAutomator2)</option>
              <option value="ios">iOS (XCUITest)</option>
            </select>
          </div>

          <div>
            <label htmlFor="locator-snippet" className="block text-xs font-medium text-slate-700 mb-1.5">
              Fragile Locator or Element Hierarchy
            </label>
            <textarea
              id="locator-snippet"
              rows={4}
              placeholder="//android.widget.LinearLayout[3]/android.widget.FrameLayout[1]/android.widget.Button[2]"
              value={elementSnippet}
              onChange={(e) => setElementSnippet(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() =>
                setElementSnippet(
                  `//android.widget.LinearLayout[3]/android.widget.Button[@text="Pay $49.00"]`,
                )
              }
              className="text-xs font-medium text-slate-600 hover:text-slate-900 underline cursor-pointer"
            >
              Use brittle XPath example
            </button>

            <button
              type="submit"
              disabled={isAnalyzingLocator}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAnalyzingLocator ? 'Analyzing...' : 'Recommend Locators'}
            </button>
          </div>
        </form>

        {locatorResult && !isAnalyzingLocator && (
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <p className="text-xs text-slate-700 leading-relaxed">{locatorResult.diagnosis}</p>
            <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
              {locatorResult.recommendedLocators.map((rec, idx) => (
                <li key={idx} className="p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">{rec.strategy}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyLocator(rec.expression, idx)}
                      className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 cursor-pointer"
                    >
                      {copiedIndex === idx ? (
                        <>
                          <Check className="w-3 h-3" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="font-mono text-xs bg-slate-900 text-slate-100 px-2.5 py-1.5 rounded overflow-x-auto">
                    {rec.expression}
                  </div>
                  <p className="text-[11px] text-slate-500">{rec.stabilityNote}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}

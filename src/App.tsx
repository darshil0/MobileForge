import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_FRAMEWORK_CONFIG } from './framework/defaults';
import { generateFrameworkFiles } from './framework/generator';
import { evaluateFrameworkAudit } from './framework/audit';
import type { CustomGeneratedFile, FrameworkConfigState } from './framework/types';
import { TopBar, type WorkspaceTab } from './components/TopBar';
import { ArchitectWorkspace } from './components/ArchitectWorkspace';
import { DeviceMatrixWorkspace } from './components/DeviceMatrixWorkspace';
import { AiGeneratorWorkspace } from './components/AiGeneratorWorkspace';
import { TestRunnerWorkspace } from './components/TestRunnerWorkspace';
import { DocsWorkspace } from './components/DocsWorkspace';
import { downloadFrameworkZip } from './utils/zipExport';

const STORAGE_KEY = 'mobileforge:config:v1';

function loadInitialConfig(): FrameworkConfigState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FRAMEWORK_CONFIG;
    const parsed = JSON.parse(raw) as Partial<FrameworkConfigState>;
    return {
      ...DEFAULT_FRAMEWORK_CONFIG,
      ...parsed,
      devices:
        Array.isArray(parsed.devices) && parsed.devices.length > 0
          ? parsed.devices
          : DEFAULT_FRAMEWORK_CONFIG.devices,
      customFiles: Array.isArray(parsed.customFiles) ? parsed.customFiles : [],
    };
  } catch {
    return DEFAULT_FRAMEWORK_CONFIG;
  }
}

export default function App() {
  const [config, setConfig] = useState<FrameworkConfigState>(loadInitialConfig);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('architect');
  const [selectedFilePath, setSelectedFilePath] = useState<string>(() => {
    const initialFiles = generateFrameworkFiles(loadInitialConfig());
    return (
      initialFiles.find((f) => f.path.endsWith('/pages/BasePage.java'))?.path ??
      initialFiles[0]?.path ??
      'pom.xml'
    );
  });
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  const files = useMemo(() => generateFrameworkFiles(config), [config]);
  const auditResults = useMemo(() => evaluateFrameworkAudit(config, files), [config, files]);
  const testngXmlContent = useMemo(
    () => files.find((f) => f.path === 'testng.xml')?.content ?? '',
    [files],
  );

  const handleUpdateConfig = (patch: Partial<FrameworkConfigState>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleResetDefaults = () => {
    setConfig(DEFAULT_FRAMEWORK_CONFIG);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleAddCustomFiles = (newFiles: CustomGeneratedFile[]) => {
    setConfig((prev) => {
      const merged = new Map(prev.customFiles.map((f) => [f.path, f]));
      for (const nf of newFiles) {
        merged.set(nf.path, nf);
      }
      return { ...prev, customFiles: Array.from(merged.values()) };
    });
  };

  const handleInspectFile = (path: string) => {
    setSelectedFilePath(path);
    setActiveTab('architect');
  };

  const handleDownloadZip = async () => {
    setIsExporting(true);
    try {
      await downloadFrameworkZip(config.artifactId, files);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onDownloadZip={handleDownloadZip}
        isExporting={isExporting}
      />

      <main className="flex-1">
        {activeTab === 'architect' && (
          <ArchitectWorkspace
            config={config}
            files={files}
            auditResults={auditResults}
            selectedFilePath={selectedFilePath}
            onSelectFile={setSelectedFilePath}
            onUpdateConfig={handleUpdateConfig}
            onResetDefaults={handleResetDefaults}
          />
        )}

        {activeTab === 'matrix' && (
          <DeviceMatrixWorkspace
            config={config}
            testngXmlContent={testngXmlContent}
            onUpdateConfig={handleUpdateConfig}
          />
        )}

        {activeTab === 'ai' && (
          <AiGeneratorWorkspace
            config={config}
            onAddCustomFiles={handleAddCustomFiles}
            onInspectGeneratedFile={handleInspectFile}
          />
        )}

        {activeTab === 'runner' && <TestRunnerWorkspace config={config} />}

        {activeTab === 'docs' && (
          <DocsWorkspace
            config={config}
            files={files}
            onInspectFile={handleInspectFile}
          />
        )}
      </main>
    </div>
  );
}

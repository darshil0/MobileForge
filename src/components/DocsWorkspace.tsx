import { useMemo, useState } from 'react';
import { BookOpen, Check, Copy, ArrowUpRight, Terminal } from 'lucide-react';
import type { FrameworkConfigState, GeneratedFile } from '../framework/types';

interface DocsWorkspaceProps {
  config: FrameworkConfigState;
  files: GeneratedFile[];
  onInspectFile: (path: string) => void;
}

const DOC_PATHS = [
  'README.md',
  'docs/ARCHITECTURE.md',
  'docs/EXTENT_REPORTS.md',
  'docs/CI_CD_AND_PARALLELISM.md',
  'CHANGELOG.md',
] as const;

export function DocsWorkspace({ config, files, onInspectFile }: DocsWorkspaceProps) {
  const docFiles = useMemo(() => {
    const byPath = new Map(files.map((f) => [f.path, f]));
    return DOC_PATHS.map((p) => byPath.get(p)).filter((f): f is GeneratedFile => Boolean(f));
  }, [files]);

  const [selectedDocPath, setSelectedDocPath] = useState<string>('README.md');
  const [viewMode, setViewMode] = useState<'rendered' | 'markdown'>('rendered');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeDoc = docFiles.find((d) => d.path === selectedDocPath) ?? docFiles[0];

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  const compileCmd =
    config.buildTool === 'maven' ? 'mvn -B test-compile' : './gradlew testClasses --no-daemon';
  const unitCmd =
    config.buildTool === 'maven'
      ? 'mvn -B test -Dtest=FrameworkGuardrailsUnitTest'
      : './gradlew test --tests "*FrameworkGuardrailsUnitTest" --no-daemon';
  const suiteCmd =
    config.buildTool === 'maven'
      ? 'mvn -B test -DsuiteXmlFile=testng.xml'
      : './gradlew test -DsuiteXmlFile=testng.xml --no-daemon';

  const pkgPrefix = `src/main/java/${config.basePackage.replace(/\./g, '/')}`;
  const testPrefix = `src/test/java/${config.basePackage.replace(/\./g, '/')}`;
  const referencedSources = [
    { label: 'BasePage.java', path: `${pkgPrefix}/pages/BasePage.java` },
    { label: 'AppiumServerLauncher.java', path: `${pkgPrefix}/utils/AppiumServerLauncher.java` },
    { label: 'TestListener.java', path: `${pkgPrefix}/listeners/TestListener.java` },
    { label: 'ExtentTestListener.java', path: `${pkgPrefix}/listeners/ExtentTestListener.java` },
    { label: 'ExtentReportManager.java', path: `${pkgPrefix}/reporting/ExtentReportManager.java` },
    { label: 'ConfigReader.java', path: `${pkgPrefix}/config/ConfigReader.java` },
    { label: 'BaseTest.java', path: `${testPrefix}/base/BaseTest.java` },
    { label: 'testng.xml', path: 'testng.xml' },
    { label: 'Dockerfile', path: 'Dockerfile' },
    { label: 'docker-compose.yml', path: 'docker-compose.yml' },
  ];

  const filteredLines = useMemo(() => {
    if (!activeDoc) return [];
    const lines = activeDoc.content.split('\n');
    const q = searchQuery.trim().toLowerCase();
    if (!q) return lines;
    return lines.filter((line) => line.toLowerCase().includes(q));
  }, [activeDoc, searchQuery]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-[296px_minmax(0,1fr)] gap-6 items-start">
      {/* Left Navigation Sidebar */}
      <aside
        aria-label="Documentation chapters"
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-5"
      >
        <div>
          <h1 className="text-base font-semibold text-slate-900">Framework Documentation</h1>
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mt-1">
            <span>Version 2.0.0</span>
            <span aria-hidden="true">·</span>
            <span>Java {config.javaVersion}</span>
            <span aria-hidden="true">·</span>
            <span>{config.buildTool === 'maven' ? 'Maven' : 'Gradle'}</span>
          </div>
        </div>

        <nav aria-label="Documentation guides" className="space-y-1">
          {docFiles.map((doc) => {
            const active = activeDoc?.path === doc.path;
            return (
              <button
                key={doc.path}
                type="button"
                onClick={() => {
                  setSelectedDocPath(doc.path);
                  setSearchQuery('');
                }}
                className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex items-start gap-2.5 cursor-pointer ${
                  active
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <BookOpen
                  className={`w-4 h-4 mt-0.5 shrink-0 ${active ? 'text-blue-600' : 'text-slate-400'}`}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-xs truncate">{doc.path}</div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">{doc.description}</div>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 pt-4 space-y-2">
          <p className="text-xs font-medium text-slate-700">Jump to Source File</p>
          <ul className="space-y-1">
            {referencedSources.map((src) => (
              <li key={src.path}>
                <button
                  type="button"
                  onClick={() => onInspectFile(src.path)}
                  className="w-full text-left px-2.5 py-1.5 text-xs font-mono text-slate-600 hover:text-blue-700 hover:bg-slate-50 rounded-md flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <span className="truncate">{src.label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Main Documentation Reader */}
      <div className="space-y-5 min-w-0">
        {/* Live CLI Quickstart Strip */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Active Stack Commands ({config.projectName})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Synchronized with {config.buildTool === 'maven' ? 'Maven' : 'Gradle'}, Java{' '}
                {config.javaVersion}, and {config.devices.filter((d) => d.enabled).length} enabled
                device(s).
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('quickstart-all', `${compileCmd}\n${unitCmd}\n${suiteCmd}`)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedId === 'quickstart-all' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Copied Commands</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Quickstart</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              { id: 'cmd-compile', label: '01. Compile', cmd: compileCmd },
              { id: 'cmd-unit', label: '02. Unit Tests', cmd: unitCmd },
              { id: 'cmd-suite', label: '03. TestNG Suite', cmd: suiteCmd },
            ].map((item) => (
              <div
                key={item.id}
                className="bg-slate-900 text-slate-100 rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-2 min-w-0"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    <Terminal className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </div>
                  <div className="font-mono text-xs text-slate-100 truncate mt-0.5">{item.cmd}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(item.id, item.cmd)}
                  aria-label={`Copy ${item.label} command`}
                  className="p-1.5 text-slate-400 hover:text-white rounded transition-colors shrink-0 cursor-pointer"
                >
                  {copiedId === item.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Selected Document Reader */}
        {activeDoc && (
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="font-mono text-xs font-semibold text-slate-900 truncate">
                  {activeDoc.path}
                </div>
                <p className="text-xs text-slate-500 mt-0.5 truncate">{activeDoc.description}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="search"
                  aria-label="Search inside active document"
                  placeholder="Filter lines..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-44 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                />

                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setViewMode('rendered')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      viewMode === 'rendered'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Formatted Guide
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('markdown')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      viewMode === 'markdown'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Raw Markdown
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopy(activeDoc.path, activeDoc.content)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedId === activeDoc.path ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy Markdown</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {viewMode === 'markdown' ? (
              <div className="bg-slate-900 text-slate-100 p-5 overflow-auto max-h-[680px]">
                <pre className="font-mono text-xs leading-6 whitespace-pre-wrap break-words">
                  <code>{filteredLines.join('\n') || 'No matching lines in this document.'}</code>
                </pre>
              </div>
            ) : (
              <div className="p-6 max-h-[680px] overflow-y-auto">
                <MarkdownDocumentBody content={filteredLines.join('\n')} />
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

function MarkdownDocumentBody({ content }: { content: string }) {
  if (!content.trim()) {
    return <p className="text-xs text-slate-500">No lines match the current filter.</p>;
  }

  const blocks: Array<
    | { type: 'h1' | 'h2' | 'h3'; text: string }
    | { type: 'code'; lang: string; text: string }
    | { type: 'list'; ordered: boolean; items: string[] }
    | { type: 'p'; text: string }
  > = [];

  const lines = content.split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith('```')) {
      const lang = line.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      blocks.push({ type: 'code', lang, text: codeLines.join('\n') });
      i++;
      continue;
    }

    if (line.startsWith('# ')) {
      blocks.push({ type: 'h1', text: line.slice(2).trim() });
      i++;
      continue;
    }
    if (line.startsWith('## ')) {
      blocks.push({ type: 'h2', text: line.slice(3).trim() });
      i++;
      continue;
    }
    if (line.startsWith('### ')) {
      blocks.push({ type: 'h3', text: line.slice(4).trim() });
      i++;
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    if (line.trim() === '') {
      i++;
      continue;
    }

    const paraLines: string[] = [line.trim()];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].startsWith('#') &&
      !lines[i].startsWith('```') &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push({ type: 'p', text: paraLines.join(' ') });
  }

  return (
    <div className="space-y-4 max-w-4xl">
      {blocks.map((block, idx) => {
        if (block.type === 'h1') {
          return (
            <h2 key={idx} className="text-xl font-bold text-slate-900 tracking-tight pb-2 border-b border-slate-200">
              <InlineFormatted text={block.text} />
            </h2>
          );
        }
        if (block.type === 'h2') {
          return (
            <h3 key={idx} className="text-base font-semibold text-slate-900 pt-2">
              <InlineFormatted text={block.text} />
            </h3>
          );
        }
        if (block.type === 'h3') {
          return (
            <h4 key={idx} className="text-sm font-semibold text-slate-800 pt-1">
              <InlineFormatted text={block.text} />
            </h4>
          );
        }
        if (block.type === 'code') {
          return (
            <pre
              key={idx}
              className="bg-slate-900 text-slate-100 rounded-lg p-4 font-mono text-xs leading-5 overflow-x-auto"
            >
              <code>{block.text}</code>
            </pre>
          );
        }
        if (block.type === 'list') {
          const Tag = block.ordered ? 'ol' : 'ul';
          return (
            <Tag
              key={idx}
              className={`${block.ordered ? 'list-decimal' : 'list-disc'} pl-5 space-y-1.5 text-sm text-slate-700 leading-relaxed`}
            >
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>
                  <InlineFormatted text={item} />
                </li>
              ))}
            </Tag>
          );
        }
        return (
          <p key={idx} className="text-sm text-slate-700 leading-relaxed">
            <InlineFormatted text={block.text} />
          </p>
        );
      })}
    </div>
  );
}

function InlineFormatted({ text }: { text: string }) {
  // Split inline code (`...`), bold (**...**), and markdown links ([label](url)) safely
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return (
    <>
      {tokens.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
          return (
            <code
              key={idx}
              className="px-1.5 py-0.5 mx-0.5 bg-slate-100 text-slate-800 rounded font-mono text-[12px]"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
          const inner = part.slice(2, -2);
          const innerParts = inner.split(/(`[^`]+`)/g);
          return (
            <strong key={idx} className="font-semibold text-slate-900">
              {innerParts.map((sub, subIdx) =>
                sub.startsWith('`') && sub.endsWith('`') && sub.length >= 2 ? (
                  <code
                    key={subIdx}
                    className="px-1 py-0.5 mx-0.5 bg-slate-100 text-slate-900 rounded font-mono text-[12px] font-medium"
                  >
                    {sub.slice(1, -1)}
                  </code>
                ) : (
                  <span key={subIdx}>{sub}</span>
                ),
              )}
            </strong>
          );
        }
        const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (linkMatch) {
          return (
            <span key={idx} className="font-medium text-blue-700">
              {linkMatch[1]} <span className="font-mono text-xs text-slate-500">({linkMatch[2]})</span>
            </span>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </>
  );
}

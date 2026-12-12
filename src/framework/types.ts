export type BuildTool = 'maven' | 'gradle';
export type JavaVersion = '17' | '21';
export type AutomationMode = 'appium-hybrid' | 'selenium-mobile-web';
export type ReportingTool = 'extent' | 'allure' | 'both';
export type ParallelMode = 'tests' | 'methods' | 'classes' | 'none';

export interface DeviceProfile {
  id: string;
  name: string;
  platform: 'android' | 'ios';
  platformVersion: string;
  deviceName: string;
  udid: string;
  systemPort?: number;
  wdaLocalPort?: number;
  browserName: string;
  viewportWidth: number;
  viewportHeight: number;
  enabled: boolean;
}

export interface CustomGeneratedFile {
  path: string;
  language: 'java' | 'xml' | 'json' | 'yaml' | 'groovy' | 'markdown';
  category: 'pages' | 'tests' | 'config';
  content: string;
  description: string;
}

export interface FrameworkConfigState {
  projectName: string;
  artifactId: string;
  groupId: string;
  basePackage: string;
  buildTool: BuildTool;
  javaVersion: JavaVersion;
  automationMode: AutomationMode;
  reportingTool: ReportingTool;
  parallelMode: ParallelMode;
  threadCount: number;
  explicitWaitSec: number;
  retryCount: number;
  serverScheme: 'http' | 'https';
  serverHost: string;
  serverPort: number;
  reuseHealthyServer: boolean;
  updateBaselines: boolean;
  redactSensitiveLogs: boolean;
  screenshotOnFailure: boolean;
  devices: DeviceProfile[];
  customFiles: CustomGeneratedFile[];
}

export interface GeneratedFile {
  path: string;
  language: 'java' | 'xml' | 'json' | 'yaml' | 'groovy' | 'markdown' | 'dockerfile';
  category: 'build' | 'config' | 'driver' | 'pages' | 'reporting' | 'tests' | 'ci' | 'unit';
  content: string;
  description: string;
}

export interface AuditInvariant {
  id: string;
  severity: 'high' | 'medium' | 'low';
  title: string;
  status: 'passed' | 'warning';
  detail: string;
  targetFile: string;
}

export interface SimulatedStepLog {
  timestamp: string;
  level: 'INFO' | 'PASS' | 'WARN' | 'FAIL';
  threadName: string;
  pageClass: string;
  message: string;
}

export interface SimulatedTestCase {
  id: string;
  suiteTestName: string;
  className: string;
  methodName: string;
  deviceName: string;
  platform: 'android' | 'ios';
  status: 'PASS' | 'FAIL' | 'SKIP' | 'RETRIED_PASS';
  durationMs: number;
  attempts: number;
  threadName: string;
  steps: SimulatedStepLog[];
  errorMessage?: string;
  stackTrace?: string;
  screenshotAttached: boolean;
}

export interface SimulatedTestRun {
  runId: string;
  startedAt: string;
  totalDurationMs: number;
  parallelMode: ParallelMode;
  threadCount: number;
  passed: number;
  failed: number;
  skipped: number;
  retried: number;
  testCases: SimulatedTestCase[];
}

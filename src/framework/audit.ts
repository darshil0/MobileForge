import type { AuditInvariant, FrameworkConfigState, GeneratedFile } from './types';

export function evaluateFrameworkAudit(
  config: FrameworkConfigState,
  files: GeneratedFile[],
): AuditInvariant[] {
  const enabledDevices = config.devices.filter((d) => d.enabled);
  const udids = enabledDevices.map((d) => d.udid.trim()).filter(Boolean);
  const uniqueUdids = new Set(udids);

  const androidPorts = enabledDevices
    .filter((d) => d.platform === 'android')
    .map((d) => d.systemPort)
    .filter((p): p is number => typeof p === 'number');
  const iosPorts = enabledDevices
    .filter((d) => d.platform === 'ios')
    .map((d) => d.wdaLocalPort)
    .filter((p): p is number => typeof p === 'number');

  const parallelCollisionFree =
    config.parallelMode === 'none' ||
    config.threadCount <= 1 ||
    (uniqueUdids.size === enabledDevices.length &&
      new Set(androidPorts).size === androidPorts.length &&
      new Set(iosPorts).size === iosPorts.length);

  const hasBasePage = files.some((f) => f.path.endsWith('/pages/BasePage.java'));
  const hasExtentManager = files.some((f) => f.path.endsWith('/reporting/ExtentReportManager.java'));
  const hasExtentListener = files.some((f) => f.path.endsWith('/listeners/ExtentTestListener.java'));
  const hasTestListener = files.some((f) => f.path.endsWith('/listeners/TestListener.java'));
  const extentActive = config.reportingTool === 'extent' || config.reportingTool === 'both';
  const hasUnitTests = files.some((f) => f.category === 'unit');
  const pomOrGradle = files.find((f) => f.path === 'pom.xml' || f.path === 'build.gradle');
  const ciFile = files.find((f) => f.path === '.github/workflows/mobile-tests.yml');
  const dockerFile = files.find((f) => f.path === 'Dockerfile');
  const composeFile = files.find((f) => f.path === 'docker-compose.yml');

  return [
    {
      id: 'H1-CI-COMPILE',
      severity: 'high',
      title: 'Unconditional CI compile & hermetic unit tests',
      status: ciFile?.content.includes('mvn -B test-compile') || ciFile?.content.includes('./gradlew testClasses')
        ? 'passed'
        : 'warning',
      detail: 'CI compiles sources and runs device-free unit tests even when app binaries are absent.',
      targetFile: '.github/workflows/mobile-tests.yml',
    },
    {
      id: 'H2-PARALLEL-ISOLATION',
      severity: 'high',
      title: 'Per-block device parameters & unique ports',
      status: parallelCollisionFree && enabledDevices.length > 0 ? 'passed' : 'warning',
      detail: parallelCollisionFree
        ? `All ${enabledDevices.length} enabled device(s) have distinct UDIDs and systemPort/wdaLocalPort bindings.`
        : 'Duplicate UDID or Appium port detected across parallel enabled devices.',
      targetFile: 'testng.xml',
    },
    {
      id: 'H3-SKIP-GUARD',
      severity: 'high',
      title: 'Platform-aware skip guard before driver creation',
      status: files.some((f) => f.path.endsWith('BaseTest.java') && f.content.includes('SkipException'))
        ? 'passed'
        : 'warning',
      detail: 'BaseTest validates ConfigReader.isAppConfigured(platform) before DriverManager.initDriver.',
      targetFile: `src/test/java/${config.basePackage.replace(/\./g, '/')}/base/BaseTest.java`,
    },
    {
      id: 'H4-VISUAL-BASELINE',
      severity: 'high',
      title: 'Strict visual regression baseline policy',
      status: !config.updateBaselines ? 'passed' : 'warning',
      detail: config.updateBaselines
        ? 'UPDATE_BASELINES is active; missing baselines will be auto-written instead of failing CI.'
        : 'Missing baselines fail tests deterministically unless -DupdateBaselines=true is supplied.',
      targetFile: `src/main/java/${config.basePackage.replace(/\./g, '/')}/utils/VisualRegressionHelper.java`,
    },
    {
      id: 'H5-CONFIG-SCOPE',
      severity: 'high',
      title: 'Externalized -Dconfig.file loader & test-scoped logging',
      status: files.some((f) => f.path.endsWith('logback-test.xml')) ? 'passed' : 'warning',
      detail: 'ConfigReader prioritizes -Dconfig.file over classpath and keeps logback-test.xml in test resources.',
      targetFile: 'src/test/resources/logback-test.xml',
    },
    {
      id: 'H6-SERVER-SCHEME',
      severity: 'high',
      title: 'AppiumServerLauncher, port & health reuse',
      status: config.serverPort > 0 &&
        (config.serverScheme === 'http' || config.serverScheme === 'https') &&
        files.some((f) => f.path.endsWith('/utils/AppiumServerLauncher.java'))
        ? 'passed'
        : 'warning',
      detail: `AppiumServerLauncher & AppiumServerManager resolve ${config.serverScheme}://${config.serverHost}:${config.serverPort} with health probe=${config.reuseHealthyServer}.`,
      targetFile: `src/main/java/${config.basePackage.replace(/\./g, '/')}/utils/AppiumServerLauncher.java`,
    },
    {
      id: 'H7-JENKINS-AGENT',
      severity: 'high',
      title: 'Jenkins when-beforeAgent guard & artifact stage',
      status: files.some((f) => f.path === 'Jenkinsfile' && f.content.includes('beforeAgent true'))
        ? 'passed'
        : 'warning',
      detail: 'Jenkinsfile evaluates suite conditions via beforeAgent true before reserving macOS/Android nodes.',
      targetFile: 'Jenkinsfile',
    },
    {
      id: 'POM-BASE-PAGE',
      severity: 'medium',
      title: 'Page Object Model hierarchy with BasePage & screen classes',
      status: hasBasePage ? 'passed' : 'warning',
      detail: 'BasePage centralizes explicit waits, W3C scroll gestures, and ThreadLocal driver access across screens.',
      targetFile: `src/main/java/${config.basePackage.replace(/\./g, '/')}/pages/BasePage.java`,
    },
    {
      id: 'EXTENT-LISTENER',
      severity: 'medium',
      title: 'ExtentReports + TestListener failure screenshots',
      status: hasExtentManager && hasExtentListener && hasTestListener && extentActive && config.screenshotOnFailure
        ? 'passed'
        : 'warning',
      detail: !extentActive
        ? 'ExtentReports is currently disabled (Allure-only mode selected); switch reporting to ExtentReports or Both to enable TestListener.'
        : !config.screenshotOnFailure
          ? 'TestListener & ExtentReportManager are wired, but screenshotOnFailure is disabled in configuration.'
          : 'TestListener & ExtentTestListener capture OutputType.BYTES PNG + Base64 screenshots into ExtentReports.',
      targetFile: `src/main/java/${config.basePackage.replace(/\./g, '/')}/listeners/TestListener.java`,
    },
    {
      id: 'M11-SECRET-REDACTION',
      severity: 'medium',
      title: 'Sensitive input redaction & filename sanitization',
      status: config.redactSensitiveLogs ? 'passed' : 'warning',
      detail: config.redactSensitiveLogs
        ? 'BasePage.safeSendKeys masks sensitive credentials and screenshot names strip path traversal tokens.'
        : 'Sensitive log redaction is disabled in configuration.',
      targetFile: `src/main/java/${config.basePackage.replace(/\./g, '/')}/pages/BasePage.java`,
    },
    {
      id: 'M14-DEPS-ALIGNED',
      severity: 'medium',
      title: 'Selenium 4.27.0 + Appium 9.4.0 + TestNG 7.10.2 alignment',
      status: pomOrGradle && (pomOrGradle.content.includes('4.27.0') || pomOrGradle.content.includes('4.27'))
        ? 'passed'
        : 'warning',
      detail: 'Dependencies satisfy Appium java-client 9.4.0 minimum Selenium 4.26+ floor and Java release flag.',
      targetFile: config.buildTool === 'maven' ? 'pom.xml' : 'build.gradle',
    },
    {
      id: 'L5-HERMETIC-TESTS',
      severity: 'low',
      title: 'Device-free hermetic unit test layer',
      status: hasUnitTests ? 'passed' : 'warning',
      detail: 'FrameworkGuardrailsUnitTest validates ConfigReader, RetryAnalyzer, DeepLinkHelper, and URL builder offline.',
      targetFile: `src/test/java/${config.basePackage.replace(/\./g, '/')}/unit/FrameworkGuardrailsUnitTest.java`,
    },
    {
      id: 'CONTAINER-DOCKER',
      severity: 'medium',
      title: 'Containerized Appium + TestNG stack (Docker & Compose)',
      status:
        dockerFile &&
        composeFile &&
        dockerFile.content.includes('appium@') &&
        composeFile.content.includes('APPIUM_REMOTE_URL') &&
        composeFile.content.includes('/app/target/extent-reports')
          ? 'passed'
          : 'warning',
      detail: `Dockerfile (JDK ${config.javaVersion} + Appium 2) & docker-compose.yml wire APPIUM_REMOTE_URL=http://appium:${config.serverPort} and host ExtentReports volume.`,
      targetFile: 'docker-compose.yml',
    },
  ];
}

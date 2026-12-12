import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_FRAMEWORK_CONFIG } from './defaults';
import { generateFrameworkFiles } from './generator';
import { evaluateFrameworkAudit } from './audit';
import { simulateTestNgRun } from './simulator';
import { buildExtentSparkHtml } from './extentHtml';

test('generator outputs Maven pom.xml with aligned Selenium 4.27 and Appium 9.4 dependencies', () => {
  const files = generateFrameworkFiles(DEFAULT_FRAMEWORK_CONFIG);
  const pom = files.find((f) => f.path === 'pom.xml');
  assert.ok(pom, 'pom.xml should be generated when buildTool=maven');
  assert.match(pom.content, /<selenium\.version>4\.27\.0<\/selenium\.version>/);
  assert.match(pom.content, /<appium\.version>9\.4\.0<\/appium\.version>/);
  assert.match(pom.content, /<extentreports\.version>5\.1\.2<\/extentreports\.version>/);
  assert.match(pom.content, /<scope>test<\/scope>/);
});

test('generator switches cleanly to Gradle when buildTool=gradle', () => {
  const files = generateFrameworkFiles({
    ...DEFAULT_FRAMEWORK_CONFIG,
    buildTool: 'gradle',
  });
  assert.equal(files.some((f) => f.path === 'pom.xml'), false);
  const gradle = files.find((f) => f.path === 'build.gradle');
  assert.ok(gradle, 'build.gradle should exist');
  assert.match(gradle.content, /JavaLanguageVersion\.of\(21\)/);
});

test('generator includes Page Object Model hierarchy and ExtentTestListener with screenshot capture', () => {
  const files = generateFrameworkFiles(DEFAULT_FRAMEWORK_CONFIG);
  const paths = files.map((f) => f.path);
  assert.ok(paths.some((p) => p.endsWith('/pages/BasePage.java')));
  assert.ok(paths.some((p) => p.endsWith('/pages/LoginPage.java')));
  assert.ok(paths.some((p) => p.endsWith('/pages/CatalogPage.java')));
  assert.ok(paths.some((p) => p.endsWith('/pages/CartCheckoutPage.java')));
  assert.ok(paths.some((p) => p.endsWith('/pages/SettingsPage.java')));

  const reportMgr = files.find((f) => f.path.endsWith('/reporting/ExtentReportManager.java'));
  assert.ok(reportMgr, 'ExtentReportManager.java should be generated');
  assert.match(reportMgr.content, /ExtentSparkReporter/);
  assert.match(reportMgr.content, /resolveScreenshotPath/);
  assert.match(reportMgr.content, /setSystemInfo/);

  const listener = files.find((f) => f.path.endsWith('/listeners/TestListener.java'));
  assert.ok(listener, 'TestListener.java should be generated');
  assert.match(listener.content, /OutputType\.BYTES/);
  assert.match(listener.content, /createScreenCaptureFromBase64String/);
  assert.match(listener.content, /IConfigurationListener/);
  assert.match(listener.content, /result\.wasRetried\(\)/);
  assert.match(listener.content, /DriverManager\.hasDriver\(\)/);
  assert.match(listener.content, /Files\.write\(screenshotFile, pngBytes\)/);
  assert.match(listener.content, /formatParametersSafely/);

  const baseTest = files.find((f) => f.path.endsWith('/base/BaseTest.java'));
  assert.ok(baseTest, 'BaseTest.java should be generated');
  assert.match(baseTest.content, /@Listeners\(\{TestListener\.class\}\)/);

  const testngXml = files.find((f) => f.path === 'testng.xml');
  assert.ok(testngXml);
  assert.match(testngXml.content, /com\.mobileforge\.qa\.listeners\.TestListener/);

  const allureOnlyFiles = generateFrameworkFiles({
    ...DEFAULT_FRAMEWORK_CONFIG,
    reportingTool: 'allure',
  });
  const allureBaseTest = allureOnlyFiles.find((f) => f.path.endsWith('/base/BaseTest.java'));
  assert.ok(allureBaseTest);
  assert.equal(/@Listeners/.test(allureBaseTest.content), false);
});

test('testng.xml isolates per-device parameters and thread count', () => {
  const files = generateFrameworkFiles({
    ...DEFAULT_FRAMEWORK_CONFIG,
    parallelMode: 'tests',
    threadCount: 4,
  });
  const xml = files.find((f) => f.path === 'testng.xml');
  assert.ok(xml);
  assert.match(xml.content, /parallel="tests" thread-count="4"/);
  assert.match(xml.content, /<parameter name="systemPort" value="8201"\/>/);
  assert.match(xml.content, /<parameter name="wdaLocalPort" value="8101"\/>/);
});

test('generator escapes user-provided XML values in Maven and TestNG files', () => {
  const config = {
    ...DEFAULT_FRAMEWORK_CONFIG,
    projectName: 'MobileForge <QA> & "Tests"',
    groupId: 'com.example & partners',
    artifactId: 'mobile <qa>',
    devices: [
      {
        ...DEFAULT_FRAMEWORK_CONFIG.devices[0],
        enabled: true,
        name: 'Pixel <QA> & "Pro"',
        deviceName: 'Pixel & Pro',
        platformVersion: '15.0 <preview>',
        udid: 'device & serial',
      },
    ],
  };
  const files = generateFrameworkFiles(config);
  const pom = files.find((f) => f.path === 'pom.xml');
  const testng = files.find((f) => f.path === 'testng.xml');

  assert.ok(pom);
  assert.match(pom.content, /<groupId>com\.example &amp; partners<\/groupId>/);
  assert.match(pom.content, /<artifactId>mobile &lt;qa&gt;<\/artifactId>/);
  assert.ok(testng);
  assert.match(testng.content, /name="MobileForge &lt;QA&gt; &amp; &quot;Tests&quot; Mobile Suite"/);
  assert.match(testng.content, /name="Pixel &lt;QA&gt; &amp; &quot;Pro&quot; \(ANDROID\)"/);
  assert.match(testng.content, /name="deviceName" value="Pixel &amp; Pro"/);
  assert.match(testng.content, /name="platformVersion" value="15\.0 &lt;preview&gt;"/);
  assert.match(testng.content, /name="udid" value="device &amp; serial"/);
});

test('audit catches parallel port collisions when two Android devices share systemPort', () => {
  const collidingConfig = {
    ...DEFAULT_FRAMEWORK_CONFIG,
    devices: [
      { ...DEFAULT_FRAMEWORK_CONFIG.devices[0], enabled: true, systemPort: 8201, udid: 'dev-1' },
      { ...DEFAULT_FRAMEWORK_CONFIG.devices[2], enabled: true, systemPort: 8201, udid: 'dev-2' },
    ],
  };
  const files = generateFrameworkFiles(collidingConfig);
  const audit = evaluateFrameworkAudit(collidingConfig, files);
  const parallelCheck = audit.find((a) => a.id === 'H2-PARALLEL-ISOLATION');
  assert.equal(parallelCheck?.status, 'warning');
});

test('simulator respects redactSensitiveLogs and reports failure screenshot attachment', () => {
  const run = simulateTestNgRun(DEFAULT_FRAMEWORK_CONFIG, 1);
  assert.ok(run.testCases.length >= 4);
  const authCase = run.testCases.find((tc) => tc.methodName === 'validCustomerCanSignInToCatalog');
  assert.ok(authCase?.steps.some((s) => s.message.includes('********')));
  const failCase = run.testCases.find((tc) => tc.status === 'FAIL');
  assert.ok(failCase?.screenshotAttached, 'Failed iOS checkout test should attach failure screenshot');
});

test('generator outputs Jenkinsfile with beforeAgent true and unconditional compile stage', () => {
  const files = generateFrameworkFiles(DEFAULT_FRAMEWORK_CONFIG);
  const jenkins = files.find((f) => f.path === 'Jenkinsfile');
  assert.ok(jenkins, 'Jenkinsfile should be generated');
  assert.match(jenkins.content, /beforeAgent true/);
  assert.match(jenkins.content, /mvn -B test-compile/);
  assert.match(jenkins.content, /APP_ARTIFACT_URL is required on main branch/);
});

test('high-severity invariants H1-H6 hold in generated code', () => {
  const singleDeviceConfig = {
    ...DEFAULT_FRAMEWORK_CONFIG,
    threadCount: 4,
    devices: [
      { ...DEFAULT_FRAMEWORK_CONFIG.devices[0], enabled: true },
      { ...DEFAULT_FRAMEWORK_CONFIG.devices[1], enabled: false },
    ],
  };
  const files = generateFrameworkFiles(singleDeviceConfig);
  const xml = files.find((f) => f.path === 'testng.xml');
  assert.ok(xml);
  assert.match(xml.content, /thread-count="1"/);

  const serverMgr = files.find((f) => f.path.endsWith('AppiumServerManager.java'));
  assert.ok(serverMgr);
  assert.match(serverMgr.content, /\.usingPort\(port\)/);

  const visual = files.find((f) => f.path.endsWith('VisualRegressionHelper.java'));
  assert.ok(visual);
  assert.match(visual.content, /ignoreTopPx/);

  const gitignore = files.find((f) => f.path === '.gitignore');
  assert.ok(gitignore);
  assert.match(gitignore.content, /apps\/\*\.apk/);
});

test('generator outputs complete documentation suite synced with build tool and changelog history', () => {
  const mavenFiles = generateFrameworkFiles(DEFAULT_FRAMEWORK_CONFIG);
  const pom = mavenFiles.find((f) => f.path === 'pom.xml');
  assert.match(pom?.content ?? '', /<version>2\.0\.0<\/version>/);

  const readme = mavenFiles.find((f) => f.path === 'README.md');
  assert.ok(readme, 'README.md should exist');
  assert.match(readme.content, /mvn -B test -Dtest=CatalogCheckoutTest/);
  assert.match(readme.content, /APPIUM_REMOTE_URL/);
  assert.match(readme.content, /APPIUM_NODE_BINARY/);
  assert.match(readme.content, /APPIUM_JS_PATH/);
  assert.match(readme.content, /AppiumServerLauncher/);
  assert.match(readme.content, /target\/extent-reports\/ExtentReport\.html/);
  assert.match(readme.content, /docs\/EXTENT_REPORTS\.md/);

  const arch = mavenFiles.find((f) => f.path === 'docs/ARCHITECTURE.md');
  assert.ok(arch, 'docs/ARCHITECTURE.md should exist');
  assert.match(arch.content, /Duration\.ZERO/);
  assert.match(arch.content, /VisualRegressionHelper/);

  const extentDoc = mavenFiles.find((f) => f.path === 'docs/EXTENT_REPORTS.md');
  assert.ok(extentDoc, 'docs/EXTENT_REPORTS.md should exist');
  assert.match(extentDoc.content, /target\/extent-reports\/screenshots/);
  assert.match(extentDoc.content, /result\.wasRetried\(\)/);

  const ciDoc = mavenFiles.find((f) => f.path === 'docs/CI_CD_AND_PARALLELISM.md');
  assert.ok(ciDoc, 'docs/CI_CD_AND_PARALLELISM.md should exist');
  assert.match(ciDoc.content, /beforeAgent true/);

  const changelog = mavenFiles.find((f) => f.path === 'CHANGELOG.md');
  assert.ok(changelog, 'CHANGELOG.md should exist');
  assert.match(changelog.content, /## \[2\.0\.0\] - 2026-12-12/);
  assert.match(changelog.content, /AppiumServerLauncher/);
  assert.match(changelog.content, /docker-compose\.yml/);
  assert.match(changelog.content, /isScreenshotOnFailure/);
  assert.match(changelog.content, /DisabledRetryAnalyzer/);
  assert.match(changelog.content, /## \[1\.9\.0\] - 2026-12-12/);
  assert.match(changelog.content, /## \[1\.0\.0\] - 2025-11-12/);

  const gradleFiles = generateFrameworkFiles({
    ...DEFAULT_FRAMEWORK_CONFIG,
    buildTool: 'gradle',
  });
  const gradleReadme = gradleFiles.find((f) => f.path === 'README.md');
  assert.match(gradleReadme?.content ?? '', /\.\/gradlew testClasses --no-daemon/);
});

test('TestListener integrates with ExtentReports and respects screenshotOnFailure config', () => {
  const files = generateFrameworkFiles(DEFAULT_FRAMEWORK_CONFIG);

  const testListener = files.find((f) => f.path.endsWith('/listeners/TestListener.java'));
  assert.ok(testListener, 'TestListener.java should be generated');
  assert.match(testListener.content, /implements ITestListener, ISuiteListener, IConfigurationListener/);
  assert.match(testListener.content, /ConfigReader\.isScreenshotOnFailure\(\)/);
  assert.match(testListener.content, /captureManualScreenshot/);
  assert.match(testListener.content, /captureStepScreenshot/);

  const extentListener = files.find((f) => f.path.endsWith('/listeners/ExtentTestListener.java'));
  assert.ok(extentListener);
  assert.match(extentListener.content, /public class ExtentTestListener extends TestListener/);

  const configReader = files.find((f) => f.path.endsWith('/config/ConfigReader.java'));
  assert.ok(configReader);
  assert.match(configReader.content, /isScreenshotOnFailure/);
  assert.match(configReader.content, /SCREENSHOT_ON_FAILURE/);

  const configJson = files.find((f) => f.path === 'src/test/resources/config.json');
  assert.ok(configJson);
  assert.match(configJson.content, /"screenshotOnFailure": true/);

  const runWithShots = simulateTestNgRun(DEFAULT_FRAMEWORK_CONFIG, 1);
  const htmlWithShots = buildExtentSparkHtml(runWithShots, DEFAULT_FRAMEWORK_CONFIG);
  assert.match(htmlWithShots, /ExtentSpark Execution Report/);
  assert.match(htmlWithShots, /data:image\/svg\+xml;utf8,/);

  const noShotsConfig = { ...DEFAULT_FRAMEWORK_CONFIG, screenshotOnFailure: false };
  const runWithoutShots = simulateTestNgRun(noShotsConfig, 2);
  const failedNoShot = runWithoutShots.testCases.find((tc) => tc.status === 'FAIL');
  assert.equal(failedNoShot?.screenshotAttached, false);
  const htmlWithoutShots = buildExtentSparkHtml(runWithoutShots, noShotsConfig);
  assert.match(htmlWithoutShots, /Failure screenshot disabled/);

  const transformer = files.find((f) => f.path.endsWith('/listeners/AnnotationTransformer.java'));
  assert.ok(transformer);
  assert.match(transformer.content, /DisabledRetryAnalyzer/);
});

test('AppiumServerLauncher starts and stops local Appium Node server around TestNG suites', () => {
  const files = generateFrameworkFiles(DEFAULT_FRAMEWORK_CONFIG);

  const launcher = files.find((f) => f.path.endsWith('/utils/AppiumServerLauncher.java'));
  assert.ok(launcher, 'AppiumServerLauncher.java should be generated');
  assert.match(launcher.content, /AppiumDriverLocalService/);
  assert.match(launcher.content, /AppiumServiceBuilder/);
  assert.match(launcher.content, /public static synchronized URL startServer\(\)/);
  assert.match(launcher.content, /public static synchronized void stopServer\(\)/);
  assert.match(launcher.content, /APPIUM_NODE_BINARY/);
  assert.match(launcher.content, /APPIUM_JS_PATH/);
  assert.match(launcher.content, /\.usingPort\(port\)/);
  assert.match(launcher.content, /startedByLauncher/);
  assert.equal(/SESSION_OVERRIDE/.test(launcher.content), false);

  const baseTest = files.find((f) => f.path.endsWith('/base/BaseTest.java'));
  assert.ok(baseTest);
  assert.match(baseTest.content, /@BeforeSuite\(alwaysRun = true\)/);
  assert.match(baseTest.content, /AppiumServerLauncher\.startServer\(\)/);
  assert.match(baseTest.content, /@AfterSuite\(alwaysRun = true\)/);
  assert.match(baseTest.content, /AppiumServerLauncher\.stopServer\(\)/);

  const serverMgr = files.find((f) => f.path.endsWith('/driver/AppiumServerManager.java'));
  assert.ok(serverMgr);
  assert.match(serverMgr.content, /AppiumServerLauncher\.isRunning\(\)/);
  assert.match(serverMgr.content, /AppiumServerLauncher\.stopServer\(\)/);

  const archDoc = files.find((f) => f.path === 'docs/ARCHITECTURE.md');
  assert.ok(archDoc);
  assert.match(archDoc.content, /AppiumServerLauncher/);
});

test('Dockerfile and docker-compose.yml support containerized Appium and TestNG suites for Maven and Gradle', () => {
  const mavenFiles = generateFrameworkFiles(DEFAULT_FRAMEWORK_CONFIG);
  const dockerfile = mavenFiles.find((f) => f.path === 'Dockerfile');
  assert.ok(dockerfile, 'Dockerfile should be generated');
  assert.match(dockerfile.content, /FROM maven:3\.9\.9-eclipse-temurin-21/);
  assert.match(dockerfile.content, /appium driver install uiautomator2/);
  assert.match(dockerfile.content, /APPIUM_NODE_BINARY=\/usr\/bin\/node/);
  assert.match(dockerfile.content, /APPIUM_JS_PATH=\/usr\/lib\/node_modules\/appium\/build\/lib\/main\.js/);
  assert.match(dockerfile.content, /mvn -B test-compile/);
  assert.match(dockerfile.content, /EXPOSE 4723/);

  const compose = mavenFiles.find((f) => f.path === 'docker-compose.yml');
  assert.ok(compose, 'docker-compose.yml should be generated');
  assert.match(compose.content, /appium:/);
  assert.match(compose.content, /http:\/\/127\.0\.0\.1:4723\/status/);
  assert.match(compose.content, /APPIUM_REMOTE_URL: "http:\/\/appium:4723"/);
  assert.match(compose.content, /\.\/target\/extent-reports:\/app\/target\/extent-reports/);
  assert.match(compose.content, /unit-tests:/);
  assert.match(compose.content, /android-emulator:/);

  const audit = evaluateFrameworkAudit(DEFAULT_FRAMEWORK_CONFIG, mavenFiles);
  const containerCheck = audit.find((a) => a.id === 'CONTAINER-DOCKER');
  assert.equal(containerCheck?.status, 'passed');

  const gradleFiles = generateFrameworkFiles({
    ...DEFAULT_FRAMEWORK_CONFIG,
    buildTool: 'gradle',
    javaVersion: '17',
    serverPort: 4725,
  });
  const gradleDockerfile = gradleFiles.find((f) => f.path === 'Dockerfile');
  assert.ok(gradleDockerfile);
  assert.match(gradleDockerfile.content, /FROM gradle:8\.11\.1-jdk17/);
  assert.match(gradleDockerfile.content, /gradle testClasses --no-daemon/);
  assert.match(gradleDockerfile.content, /EXPOSE 4725/);

  const gradleCompose = gradleFiles.find((f) => f.path === 'docker-compose.yml');
  assert.ok(gradleCompose);
  assert.match(gradleCompose.content, /APPIUM_REMOTE_URL: "http:\/\/appium:4725"/);
  assert.match(gradleCompose.content, /gradle test -DsuiteXmlFile=/);

  const readme = mavenFiles.find((f) => f.path === 'README.md');
  assert.match(readme?.content ?? '', /docker compose up --build/);
  const ciDoc = mavenFiles.find((f) => f.path === 'docs/CI_CD_AND_PARALLELISM.md');
  assert.match(ciDoc?.content ?? '', /Dockerfile/);
  assert.match(ciDoc?.content ?? '', /docker-compose\.yml/);
});

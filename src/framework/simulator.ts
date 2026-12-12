import type {
  DeviceProfile,
  FrameworkConfigState,
  SimulatedStepLog,
  SimulatedTestCase,
  SimulatedTestRun,
} from './types';

function formatClockOffset(offsetMs: number): string {
  const totalSec = Math.floor(offsetMs / 1000);
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  const ms = String(offsetMs % 1000).padStart(3, '0');
  return `00:${mins}:${secs}.${ms}`;
}

export function simulateTestNgRun(config: FrameworkConfigState, runIndex = 1): SimulatedTestRun {
  const enabledDevices = config.devices.filter((d) => d.enabled);
  const devices: DeviceProfile[] =
    enabledDevices.length > 0 ? enabledDevices : config.devices.slice(0, 1);

  const testCases: SimulatedTestCase[] = [];
  let maxDuration = 0;

  devices.forEach((device, idx) => {
    const threadId = config.parallelMode === 'none' ? 1 : (idx % Math.max(1, config.threadCount)) + 1;
    const threadName = `TestNG-test=${device.name}-${threadId}`;
    const suiteTestName = `${device.name} (${device.platform.toUpperCase()})`;

    // 1. SmokeTest
    const smokeSteps: SimulatedStepLog[] = [
      ...(idx === 0 && config.automationMode === 'appium-hybrid'
        ? [
            {
              timestamp: formatClockOffset(45),
              level: 'INFO' as const,
              threadName: 'TestNG-suite-1',
              pageClass: 'AppiumServerLauncher',
              message: `Started Appium Node server at ${config.serverScheme}://${config.serverHost}:${config.serverPort} (reuseHealthyServer=${config.reuseHealthyServer})`,
            },
          ]
        : []),
      {
        timestamp: formatClockOffset(120 + idx * 40),
        level: 'INFO',
        threadName,
        pageClass: 'BaseTest',
        message: `ConfigReader.isAppConfigured(${device.platform}) -> true; starting ${device.platform} session (${device.udid})`,
      },
      {
        timestamp: formatClockOffset(940 + idx * 50),
        level: 'PASS',
        threadName,
        pageClass: 'SmokeTest',
        message: `Verified ThreadLocal driver active on ${device.deviceName}`,
      },
    ];
    testCases.push({
      id: `${device.id}-smoke-${runIndex}`,
      suiteTestName,
      className: 'SmokeTest',
      methodName: 'verifyActiveSessionAndConfig',
      deviceName: device.name,
      platform: device.platform,
      status: 'PASS',
      durationMs: 1120 + idx * 140,
      attempts: 1,
      threadName,
      steps: smokeSteps,
      screenshotAttached: false,
    });

    // 2. MobileAuthTest - validCustomerCanSignInToCatalog
    const authPassSteps: SimulatedStepLog[] = [
      {
        timestamp: formatClockOffset(1300 + idx * 60),
        level: 'INFO',
        threadName,
        pageClass: 'LoginPage',
        message: `Type 'qa.customer@mobileforge.example' into [Email Input]`,
      },
      {
        timestamp: formatClockOffset(1640 + idx * 60),
        level: 'INFO',
        threadName,
        pageClass: 'LoginPage',
        message: config.redactSensitiveLogs
          ? `Type '********' into [Password Input]`
          : `Type 'SecureMobile#2026' into [Password Input]`,
      },
      {
        timestamp: formatClockOffset(2050 + idx * 70),
        level: 'INFO',
        threadName,
        pageClass: 'LoginPage',
        message: `Tap on [Sign In Button]`,
      },
      {
        timestamp: formatClockOffset(3120 + idx * 90),
        level: 'PASS',
        threadName,
        pageClass: 'CatalogPage',
        message: `CatalogPage loaded with cart count = 0`,
      },
    ];
    testCases.push({
      id: `${device.id}-auth-${runIndex}`,
      suiteTestName,
      className: 'MobileAuthTest',
      methodName: 'validCustomerCanSignInToCatalog',
      deviceName: device.name,
      platform: device.platform,
      status: 'PASS',
      durationMs: 2480 + idx * 180,
      attempts: 1,
      threadName,
      steps: authPassSteps,
      screenshotAttached: false,
    });

    // 3. CatalogCheckoutTest - demonstrates retry or failure screenshot capture cleanly
    const isIosFailureScenario = device.platform === 'ios';
    if (isIosFailureScenario) {
      const failSteps: SimulatedStepLog[] = [
        {
          timestamp: formatClockOffset(3400),
          level: 'INFO',
          threadName,
          pageClass: 'LoginPage',
          message: `Type 'qa.customer@mobileforge.example' into [Email Input]`,
        },
        {
          timestamp: formatClockOffset(3900),
          level: 'INFO',
          threadName,
          pageClass: 'CatalogPage',
          message: `Scroll catalog to product [Studio Wireless Headset]`,
        },
        {
          timestamp: formatClockOffset(5200),
          level: 'INFO',
          threadName,
          pageClass: 'CartCheckoutPage',
          message: `Type 'MOBILE15' into [Promo Code Input]`,
        },
        {
          timestamp: formatClockOffset(5200 + config.explicitWaitSec * 1000),
          level: 'FAIL',
          threadName,
          pageClass: 'CartCheckoutPage',
          message: `TimeoutException after ${config.explicitWaitSec}s waiting for visibility of [By.id: com.mobileforge.shop:id/txt_order_confirmed]`,
        },
        {
          timestamp: formatClockOffset(5240 + config.explicitWaitSec * 1000),
          level: config.screenshotOnFailure ? 'INFO' : 'WARN',
          threadName,
          pageClass: 'TestListener',
          message: config.screenshotOnFailure
            ? `Captured failure screenshot -> target/extent-reports/screenshots/userCanScrollCatalogAndCompleteCheckout_${device.name.replace(/[^a-zA-Z0-9._-]/g, '_')}.png (Base64 embedded in ExtentReports)`
            : `Failure screenshot skipped (ConfigReader.isScreenshotOnFailure() == false)`,
        },
      ];
      testCases.push({
        id: `${device.id}-checkout-${runIndex}`,
        suiteTestName,
        className: 'CatalogCheckoutTest',
        methodName: 'userCanScrollCatalogAndCompleteCheckout',
        deviceName: device.name,
        platform: device.platform,
        status: 'FAIL',
        durationMs: 4200 + config.explicitWaitSec * 1000,
        attempts: 1 + config.retryCount,
        threadName,
        steps: failSteps,
        errorMessage: `org.openqa.selenium.TimeoutException: Expected condition failed: waiting for visibility of element located by By.id: com.mobileforge.shop:id/txt_order_confirmed (tried for ${config.explicitWaitSec} second(s) with 500 milliseconds interval)`,
        stackTrace: `org.openqa.selenium.TimeoutException: Expected condition failed: waiting for visibility of element located by By.id: com.mobileforge.shop:id/txt_order_confirmed
\tat org.openqa.selenium.support.ui.WebDriverWait.timeoutException(WebDriverWait.java:84)
\tat ${config.basePackage}.pages.BasePage.waitForVisible(BasePage.java:39)
\tat ${config.basePackage}.pages.CartCheckoutPage.isOrderConfirmed(CartCheckoutPage.java:25)
\tat ${config.basePackage}.tests.CatalogCheckoutTest.userCanScrollCatalogAndCompleteCheckout(CatalogCheckoutTest.java:20)`,
        screenshotAttached: config.screenshotOnFailure,
      });
    } else {
      const retried = config.retryCount > 0;
      const checkoutSteps: SimulatedStepLog[] = [
        {
          timestamp: formatClockOffset(3550),
          level: 'INFO',
          threadName,
          pageClass: 'CatalogPage',
          message: `Scroll catalog to product [Studio Wireless Headset]`,
        },
        ...(retried
          ? [
              {
                timestamp: formatClockOffset(4620),
                level: 'WARN' as const,
                threadName,
                pageClass: 'RetryAnalyzer',
                message: `StaleElementReferenceException caught on attempt 1; retrying under isolated key`,
              },
            ]
          : []),
        {
          timestamp: formatClockOffset(5940),
          level: 'PASS',
          threadName,
          pageClass: 'CartCheckoutPage',
          message: `Promo 'MOBILE15' applied; order confirmation rendered`,
        },
      ];
      testCases.push({
        id: `${device.id}-checkout-${runIndex}`,
        suiteTestName,
        className: 'CatalogCheckoutTest',
        methodName: 'userCanScrollCatalogAndCompleteCheckout',
        deviceName: device.name,
        platform: device.platform,
        status: retried ? 'RETRIED_PASS' : 'PASS',
        durationMs: retried ? 5840 : 3980,
        attempts: retried ? 2 : 1,
        threadName,
        steps: checkoutSteps,
        screenshotAttached: false,
      });
    }

    const deviceTotal = testCases
      .filter((tc) => tc.deviceName === device.name)
      .reduce((acc, tc) => acc + tc.durationMs, 0);
    if (deviceTotal > maxDuration) {
      maxDuration = deviceTotal;
    }
  });

  const passed = testCases.filter((t) => t.status === 'PASS' || t.status === 'RETRIED_PASS').length;
  const failed = testCases.filter((t) => t.status === 'FAIL').length;
  const skipped = testCases.filter((t) => t.status === 'SKIP').length;
  const retried = testCases.filter((t) => t.status === 'RETRIED_PASS').length;

  const totalDurationMs =
    config.parallelMode === 'none' || config.threadCount <= 1
      ? testCases.reduce((sum, tc) => sum + tc.durationMs, 0)
      : maxDuration;

  return {
    runId: `RUN-${String(runIndex).padStart(3, '0')}`,
    startedAt: new Date().toISOString(),
    totalDurationMs,
    parallelMode: config.parallelMode,
    threadCount: config.threadCount,
    passed,
    failed,
    skipped,
    retried,
    testCases,
  };
}

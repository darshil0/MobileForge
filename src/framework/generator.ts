import type { DeviceProfile, FrameworkConfigState, GeneratedFile } from './types';

function packageToPath(pkg: string): string {
  const sanitized = pkg.trim().replace(/[^a-zA-Z0-9.]/g, '') || 'com.mobileforge.qa';
  return sanitized.replace(/\./g, '/');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildPomXml(config: FrameworkConfigState): string {
  const allureDeps =
    config.reportingTool === 'allure' || config.reportingTool === 'both'
      ? `
        <dependency>
            <groupId>io.qameta.allure</groupId>
            <artifactId>allure-testng</artifactId>
            <version>\${allure.version}</version>
        </dependency>`
      : '';

  const extentDeps =
    config.reportingTool === 'extent' || config.reportingTool === 'both'
      ? `
        <dependency>
            <groupId>com.aventstack</groupId>
            <artifactId>extentreports</artifactId>
            <version>\${extentreports.version}</version>
        </dependency>`
      : '';

  const appiumDep =
    config.automationMode === 'appium-hybrid'
      ? `
        <dependency>
            <groupId>io.appium</groupId>
            <artifactId>java-client</artifactId>
            <version>\${appium.version}</version>
        </dependency>`
      : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <groupId>${escapeXml(config.groupId)}</groupId>
    <artifactId>${escapeXml(config.artifactId)}</artifactId>
    <version>2.0.0</version>
    <packaging>jar</packaging>

    <properties>
        <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
        <java.version>${config.javaVersion}</java.version>
        <selenium.version>4.27.0</selenium.version>
        <appium.version>9.4.0</appium.version>
        <testng.version>7.10.2</testng.version>
        <extentreports.version>5.1.2</extentreports.version>
        <allure.version>2.29.0</allure.version>
        <gson.version>2.11.0</gson.version>
        <assertj.version>3.26.3</assertj.version>
        <logback.version>1.5.12</logback.version>
        <suiteXmlFile>testng.xml</suiteXmlFile>
    </properties>

    <dependencies>
        <dependency>
            <groupId>org.seleniumhq.selenium</groupId>
            <artifactId>selenium-java</artifactId>
            <version>\${selenium.version}</version>
        </dependency>${appiumDep}
        <dependency>
            <groupId>org.testng</groupId>
            <artifactId>testng</artifactId>
            <version>\${testng.version}</version>
        </dependency>${extentDeps}${allureDeps}
        <dependency>
            <groupId>com.google.code.gson</groupId>
            <artifactId>gson</artifactId>
            <version>\${gson.version}</version>
        </dependency>
        <dependency>
            <groupId>org.slf4j</groupId>
            <artifactId>slf4j-api</artifactId>
            <version>2.0.16</version>
        </dependency>
        <dependency>
            <groupId>ch.qos.logback</groupId>
            <artifactId>logback-classic</artifactId>
            <version>\${logback.version}</version>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>org.assertj</groupId>
            <artifactId>assertj-core</artifactId>
            <version>\${assertj.version}</version>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.apache.maven.plugins</groupId>
                <artifactId>maven-compiler-plugin</artifactId>
                <version>3.13.0</version>
                <configuration>
                    <release>\${java.version}</release>
                </configuration>
            </plugin>
            <plugin>
                <groupId>org.apache.maven.plugins</groupId>
                <artifactId>maven-surefire-plugin</artifactId>
                <version>3.5.2</version>
                <configuration>
                    <suiteXmlFiles>
                        <suiteXmlFile>\${suiteXmlFile}</suiteXmlFile>
                    </suiteXmlFiles>
                    <systemPropertyVariables>
                        <config.file>\${config.file}</config.file>
                        <updateBaselines>\${updateBaselines}</updateBaselines>
                    </systemPropertyVariables>
                </configuration>
            </plugin>
        </plugins>
    </build>
</project>
`;
}

function buildGradleFiles(config: FrameworkConfigState): GeneratedFile[] {
  const appiumLine =
    config.automationMode === 'appium-hybrid'
      ? `    implementation 'io.appium:java-client:9.4.0'\n`
      : '';
  const extentLine =
    config.reportingTool === 'extent' || config.reportingTool === 'both'
      ? `    implementation 'com.aventstack:extentreports:5.1.2'\n`
      : '';
  const allureLine =
    config.reportingTool === 'allure' || config.reportingTool === 'both'
      ? `    implementation 'io.qameta.allure:allure-testng:2.29.0'\n`
      : '';

  return [
    {
      path: 'build.gradle',
      language: 'groovy',
      category: 'build',
      description: 'Gradle build script with Selenium 4.27.0, Appium 9.4.0, TestNG 7.10.2, and ExtentReports.',
      content: `plugins {
    id 'java'
}

group = '${config.groupId}'
version = '2.0.0'

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(${config.javaVersion})
    }
}

repositories {
    mavenCentral()
}

dependencies {
    implementation 'org.seleniumhq.selenium:selenium-java:4.27.0'
${appiumLine}    implementation 'org.testng:testng:7.10.2'
${extentLine}${allureLine}    implementation 'com.google.code.gson:gson:2.11.0'
    implementation 'org.slf4j:slf4j-api:2.0.16'

    testImplementation 'ch.qos.logback:logback-classic:1.5.12'
    testImplementation 'org.assertj:assertj-core:3.26.3'
}

tasks.withType(Test).configureEach {
    useTestNG {
        suites System.getProperty('suiteXmlFile', 'testng.xml')
    }
    systemProperty 'config.file', System.getProperty('config.file', '')
    systemProperty 'updateBaselines', System.getProperty('updateBaselines', '${config.updateBaselines}')
}
`,
    },
    {
      path: 'settings.gradle',
      language: 'groovy',
      category: 'build',
      description: 'Gradle project settings.',
      content: `rootProject.name = '${config.artifactId}'\n`,
    },
  ];
}

function buildTestngXml(config: FrameworkConfigState): string {
  const enabledDevices = config.devices.filter((d) => d.enabled);
  const devicesToRender = enabledDevices.length > 0 ? enabledDevices : config.devices.slice(0, 1);

  const effectiveThreads =
    config.parallelMode === 'tests' && devicesToRender.length <= 1
      ? 1
      : Math.max(1, config.threadCount);

  const parallelAttr =
    config.parallelMode === 'none'
      ? ''
      : ` parallel="${config.parallelMode}" thread-count="${effectiveThreads}"`;

  const listeners: string[] = [
    `        <listener class-name="${escapeXml(config.basePackage)}.listeners.AnnotationTransformer"/>`,
  ];
  if (config.reportingTool === 'extent' || config.reportingTool === 'both') {
    listeners.push(
      `        <listener class-name="${escapeXml(config.basePackage)}.listeners.TestListener"/>`,
    );
  }
  if (config.reportingTool === 'allure' || config.reportingTool === 'both') {
    listeners.push(`        <listener class-name="io.qameta.allure.testng.AllureTestNg"/>`);
  }

  const testBlocks = devicesToRender
    .map((device: DeviceProfile) => {
      const portParam =
        device.platform === 'android'
          ? `        <parameter name="systemPort" value="${device.systemPort ?? 8201}"/>`
          : `        <parameter name="wdaLocalPort" value="${device.wdaLocalPort ?? 8101}"/>`;
      const automationName =
        device.platform === 'android' ? 'UiAutomator2' : 'XCUITest';

      return `    <test name="${escapeXml(device.name)} (${device.platform.toUpperCase()})">
        <parameter name="platform" value="${device.platform}"/>
        <parameter name="deviceName" value="${escapeXml(device.deviceName)}"/>
        <parameter name="platformVersion" value="${escapeXml(device.platformVersion)}"/>
        <parameter name="udid" value="${escapeXml(device.udid)}"/>
        <parameter name="browserName" value="${escapeXml(device.browserName)}"/>
        <parameter name="automationName" value="${automationName}"/>
${portParam}
        <classes>
            <class name="${escapeXml(config.basePackage)}.tests.SmokeTest"/>
            <class name="${escapeXml(config.basePackage)}.tests.MobileAuthTest"/>
            <class name="${escapeXml(config.basePackage)}.tests.CatalogCheckoutTest"/>
        </classes>
    </test>`;
    })
    .join('\n\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE suite SYSTEM "https://testng.org/testng-1.0.dtd">
<suite name="${escapeXml(config.projectName)} Mobile Suite"${parallelAttr}>
    <listeners>
${listeners.join('\n')}
    </listeners>

${testBlocks}
</suite>
`;
}

function buildConfigJson(config: FrameworkConfigState): string {
  const payload = {
    automationMode: config.automationMode,
    server: {
      scheme: config.serverScheme,
      host: config.serverHost,
      port: config.serverPort,
      reuseHealthyServer: config.reuseHealthyServer,
    },
    timeouts: {
      explicitWaitSec: config.explicitWaitSec,
      implicitWaitSec: 0,
      commandTimeoutSec: 60,
    },
    execution: {
      retryCount: config.retryCount,
      updateBaselines: config.updateBaselines,
      redactSensitiveLogs: config.redactSensitiveLogs,
      screenshotOnFailure: config.screenshotOnFailure,
    },
    platforms: {
      android: {
        appPath: 'apps/android/mobileforge-demo.apk',
        appPackage: 'com.mobileforge.shop',
        appActivity: 'com.mobileforge.shop.MainActivity',
        mobileWebUrl: 'https://shop.mobileforge.example',
      },
      ios: {
        appPath: 'apps/ios/MobileForgeDemo.app',
        bundleId: 'com.mobileforge.shop.ios',
        mobileWebUrl: 'https://shop.mobileforge.example',
      },
    },
    devices: config.devices,
  };
  return JSON.stringify(payload, null, 2) + '\n';
}

function buildConfigReaderJava(config: FrameworkConfigState): string {
  const pkg = config.basePackage;
  return `package ${pkg}.config;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.Set;

/**
 * Thread-safe configuration loader prioritizing -D system properties,
 * then environment variables, then externalized -Dconfig.file JSON,
 * with UTF-8 classpath fallback.
 */
public final class ConfigReader {

    private static final Logger log = LoggerFactory.getLogger(ConfigReader.class);
    private static final Set<String> PLACEHOLDER_MARKERS = Set.of(
            "com.example", "placeholder", "path/to/", "your_app", "changeme"
    );
    private static volatile JsonObject rootConfig;

    private ConfigReader() {
    }

    public static JsonObject getConfig() {
        if (rootConfig == null) {
            synchronized (ConfigReader.class) {
                if (rootConfig == null) {
                    rootConfig = loadConfig();
                }
            }
        }
        return rootConfig;
    }

    static synchronized void reloadForTest() {
        rootConfig = loadConfig();
    }

    private static JsonObject loadConfig() {
        String externalPath = System.getProperty("config.file", "").trim();
        if (!externalPath.isEmpty()) {
            Path path = Path.of(externalPath);
            if (Files.exists(path)) {
                try (InputStream in = Files.newInputStream(path);
                     InputStreamReader reader = new InputStreamReader(in, StandardCharsets.UTF_8)) {
                    return JsonParser.parseReader(reader).getAsJsonObject();
                } catch (Exception ex) {
                    throw new IllegalStateException("Failed to parse -Dconfig.file: " + externalPath, ex);
                }
            }
            throw new IllegalStateException("Specified -Dconfig.file does not exist: " + externalPath);
        }

        try (InputStream stream = ConfigReader.class.getClassLoader().getResourceAsStream("config.json")) {
            if (stream == null) {
                throw new IllegalStateException("config.json not found on classpath and -Dconfig.file not set");
            }
            try (InputStreamReader reader = new InputStreamReader(stream, StandardCharsets.UTF_8)) {
                return JsonParser.parseReader(reader).getAsJsonObject();
            }
        } catch (IOException ex) {
            throw new IllegalStateException("Failed reading config.json from classpath", ex);
        }
    }

    public static String resolveSetting(String sysProp, String envVar, String defaultValue) {
        String propVal = System.getProperty(sysProp);
        if (propVal != null && !propVal.isBlank()) {
            return propVal.trim();
        }
        String envVal = System.getenv(envVar);
        if (envVal != null && !envVal.isBlank()) {
            return envVal.trim();
        }
        return defaultValue;
    }

    public static int getIntSetting(String sysProp, String envVar, int fallback) {
        String raw = resolveSetting(sysProp, envVar, "");
        if (raw.isEmpty()) {
            return fallback;
        }
        try {
            return Integer.parseInt(raw);
        } catch (NumberFormatException ex) {
            log.warn("Invalid integer '{}' for property '{}'; falling back to {}", raw, sysProp, fallback, ex);
            return fallback;
        }
    }

    public static int getExplicitWaitSec() {
        int jsonDefault = getConfig().getAsJsonObject("timeouts").get("explicitWaitSec").getAsInt();
        return getIntSetting("explicitWaitSec", "EXPLICIT_WAIT_SEC", jsonDefault);
    }

    public static int getRetryCount() {
        int jsonDefault = getConfig().getAsJsonObject("execution").get("retryCount").getAsInt();
        return getIntSetting("retryCount", "RETRY_COUNT", jsonDefault);
    }

    public static boolean isUpdateBaselinesEnabled() {
        boolean jsonDefault = getConfig().getAsJsonObject("execution").get("updateBaselines").getAsBoolean();
        return Boolean.parseBoolean(resolveSetting("updateBaselines", "UPDATE_BASELINES", String.valueOf(jsonDefault)));
    }

    public static boolean isSensitiveRedactionEnabled() {
        return getConfig().getAsJsonObject("execution").get("redactSensitiveLogs").getAsBoolean();
    }

    public static boolean isScreenshotOnFailure() {
        JsonObject execution = getConfig().getAsJsonObject("execution");
        boolean jsonDefault = !execution.has("screenshotOnFailure")
                || execution.get("screenshotOnFailure").getAsBoolean();
        return Boolean.parseBoolean(
                resolveSetting("screenshotOnFailure", "SCREENSHOT_ON_FAILURE", String.valueOf(jsonDefault)));
    }

    public static String getPlatformCapability(String platform, String key) {
        if (platform == null || platform.isBlank()) {
            return "";
        }
        JsonObject platforms = getConfig().getAsJsonObject("platforms");
        String normalized = platform.toLowerCase(Locale.ROOT);
        if (!platforms.has(normalized)) {
            return "";
        }
        JsonElement el = platforms.getAsJsonObject(normalized).get(key);
        return el != null && !el.isJsonNull() ? el.getAsString() : "";
    }

    public static boolean isAppConfigured(String platform) {
        String mode = resolveSetting("automationMode", "AUTOMATION_MODE",
                getConfig().get("automationMode").getAsString());
        if ("selenium-mobile-web".equalsIgnoreCase(mode)) {
            String url = getPlatformCapability(platform, "mobileWebUrl");
            return !url.isBlank() && !looksLikePlaceholder(url);
        }
        String identifierKey = "ios".equalsIgnoreCase(platform) ? "bundleId" : "appPackage";
        String appId = getPlatformCapability(platform, identifierKey);
        String appPath = getPlatformCapability(platform, "appPath");
        boolean idValid = !appId.isBlank() && !looksLikePlaceholder(appId);
        boolean pathValid = !appPath.isBlank() && !looksLikePlaceholder(appPath) && Files.exists(Path.of(appPath));
        return idValid || pathValid;
    }

    public static boolean looksLikePlaceholder(String value) {
        if (value == null || value.isBlank()) {
            return true;
        }
        String lower = value.toLowerCase(Locale.ROOT);
        for (String marker : PLACEHOLDER_MARKERS) {
            if (lower.contains(marker)) {
                return true;
            }
        }
        return false;
    }
}
`;
}

function buildAppiumServerManagerJava(config: FrameworkConfigState): string {
  const pkg = config.basePackage;
  return `package ${pkg}.driver;

import ${pkg}.config.ConfigReader;
import ${pkg}.utils.AppiumServerLauncher;
import com.google.gson.JsonObject;
import io.appium.java_client.service.local.AppiumDriverLocalService;
import io.appium.java_client.service.local.AppiumServiceBuilder;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.net.HttpURLConnection;
import java.net.MalformedURLException;
import java.net.URI;
import java.net.URL;

/**
 * Resolves local or remote Selenium/Appium server URLs honoring scheme, host,
 * configured port (via usingPort), and optional health-probe reuse.
 */
public final class AppiumServerManager {

    private static final Logger log = LoggerFactory.getLogger(AppiumServerManager.class);
    private static volatile URL cachedServerUrl;
    private static volatile AppiumDriverLocalService localService;

    private AppiumServerManager() {
    }

    public static synchronized URL getServerUrl() {
        String remoteOverride = ConfigReader.resolveSetting("remoteUrl", "APPIUM_REMOTE_URL", "");
        if (!remoteOverride.isEmpty()) {
            return parseUrl(remoteOverride);
        }

        if (AppiumServerLauncher.isRunning()) {
            return AppiumServerLauncher.getServerUrl();
        }

        if (cachedServerUrl != null) {
            return cachedServerUrl;
        }

        JsonObject server = ConfigReader.getConfig().getAsJsonObject("server");
        String scheme = ConfigReader.resolveSetting("serverScheme", "APPIUM_SCHEME", server.get("scheme").getAsString());
        String host = ConfigReader.resolveSetting("serverHost", "APPIUM_HOST", server.get("host").getAsString());
        int port = ConfigReader.getIntSetting("serverPort", "APPIUM_PORT", server.get("port").getAsInt());
        boolean reuseHealthy = server.get("reuseHealthyServer").getAsBoolean();

        String baseUrl = String.format("%s://%s:%d", scheme, host, port);
        if (reuseHealthy && isServerHealthy(baseUrl + "/status")) {
            log.info("Reusing healthy server endpoint at {}", baseUrl);
            cachedServerUrl = parseUrl(baseUrl);
            return cachedServerUrl;
        }

        if ("http".equalsIgnoreCase(scheme) && ("127.0.0.1".equals(host) || "localhost".equalsIgnoreCase(host))) {
            AppiumDriverLocalService service = new AppiumServiceBuilder()
                    .withIPAddress(host)
                    .usingPort(port)
                    .build();
            service.start();
            localService = service;
            cachedServerUrl = service.getUrl();
            log.info("Started managed local Appium server on configured endpoint {}", cachedServerUrl);
            return cachedServerUrl;
        }

        log.info("Targeting remote server endpoint at {}", baseUrl);
        cachedServerUrl = parseUrl(baseUrl);
        return cachedServerUrl;
    }

    public static synchronized void stopLocalServer() {
        if (AppiumServerLauncher.isRunning()) {
            AppiumServerLauncher.stopServer();
        }
        if (localService != null && localService.isRunning()) {
            localService.stop();
            localService = null;
        }
        cachedServerUrl = null;
    }

    public static boolean isServerHealthy(String statusEndpoint) {
        try {
            HttpURLConnection conn = (HttpURLConnection) URI.create(statusEndpoint).toURL().openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(1500);
            conn.setReadTimeout(1500);
            int code = conn.getResponseCode();
            return code >= 200 && code < 300;
        } catch (Exception ex) {
            return false;
        }
    }

    private static URL parseUrl(String raw) {
        try {
            return URI.create(raw).toURL();
        } catch (MalformedURLException ex) {
            throw new IllegalArgumentException("Invalid server URL: " + raw, ex);
        }
    }
}
`;
}

function buildDriverManagerJava(config: FrameworkConfigState): string {
  const pkg = config.basePackage;
  const appiumImports =
    config.automationMode === 'appium-hybrid'
      ? `import io.appium.java_client.android.AndroidDriver;
import io.appium.java_client.android.options.UiAutomator2Options;
import io.appium.java_client.ios.IOSDriver;
import io.appium.java_client.ios.options.XCUITestOptions;
`
      : '';

  const appiumInitBranch =
    config.automationMode === 'appium-hybrid'
      ? `        if ("android".equalsIgnoreCase(normalizedPlatform)) {
            UiAutomator2Options options = new UiAutomator2Options()
                    .setDeviceName(deviceName)
                    .setPlatformVersion(platformVersion)
                    .setUdid(udid);
            if (!systemPort.isBlank()) {
                options.setSystemPort(Integer.parseInt(systemPort));
            }
            String appPackage = ConfigReader.getPlatformCapability("android", "appPackage");
            if (!appPackage.isBlank()) {
                options.setAppPackage(appPackage);
                options.setAppActivity(ConfigReader.getPlatformCapability("android", "appActivity"));
            }
            driver = new AndroidDriver(serverUrl, options);
        } else {
            XCUITestOptions options = new XCUITestOptions()
                    .setDeviceName(deviceName)
                    .setPlatformVersion(platformVersion)
                    .setUdid(udid);
            if (!wdaLocalPort.isBlank()) {
                options.setWdaLocalPort(Integer.parseInt(wdaLocalPort));
            }
            String bundleId = ConfigReader.getPlatformCapability("ios", "bundleId");
            if (!bundleId.isBlank()) {
                options.setBundleId(bundleId);
            }
            driver = new IOSDriver(serverUrl, options);
        }`
      : `        ChromeOptions options = new ChromeOptions();
        Map<String, Object> mobileEmulation = new HashMap<>();
        mobileEmulation.put("deviceName", deviceName.isBlank() ? "Pixel 7" : deviceName);
        options.setExperimentalOption("mobileEmulation", mobileEmulation);
        driver = new RemoteWebDriver(serverUrl, options);`;

  return `package ${pkg}.driver;

import ${pkg}.config.ConfigReader;
${appiumImports}import org.openqa.selenium.WebDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.remote.RemoteWebDriver;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.net.URL;
import java.time.Duration;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * ThreadLocal WebDriver / AppiumDriver manager for parallel TestNG execution.
 * Implicit wait is explicitly locked to 0s to avoid conflicts with WebDriverWait.
 */
public final class DriverManager {

    private static final Logger log = LoggerFactory.getLogger(DriverManager.class);
    private static final ThreadLocal<WebDriver> DRIVER_THREAD_LOCAL = new ThreadLocal<>();
    private static final ThreadLocal<String> PLATFORM_THREAD_LOCAL = new ThreadLocal<>();
    private static final ThreadLocal<String> DEVICE_THREAD_LOCAL = new ThreadLocal<>();

    private DriverManager() {
    }

    public static boolean hasDriver() {
        return DRIVER_THREAD_LOCAL.get() != null;
    }

    public static WebDriver getDriver() {
        WebDriver driver = DRIVER_THREAD_LOCAL.get();
        if (driver == null) {
            throw new IllegalStateException("WebDriver is not initialized for thread: " + Thread.currentThread().getName());
        }
        return driver;
    }

    public static String getPlatform() {
        return PLATFORM_THREAD_LOCAL.get();
    }

    public static String getDeviceName() {
        return DEVICE_THREAD_LOCAL.get();
    }

    public static void initDriver(
            String platform,
            String deviceName,
            String platformVersion,
            String udid,
            String systemPort,
            String wdaLocalPort,
            String browserName) {

        String normalizedPlatform = platform == null ? "android" : platform.toLowerCase(Locale.ROOT);
        URL serverUrl = AppiumServerManager.getServerUrl();
        log.info("Initializing {} session for device '{}' (udid={}) on {}", normalizedPlatform, deviceName, udid, serverUrl);

        WebDriver driver;
        String mode = ConfigReader.resolveSetting("automationMode", "AUTOMATION_MODE",
                ConfigReader.getConfig().get("automationMode").getAsString());

        if ("selenium-mobile-web".equalsIgnoreCase(mode)) {
            ChromeOptions options = new ChromeOptions();
            Map<String, Object> mobileEmulation = new HashMap<>();
            mobileEmulation.put("deviceName", deviceName.isBlank() ? "Pixel 7" : deviceName);
            options.setExperimentalOption("mobileEmulation", mobileEmulation);
            driver = new RemoteWebDriver(serverUrl, options);
        } else {
${appiumInitBranch}
        }

        // Never mix implicit wait with explicit WebDriverWait
        driver.manage().timeouts().implicitlyWait(Duration.ZERO);
        DRIVER_THREAD_LOCAL.set(driver);
        PLATFORM_THREAD_LOCAL.set(normalizedPlatform);
        DEVICE_THREAD_LOCAL.set(deviceName);
    }

    public static void quitDriver() {
        WebDriver driver = DRIVER_THREAD_LOCAL.get();
        if (driver != null) {
            try {
                driver.quit();
            } finally {
                DRIVER_THREAD_LOCAL.remove();
                PLATFORM_THREAD_LOCAL.remove();
                DEVICE_THREAD_LOCAL.remove();
            }
        }
    }
}
`;
}

function buildBasePageJava(config: FrameworkConfigState): string {
  const pkg = config.basePackage;
  const extentLogCall =
    config.reportingTool === 'extent' || config.reportingTool === 'both'
      ? `TestListener.logStep(message);`
      : `log.info(message);`;
  const listenerImport =
    config.reportingTool === 'extent' || config.reportingTool === 'both'
      ? `import ${pkg}.listeners.TestListener;\n`
      : '';

  return `package ${pkg}.pages;

import ${pkg}.config.ConfigReader;
import ${pkg}.driver.DriverManager;
${listenerImport}import org.openqa.selenium.By;
import org.openqa.selenium.Dimension;
import org.openqa.selenium.NoSuchElementException;
import org.openqa.selenium.OutputType;
import org.openqa.selenium.TakesScreenshot;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.interactions.PointerInput;
import org.openqa.selenium.interactions.Sequence;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.Duration;
import java.util.Collections;
import java.util.List;

/**
 * Base Page Object providing ThreadLocal driver access, explicit waits,
 * redacted text input, W3C mobile scroll gestures, and screenshot bytes capture.
 */
public abstract class BasePage {

    protected final Logger log = LoggerFactory.getLogger(getClass());
    protected final WebDriver driver;
    protected final WebDriverWait wait;

    protected BasePage() {
        this.driver = DriverManager.getDriver();
        this.wait = new WebDriverWait(this.driver, Duration.ofSeconds(ConfigReader.getExplicitWaitSec()));
    }

    protected void logStep(String message) {
        ${extentLogCall}
    }

    protected void logPass(String message) {
        ${
          config.reportingTool === 'extent' || config.reportingTool === 'both'
            ? `TestListener.logPass(message);`
            : `log.info("[PASS] {}", message);`
        }
    }

    protected WebElement waitForVisible(By locator) {
        return wait.until(ExpectedConditions.visibilityOfElementLocated(locator));
    }

    protected WebElement waitForClickable(By locator) {
        return wait.until(ExpectedConditions.elementToBeClickable(locator));
    }

    protected void tap(By locator, String elementLabel) {
        logStep("Tap on [" + elementLabel + "]");
        waitForClickable(locator).click();
    }

    protected void typeText(By locator, String value, String elementLabel, boolean maskSensitive) {
        String loggedValue = (maskSensitive && ConfigReader.isSensitiveRedactionEnabled())
                ? "********"
                : value;
        logStep("Type '" + loggedValue + "' into [" + elementLabel + "]");
        WebElement element = waitForVisible(locator);
        element.clear();
        element.sendKeys(value);
    }

    protected String readText(By locator) {
        return waitForVisible(locator).getText().trim();
    }

    protected boolean isElementVisible(By locator) {
        try {
            List<WebElement> matches = driver.findElements(locator);
            return !matches.isEmpty() && matches.get(0).isDisplayed();
        } catch (Exception ex) {
            return false;
        }
    }

    /**
     * Scrolls lazily rendered mobile lists (RecyclerView / UICollectionView)
     * using a By locator instead of a pre-resolved WebElement.
     */
    protected WebElement scrollToElement(By locator, int maxScrolls) {
        for (int attempt = 0; attempt <= maxScrolls; attempt++) {
            List<WebElement> found = driver.findElements(locator);
            if (!found.isEmpty() && found.get(0).isDisplayed()) {
                return found.get(0);
            }
            if (attempt < maxScrolls) {
                swipeUp();
            }
        }
        throw new NoSuchElementException("Element not found after " + maxScrolls + " scroll attempts: " + locator);
    }

    protected void swipeUp() {
        Dimension size = driver.manage().window().getSize();
        int centerX = size.width / 2;
        int startY = (int) (size.height * 0.78);
        int endY = (int) (size.height * 0.25);

        validateViewportPoint(centerX, startY, size);
        validateViewportPoint(centerX, endY, size);

        PointerInput finger = new PointerInput(PointerInput.Kind.TOUCH, "finger");
        Sequence swipe = new Sequence(finger, 1);
        swipe.addAction(finger.createPointerMove(Duration.ZERO, PointerInput.Origin.viewport(), centerX, startY));
        swipe.addAction(finger.createPointerDown(PointerInput.MouseButton.LEFT.asArg()));
        swipe.addAction(finger.createPointerMove(Duration.ofMillis(450), PointerInput.Origin.viewport(), centerX, endY));
        swipe.addAction(finger.createPointerUp(PointerInput.MouseButton.LEFT.asArg()));
        driver.perform(Collections.singletonList(swipe));
    }

    public static void validateViewportPoint(int x, int y, Dimension viewport) {
        if (x < 0 || x >= viewport.width || y < 0 || y >= viewport.height) {
            throw new IllegalArgumentException(
                    String.format("Point (%d,%d) outside viewport %dx%d", x, y, viewport.width, viewport.height));
        }
    }

    public byte[] captureScreenshotBytes() {
        if (driver instanceof TakesScreenshot screenshotDriver) {
            return screenshotDriver.getScreenshotAs(OutputType.BYTES);
        }
        return new byte[0];
    }
}
`;
}

function buildScreenPageClasses(config: FrameworkConfigState): GeneratedFile[] {
  const pkg = config.basePackage;
  const basePath = `src/main/java/${packageToPath(pkg)}/pages`;

  return [
    {
      path: `${basePath}/LoginPage.java`,
      language: 'java',
      category: 'pages',
      description: 'Page Object for the Mobile Authentication / Sign-In screen with sensitive password masking.',
      content: `package ${pkg}.pages;

import org.openqa.selenium.By;

public class LoginPage extends BasePage {

    private static final By USERNAME_FIELD = By.id("com.mobileforge.shop:id/input_email");
    private static final By PASSWORD_FIELD = By.id("com.mobileforge.shop:id/input_password");
    private static final By SIGN_IN_BUTTON = By.id("com.mobileforge.shop:id/btn_sign_in");
    private static final By BIOMETRIC_BUTTON = By.id("com.mobileforge.shop:id/btn_biometric_auth");
    private static final By ERROR_BANNER = By.id("com.mobileforge.shop:id/txt_auth_error");

    public LoginPage enterUsername(String email) {
        typeText(USERNAME_FIELD, email, "Email Input", false);
        return this;
    }

    public LoginPage enterPassword(String password) {
        typeText(PASSWORD_FIELD, password, "Password Input", true);
        return this;
    }

    public CatalogPage tapSignIn() {
        tap(SIGN_IN_BUTTON, "Sign In Button");
        return new CatalogPage();
    }

    public CatalogPage loginAs(String email, String password) {
        return enterUsername(email)
                .enterPassword(password)
                .tapSignIn();
    }

    public boolean isBiometricOptionVisible() {
        return isElementVisible(BIOMETRIC_BUTTON);
    }

    public String getErrorBannerText() {
        return readText(ERROR_BANNER);
    }
}
`,
    },
    {
      path: `${basePath}/CatalogPage.java`,
      language: 'java',
      category: 'pages',
      description: 'Page Object for the Mobile Product Catalog screen with lazy RecyclerView scrolling.',
      content: `package ${pkg}.pages;

import org.openqa.selenium.By;

public class CatalogPage extends BasePage {

    private static final By SEARCH_INPUT = By.id("com.mobileforge.shop:id/input_catalog_search");
    private static final By CART_BADGE = By.id("com.mobileforge.shop:id/badge_cart_count");
    private static final By SETTINGS_TAB = By.id("com.mobileforge.shop:id/nav_settings");

    public CatalogPage searchFor(String query) {
        typeText(SEARCH_INPUT, query, "Catalog Search", false);
        return this;
    }

    public CartCheckoutPage addProductAndOpenCart(String productTitle) {
        By productTile = By.xpath("//*[@text='" + productTitle.replace("'", "") + "']");
        logStep("Scroll catalog to product [" + productTitle + "]");
        scrollToElement(productTile, 5).click();
        By addToCartBtn = By.id("com.mobileforge.shop:id/btn_add_to_cart");
        tap(addToCartBtn, "Add To Cart");
        tap(CART_BADGE, "Cart Icon");
        return new CartCheckoutPage();
    }

    public int getCartCount() {
        String raw = readText(CART_BADGE);
        return raw.isBlank() ? 0 : Integer.parseInt(raw);
    }

    public SettingsPage openSettings() {
        tap(SETTINGS_TAB, "Settings Tab");
        return new SettingsPage();
    }
}
`,
    },
    {
      path: `${basePath}/CartCheckoutPage.java`,
      language: 'java',
      category: 'pages',
      description: 'Page Object for the Cart & Checkout screen with promo code and order confirmation assertions.',
      content: `package ${pkg}.pages;

import org.openqa.selenium.By;

public class CartCheckoutPage extends BasePage {

    private static final By PROMO_INPUT = By.id("com.mobileforge.shop:id/input_promo_code");
    private static final By APPLY_PROMO_BUTTON = By.id("com.mobileforge.shop:id/btn_apply_promo");
    private static final By CHECKOUT_BUTTON = By.id("com.mobileforge.shop:id/btn_complete_checkout");
    private static final By ORDER_CONFIRMATION_LABEL = By.id("com.mobileforge.shop:id/txt_order_confirmed");

    public CartCheckoutPage applyPromoCode(String code) {
        typeText(PROMO_INPUT, code, "Promo Code Input", false);
        tap(APPLY_PROMO_BUTTON, "Apply Promo Button");
        return this;
    }

    public CartCheckoutPage completeCheckout() {
        tap(CHECKOUT_BUTTON, "Complete Checkout Button");
        return this;
    }

    public boolean isOrderConfirmed() {
        return isElementVisible(ORDER_CONFIRMATION_LABEL);
    }

    public String getConfirmationMessage() {
        return readText(ORDER_CONFIRMATION_LABEL);
    }
}
`,
    },
    {
      path: `${basePath}/SettingsPage.java`,
      language: 'java',
      category: 'pages',
      description: 'Page Object for the App Settings & Sign-Out screen.',
      content: `package ${pkg}.pages;

import org.openqa.selenium.By;

public class SettingsPage extends BasePage {

    private static final By PUSH_NOTIFICATIONS_SWITCH = By.id("com.mobileforge.shop:id/switch_push_notifications");
    private static final By SIGN_OUT_BUTTON = By.id("com.mobileforge.shop:id/btn_sign_out");

    public SettingsPage togglePushNotifications() {
        tap(PUSH_NOTIFICATIONS_SWITCH, "Push Notifications Toggle");
        return this;
    }

    public LoginPage signOut() {
        tap(SIGN_OUT_BUTTON, "Sign Out Button");
        return new LoginPage();
    }
}
`,
    },
  ];
}

function buildReportingAndListeners(config: FrameworkConfigState): GeneratedFile[] {
  const pkg = config.basePackage;
  const reportingPath = `src/main/java/${packageToPath(pkg)}/reporting`;
  const listenerPath = `src/main/java/${packageToPath(pkg)}/listeners`;

  return [
    {
      path: `${reportingPath}/ExtentReportManager.java`,
      language: 'java',
      category: 'reporting',
      description: 'Thread-safe ExtentReports & ExtentSparkReporter manager with ThreadLocal<ExtentTest> and screenshot artifact paths.',
      content: `package ${pkg}.reporting;

import com.aventstack.extentreports.ExtentReports;
import com.aventstack.extentreports.ExtentTest;
import com.aventstack.extentreports.Status;
import com.aventstack.extentreports.reporter.ExtentSparkReporter;
import com.aventstack.extentreports.reporter.configuration.Theme;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

/**
 * Singleton ExtentReports coordinator isolating ExtentTest instances per parallel thread.
 */
public final class ExtentReportManager {

    private static volatile ExtentReports extent;
    private static final ThreadLocal<ExtentTest> TEST_THREAD_LOCAL = new ThreadLocal<>();
    private static final Path REPORT_DIR = Path.of("target", "extent-reports");
    private static final Path REPORT_PATH = REPORT_DIR.resolve("ExtentReport.html");
    private static final Path SCREENSHOT_DIR = REPORT_DIR.resolve("screenshots");
    private static final DateTimeFormatter TS_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss_SSS");

    private ExtentReportManager() {
    }

    public static ExtentReports getReporter() {
        if (extent == null) {
            synchronized (ExtentReportManager.class) {
                if (extent == null) {
                    try {
                        Files.createDirectories(SCREENSHOT_DIR);
                    } catch (Exception ignored) {
                    }
                    ExtentSparkReporter spark = new ExtentSparkReporter(REPORT_PATH.toFile());
                    spark.config().setTheme(Theme.STANDARD);
                    spark.config().setEncoding("UTF-8");
                    spark.config().setDocumentTitle("${config.projectName} Execution Report");
                    spark.config().setReportName("Mobile TestNG Automation Suite");

                    ExtentReports instance = new ExtentReports();
                    instance.attachReporter(spark);
                    instance.setSystemInfo("Project", "${config.projectName}");
                    instance.setSystemInfo("Java Version", System.getProperty("java.version"));
                    instance.setSystemInfo("OS", System.getProperty("os.name"));
                    instance.setSystemInfo("Automation Mode", "${config.automationMode}");
                    instance.setSystemInfo("Parallel Mode", "${config.parallelMode} (" + ${config.threadCount} + " threads)");
                    extent = instance;
                }
            }
        }
        return extent;
    }

    public static ExtentTest createTest(String testName, String deviceName, String platform) {
        return createTest(testName, deviceName, platform, "");
    }

    public static ExtentTest createTest(String testName, String deviceName, String platform, String categoryClass) {
        ExtentTest test = getReporter().createTest(testName)
                .assignDevice(deviceName)
                .assignCategory(platform.toUpperCase());
        if (categoryClass != null && !categoryClass.isBlank()) {
            test.assignCategory(categoryClass);
        }
        TEST_THREAD_LOCAL.set(test);
        return test;
    }

    public static ExtentTest getTest() {
        return TEST_THREAD_LOCAL.get();
    }

    public static void logStep(Status status, String message) {
        ExtentTest test = TEST_THREAD_LOCAL.get();
        if (test != null) {
            test.log(status, message);
        }
    }

    public static Path resolveScreenshotPath(String testName, String deviceName) {
        String safeTest = sanitizeToken(testName);
        String safeDevice = sanitizeToken(deviceName);
        String stamp = TS_FORMAT.format(LocalDateTime.now());
        return SCREENSHOT_DIR.resolve(safeTest + "_" + safeDevice + "_" + stamp + ".png");
    }

    private static String sanitizeToken(String raw) {
        if (raw == null || raw.isBlank()) {
            return "unknown";
        }
        return raw.replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    public static Path getReportPath() {
        return REPORT_PATH;
    }

    public static Path getScreenshotDir() {
        return SCREENSHOT_DIR;
    }

    public static void unloadTest() {
        TEST_THREAD_LOCAL.remove();
    }

    public static synchronized void flushReports() {
        if (extent != null) {
            extent.flush();
        }
    }
}
`,
    },
    {
      path: `${listenerPath}/TestListener.java`,
      language: 'java',
      category: 'reporting',
      description: 'Primary TestNG listener capturing OutputType.BYTES PNG + Base64 failure screenshots, retry diagnostics, and step logs into ExtentReports.',
      content: `package ${pkg}.listeners;

import ${pkg}.config.ConfigReader;
import ${pkg}.driver.DriverManager;
import ${pkg}.reporting.ExtentReportManager;
import com.aventstack.extentreports.ExtentTest;
import com.aventstack.extentreports.MediaEntityBuilder;
import com.aventstack.extentreports.Status;
import org.openqa.selenium.OutputType;
import org.openqa.selenium.TakesScreenshot;
import org.openqa.selenium.WebDriver;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.testng.IConfigurationListener;
import org.testng.ISuite;
import org.testng.ISuiteListener;
import org.testng.ITestListener;
import org.testng.ITestResult;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Base64;

/**
 * Automatically logs TestNG lifecycle events, step breadcrumbs, DataProvider parameters,
 * retried failure warnings, and attaches PNG + Base64 failure screenshots into ExtentReports HTML.
 */
public class TestListener implements ITestListener, ISuiteListener, IConfigurationListener {

    private static final Logger log = LoggerFactory.getLogger(TestListener.class);
    private static final String ATTR_TEST_INITIALIZED = "extent.test.initialized";
    private static final String ATTR_FAILURE_ATTACHED = "extent.failure.attached";

    public static void logStep(String stepMessage) {
        log.info("[STEP] {}", stepMessage);
        ExtentReportManager.logStep(Status.INFO, stepMessage);
    }

    public static void logPass(String stepMessage) {
        log.info("[PASS] {}", stepMessage);
        ExtentReportManager.logStep(Status.PASS, stepMessage);
    }

    public static void logWarning(String stepMessage) {
        log.warn("[WARN] {}", stepMessage);
        ExtentReportManager.logStep(Status.WARNING, stepMessage);
    }

    public static void captureStepScreenshot(String label) {
        ExtentTest test = ExtentReportManager.getTest();
        if (test == null || !DriverManager.hasDriver()) {
            return;
        }
        try {
            WebDriver driver = DriverManager.getDriver();
            if (driver instanceof TakesScreenshot screenshotDriver) {
                byte[] pngBytes = screenshotDriver.getScreenshotAs(OutputType.BYTES);
                String base64 = Base64.getEncoder().encodeToString(pngBytes);
                test.info(label, MediaEntityBuilder.createScreenCaptureFromBase64String(base64, label).build());
            }
        } catch (Exception ex) {
            log.warn("Unable to attach step screenshot '{}': {}", label, ex.getMessage());
        }
    }

    public static void captureManualScreenshot(String label) {
        captureStepScreenshot(label);
    }

    @Override
    public void onStart(ISuite suite) {
        ExtentReportManager.getReporter();
        log.info("Started TestNG Suite: {}", suite.getName());
    }

    @Override
    public void onFinish(ISuite suite) {
        ExtentReportManager.flushReports();
        log.info("Flushed ExtentReports for Suite: {}", suite.getName());
    }

    @Override
    public void onTestStart(ITestResult result) {
        if (Boolean.TRUE.equals(result.getAttribute(ATTR_TEST_INITIALIZED))) {
            return;
        }
        result.setAttribute(ATTR_TEST_INITIALIZED, Boolean.TRUE);

        String device = resolveParameter(result, "deviceName",
                DriverManager.getDeviceName() != null ? DriverManager.getDeviceName() : "default");
        String platform = resolveParameter(result, "platform",
                DriverManager.getPlatform() != null ? DriverManager.getPlatform() : "android");
        String className = result.getTestClass() != null ? result.getTestClass().getRealClass().getSimpleName() : "Suite";
        String methodName = result.getMethod().getMethodName();
        String testLabel = methodName + " [" + device + "]";

        ExtentTest test = ExtentReportManager.createTest(testLabel, device, platform, className);
        test.info("Thread: " + Thread.currentThread().getName() + " | Device: " + device + " (" + platform.toUpperCase() + ")");
        Object[] params = result.getParameters();
        if (params != null && params.length > 0) {
            test.info("Parameters: " + formatParametersSafely(params));
        }
        logStep("Started test method: " + className + "." + methodName);
    }

    @Override
    public void onTestSuccess(ITestResult result) {
        ExtentTest test = ExtentReportManager.getTest();
        if (test != null) {
            long durationMs = Math.max(0L, result.getEndMillis() - result.getStartMillis());
            test.pass("Test passed in " + durationMs + " ms");
        }
        ExtentReportManager.unloadTest();
    }

    @Override
    public void onTestFailure(ITestResult result) {
        attachFailureDetails(result, Status.FAIL, "Test Failed");
        ExtentReportManager.unloadTest();
    }

    @Override
    public void onTestSkipped(ITestResult result) {
        if (result.wasRetried()) {
            log.warn("Retrying failed test attempt for {}", result.getMethod().getMethodName());
            attachFailureDetails(result, Status.WARNING, "Retry Attempt Failed");
        } else {
            ExtentTest test = ExtentReportManager.getTest();
            if (test == null) {
                test = createFallbackTest(result);
            }
            String reason = result.getThrowable() != null ? result.getThrowable().getMessage() : "Skipped";
            test.skip("Test skipped: " + reason);
        }
        ExtentReportManager.unloadTest();
    }

    @Override
    public void onConfigurationFailure(ITestResult result) {
        log.error("Configuration failure in {}: {}", result.getMethod().getMethodName(),
                result.getThrowable() != null ? result.getThrowable().getMessage() : "unknown");
        attachFailureDetails(result, Status.FAIL, "Configuration Failure (Session/Setup)");
        ExtentReportManager.unloadTest();
    }

    private void attachFailureDetails(ITestResult result, Status status, String label) {
        if (Boolean.TRUE.equals(result.getAttribute(ATTR_FAILURE_ATTACHED))) {
            return;
        }
        result.setAttribute(ATTR_FAILURE_ATTACHED, Boolean.TRUE);

        ExtentTest test = ExtentReportManager.getTest();
        if (test == null) {
            test = createFallbackTest(result);
        }
        if (result.getThrowable() != null) {
            test.log(status, result.getThrowable());
        } else {
            test.log(status, label);
        }

        if (!ConfigReader.isScreenshotOnFailure()) {
            test.info("Failure screenshot capture disabled (screenshotOnFailure=false).");
            return;
        }

        if (!DriverManager.hasDriver()) {
            test.info("No active WebDriver session for screenshot capture.");
            return;
        }

        try {
            WebDriver driver = DriverManager.getDriver();
            if (driver instanceof TakesScreenshot screenshotDriver) {
                byte[] pngBytes = screenshotDriver.getScreenshotAs(OutputType.BYTES);
                String device = resolveParameter(result, "deviceName", "default");
                Path screenshotFile = ExtentReportManager.resolveScreenshotPath(result.getMethod().getMethodName(), device);
                Files.createDirectories(screenshotFile.getParent());
                Files.write(screenshotFile, pngBytes);

                String base64 = Base64.getEncoder().encodeToString(pngBytes);
                test.log(status, label + " - Failure Screenshot (" + screenshotFile.getFileName() + ")",
                        MediaEntityBuilder.createScreenCaptureFromBase64String(base64, label).build());
            }
        } catch (Exception ex) {
            test.warning("Unable to capture failure screenshot: " + ex.getMessage());
        }
    }

    private static String formatParametersSafely(Object[] params) {
        boolean redact = ConfigReader.isSensitiveRedactionEnabled();
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < params.length; i++) {
            if (i > 0) {
                sb.append(", ");
            }
            String raw = String.valueOf(params[i]);
            if (redact && (raw.contains("Pass") || raw.contains("Secret") || raw.contains("#"))) {
                sb.append("********");
            } else {
                sb.append(raw);
            }
        }
        sb.append("]");
        return sb.toString();
    }

    private ExtentTest createFallbackTest(ITestResult result) {
        String device = resolveParameter(result, "deviceName", "unassigned");
        String platform = resolveParameter(result, "platform", "unknown");
        String className = result.getTestClass() != null ? result.getTestClass().getRealClass().getSimpleName() : "";
        return ExtentReportManager.createTest(result.getMethod().getMethodName() + " [" + device + "]", device, platform, className);
    }

    private static String resolveParameter(ITestResult result, String name, String fallback) {
        if (result.getTestContext() != null && result.getTestContext().getCurrentXmlTest() != null) {
            String value = result.getTestContext().getCurrentXmlTest().getParameter(name);
            if (value != null && !value.isBlank()) {
                return value;
            }
        }
        return fallback;
    }
}
`,
    },
    {
      path: `${listenerPath}/ExtentTestListener.java`,
      language: 'java',
      category: 'reporting',
      description: 'ExtentReports listener alias extending TestListener for backwards compatibility.',
      content: `package ${pkg}.listeners;

/**
 * Compatibility subclass delegating ExtentReports lifecycle and
 * failure screenshot capture to {@link TestListener}.
 */
public class ExtentTestListener extends TestListener {
}
`,
    },
    {
      path: `${listenerPath}/RetryAnalyzer.java`,
      language: 'java',
      category: 'reporting',
      description: 'Thread-safe IRetryAnalyzer isolating retry counts per test method and invocation key.',
      content: `package ${pkg}.listeners;

import ${pkg}.config.ConfigReader;
import org.testng.IRetryAnalyzer;
import org.testng.ITestResult;

import java.util.Arrays;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Thread-safe retry analyzer keyed by class + method + parameters so
 * DataProvider rows and parallel threads never exhaust another row's retry budget.
 */
public class RetryAnalyzer implements IRetryAnalyzer {

    private static final ConcurrentHashMap<String, AtomicInteger> ATTEMPTS = new ConcurrentHashMap<>();

    @Override
    public boolean retry(ITestResult result) {
        int maxRetries = ConfigReader.getRetryCount();
        String key = buildAttemptKey(result);
        AtomicInteger counter = ATTEMPTS.computeIfAbsent(key, ignored -> new AtomicInteger(0));
        return counter.incrementAndGet() <= maxRetries;
    }

    public static String buildAttemptKey(ITestResult result) {
        String params = Arrays.deepToString(result.getParameters());
        String testBlock = result.getTestContext() != null && result.getTestContext().getCurrentXmlTest() != null
                ? result.getTestContext().getCurrentXmlTest().getName()
                : "default";
        return testBlock + "::" + result.getTestClass().getName() + "#" + result.getMethod().getMethodName() + params;
    }

    public static void resetForTest() {
        ATTEMPTS.clear();
    }
}
`,
    },
    {
      path: `${listenerPath}/AnnotationTransformer.java`,
      language: 'java',
      category: 'reporting',
      description: 'Preserves explicit @Test(retryAnalyzer=...) declarations while applying RetryAnalyzer by default.',
      content: `package ${pkg}.listeners;

import org.testng.IAnnotationTransformer;
import org.testng.annotations.ITestAnnotation;

import java.lang.reflect.Constructor;
import java.lang.reflect.Method;

public class AnnotationTransformer implements IAnnotationTransformer {

    @Override
    public void transform(ITestAnnotation annotation, Class testClass, Constructor testConstructor, Method testMethod) {
        Class<?> current = annotation.getRetryAnalyzerClass();
        if (current == null || current.getName().endsWith("DisabledRetryAnalyzer")) {
            annotation.setRetryAnalyzer(RetryAnalyzer.class);
        }
    }
}
`,
    },
  ];
}

function buildUtils(config: FrameworkConfigState): GeneratedFile[] {
  const pkg = config.basePackage;
  const utilsPath = `src/main/java/${packageToPath(pkg)}/utils`;

  return [
    {
      path: `${utilsPath}/VisualRegressionHelper.java`,
      language: 'java',
      category: 'driver',
      description: 'Strict baseline comparison keyed by platform + device with path sanitization and UPDATE_BASELINES guard.',
      content: `package ${pkg}.utils;

import ${pkg}.config.ConfigReader;
import org.openqa.selenium.OutputType;
import org.openqa.selenium.TakesScreenshot;
import org.openqa.selenium.WebDriver;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Deterministic visual baseline helper. Missing baselines fail unless
 * -DupdateBaselines=true or UPDATE_BASELINES=true is explicitly set.
 * Supports top status-bar ignore region masking and per-device baseline keys.
 */
public final class VisualRegressionHelper {

    private static final Path BASELINE_ROOT = Path.of("src", "test", "resources", "baselines");

    private VisualRegressionHelper() {
    }

    public static String sanitizeFileName(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Baseline name must not be blank");
        }
        return raw.replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    public static Path resolveBaselinePath(String platform, String deviceName, String baselineName) {
        return BASELINE_ROOT
                .resolve(sanitizeFileName(platform))
                .resolve(sanitizeFileName(deviceName))
                .resolve(sanitizeFileName(baselineName) + ".png");
    }

    public static boolean matchesBaseline(
            WebDriver driver, String platform, String deviceName, String baselineName, int ignoreTopPx)
            throws IOException {
        Path baselinePath = resolveBaselinePath(platform, deviceName, baselineName);
        byte[] currentBytes = ((TakesScreenshot) driver).getScreenshotAs(OutputType.BYTES);

        if (!Files.exists(baselinePath)) {
            if (ConfigReader.isUpdateBaselinesEnabled()) {
                Files.createDirectories(baselinePath.getParent());
                Files.write(baselinePath, currentBytes);
                return true;
            }
            throw new AssertionError("Missing visual baseline at " + baselinePath
                    + ". Re-run with -DupdateBaselines=true to record baselines.");
        }

        BufferedImage expected = ImageIO.read(baselinePath.toFile());
        BufferedImage actual = ImageIO.read(new ByteArrayInputStream(currentBytes));
        if (expected == null || actual == null
                || expected.getWidth() != actual.getWidth()
                || expected.getHeight() != actual.getHeight()) {
            return false;
        }

        int startY = Math.max(0, ignoreTopPx);
        for (int y = startY; y < expected.getHeight(); y++) {
            for (int x = 0; x < expected.getWidth(); x++) {
                if (expected.getRGB(x, y) != actual.getRGB(x, y)) {
                    return false;
                }
            }
        }
        return true;
    }
}
`,
    },
    {
      path: `${utilsPath}/DeepLinkHelper.java`,
      language: 'java',
      category: 'driver',
      description: 'URI validator and deep-link launcher supporting ://, mailto:, tel:, and custom scheme URIs.',
      content: `package ${pkg}.utils;

import java.net.URI;
import java.util.regex.Pattern;

public final class DeepLinkHelper {

    private static final Pattern VALID_SCHEME = Pattern.compile("^[a-zA-Z][a-zA-Z0-9+.-]*:.*");

    private DeepLinkHelper() {
    }

    public static boolean isValidDeepLink(String uriString) {
        if (uriString == null || uriString.isBlank() || !VALID_SCHEME.matcher(uriString).matches()) {
            return false;
        }
        try {
            URI parsed = URI.create(uriString);
            return parsed.getScheme() != null && !parsed.getScheme().isBlank();
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }
}
`,
    },
    {
      path: `${utilsPath}/AppiumServerLauncher.java`,
      language: 'java',
      category: 'driver',
      description: 'Programmatic Appium Node server lifecycle utility starting and stopping AppiumDriverLocalService before and after test suites.',
      content: `package ${pkg}.utils;

import ${pkg}.config.ConfigReader;
import com.google.gson.JsonObject;
import io.appium.java_client.service.local.AppiumDriverLocalService;
import io.appium.java_client.service.local.AppiumServiceBuilder;
import io.appium.java_client.service.local.flags.GeneralServerFlag;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.File;
import java.net.HttpURLConnection;
import java.net.MalformedURLException;
import java.net.URI;
import java.net.URL;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;

/**
 * Programmatically starts and stops the local Appium Node server around TestNG suite execution.
 * Honors APPIUM_REMOTE_URL, APPIUM_NODE_BINARY, APPIUM_JS_PATH, reuseHealthyServer,
 * and avoids killing pre-existing external servers during suite teardown.
 */
public final class AppiumServerLauncher {

    private static final Logger log = LoggerFactory.getLogger(AppiumServerLauncher.class);
    private static final Path SERVER_LOG_PATH = Path.of("target", "extent-reports", "appium-server.log");
    private static volatile AppiumDriverLocalService service;
    private static volatile URL activeServerUrl;
    private static volatile boolean startedByLauncher;

    private AppiumServerLauncher() {
    }

    public static synchronized URL startServer() {
        String remoteOverride = ConfigReader.resolveSetting("remoteUrl", "APPIUM_REMOTE_URL", "");
        if (!remoteOverride.isEmpty()) {
            activeServerUrl = parseUrl(remoteOverride);
            startedByLauncher = false;
            log.info("Remote Appium URL override detected ({}); skipping local Node launch.", activeServerUrl);
            return activeServerUrl;
        }

        if (service != null && service.isRunning()) {
            activeServerUrl = service.getUrl();
            return activeServerUrl;
        }

        JsonObject server = ConfigReader.getConfig().getAsJsonObject("server");
        String scheme = ConfigReader.resolveSetting("serverScheme", "APPIUM_SCHEME", server.get("scheme").getAsString());
        String host = ConfigReader.resolveSetting("serverHost", "APPIUM_HOST", server.get("host").getAsString());
        int port = ConfigReader.getIntSetting("serverPort", "APPIUM_PORT", server.get("port").getAsInt());
        boolean reuseHealthy = server.get("reuseHealthyServer").getAsBoolean();

        String baseUrl = String.format("%s://%s:%d", scheme, host, port);
        if (!isLocalLoopback(scheme, host)) {
            activeServerUrl = parseUrl(baseUrl);
            startedByLauncher = false;
            log.info("Configured non-local endpoint {}; skipping local Appium Node startup.", activeServerUrl);
            return activeServerUrl;
        }

        if (reuseHealthy && isEndpointHealthy(baseUrl + "/status")) {
            activeServerUrl = parseUrl(baseUrl);
            startedByLauncher = false;
            log.info("Reusing already running Appium server at {}", activeServerUrl);
            return activeServerUrl;
        }

        AppiumServiceBuilder builder = buildService(host, port);
        AppiumDriverLocalService localService = builder.build();
        localService.start();
        if (!localService.isRunning()) {
            throw new IllegalStateException("Appium Node server failed to start on " + baseUrl);
        }

        service = localService;
        activeServerUrl = localService.getUrl();
        startedByLauncher = true;
        log.info("Started Appium Node server at {} (logs: {})", activeServerUrl, SERVER_LOG_PATH);
        return activeServerUrl;
    }

    public static synchronized void stopServer() {
        if (service != null) {
            try {
                if (startedByLauncher && service.isRunning()) {
                    log.info("Stopping managed Appium Node server at {}", activeServerUrl);
                    service.stop();
                }
            } finally {
                service = null;
                startedByLauncher = false;
                activeServerUrl = null;
            }
        } else {
            activeServerUrl = null;
            startedByLauncher = false;
        }
    }

    public static synchronized boolean isRunning() {
        return (service != null && service.isRunning()) || activeServerUrl != null;
    }

    public static synchronized URL getServerUrl() {
        if (activeServerUrl == null) {
            throw new IllegalStateException("AppiumServerLauncher has not been started for this suite.");
        }
        return activeServerUrl;
    }

    public static AppiumServiceBuilder buildService(String host, int port) {
        try {
            Files.createDirectories(SERVER_LOG_PATH.getParent());
        } catch (Exception ignored) {
        }

        AppiumServiceBuilder builder = new AppiumServiceBuilder()
                .withIPAddress(host)
                .usingPort(port)
                .withTimeout(Duration.ofSeconds(60))
                .withArgument(GeneralServerFlag.LOG_LEVEL, "info")
                .withLogFile(SERVER_LOG_PATH.toFile());

        String nodeBinary = ConfigReader.resolveSetting("nodeBinary", "APPIUM_NODE_BINARY", detectDefaultNodeBinary());
        if (!nodeBinary.isBlank()) {
            File nodeFile = new File(nodeBinary);
            if (nodeFile.isFile()) {
                builder.usingDriverExecutable(nodeFile);
            }
        }

        String appiumJs = ConfigReader.resolveSetting("appiumJsPath", "APPIUM_JS_PATH", detectDefaultAppiumJs());
        if (!appiumJs.isBlank()) {
            File appiumFile = new File(appiumJs);
            if (appiumFile.isFile()) {
                builder.withAppiumJS(appiumFile);
            }
        }

        return builder;
    }

    private static String detectDefaultNodeBinary() {
        for (String candidate : List.of("/opt/homebrew/bin/node", "/usr/local/bin/node", "/usr/bin/node")) {
            if (Files.isExecutable(Path.of(candidate))) {
                return candidate;
            }
        }
        return "";
    }

    private static String detectDefaultAppiumJs() {
        for (String candidate : List.of(
                "/opt/homebrew/lib/node_modules/appium/build/lib/main.js",
                "/usr/local/lib/node_modules/appium/build/lib/main.js",
                "/usr/lib/node_modules/appium/build/lib/main.js")) {
            if (Files.isRegularFile(Path.of(candidate))) {
                return candidate;
            }
        }
        return "";
    }

    private static boolean isLocalLoopback(String scheme, String host) {
        return "http".equalsIgnoreCase(scheme)
                && ("127.0.0.1".equals(host) || "localhost".equalsIgnoreCase(host) || "0.0.0.0".equals(host));
    }

    public static boolean isEndpointHealthy(String statusEndpoint) {
        try {
            HttpURLConnection conn = (HttpURLConnection) URI.create(statusEndpoint).toURL().openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(1500);
            conn.setReadTimeout(1500);
            int code = conn.getResponseCode();
            return code >= 200 && code < 300;
        } catch (Exception ex) {
            return false;
        }
    }

    private static URL parseUrl(String raw) {
        try {
            return URI.create(raw).toURL();
        } catch (MalformedURLException ex) {
            throw new IllegalArgumentException("Invalid server URL: " + raw, ex);
        }
    }
}
`,
    },
  ];
}

function buildTests(config: FrameworkConfigState): GeneratedFile[] {
  const pkg = config.basePackage;
  const testBase = `src/test/java/${packageToPath(pkg)}`;
  const useExtent = config.reportingTool === 'extent' || config.reportingTool === 'both';
  const extentImport = useExtent
    ? `import ${pkg}.listeners.TestListener;\nimport org.testng.annotations.Listeners;\n`
    : '';
  const listenersAnnotation = useExtent ? `@Listeners({TestListener.class})\n` : '';

  return [
    {
      path: `${testBase}/base/BaseTest.java`,
      language: 'java',
      category: 'tests',
      description: 'Stateless BaseTest checking ConfigReader.isAppConfigured before creating ThreadLocal driver sessions.',
      content: `package ${pkg}.base;

import ${pkg}.config.ConfigReader;
import ${pkg}.driver.DriverManager;
import ${pkg}.utils.AppiumServerLauncher;
${extentImport}import org.testng.SkipException;
import org.testng.annotations.AfterMethod;
import org.testng.annotations.AfterSuite;
import org.testng.annotations.BeforeMethod;
import org.testng.annotations.BeforeSuite;
import org.testng.annotations.Optional;
import org.testng.annotations.Parameters;

/**
 * Stateless base test class (no mutable WebDriver field) ensuring parallel
 * TestNG threads stay isolated, Appium Node server starts/stops around the suite,
 * and skip guards execute prior to driver init.
 */
${listenersAnnotation}public abstract class BaseTest {

    @BeforeSuite(alwaysRun = true)
    public void startAppiumServer() {
        String mode = ConfigReader.resolveSetting("automationMode", "AUTOMATION_MODE",
                ConfigReader.getConfig().get("automationMode").getAsString());
        if ("appium-hybrid".equalsIgnoreCase(mode)
                && (ConfigReader.isAppConfigured("android") || ConfigReader.isAppConfigured("ios"))) {
            AppiumServerLauncher.startServer();
        }
    }

    @AfterSuite(alwaysRun = true)
    public void stopAppiumServer() {
        AppiumServerLauncher.stopServer();
    }

    @BeforeMethod(alwaysRun = true)
    @Parameters({"platform", "deviceName", "platformVersion", "udid", "systemPort", "wdaLocalPort", "browserName"})
    public void setUp(
            @Optional("android") String platform,
            @Optional("Pixel_8_Pro_API_34") String deviceName,
            @Optional("14.0") String platformVersion,
            @Optional("emulator-5554") String udid,
            @Optional("") String systemPort,
            @Optional("") String wdaLocalPort,
            @Optional("Chrome") String browserName) {

        if (!ConfigReader.isAppConfigured(platform)) {
            throw new SkipException("Skipping session: no valid app or mobileWebUrl configured for platform=" + platform);
        }

        DriverManager.initDriver(platform, deviceName, platformVersion, udid, systemPort, wdaLocalPort, browserName);
    }

    @AfterMethod(alwaysRun = true)
    public void tearDown() {
        DriverManager.quitDriver();
    }
}
`,
    },
    {
      path: `${testBase}/tests/SmokeTest.java`,
      language: 'java',
      category: 'tests',
      description: 'Platform-aware smoke suite verifying configuration integrity and session health.',
      content: `package ${pkg}.tests;

import ${pkg}.base.BaseTest;
import ${pkg}.config.ConfigReader;
import ${pkg}.driver.DriverManager;
import org.assertj.core.api.Assertions;
import org.testng.annotations.Test;

public class SmokeTest extends BaseTest {

    @Test(groups = {"smoke"})
    public void verifyActiveSessionAndConfig() {
        String platform = DriverManager.getPlatform();
        Assertions.assertThat(ConfigReader.isAppConfigured(platform)).isTrue();
        Assertions.assertThat(DriverManager.getDriver()).isNotNull();
    }
}
`,
    },
    {
      path: `${testBase}/tests/MobileAuthTest.java`,
      language: 'java',
      category: 'tests',
      description: 'Page Object Model authentication tests exercising LoginPage & CatalogPage.',
      content: `package ${pkg}.tests;

import ${pkg}.base.BaseTest;
import ${pkg}.pages.CatalogPage;
import ${pkg}.pages.LoginPage;
import org.assertj.core.api.Assertions;
import org.testng.annotations.DataProvider;
import org.testng.annotations.Test;

public class MobileAuthTest extends BaseTest {

    @DataProvider(name = "invalidCredentials")
    public Object[][] invalidCredentials() {
        return new Object[][] {
                {"qa.locked@mobileforge.example", "WrongPass#1", "Account locked or invalid credentials"},
                {"unknown.user@mobileforge.example", "Pass#999", "Invalid credentials"}
        };
    }

    @Test(groups = {"regression", "auth"})
    public void validCustomerCanSignInToCatalog() {
        CatalogPage catalog = new LoginPage()
                .loginAs("qa.customer@mobileforge.example", "SecureMobile#2026");

        Assertions.assertThat(catalog.getCartCount()).isGreaterThanOrEqualTo(0);
    }

    @Test(dataProvider = "invalidCredentials", groups = {"auth"})
    public void invalidLoginDisplaysInlineError(String email, String password, String expectedSnippet) {
        LoginPage loginPage = new LoginPage()
                .enterUsername(email)
                .enterPassword(password);
        loginPage.tapSignIn();

        Assertions.assertThat(loginPage.getErrorBannerText()).containsIgnoringCase(expectedSnippet);
    }
}
`,
    },
    {
      path: `${testBase}/tests/CatalogCheckoutTest.java`,
      language: 'java',
      category: 'tests',
      description: 'End-to-end POM checkout test exercising lazy scroll, cart badge, and promo code application.',
      content: `package ${pkg}.tests;

import ${pkg}.base.BaseTest;
import ${pkg}.pages.CartCheckoutPage;
import ${pkg}.pages.LoginPage;
import org.assertj.core.api.Assertions;
import org.testng.annotations.Test;

public class CatalogCheckoutTest extends BaseTest {

    @Test(groups = {"e2e", "checkout"})
    public void userCanScrollCatalogAndCompleteCheckout() {
        CartCheckoutPage checkout = new LoginPage()
                .loginAs("qa.customer@mobileforge.example", "SecureMobile#2026")
                .searchFor("Wireless Headset")
                .addProductAndOpenCart("Studio Wireless Headset")
                .applyPromoCode("MOBILE15")
                .completeCheckout();

        Assertions.assertThat(checkout.isOrderConfirmed()).isTrue();
    }
}
`,
    },
    {
      path: `${testBase}/unit/FrameworkGuardrailsUnitTest.java`,
      language: 'java',
      category: 'unit',
      description: 'Hermetic device-free unit tests verifying ConfigReader, DeepLinkHelper, VisualRegressionHelper, and BasePage bounds.',
      content: `package ${pkg}.unit;

import ${pkg}.config.ConfigReader;
import ${pkg}.pages.BasePage;
import ${pkg}.reporting.ExtentReportManager;
import ${pkg}.utils.DeepLinkHelper;
import ${pkg}.utils.VisualRegressionHelper;
import org.assertj.core.api.Assertions;
import org.openqa.selenium.Dimension;
import org.testng.annotations.Test;

import java.nio.file.Path;

public class FrameworkGuardrailsUnitTest {

    @Test(groups = {"unit"})
    public void placeholderDetectionFlagsExampleIdentifiers() {
        Assertions.assertThat(ConfigReader.looksLikePlaceholder("com.example.app")).isTrue();
        Assertions.assertThat(ConfigReader.looksLikePlaceholder("com.mobileforge.shop")).isFalse();
    }

    @Test(groups = {"unit"})
    public void deepLinkSupportsCustomAndStandardSchemes() {
        Assertions.assertThat(DeepLinkHelper.isValidDeepLink("mailto:qa@mobileforge.example")).isTrue();
        Assertions.assertThat(DeepLinkHelper.isValidDeepLink("tel:+14155550100")).isTrue();
        Assertions.assertThat(DeepLinkHelper.isValidDeepLink("mobileforge://checkout/123")).isTrue();
        Assertions.assertThat(DeepLinkHelper.isValidDeepLink("not-a-uri")).isFalse();
    }

    @Test(groups = {"unit"})
    public void baselineNameSanitizerBlocksPathTraversal() {
        String sanitized = VisualRegressionHelper.sanitizeFileName("../../evil:shot");
        Assertions.assertThat(sanitized).doesNotContain("/").doesNotContain(":");
    }

    @Test(groups = {"unit"})
    public void viewportValidationRejectsWidthBoundary() {
        Dimension viewport = new Dimension(412, 915);
        Assertions.assertThatThrownBy(() -> BasePage.validateViewportPoint(412, 100, viewport))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test(groups = {"unit"})
    public void screenshotConfigAndPathSanitizeSafely() {
        Assertions.assertThat(ConfigReader.isScreenshotOnFailure()).isEqualTo(${config.screenshotOnFailure});
        Path resolved = ExtentReportManager.resolveScreenshotPath("checkout:test", "Pixel 8/Pro");
        Assertions.assertThat(resolved.getFileName().toString())
                .startsWith("checkout_test_Pixel_8_Pro_")
                .endsWith(".png");
    }
}
`,
    },
  ];
}

function buildDockerfile(config: FrameworkConfigState): string {
  const baseImage =
    config.buildTool === 'maven'
      ? `maven:3.9.9-eclipse-temurin-${config.javaVersion}`
      : `gradle:8.11.1-jdk${config.javaVersion}`;

  const depsCopyAndWarmup =
    config.buildTool === 'maven'
      ? `COPY pom.xml ./
RUN mvn -B dependency:go-offline`
      : `COPY build.gradle settings.gradle ./
RUN gradle dependencies --no-daemon || true`;

  const compileCmd =
    config.buildTool === 'maven'
      ? 'mvn -B test-compile'
      : 'gradle testClasses --no-daemon';

  const defaultRunCmd =
    config.buildTool === 'maven'
      ? 'mvn -B test -DsuiteXmlFile="${SUITE_XML:-testng.xml}"'
      : 'gradle test -DsuiteXmlFile="${SUITE_XML:-testng.xml}" --no-daemon';

  return `# Container image with JDK ${config.javaVersion}, ${config.buildTool === 'maven' ? 'Maven 3.9' : 'Gradle 8.11'}, Node 20, Android platform-tools (adb), and Appium 2
FROM ${baseImage}

ENV DEBIAN_FRONTEND=noninteractive \\
    APPIUM_VERSION=2.11.3 \\
    APPIUM_HOME=/root/.appium \\
    APPIUM_NODE_BINARY=/usr/bin/node \\
    APPIUM_JS_PATH=/usr/lib/node_modules/appium/build/lib/main.js \\
    SUITE_XML=testng.xml

RUN apt-get update && apt-get install -y --no-install-recommends \\
    curl \\
    ca-certificates \\
    gnupg \\
    unzip \\
    android-sdk-platform-tools \\
    && curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \\
    && apt-get install -y --no-install-recommends nodejs \\
    && npm install -g "appium@\${APPIUM_VERSION}" \\
    && appium driver install uiautomator2 \\
    && npm cache clean --force \\
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

${depsCopyAndWarmup}

COPY testng.xml ./
COPY src ./src

RUN mkdir -p /app/apps /app/target/extent-reports && \\
    ${compileCmd}

EXPOSE ${config.serverPort}

CMD ["sh", "-c", "${defaultRunCmd.replace(/"/g, '\\"')}"]
`;
}

function buildDockerComposeYml(config: FrameworkConfigState): string {
  const suiteExec =
    config.buildTool === 'maven'
      ? 'mvn -B test -DsuiteXmlFile="$$SUITE_XML"'
      : 'gradle test -DsuiteXmlFile="$$SUITE_XML" --no-daemon';

  const unitExec =
    config.buildTool === 'maven'
      ? '["mvn", "-B", "test", "-Dtest=FrameworkGuardrailsUnitTest"]'
      : '["gradle", "test", "--tests", "*FrameworkGuardrailsUnitTest", "--no-daemon"]';

  return `services:
  appium:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: ${config.artifactId}-appium
    command:
      - appium
      - --address
      - 0.0.0.0
      - --port
      - "${config.serverPort}"
      - --log-level
      - info
      - --relaxed-security
    ports:
      - "${config.serverPort}:${config.serverPort}"
    extra_hosts:
      - "host.docker.internal:host-gateway"
    # Uncomment when connecting to host-attached USB devices or a host ADB daemon:
    # environment:
    #   ADB_SERVER_SOCKET: "tcp:host.docker.internal:5037"
    volumes:
      - ./apps:/app/apps:ro
    healthcheck:
      test: ["CMD", "curl", "-fsS", "http://127.0.0.1:${config.serverPort}/status"]
      interval: 10s
      timeout: 5s
      retries: 10
      start_period: 15s
    networks:
      - mobileforge-net

  test-runner:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: ${config.artifactId}-test-runner
    depends_on:
      appium:
        condition: service_healthy
    environment:
      APPIUM_REMOTE_URL: "http://appium:${config.serverPort}"
      AUTOMATION_MODE: "${config.automationMode}"
      EXPLICIT_WAIT_SEC: "${config.explicitWaitSec}"
      RETRY_COUNT: "${config.retryCount}"
      SCREENSHOT_ON_FAILURE: "${config.screenshotOnFailure}"
      UPDATE_BASELINES: "${config.updateBaselines}"
      SUITE_XML: "testng.xml"
    volumes:
      - ./target/extent-reports:/app/target/extent-reports
      - ./apps:/app/apps:ro
      - ./src/test/resources/config.json:/app/src/test/resources/config.json:ro
    command: ["sh", "-c", "${suiteExec.replace(/"/g, '\\"')}"]
    networks:
      - mobileforge-net

  unit-tests:
    build:
      context: .
      dockerfile: Dockerfile
    profiles:
      - unit
    command: ${unitExec}
    networks:
      - mobileforge-net

  android-emulator:
    image: budtmo/docker-android:emulator_14.0
    profiles:
      - emulator
    privileged: true
    devices:
      - /dev/kvm:/dev/kvm
    ports:
      - "6080:6080"
      - "5555:5555"
    environment:
      EMULATOR_DEVICE: "Samsung Galaxy S10"
      WEB_VNC: "true"
      APPIUM: "false"
    networks:
      - mobileforge-net

networks:
  mobileforge-net:
    driver: bridge
`;
}

function buildCiAndDocs(config: FrameworkConfigState): GeneratedFile[] {
  const compileCmd =
    config.buildTool === 'maven'
      ? 'mvn -B test-compile'
      : './gradlew testClasses --no-daemon';
  const unitTestCmd =
    config.buildTool === 'maven'
      ? 'mvn -B test -Dtest=FrameworkGuardrailsUnitTest'
      : './gradlew test --tests "*FrameworkGuardrailsUnitTest" --no-daemon';
  const suiteCmd =
    config.buildTool === 'maven'
      ? 'mvn -B test -DsuiteXmlFile=testng.xml'
      : './gradlew test -DsuiteXmlFile=testng.xml --no-daemon';

  return [
    {
      path: 'Dockerfile',
      language: 'dockerfile',
      category: 'ci',
      description: 'Container image bundling JDK, Maven/Gradle, Node 20, ADB, and Appium 2 with uiautomator2 for headless TestNG execution.',
      content: buildDockerfile(config),
    },
    {
      path: 'docker-compose.yml',
      language: 'yaml',
      category: 'ci',
      description: 'Multi-container Compose stack orchestrating a healthy Appium 2 service, TestNG test-runner, ExtentReports volume, and optional emulator/unit profiles.',
      content: buildDockerComposeYml(config),
    },
    {
      path: 'src/test/resources/logback-test.xml',
      language: 'xml',
      category: 'config',
      description: 'Test-scoped SLF4J Logback configuration (kept out of src/main/resources).',
      content: `<?xml version="1.0" encoding="UTF-8"?>
<configuration>
    <appender name="STDOUT" class="ch.qos.logback.core.ConsoleAppender">
        <encoder>
            <pattern>%d{HH:mm:ss.SSS} [%thread] %-5level %logger{36} - %msg%n</pattern>
        </encoder>
    </appender>

    <root level="INFO">
        <appender-ref ref="STDOUT"/>
    </root>
</configuration>
`,
    },
    {
      path: '.github/workflows/mobile-tests.yml',
      language: 'yaml',
      category: 'ci',
      description: 'Unconditional compile + hermetic unit test workflow with KVM permissions and pinned Appium 2.',
      content: `name: Mobile TestNG CI

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  verify-and-unit-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '${config.javaVersion}'
      - name: Unconditional Compile Verification
        run: ${compileCmd}
      - name: Run Hermetic Unit Tests (No Device Required)
        run: ${unitTestCmd}

  android-emulator-suite:
    needs: verify-and-unit-test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '${config.javaVersion}'
      - name: Enable KVM for x86_64 Emulator
        run: |
          echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules
          sudo udevadm control --reload-rules
          sudo udevadm trigger --name-match=kvm
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - name: Install Pinned Appium 2 & UiAutomator2
        run: |
          npm install -g appium@2.11.3
          appium driver install uiautomator2
      - name: Fetch App Binary & Enforce Availability on main
        env:
          APP_ARTIFACT_URL: \${{ secrets.ANDROID_APP_URL }}
        run: |
          mkdir -p apps/android
          if [ -n "$APP_ARTIFACT_URL" ]; then
            curl -fsSL "$APP_ARTIFACT_URL" -o apps/android/mobileforge-demo.apk
          elif [ "\${{ github.ref_name }}" = "main" ] && [ ! -f apps/android/mobileforge-demo.apk ]; then
            echo "Missing Android binary on main branch" && exit 1
          fi
      - name: Run TestNG Android Suite
        uses: reactivecircus/android-emulator-runner@v2
        with:
          api-level: 34
          target: google_apis
          arch: x86_64
          profile: pixel_7
          script: ${suiteCmd}
      - name: Upload ExtentReports HTML
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: extent-reports
          path: target/extent-reports/
`,
    },
    {
      path: '.gitignore',
      language: 'markdown',
      category: 'ci',
      description: 'Ignore compiled artifacts, Extent output, and local mobile app binaries.',
      content: `target/
build/
.gradle/
apps/*.apk
apps/*.app
apps/*.ipa
*.iml
.idea/
`,
    },
    {
      path: 'Jenkinsfile',
      language: 'groovy',
      category: 'ci',
      description: 'Declarative Jenkins pipeline using beforeAgent true, strict main-branch binary check, and unconditional unit verification.',
      content: `pipeline {
    agent none

    parameters {
        choice(name: 'SUITE', choices: ['all', 'android', 'ios'], description: 'Target mobile suite')
        string(name: 'APP_ARTIFACT_URL', defaultValue: '', description: 'Signed app archive URL')
    }

    stages {
        stage('Compile & Unit Tests') {
            agent { label 'linux-jdk${config.javaVersion}' }
            steps {
                sh '${compileCmd}'
                sh '${unitTestCmd}'
            }
        }

        stage('Android Suite') {
            when {
                beforeAgent true
                expression { params.SUITE == 'all' || params.SUITE == 'android' }
            }
            agent { label 'android-emulator' }
            steps {
                script {
                    if (!params.APP_ARTIFACT_URL?.trim() && env.BRANCH_NAME == 'main') {
                        error('APP_ARTIFACT_URL is required on main branch')
                    }
                    if (params.APP_ARTIFACT_URL?.trim()) {
                        sh 'mkdir -p apps/android && curl -fsSL "$APP_ARTIFACT_URL" -o apps/android/mobileforge-demo.apk'
                    }
                }
                sh '${suiteCmd}'
            }
            post {
                always {
                    archiveArtifacts artifacts: 'target/extent-reports/**', allowEmptyArchive: true
                }
            }
        }

        stage('iOS Suite') {
            when {
                beforeAgent true
                expression { params.SUITE == 'all' || params.SUITE == 'ios' }
            }
            agent { label 'macos-xcode' }
            steps {
                script {
                    if (!params.APP_ARTIFACT_URL?.trim() && env.BRANCH_NAME == 'main') {
                        error('APP_ARTIFACT_URL is required on main branch')
                    }
                    if (params.APP_ARTIFACT_URL?.trim()) {
                        sh 'mkdir -p apps/ios && curl -fsSL "$APP_ARTIFACT_URL" -o apps/ios/MobileForgeDemo.app.zip'
                    }
                }
                sh '${suiteCmd}'
            }
            post {
                always {
                    archiveArtifacts artifacts: 'target/extent-reports/**', allowEmptyArchive: true
                }
            }
        }
    }
}
`,
    },
    {
      path: 'README.md',
      language: 'markdown',
      category: 'ci',
      description: 'Complete framework quickstart, CLI flags, Page Object Model architecture, and reporting guide.',
      content: `# ${config.projectName}

Production mobile test automation framework built with **Java ${config.javaVersion}**, **TestNG 7.10.2**, **Selenium 4.27.0**${config.automationMode === 'appium-hybrid' ? ', **Appium Java Client 9.4.0**' : ' (Mobile Web Emulation)'}, and **${config.reportingTool === 'allure' ? 'Allure TestNG' : config.reportingTool === 'both' ? 'ExtentReports 5 + Allure TestNG' : 'ExtentReports 5'}**.

## Prerequisites
- **JDK ${config.javaVersion}** (Temurin or OpenJDK)
- **${config.buildTool === 'maven' ? 'Apache Maven 3.9+' : 'Gradle 8.x (or wrapper)'}**
${config.automationMode === 'appium-hybrid' ? '- **Node.js 20+ & Appium Server 2.11.3+** with \`uiautomator2\` (Android) and/or \`xcuitest\` (iOS) drivers\n- **Android SDK / Emulator** or **Xcode / iOS Simulator** matching \`testng.xml\` device profiles' : '- **Selenium Grid / ChromeDriver** reachable at \`' + config.serverScheme + '://' + config.serverHost + ':' + config.serverPort + '\`'}
- **Docker & Docker Compose** (optional, for containerized Appium + TestNG runs via \`Dockerfile\` and \`docker-compose.yml\`)

## Project Layout
\`\`\`text
.
├── ${config.buildTool === 'maven' ? 'pom.xml' : 'build.gradle & settings.gradle'}
├── testng.xml                                  # Suite definition with per-device <test> parameters
├── Dockerfile                                  # Container image with JDK ${config.javaVersion}, ${config.buildTool === 'maven' ? 'Maven' : 'Gradle'}, Node 20 & Appium 2
├── docker-compose.yml                          # Orchestrated appium + test-runner (+ unit/emulator profiles)
├── Jenkinsfile                                 # Declarative CI pipeline with beforeAgent guards
├── .github/workflows/mobile-tests.yml          # GitHub Actions compile, unit-test & emulator workflow
├── .gitignore                                  # Ignores compiled outputs, ExtentReports & local binaries
├── docs/
│   ├── ARCHITECTURE.md                         # ThreadLocal isolation, waits, gestures & visual guardrails
│   ├── EXTENT_REPORTS.md                       # ExtentReports 5 & Base64/PNG failure screenshot listener
│   └── CI_CD_AND_PARALLELISM.md                # Device matrix, systemPort/wdaLocalPort & CI artifact guide
└── src/
    ├── main/java/${packageToPath(config.basePackage)}/
    │   ├── config/ConfigReader.java            # -D > env > -Dconfig.file > classpath config.json
    │   ├── driver/AppiumServerManager.java     # Scheme/port resolver & /status health reuse
    │   ├── driver/DriverManager.java           # ThreadLocal<WebDriver> with Duration.ZERO implicit wait
    │   ├── pages/BasePage.java                 # Shared waits, W3C scroll gestures, redacted typing
    │   ├── pages/{Login,Catalog,CartCheckout,Settings}Page.java
    │   ├── listeners/{TestListener,ExtentTestListener,RetryAnalyzer,AnnotationTransformer}.java
    │   ├── reporting/ExtentReportManager.java  # ThreadLocal<ExtentTest> & ExtentSparkReporter
    │   └── utils/{AppiumServerLauncher,VisualRegressionHelper,DeepLinkHelper}.java
    └── test/
        ├── java/${packageToPath(config.basePackage)}/
        │   ├── base/BaseTest.java              # Suite Appium hooks, skip guard & ThreadLocal setup/teardown
        │   ├── tests/{SmokeTest,MobileAuthTest,CatalogCheckoutTest}.java
        │   └── unit/FrameworkGuardrailsUnitTest.java
        └── resources/{config.json,logback-test.xml}
\`\`\`

## Quickstart Commands
\`\`\`bash
# 1. Compile all main & test sources unconditionally
${compileCmd}

# 2. Run device-free hermetic unit tests (no emulator or Appium required)
${unitTestCmd}

# 3. Execute the configured TestNG suite (${config.parallelMode}, thread-count=${config.threadCount})
${suiteCmd}

# 4. Run a single test class directly (TestListener stays active via @Listeners on BaseTest)
${config.buildTool === 'maven' ? 'mvn -B test -Dtest=CatalogCheckoutTest' : './gradlew test --tests "*CatalogCheckoutTest" --no-daemon'}

# 5. Override configuration file or explicitly record missing visual baselines
${config.buildTool === 'maven' ? 'mvn -B test -Dconfig.file=ci-config.json -DupdateBaselines=true' : './gradlew test -Dconfig.file=ci-config.json -DupdateBaselines=true'}
\`\`\`

## Containerized Execution (Docker & Compose)
\`\`\`bash
# 1. Run hermetic unit tests inside the container image (no Appium/device required)
docker compose --profile unit run --rm unit-tests

# 2. Start the Appium server container, wait for /status healthcheck, and run TestNG
docker compose up --build --abort-on-container-exit --exit-code-from test-runner test-runner

# 3. Clean up containers and inspect generated HTML reports & failure screenshots on host
docker compose down && open target/extent-reports/ExtentReport.html
\`\`\`

## Appium Server Lifecycle & Reporting
- **Programmatic Appium Lifecycle (\`AppiumServerLauncher\`)**: \`BaseTest\` starts the local Appium Node server in \`@BeforeSuite\` (when \`automationMode=appium-hybrid\` and an app is configured) and stops it in \`@AfterSuite\`. When \`APPIUM_REMOTE_URL\` is set or \`reuseHealthyServer=${config.reuseHealthyServer}\` detects an existing \`/status\` endpoint, \`startedByLauncher\` remains \`false\` so external servers are never terminated. Server logs write to \`target/extent-reports/appium-server.log\`.
- **ExtentReports & Failure Screenshots (\`TestListener\`)**: HTML reports write to \`target/extent-reports/ExtentReport.html\`, while failure screenshots save as PNGs under \`target/extent-reports/screenshots/\` and embed inline via Base64 (controlled by \`screenshotOnFailure=${config.screenshotOnFailure}\` / \`SCREENSHOT_ON_FAILURE\`).

## Configuration Precedence
\`ConfigReader\` resolves settings deterministically in the following order:
1. **JVM System Properties** (\`-DexplicitWaitSec=20\`, \`-DretryCount=2\`, \`-DscreenshotOnFailure=true\`, \`-DupdateBaselines=true\`, \`-Dconfig.file=ci-config.json\`, \`-DremoteUrl=http://127.0.0.1:4723\`, \`-DnodeBinary=/usr/bin/node\`, \`-DappiumJsPath=...\`)
2. **Environment Variables** (\`EXPLICIT_WAIT_SEC\`, \`RETRY_COUNT\`, \`UPDATE_BASELINES\`, \`SCREENSHOT_ON_FAILURE\`, \`AUTOMATION_MODE\`, \`APPIUM_REMOTE_URL\`, \`APPIUM_SCHEME\`, \`APPIUM_HOST\`, \`APPIUM_PORT\`, \`APPIUM_NODE_BINARY\`, \`APPIUM_JS_PATH\`)
3. **Externalized or Classpath JSON** (\`-Dconfig.file\` if provided, otherwise \`src/test/resources/config.json\`, parsed as UTF-8)

## Troubleshooting
- **Tests skip with \`SkipException: no valid app or mobileWebUrl configured\`**: \`BaseTest.setUp\` checks \`ConfigReader.isAppConfigured(platform)\` before starting a driver. Ensure \`src/test/resources/config.json\` (or \`-Dconfig.file\`) replaces any placeholder markers (\`com.example\`, \`placeholder\`, \`path/to/\`, \`your_app\`, \`changeme\`) with a real package/bundle ID, reachable \`mobileWebUrl\`, or existing binary path.
- **Appium Node binary or \`main.js\` not found**: Export \`APPIUM_NODE_BINARY\` (e.g. \`/usr/local/bin/node\`) and \`APPIUM_JS_PATH\` (e.g. \`$(npm root -g)/appium/build/lib/main.js\`), or pass \`-DnodeBinary\` / \`-DappiumJsPath\`.
- **Appium server port conflict or remote grid target**: Set \`APPIUM_REMOTE_URL\` (or \`-DremoteUrl=...\`) to point directly at a running Appium/Selenium Grid endpoint (used automatically by \`docker-compose.yml\`), or enable \`reuseHealthyServer\` so \`AppiumServerLauncher\` / \`AppiumServerManager\` probes \`/status\` before binding \`port\`.
- **Visual baseline assertion fails on fresh checkout**: \`VisualRegressionHelper\` intentionally fails when a baseline PNG is missing under \`src/test/resources/baselines/\`. Re-run with \`-DupdateBaselines=true\` or \`UPDATE_BASELINES=true\` to record new baselines explicitly.
- **Parallel device collision**: Ensure each \`<test>\` block in \`testng.xml\` specifies unique \`udid\`, Android \`systemPort\`, and iOS \`wdaLocalPort\` parameters.

## Further Reading
- [Architecture & Page Object Model](docs/ARCHITECTURE.md)
- [ExtentReports & Failure Screenshot Listener](docs/EXTENT_REPORTS.md)
- [Parallel Device Matrix & CI/CD](docs/CI_CD_AND_PARALLELISM.md)
- [Changelog](CHANGELOG.md)
`,
    },
    {
      path: 'docs/ARCHITECTURE.md',
      language: 'markdown',
      category: 'ci',
      description: 'Deep-dive architecture guide covering ThreadLocal driver safety, BasePage POM design, and reliability guardrails.',
      content: `# Framework Architecture

## 1. Stateless Test & ThreadLocal Driver Isolation
- \`BaseTest\` contains **zero mutable \`WebDriver\` instance fields**. Parallel TestNG threads resolve their active session exclusively through \`DriverManager.getDriver()\`.
- \`DriverManager.initDriver(...)\` locks implicit wait to \`Duration.ZERO\` so explicit \`WebDriverWait\` polling never compounds with implicit timeouts.
- Before creating any remote session, \`BaseTest.setUp(...)\` calls \`ConfigReader.isAppConfigured(platform)\` and throws \`SkipException\` if neither a valid non-placeholder app identifier nor an existing binary path is present.

## 2. Page Object Model (\`pages/\`)
\`BasePage\` centralizes cross-screen mechanics so individual screen classes stay focused on locators and domain intent:
- **Explicit Waits**: \`waitForVisible(By)\` and \`waitForClickable(By)\` bound to \`ConfigReader.getExplicitWaitSec()\` (${config.explicitWaitSec}s default).
- **Sensitive Log Redaction**: \`typeText(locator, value, label, true)\` masks passwords as \`********\` in both SLF4J and ExtentReports when \`redactSensitiveLogs\` is enabled (\`${config.redactSensitiveLogs}\`).
- **Lazy List Scrolling**: \`scrollToElement(By, maxScrolls)\` re-queries the \`By\` locator after each W3C \`PointerInput\` touch swipe and validates touch coordinates with \`validateViewportPoint\`.
- **Fluent Screen Objects**: \`LoginPage\`, \`CatalogPage\`, \`CartCheckoutPage\`, and \`SettingsPage\` return the destination page object from navigation actions.

## 3. Server Resolution & Reliability Utilities
- **\`AppiumServerLauncher\`**: Programmatically starts and stops the local Appium Node server (\`AppiumDriverLocalService\`) in \`BaseTest\` \`@BeforeSuite\` / \`@AfterSuite\`, resolves \`APPIUM_NODE_BINARY\` & \`APPIUM_JS_PATH\` (with OS auto-detection), honors \`reuseHealthyServer=${config.reuseHealthyServer}\`, and tracks \`startedByLauncher\` so teardown never kills an externally managed server.
- **\`AppiumServerManager\`**: Coordinates with \`AppiumServerLauncher\` and honors \`serverScheme\` (\`${config.serverScheme}\`), \`serverHost\` (\`${config.serverHost}\`), and \`serverPort\` (\`${config.serverPort}\`) via \`AppiumServiceBuilder().usingPort(port)\`.
- **\`RetryAnalyzer\` + \`AnnotationTransformer\`**: Keys retry attempts by \`testBlock::class#method[params]\` in a \`ConcurrentHashMap\` so DataProvider rows and parallel devices never exhaust another row's retry budget (\`retryCount=${config.retryCount}\`).
- **\`VisualRegressionHelper\`**: Compares screenshots per \`platform/deviceName/baseline.png\`, strips top status-bar pixels (\`ignoreTopPx\`), sanitizes file tokens, and fails missing baselines unless \`-DupdateBaselines=true\` is set.
- **\`DeepLinkHelper\`**: Validates custom schemes (\`mobileforge://...\`), \`mailto:\`, and \`tel:\` URIs without rejecting non-authority schemes.
`,
    },
    {
      path: 'docs/EXTENT_REPORTS.md',
      language: 'markdown',
      category: 'ci',
      description: 'ExtentReports 5 integration, ThreadLocal lifecycle, Base64 + PNG failure capture, and retry diagnostics.',
      content: `# ExtentReports & Failure Screenshot Listener

## Overview
HTML execution reporting is coordinated by \`ExtentReportManager\`, \`ExtentTestListener\`, and \`TestListener\` (active reporting mode: **${config.reportingTool}**, \`screenshotOnFailure\`: **${config.screenshotOnFailure}**).

- **HTML Output**: \`target/extent-reports/ExtentReport.html\` (self-contained ExtentSpark report)
- **Failure Screenshots**: Saved both as PNG files under \`target/extent-reports/screenshots/<method>_<device>_<timestamp>.png\` and embedded inline via \`MediaEntityBuilder.createScreenCaptureFromBase64String(base64, label).build()\`.

## Listener Registration & Deduplication
\`TestListener\` implements \`ITestListener\`, \`ISuiteListener\`, and \`IConfigurationListener\` (with \`ExtentTestListener\` available as a compatibility subclass):
1. Registered globally in \`testng.xml\` under \`<listeners>\` for full suite runs.
${config.reportingTool === 'extent' || config.reportingTool === 'both' ? '2. Registered via `@Listeners({TestListener.class})` on `BaseTest` so single-class IDE runs and `-Dtest=...` executions also produce HTML reports.\n3. Uses `ITestResult` attributes (`extent.test.initialized`, `extent.failure.attached`) to guarantee zero duplicate report nodes or screenshots if both registrations fire.' : '2. Switch `reportingTool` to `extent` or `both` in `testng.xml` / `BaseTest` to activate TestListener automatically.'}

## Lifecycle & Failure Handling
- **\`onTestStart\`**: Creates a thread-isolated \`ExtentTest\` node via \`ExtentReportManager.createTest(...)\`, assigns device and platform/class categories, and logs thread name plus safely redacted DataProvider parameters.
- **\`BasePage.logStep\` / \`captureStepScreenshot\`**: Streams user actions (\`Tap on [...]\`, \`Type '********' into [...]\`) and optional step screenshots straight into the active \`ThreadLocal<ExtentTest>\`.
- **\`onTestFailure\` & \`onConfigurationFailure\`**: Checks \`ConfigReader.isScreenshotOnFailure()\` (\`-DscreenshotOnFailure=true|false\`, \`SCREENSHOT_ON_FAILURE\`) and \`DriverManager.hasDriver()\`, captures \`OutputType.BYTES\`, persists a sanitized PNG file, and embeds the Base64 image alongside the exception stack trace.
- **\`onTestSkipped\`**: Checks \`result.wasRetried()\`—retried failures log as \`Status.WARNING\` with a diagnostic screenshot rather than misleadingly marking the attempt as skipped.
`,
    },
    {
      path: 'docs/CI_CD_AND_PARALLELISM.md',
      language: 'markdown',
      category: 'ci',
      description: 'Parallel TestNG device isolation, port allocation, GitHub Actions, and Jenkins pipeline documentation.',
      content: `# Parallel Execution & CI/CD Guide

## Per-Device Parameter Isolation (\`testng.xml\`)
Running parallel blocks against a shared global configuration causes Appium port and UDID collisions. Every \`<test>\` block in \`testng.xml\` injects isolated parameters:
- \`platform\`, \`deviceName\`, \`platformVersion\`, \`udid\`, \`browserName\`, \`automationName\`
- \`systemPort\` (unique per Android device, e.g. \`8201\`)
- \`wdaLocalPort\` (unique per iOS device, e.g. \`8101\`)

Current configured mode: \`parallel="${config.parallelMode}"\` with \`thread-count="${config.threadCount}"\` across **${config.devices.filter((d) => d.enabled).length} enabled device(s)**.

## GitHub Actions (\`.github/workflows/mobile-tests.yml\`)
1. **\`verify-and-unit-test\`**: Unconditionally compiles sources (\`${compileCmd}\`) and runs device-free unit tests (\`${unitTestCmd}\`) on every push and PR.
2. **\`android-emulator-suite\`**: Enables KVM permissions, installs pinned \`appium@2.11.3\` + \`uiautomator2\`, enforces binary availability on \`main\`, runs \`${suiteCmd}\`, and uploads \`target/extent-reports/\` with \`if: always()\`.

## Jenkins (\`Jenkinsfile\`)
- Uses \`agent none\` at pipeline root and \`when { beforeAgent true }\` on platform stages so an iOS-only run never reserves an Android node (and vice versa).
- Fails fast on \`main\` when \`APP_ARTIFACT_URL\` is omitted, preventing silent green no-op builds.
- Archives \`target/extent-reports/**\` in \`post { always }\` so failure screenshots are always preserved.

## Containerized Execution (\`Dockerfile\` & \`docker-compose.yml\`)
- **\`Dockerfile\`**: Builds on \`${config.buildTool === 'maven' ? `maven:3.9.9-eclipse-temurin-${config.javaVersion}` : `gradle:8.11.1-jdk${config.javaVersion}`}\`, installs Node 20, \`android-sdk-platform-tools\`, and pinned \`appium@2.11.3\` + \`uiautomator2\`, exposes \`APPIUM_NODE_BINARY\`/\`APPIUM_JS_PATH\` for standalone \`AppiumServerLauncher\` runs, and runs \`${config.buildTool === 'maven' ? 'mvn -B test-compile' : 'gradle testClasses --no-daemon'}\` at image build time.
- **\`docker-compose.yml\`**: Runs an isolated \`appium\` container on port \`${config.serverPort}\` with a \`/status\` healthcheck and a \`test-runner\` container configured with \`APPIUM_REMOTE_URL=http://appium:${config.serverPort}\` (so \`AppiumServerLauncher\` skips redundant local server spawning), mounting \`./target/extent-reports\` back to the host alongside optional \`unit\` and KVM \`emulator\` profiles.
`,
    },
    {
      path: 'CHANGELOG.md',
      language: 'markdown',
      category: 'ci',
      description: 'Full release history (v1.0.0–v2.0.0) synced with framework code, POM refactoring, and ExtentReports integration.',
      content: `# Changelog

All notable changes to this project will be documented in this file.

## [2.0.0] - 2026-12-12

### Added
- **Page Object Model (\`pages/\`)**: Refactored test flows onto \`BasePage\` (centralized \`WebDriverWait\`, W3C \`PointerInput\` scroll gestures, viewport bounds validation, sensitive password masking, and \`captureScreenshotBytes\`) and dedicated screen page classes (\`LoginPage\`, \`CatalogPage\`, \`CartCheckoutPage\`, \`SettingsPage\`).
- **ExtentReports 5 + Failure Screenshot Listener (\`reporting/\`, \`listeners/\`)**: Added \`ExtentReportManager\` (\`ThreadLocal<ExtentTest>\`, \`ExtentSparkReporter\`, system info metadata), \`TestListener\` (\`ITestListener\`, \`ISuiteListener\`, \`IConfigurationListener\`), and compatibility alias \`ExtentTestListener\` honoring \`ConfigReader.isScreenshotOnFailure()\` to capture \`OutputType.BYTES\` failure screenshots as both disk PNGs under \`target/extent-reports/screenshots/\` and inline Base64 attachments, plus \`@Listeners({TestListener.class})\` on \`BaseTest\` for single-class IDE runs.
- **Programmatic Appium Node Launcher (\`utils/AppiumServerLauncher.java\`)**: Added \`AppiumServerLauncher\` wired into \`BaseTest\` (\`@BeforeSuite\` / \`@AfterSuite\`) and \`AppiumServerManager\` with Node/AppiumJS path resolution, \`startedByLauncher\` ownership tracking, and \`target/extent-reports/appium-server.log\` output.
- **Containerized Execution (\`Dockerfile\`, \`docker-compose.yml\`)**: Added a multi-tool \`Dockerfile\` (JDK ${config.javaVersion}, ${config.buildTool === 'maven' ? 'Maven' : 'Gradle'}, Node 20, ADB, Appium 2.11.3 + \`uiautomator2\`) and \`docker-compose.yml\` orchestrating \`appium\`, \`test-runner\` (\`APPIUM_REMOTE_URL\` + \`target/extent-reports\` volume), \`unit-tests\`, and optional KVM \`android-emulator\` profiles.
- **Hermetic Guardrail Unit Tests**: Added \`FrameworkGuardrailsUnitTest\` verifying placeholder detection, \`DeepLinkHelper\` scheme parsing, \`VisualRegressionHelper\` path sanitization, \`BasePage.validateViewportPoint\`, and \`ConfigReader.isScreenshotOnFailure()\` / \`ExtentReportManager.resolveScreenshotPath\`.
- **Framework Documentation Suite**: Added \`docs/ARCHITECTURE.md\`, \`docs/EXTENT_REPORTS.md\`, \`docs/CI_CD_AND_PARALLELISM.md\`, and expanded \`README.md\` with Appium lifecycle, Docker/Compose quickstarts, configuration precedence, and troubleshooting.

### Changed
- **Dependency Alignment**: Updated Selenium to \`4.27.0\`, Appium Java Client to \`9.4.0\`, TestNG to \`7.10.2\`, ExtentReports to \`5.1.2\`, and bumped project artifact version to \`2.0.0\`.
- **Per-Device Parallel Isolation (\`testng.xml\`)**: Supplied distinct \`udid\`, \`systemPort\`, and \`wdaLocalPort\` parameters per \`<test>\` block and removed mutable driver fields from \`BaseTest\`.
- **Configuration & Failure Capture Controls (\`ConfigReader.java\`)**: Added \`isScreenshotOnFailure()\` honoring \`-DscreenshotOnFailure\` and \`SCREENSHOT_ON_FAILURE\`, plus \`-DnodeBinary\`/\`APPIUM_NODE_BINARY\` and \`-DappiumJsPath\`/\`APPIUM_JS_PATH\` resolution for \`AppiumServerLauncher\`.

### Fixed
- **Retry Diagnostics (\`TestListener.java\`, \`RetryAnalyzer.java\`, \`AnnotationTransformer.java\`)**: Attached \`RetryAnalyzer\` cleanly even when TestNG defaults to \`DisabledRetryAnalyzer\`, keyed retries by \`testBlock::class#method[params]\`, and logged \`result.wasRetried()\` attempts as \`Status.WARNING\` with diagnostic screenshots instead of marking them skipped.
- **External Config & Server Lifecycle (\`ConfigReader.java\`, \`AppiumServerManager.java\`, \`AppiumServerLauncher.java\`)**: Added \`-Dconfig.file\` UTF-8 loading, moved \`logback-test.xml\` to test resources, honored \`serverScheme\`/\`serverHost\`/\`serverPort\` via \`usingPort(port)\` with optional \`/status\` reuse, and omitted \`SESSION_OVERRIDE\` to keep parallel sessions isolated.

## [1.9.0] - 2026-12-12

### Fixed
- **CI compiles unconditionally** (\`android-tests.yml\`, \`ios-tests.yml\`): Added an always-run \`mvn -B clean test-compile\` step so code failures fail CI even with no app binary. A missing binary now fails the build on \`main\` (with a warning elsewhere) instead of producing a green run that tested nothing.
- **Skip before session creation** (\`BaseTest.java\`): The app-configured check now runs in \`@BeforeMethod\` before the driver is created, so runs with placeholder config skip cleanly instead of attempting (and failing) a real Appium session. Placeholder detection also treats \`com.example\` package defaults as unconfigured.
- **Sequential blocks by default** (\`testng.xml\`, \`testng-android.xml\`, \`testng-ios.xml\`): Changed \`thread-count\` from 2 to 1. Two parallel sessions need two separate device configs; without them, sessions collide on the same device.
- **Visual baselines are no longer auto-approved** (\`VisualRegressionHelper.java\`): A missing baseline now fails the check unless \`UPDATE_BASELINES=true\` (or \`-DupdateBaselines=true\`) is set, fixing vacuous passes on fresh checkouts.
- **Jenkins agent waste** (\`Jenkinsfile\`): Added \`beforeAgent true\` to both stages so choosing a single suite no longer reserves the other platform's agent; each stage now compiles first and warns (with a fetch point) when the app binary is absent.
- **Android CI pairing** (\`android-tests.yml\`): Corrected Android 13 to API 33 (was "Pixel 6 API 31" with \`api-level: 31\`, i.e. Android 12) and added the missing KVM permission setup for the x86_64 emulator on \`ubuntu-latest\`. Appium installs are pinned to major version 2.
- **Platform-correct app check** (\`SmokeTest.java\`): \`testAppArtifactConfigured\` now reads the \`app\` capability for the suite's platform (was always Android) and verifies the file exists on disk.

### Changed
- Bumped project version to \`1.9.0\`.
- Documentation (\`README.md\`, \`CHANGELOG.md\`): Re-synced with the code. The parallel-execution section now says blocks run sequentially by default and explains the device-config requirement; the CI section describes the unconditional compile and the fail-on-missing-app behavior on \`main\`; the troubleshooting entry for port conflicts points at \`APPIUM_REMOTE_URL\`. Several 1.8.5 entries below described intended changes that were not actually present in that release; they are corrected here rather than rewritten in place.

## [1.8.5] - 2026-12-10

### Added
- **Sample Jenkins pipeline** (\`Jenkinsfile\`): Runs the Android and iOS suites as concurrent stages on labeled agents (\`linux && android\`, \`macos && xcode\`), publishing JUnit results and archiving screenshots, visual diffs, and Allure results. Documented in the README's CI section.

### Fixed
- **Maven Surefire AspectJ agent & version** (\`pom.xml\`): Bumped project version from \`1.8.4\` to \`1.8.5\` to match release history; replaced the unresolved \`\${org.aspectj:aspectjweaver:jar}\` placeholder in Surefire's \`argLine\` with \`\${settings.localRepository}/org/aspectj/aspectjweaver/\${aspectj.version}/aspectjweaver-\${aspectj.version}.jar\`; wired \`maven-compiler-plugin\` to \`\${maven.compiler.source}\` / \`\${maven.compiler.target}\`.
- **GitHub Actions CI** (\`android-tests.yml\`, \`ios-tests.yml\`): Added KVM device permissions before \`android-emulator-runner\` on \`ubuntu-latest\`, removed unused \`-Dplatform\` flags, moved \`app_check\` before Node/Appium setup with a \`mvn -B test-compile\` fallback when no app binary is present, added latest-simulator fallback in \`ios-tests.yml\`, and added \`visual-diffs\` artifact uploads with \`if-no-files-found: ignore\`.
- **Jenkins pipeline** (\`Jenkinsfile\`): Used \`env.WORKSPACE\`, handled \`params.SUITE == null\` on first unparameterized run, enabled Maven batch mode (\`-B\`), and aligned comments with actual app-path behavior.
- **Core utilities, listeners, and tests**: Hardened thread-safety, null/input validation, temp-file cleanup, retry handling (\`AtomicInteger\`, preserved explicit \`@Test(retryAnalyzer = ...)\`), Allure screenshot attachments (\`OutputType.BYTES\`), and platform-aware \`SmokeTest\`/\`IOSTest\` skip checks.
- **Documentation & XML** (\`README.md\`, \`CHANGELOG.md\`, \`logback.xml\`): Synced \`README.md\` with test skip behavior, report paths, and CI steps; added XML declaration to \`logback.xml\`.

## [1.8.4] - 2026-12-10

### Fixed
- **Retry mechanism** (\`AnnotationTransformer.java\`): The transformer only attached the retry analyzer when \`getRetryAnalyzerClass()\` returned null, but TestNG's \`@Test\` annotation defaults to a non-null \`DisabledRetryAnalyzer\` — so the configured \`retryCount\` was silently ignored. The analyzer is now attached unconditionally; with \`retryCount = 0\` it is a no-op.
- **Framework config keys leaked into capabilities** (\`DriverManager.java\`): \`launchElementId\`, \`sampleButtonId\`, and \`expectedResultText\` are test-configuration keys, but they were sent to the Appium server as session capabilities, which servers can reject. They are now filtered out.
- **Parallel session conflicts** (\`AppiumServerManager.java\`): Removed the \`SESSION_OVERRIDE\` flag from local Appium server startup — it destroys the previous session when a new one is created, which breaks parallel runs.
- **Screenshot filename collisions** (\`TestUtils.java\`): Screenshots taken within the same second (e.g. failure listener plus a helper) overwrote each other. Filenames now include a unique suffix, matching the failure-listener naming.
- **Deep-link error messages** (\`DeepLinkHelper.java\`): Added missing closing parentheses in the Android \`appPackage\` and iOS \`bundleId\` validation messages.

### Changed
- **Parallel execution** (\`testng.xml\`, \`testng-android.xml\`, \`testng-ios.xml\`): All three suites now use \`parallel="tests"\` with \`thread-count="2"\`, splitting test classes across two blocks so each runs in its own device session. True parallelism requires two available device sessions or grid slots; with a single device, blocks queue (harmless, effectively sequential).
- Bumped project version to \`1.8.4\`.

## [1.8.3] - 2026-05-04

### Fixed
- **Capabilities Duplication** (\`DriverManager.java\`): Prevented duplicate capability additions in \`extraCaps\` by excluding common capability keys already configured.
- **Type Safety & Raw Types**: Cleaned up compilation warnings and raw type references across utility, test, and listener classes.
- **Retry Mechanism** (\`ConfigReader.java\`, \`ConfigSettings.java\`, \`AnnotationTransformer.java\`): Added \`getRetryCount()\` method to \`ConfigReader\`, updated \`ConfigSettings\`, and fixed method call in \`AnnotationTransformer\`.
- **TestListener**: Updated \`onTestFailure\` to check \`ConfigReader.getInstance().isScreenshotOnFailure()\` before taking failure screenshots.
- **TestUtils Null Pointer Guard**: Added NPE checks on \`driver\`, \`getCapabilities()\`, and \`getPlatformName()\` in \`TestUtils.openDeepLink()\`.
- **CI/CD — Android runner** (\`android-tests.yml\`): Added missing \`env:\` section with \`ANDROID_VERSION\`, \`ANDROID_DEVICE_NAME\`, and \`ANDROID_APP_PATH\` environment variables, and updated runner to \`macos-13\`.
- **Documentation** (\`README.md\`): Updated project layout diagram to include resources directories.
- **Orphaned Files**: Removed \`package-lock.json\`.

### Added
- **Logging Configuration**: Added \`src/main/resources/logback.xml\` for proper console logging.
- **Smoke Test**: Introduced \`SmokeTest.java\` to verify framework integrity and driver initialization without requiring full app flows.

### Changed
- Bumped project version to \`1.8.3\`.

## [1.8.2] - 2026-05-04

### Fixed
- **CI/CD — Android runner** (\`android-tests.yml\`): Changed \`runs-on\` from \`ubuntu-latest\` to \`macos-latest\`. The \`reactivecircus/android-emulator-runner\` action requires a macOS host for hardware-accelerated x86_64 emulation; Ubuntu runners do not support this and fail at emulator boot.
- **CI/CD — iOS simulator listing** (\`ios-tests.yml\`): Replaced \`xcrun xctrace list devices\` with \`xcrun simctl list devices available\`. \`xctrace list devices\` enumerates Instruments profiling targets, not iOS simulators; \`simctl\` is the correct tool.
- **CI/CD — iOS simulator version mismatch** (\`ios-tests.yml\`, \`config.json\`): Updated defaults to \`iOS 18.0\` / \`iPhone 16\` and added \`IOS_VERSION\` and \`IOS_DEVICE_NAME\` env-var overrides.
- **CI/CD — Missing \`NODE_PATH\` / \`APPIUM_JS_PATH\` exports** (both workflows): Resolved and exported paths immediately after \`npm install -g appium\`.
- **CI/CD — Missing app-path env vars** (both workflows): Declared \`ANDROID_APP_PATH\` and \`IOS_APP_PATH\` in job \`env:\` blocks.

### Changed
- Bumped project version to \`1.8.2\`.

## [1.8.1] - 2026-05-04

### Changed
- **Project structure**: Refactored all source files under \`com.mobile.testing\`.
- **Configuration management**: Moved \`config.json\` from root to \`src/test/resources/config.json\` for Maven classpath loading.
- Bumped project version to \`1.8.1\`.

## [1.8.0] - 2026-05-04

### Added
- **Deep-link navigation**: Introduced \`DeepLinkHelper\` and \`TestUtils.openDeepLink()\` to route URLs on Android and iOS devices.
- **Visual regression testing**: Added \`VisualRegressionHelper\` for pixel-perfect baseline comparisons.
- **Parallel grid / cloud execution**: \`DriverManager\` parses and injects \`bstack:options\` and \`sauce:options\` capabilities.

### Changed
- Bumped project version to \`1.8.0\`.

## [1.7.3] - 2026-05-04

### Changed
- **Project maintenance**: Cleaned up legacy test-output artifacts (\`test-output\`, \`reports/screenshots\`, \`allure-results\`).
- Bumped project version to \`1.7.3\`.

## [1.7.2] - 2026-05-04

### Added
- **iOS test suite**: Created \`IOSTest.java\` with accessibility ID and iOS predicate string examples.
- **Enhanced CI binary resolution**: Added explicit detection of \`node\` and \`appium\` paths in GitHub Actions workflows.

### Fixed
- **Appium server manager hardening**: Added \`NODE_PATH\` / \`APPIUM_JS_PATH\` support and startup verification.
- **iOS CI workflow**: Added \`ios-tests.yml\` for automated testing on macOS runners.

### Changed
- Bumped project version to \`1.7.2\`.

## [1.7.1] - 2026-05-04

### Fixed
- **CI/CD reliability**: Fixed \`pom.xml\` \`argLine\` issue using \`maven-dependency-plugin\`.
- **Server lifecycle**: Moved Appium server management to \`BaseTest\` (\`@BeforeSuite\`/\`@AfterSuite\`).
- **Cross-platform CI**: Added \`ios-tests.yml\` and optimized \`android-tests.yml\`.

### Changed
- Bumped project version to \`1.7.1\`.

## [1.7.0] - 2026-05-04

### Added
- **Allure reporting**: Integrated Allure TestNG with failure screenshot attachments.
- **Automatic retries**: Added \`RetryAnalyzer\` and \`AnnotationTransformer\` based on \`testSettings.retryCount\`.
- **WebView support**: Added \`switchToWebView\`, \`switchToNativeContext\`, and \`getAvailableContexts\` to \`DriverManager\`.
- **Appium server manager**: Added \`AppiumServerManager\` for programmatic server lifecycle control.
- **Improved \`WaitHelper\`**: \`customWait\` returns condition results for fluent assertions.

### Changed
- Bumped project version to \`1.7.0\`.

## [1.6.0] - 2026-05-04

### Added
- Added \`GestureHelper.Direction\` enum, \`ConfigReader.isFullReset()\`, and custom Appium base path support.

### Changed & Fixed
- Refactored \`WaitHelper\`, prioritized \`testSettings\` for \`noReset\`/\`fullReset\`, and fixed \`ConfigReader.getAppiumUrl()\` base path handling.
- Bumped project version to \`1.6.0\`.

## [1.5.2] - 2026-05-04

### Fixed
- Added \`@Optional("android")\` on \`BaseTest.setUp\`, null-safe \`DriverManager.getDriver()\`, \`_FAILED_\` screenshot suffix, and \`GestureHelper.scrollToElement\` cleanup.

### Added & Changed
- Added \`DriverManager.requireDriver()\`, \`GestureHelper.longPress(..., int)\`, return-value \`WaitHelper\` methods, and bumped version to \`1.5.2\`.

## [1.5.1] - 2026-05-04

### Added & Changed
- Added \`listeners.TestListener\`, \`TestUtils.scrollToElement\`, regex env-var resolution in \`ConfigReader\`, and Google Java Format.

## [1.5.0] - 2025-11-15

### Added & Fixed
- Consolidated \`DriverManager\`, \`BaseTest\`, \`ConfigReader\`, Appium 2.x \`Options\`, and \`.gitignore\` cleanup.

## [1.4.0] - 2025-11-15

### Added & Changed
- Resolved Appium/Selenium dependency conflicts and refactored \`BaseTest\` / \`DriverManager\`.

## [1.3.0] - 2025-11-15

### Added & Changed
- Added \`TestUtils\`, \`DriverException\`, \`TestListener\`, troubleshooting guide, and CI/CD examples.

## [1.2.0] - 2025-11-14

### Changed
- Refactored \`ConfigReader\`, \`DriverManager\`, \`WaitHelper\`, \`BaseTest\`, and \`ExampleTest\`.

## [1.1.0] - 2025-11-13

### Changed
- Migrated \`GestureHelper\` to W3C Actions API and centralized driver management.

## [1.0.0] - 2025-11-12

### Added
- Initial framework release with Appium, TestNG, Android/iOS support, and JSON configuration.
`,
    },
  ];
}

export function generateFrameworkFiles(config: FrameworkConfigState): GeneratedFile[] {
  const pkgPath = packageToPath(config.basePackage);

  const buildFiles: GeneratedFile[] =
    config.buildTool === 'maven'
      ? [
          {
            path: 'pom.xml',
            language: 'xml',
            category: 'build',
            description: 'Maven POM with Selenium 4.27.0, Appium 9.4.0, TestNG 7.10.2, ExtentReports 5.1.2, and test-scoped Logback.',
            content: buildPomXml(config),
          },
        ]
      : buildGradleFiles(config);

  const files: GeneratedFile[] = [
    ...buildFiles,
    {
      path: 'testng.xml',
      language: 'xml',
      category: 'config',
      description: 'TestNG suite XML with parallel thread settings, listeners, and per-device parameter isolation.',
      content: buildTestngXml(config),
    },
    {
      path: 'src/test/resources/config.json',
      language: 'json',
      category: 'config',
      description: 'Framework capabilities, server scheme/port, timeouts, and mobile device matrix JSON.',
      content: buildConfigJson(config),
    },
    {
      path: `src/main/java/${pkgPath}/config/ConfigReader.java`,
      language: 'java',
      category: 'config',
      description: 'UTF-8 config reader with -Dconfig.file override, placeholder guard, and -D > env > JSON precedence.',
      content: buildConfigReaderJava(config),
    },
    {
      path: `src/main/java/${pkgPath}/driver/AppiumServerManager.java`,
      language: 'java',
      category: 'driver',
      description: 'Server endpoint resolver supporting http/https schemes, custom port, and /status health reuse.',
      content: buildAppiumServerManagerJava(config),
    },
    {
      path: `src/main/java/${pkgPath}/driver/DriverManager.java`,
      language: 'java',
      category: 'driver',
      description: 'ThreadLocal WebDriver/AppiumDriver factory with zero implicit wait.',
      content: buildDriverManagerJava(config),
    },
    {
      path: `src/main/java/${pkgPath}/pages/BasePage.java`,
      language: 'java',
      category: 'pages',
      description: 'Abstract BasePage encapsulating common explicit waits, W3C gestures, redacted typing, and screenshots.',
      content: buildBasePageJava(config),
    },
    ...buildScreenPageClasses(config),
    ...buildReportingAndListeners(config),
    ...buildUtils(config),
    ...buildTests(config),
    ...buildCiAndDocs(config),
  ];

  // Merge custom Gemini-generated or user-added files without duplicating paths
  const byPath = new Map<string, GeneratedFile>();
  for (const f of files) {
    byPath.set(f.path, f);
  }
  for (const custom of config.customFiles) {
    byPath.set(custom.path, {
      path: custom.path,
      language: custom.language,
      category: custom.category,
      content: custom.content,
      description: custom.description,
    });
  }

  return Array.from(byPath.values());
}

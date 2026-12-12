import type { FrameworkConfigState } from './types';

export const DEFAULT_FRAMEWORK_CONFIG: FrameworkConfigState = {
  projectName: 'mobile-qa-framework',
  artifactId: 'mobile-qa-framework',
  groupId: 'com.mobileforge.qa',
  basePackage: 'com.mobileforge.qa',
  buildTool: 'maven',
  javaVersion: '21',
  automationMode: 'appium-hybrid',
  reportingTool: 'extent',
  parallelMode: 'tests',
  threadCount: 2,
  explicitWaitSec: 15,
  retryCount: 1,
  serverScheme: 'http',
  serverHost: '127.0.0.1',
  serverPort: 4723,
  reuseHealthyServer: true,
  updateBaselines: false,
  redactSensitiveLogs: true,
  screenshotOnFailure: true,
  devices: [
    {
      id: 'pixel-8-pro',
      name: 'Pixel 8 Pro',
      platform: 'android',
      platformVersion: '14.0',
      deviceName: 'Pixel_8_Pro_API_34',
      udid: 'emulator-5554',
      systemPort: 8201,
      browserName: 'Chrome',
      viewportWidth: 412,
      viewportHeight: 915,
      enabled: true,
    },
    {
      id: 'iphone-15-pro',
      name: 'iPhone 15 Pro',
      platform: 'ios',
      platformVersion: '17.5',
      deviceName: 'iPhone 15 Pro',
      udid: '00008130-001A2C4E1234001E',
      wdaLocalPort: 8101,
      browserName: 'Safari',
      viewportWidth: 393,
      viewportHeight: 852,
      enabled: true,
    },
    {
      id: 'galaxy-s24',
      name: 'Galaxy S24',
      platform: 'android',
      platformVersion: '14.0',
      deviceName: 'Samsung_Galaxy_S24',
      udid: 'emulator-5556',
      systemPort: 8202,
      browserName: 'Chrome',
      viewportWidth: 360,
      viewportHeight: 780,
      enabled: false,
    },
  ],
  customFiles: [],
};

export interface FrameworkPreset {
  id: string;
  label: string;
  summary: string;
  patch: Partial<FrameworkConfigState>;
}

export const FRAMEWORK_PRESETS: FrameworkPreset[] = [
  {
    id: 'hybrid-extent',
    label: 'Appium Hybrid + ExtentReports',
    summary: 'Cross-platform Android & iOS POM with ThreadLocal ExtentSpark HTML reports and screenshot-on-failure.',
    patch: {
      buildTool: 'maven',
      javaVersion: '21',
      automationMode: 'appium-hybrid',
      reportingTool: 'extent',
      parallelMode: 'tests',
      threadCount: 2,
      serverScheme: 'http',
      serverHost: '127.0.0.1',
      serverPort: 4723,
    },
  },
  {
    id: 'selenium-mobile-web',
    label: 'Selenium Mobile Web Emulation',
    summary: 'Pure Selenium 4 ChromeOptions mobile emulation with Gradle, TestNG parallel methods, and ExtentReports.',
    patch: {
      buildTool: 'gradle',
      javaVersion: '21',
      automationMode: 'selenium-mobile-web',
      reportingTool: 'extent',
      parallelMode: 'methods',
      threadCount: 3,
      serverScheme: 'http',
      serverHost: '127.0.0.1',
      serverPort: 4444,
    },
  },
  {
    id: 'cloud-grid-https',
    label: 'Cloud Grid (HTTPS + Dual Reports)',
    summary: 'Remote W3C HTTPS Selenium/Appium hub with both ExtentReports and Allure listeners plus strict retry isolation.',
    patch: {
      buildTool: 'maven',
      javaVersion: '17',
      automationMode: 'appium-hybrid',
      reportingTool: 'both',
      parallelMode: 'tests',
      threadCount: 2,
      serverScheme: 'https',
      serverHost: 'hub-cloud.browserstack.com',
      serverPort: 443,
      reuseHealthyServer: false,
    },
  },
];

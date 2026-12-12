import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleGeminiError(res: Response, err: unknown, fallbackMessage: string) {
  const message = err instanceof Error ? err.message : fallbackMessage;
  const status = message.includes('GEMINI_API_KEY')
    ? 503
    : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
      ? 429
      : 500;
  res.status(status).json({ error: message });
}

function readSafeString(value: unknown, maxLen = 8000): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function parseModelJson<T>(rawText: string | undefined): T {
  const cleaned = (rawText ?? '').trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new Error('AI response returned malformed JSON payload.');
  }
}

async function startServer() {
  const app = express();
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()) });
  });

  app.post('/api/ai/generate-pom', async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const screenName = readSafeString(body.screenName, 120);
      const description = readSafeString(body.description, 4000);
      const domSnippet = readSafeString(body.domSnippet, 8000);
      const basePackage = readSafeString(body.basePackage, 120) || 'com.mobileforge.qa';
      const automationMode = readSafeString(body.automationMode, 40) || 'appium-hybrid';

      if (!screenName || !description) {
        res.status(400).json({ error: 'Both screenName and description are required.' });
        return;
      }

      const ai = getGeminiClient();
      const pkgPath = basePackage.replace(/[^a-zA-Z0-9.]/g, '').replace(/\./g, '/') || 'com/mobileforge/qa';
      const cleanScreen = screenName.replace(/[^a-zA-Z0-9]/g, '') || 'CustomScreen';
      const pageClass = cleanScreen.endsWith('Page') ? cleanScreen : `${cleanScreen}Page`;
      const testClass = `${pageClass.replace(/Page$/, '')}Test`;

      const prompt = `Generate a Java Page Object class (${pageClass}) extending BasePage and a matching TestNG test class (${testClass}) extending BaseTest.
Base package: ${basePackage}
Automation mode: ${automationMode}
Screen description: ${description}
Optional DOM/XML snippet: ${domSnippet || 'None provided'}

Strict framework invariants to obey:
1. ${pageClass} must be in package ${basePackage}.pages and extend BasePage (which already provides driver, wait, tap(By, String), typeText(By, String, String, boolean maskSensitive), readText(By), isElementVisible(By), scrollToElement(By, int)).
2. Never log raw passwords or tokens; pass maskSensitive=true to typeText for sensitive fields.
3. Never use Thread.sleep or store WebDriver in static/instance fields inside ${testClass}; extend BaseTest from ${basePackage}.base.BaseTest.
4. Use AssertJ Assertions and TestNG @Test annotations.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are a senior Java + TestNG + Selenium/Appium framework architect. Return clean, compile-ready Java code only inside the JSON schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              pageClassName: { type: Type.STRING },
              pageCode: { type: Type.STRING },
              testClassName: { type: Type.STRING },
              testCode: { type: Type.STRING },
              summary: { type: Type.STRING },
            },
            required: ['pageClassName', 'pageCode', 'testClassName', 'testCode', 'summary'],
          },
        },
      });

      const parsed = parseModelJson<{
        pageClassName?: string;
        pageCode?: string;
        testClassName?: string;
        testCode?: string;
        summary?: string;
      }>(response.text);

      res.json({
        pageClassName: parsed.pageClassName || pageClass,
        pageFilePath: `src/main/java/${pkgPath}/pages/${parsed.pageClassName || pageClass}.java`,
        pageCode: parsed.pageCode ?? '',
        testClassName: parsed.testClassName || testClass,
        testFilePath: `src/test/java/${pkgPath}/tests/${parsed.testClassName || testClass}.java`,
        testCode: parsed.testCode ?? '',
        summary: parsed.summary ?? '',
      });
    } catch (err) {
      handleGeminiError(res, err, 'Failed to generate Page Object and TestNG class.');
    }
  });

  app.post('/api/ai/analyze-locators', async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const elementSnippet = readSafeString(body.elementSnippet, 6000);
      const platform = readSafeString(body.platform, 24) || 'both';
      if (!elementSnippet) {
        res.status(400).json({ error: 'Provide an XML/HTML snippet or fragile locator to analyze.' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: `Analyze this mobile UI element or brittle locator for platform=${platform}:\n${elementSnippet}\nReturn diagnosis and 3 ranked resilient Java Selenium/Appium locators (e.g. AppiumBy.accessibilityId, By.id, AppiumBy.iOSNsPredicateString, By.cssSelector).`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              diagnosis: { type: Type.STRING },
              recommendedLocators: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    strategy: { type: Type.STRING },
                    expression: { type: Type.STRING },
                    stabilityNote: { type: Type.STRING },
                  },
                  required: ['strategy', 'expression', 'stabilityNote'],
                },
              },
            },
            required: ['diagnosis', 'recommendedLocators'],
          },
        },
      });

      const parsed = parseModelJson<{ diagnosis: string; recommendedLocators: unknown[] }>(response.text);
      res.json(parsed);
    } catch (err) {
      handleGeminiError(res, err, 'Failed to analyze mobile locators.');
    }
  });

  app.post('/api/ai/diagnose-failure', async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const testName = readSafeString(body.testName, 200);
      const errorMessage = readSafeString(body.errorMessage, 4000);
      const stackTrace = readSafeString(body.stackTrace, 8000);
      const automationMode = readSafeString(body.automationMode, 40) || 'appium-hybrid';
      if (!errorMessage) {
        res.status(400).json({ error: 'Error message or stack trace is required.' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Diagnose this TestNG + Selenium/Appium mobile test failure (${automationMode}):
Test: ${testName}
Error: ${errorMessage}
Stack Trace:
${stackTrace || 'N/A'}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are a mobile test reliability engineer. Give concise root cause, actionable fix steps, and a copyable Java BasePage/TestNG code snippet.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              rootCause: { type: Type.STRING },
              fixSteps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              patchedJavaSnippet: { type: Type.STRING },
            },
            required: ['rootCause', 'fixSteps', 'patchedJavaSnippet'],
          },
        },
      });

      const parsed = parseModelJson<{
        rootCause: string;
        fixSteps: string[];
        patchedJavaSnippet: string;
      }>(response.text);
      res.json(parsed);
    } catch (err) {
      handleGeminiError(res, err, 'Failed to diagnose TestNG failure.');
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MobileForge server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");

const storage = require("../src/storage");
const aiPipeline = require("../src/ai-pipeline");
const { createApp } = require("../src/server");

function makeTempSettingsPath() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "le-settings-"));
  return { dir, filePath: path.join(dir, "settings.json") };
}

function makeTempStorage(filePath) {
  return {
    ...storage,
    getSettings: () => storage.getSettings(filePath),
    saveSettings: (next) => storage.saveSettings(next, filePath),
  };
}

describe("settings persistence across restarts", () => {
  it("creates settings.json with defaults when missing and never overwrites saved values on boot", () => {
    const { dir, filePath } = makeTempSettingsPath();
    try {
      assert.equal(fs.existsSync(filePath), false);
      const initial = storage.getSettings(filePath);
      assert.equal(fs.existsSync(filePath), true);
      assert.equal(initial.aiConfig.provider, "openrouter");
      assert.equal(initial.aiConfig.apiKey, "");

      storage.saveSettings(
        {
          aiConfig: {
            provider: "openrouter",
            baseUrl: "https://custom-or.example/v1",
            apiKey: "sk-or-secret-1a2b",
            model: "anthropic/claude-3.5-sonnet",
          },
          instagram: {
            appId: "ig-app-999",
            appSecret: "ig-sec-7788",
          },
        },
        filePath
      );

      // Simulate restart by reading settings again
      const reloaded = storage.getSettings(filePath);
      assert.equal(reloaded.aiConfig.apiKey, "sk-or-secret-1a2b");
      assert.equal(reloaded.aiConfig.baseUrl, "https://custom-or.example/v1");
      assert.equal(reloaded.aiConfig.model, "anthropic/claude-3.5-sonnet");
      assert.equal(reloaded.instagram.appId, "ig-app-999");
      assert.equal(reloaded.instagram.appSecret, "ig-sec-7788");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("applyBootAiSettings prefers saved settings over pre-existing env values", () => {
    const env = {
      OPENROUTER_API_KEY: "stale-env-key",
      OPENROUTER_MODEL: "stale-model",
      OPENROUTER_BASE_URL: "https://stale.example/v1",
    };
    storage.applyBootAiSettings(
      {
        aiConfig: {
          provider: "openrouter",
          apiKey: "saved-key-9999",
          model: "openai/gpt-4.1",
          baseUrl: "https://openrouter.ai/api/v1",
        },
      },
      env
    );
    assert.equal(env.OPENROUTER_API_KEY, "saved-key-9999");
    assert.equal(env.OPENROUTER_MODEL, "openai/gpt-4.1");
    assert.equal(env.OPENROUTER_BASE_URL, "https://openrouter.ai/api/v1");
  });

  it("masks API keys, keeps key when masked value is re-saved, replaces on new key, and uses saved key across restarts", async () => {
    const { dir, filePath } = makeTempSettingsPath();
    const calls = [];
    const mockFetch = async (url, opts) => {
      calls.push({ url, auth: opts?.headers?.Authorization, body: JSON.parse(opts?.body || "{}") });
      return {
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  slides: [
                    { type: "cover", category: "CARS", headline: "Test", subheadline: "Sub", imageSuggestion: "Car" },
                    { type: "photo-text", bodyText: "Body", imageSuggestion: "Detail" },
                    { type: "cta", headline: "Follow", imageSuggestion: "Outro" },
                  ],
                }),
              },
            },
          ],
        }),
      };
    };

    const customAi = {
      ...aiPipeline,
      generateStoryBreakdown: (input, opts) => aiPipeline.generateStoryBreakdown(input, { ...opts, fetchImpl: mockFetch }),
      testAiConnection: (cfg) => aiPipeline.testAiConnection(cfg, mockFetch),
    };

    try {
      const tempStorage = makeTempStorage(filePath);
      const app1 = createApp({ storage: tempStorage, aiPipeline: customAi, envPath: null });
      const srv1 = await new Promise((resolve) => {
        const s = app1.listen(0, "127.0.0.1", () => resolve(s));
      });
      const base1 = `http://127.0.0.1:${srv1.address().port}`;

      // Save new AI key & Instagram credentials
      const saveRes = await fetch(`${base1}/api/settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          aiConfig: {
            provider: "openrouter",
            baseUrl: "https://proxy.example.ai/v1",
            apiKey: "sk-or-v1-livekey1a2b",
            model: "openai/gpt-4o",
          },
          instagram: {
            appId: "app-12345",
            appSecret: "sec-abcdef9876",
          },
        }),
      }).then((r) => r.json());

      assert.equal(saveRes.success, true);
      assert.equal(saveRes.data.aiConfig.apiKey, "••••1a2b");
      assert.equal(saveRes.data.aiConfig.keySaved, true);
      assert.equal(saveRes.data.instagram.appId, "app-12345");
      assert.equal(saveRes.data.instagram.appSecret, undefined);
      assert.equal(saveRes.data.instagram.hasSecret, true);
      assert.equal(saveRes.data.instagram.secretMasked, "••••9876");

      // Re-saving with masked value keeps stored key & secret intact
      const resaveRes = await fetch(`${base1}/api/settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          aiConfig: {
            provider: "openrouter",
            baseUrl: "https://proxy.example.ai/v1",
            apiKey: "••••1a2b",
            model: "openai/gpt-4o",
          },
          instagram: {
            appId: "app-12345",
            appSecret: "••••9876",
          },
        }),
      }).then((r) => r.json());

      assert.equal(resaveRes.data.aiConfig.apiKey, "••••1a2b");
      assert.equal(resaveRes.data.aiConfig.keySaved, true);

      const diskAfterResave = storage.getSettings(filePath);
      assert.equal(diskAfterResave.aiConfig.apiKey, "sk-or-v1-livekey1a2b");
      assert.equal(diskAfterResave.instagram.appSecret, "sec-abcdef9876");

      await new Promise((r) => srv1.close(r));

      // Simulate full server restart with a brand new createApp() reading from disk
      const app2 = createApp({ storage: makeTempStorage(filePath), aiPipeline: customAi, envPath: null });
      const srv2 = await new Promise((resolve) => {
        const s = app2.listen(0, "127.0.0.1", () => resolve(s));
      });
      const base2 = `http://127.0.0.1:${srv2.address().port}`;

      const getRes = await fetch(`${base2}/api/settings`).then((r) => r.json());
      assert.equal(getRes.data.aiConfig.apiKey, "••••1a2b");
      assert.equal(getRes.data.aiConfig.keySaved, true);
      assert.equal(getRes.data.aiConfig.baseUrl, "https://proxy.example.ai/v1");
      assert.equal(getRes.data.aiConfig.model, "openai/gpt-4o");
      assert.equal(getRes.data.instagram.appId, "app-12345");
      assert.equal(getRes.data.instagram.appSecret, undefined);
      assert.equal(getRes.data.instagram.hasSecret, true);

      // AI test and AI generation use persisted key, baseUrl, and model
      const testRes = await fetch(`${base2}/api/ai/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: "openrouter", apiKey: "••••1a2b" }),
      }).then((r) => r.json());
      assert.equal(testRes.data.ok, true);

      const bdRes = await fetch(`${base2}/api/story-breakdown`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: "Bugatti unveils a $5M tourbillon hypercar in 2026." }),
      }).then((r) => r.json());
      assert.equal(bdRes.success, true);
      assert.equal(calls.length, 2);
      assert.equal(calls[0].url, "https://proxy.example.ai/v1/chat/completions");
      assert.equal(calls[0].auth, "Bearer sk-or-v1-livekey1a2b");
      assert.equal(calls[1].url, "https://proxy.example.ai/v1/chat/completions");
      assert.equal(calls[1].auth, "Bearer sk-or-v1-livekey1a2b");
      assert.equal(calls[1].body.model, "openai/gpt-4o");

      // Typing a new key replaces the stored key
      const replaceRes = await fetch(`${base2}/api/settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          aiConfig: {
            provider: "openrouter",
            baseUrl: "https://openrouter.ai/api/v1",
            apiKey: "sk-or-v1-newkey9z8y",
            model: "openai/gpt-4o-mini",
          },
        }),
      }).then((r) => r.json());
      assert.equal(replaceRes.data.aiConfig.apiKey, "••••9z8y");
      assert.equal(storage.getSettings(filePath).aiConfig.apiKey, "sk-or-v1-newkey9z8y");

      await new Promise((r) => srv2.close(r));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("GET /api/settings returns keySource=env and masked key when apiKey is empty in settings.json but set in process.env", async () => {
    const { dir, filePath } = makeTempSettingsPath();
    const savedEnvKey = process.env.OPENROUTER_API_KEY;
    try {
      // settings.json has no saved key
      storage.saveSettings({ aiConfig: { provider: "openrouter", apiKey: "", model: "openai/gpt-4o-mini", baseUrl: "https://openrouter.ai/api/v1" } }, filePath);
      process.env.OPENROUTER_API_KEY = "sk-or-v1-envtest1a2b";

      const tempStorage = makeTempStorage(filePath);
      const app = createApp({ storage: tempStorage, envPath: null });
      const srv = await new Promise((resolve) => {
        const s = app.listen(0, "127.0.0.1", () => resolve(s));
      });
      const base = `http://127.0.0.1:${srv.address().port}`;
      try {
        const res = await fetch(`${base}/api/settings`).then((r) => r.json());
        assert.equal(res.success, true);
        // Masked value should come from process.env fallback
        assert.equal(res.data.aiConfig.apiKey, "••••1a2b");
        assert.equal(res.data.aiConfig.keySaved, true);
        assert.equal(res.data.aiConfig.keySource, "env");
      } finally {
        await new Promise((r) => srv.close(r));
      }
    } finally {
      if (savedEnvKey === undefined) delete process.env.OPENROUTER_API_KEY;
      else process.env.OPENROUTER_API_KEY = savedEnvKey;
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("ignores data/settings.json and .env in .gitignore", () => {
    const gitignorePath = path.resolve(__dirname, "..", ".gitignore");
    assert.equal(fs.existsSync(gitignorePath), true);
    const lines = fs
      .readFileSync(gitignorePath, "utf8")
      .split(/\r?\n/)
      .map((l) => l.trim());
    assert.ok(lines.includes("data/settings.json"));
    assert.ok(lines.includes(".env"));
  });
});

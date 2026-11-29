import { defineConfig } from "@playwright/test";

const executablePath = process.env.PW_CHROMIUM_PATH || undefined;

// the screenshot spec asserts nothing; it runs only through `npm run shots`
const gameIgnore = process.env.SHOTS ? ["**/determinism.spec.ts"] : ["**/shots.spec.ts", "**/determinism.spec.ts"];
// the determinism matrix (spec 2026-11-20 multiplayer spike) runs in every engine; sim-firefox and sim-webkit only in CI
const determinism = "**/determinism.spec.ts";

// ANGLE's backend for WebGPU on SwiftShader differs by host (docs/DECISIONS.md, Engineering): the GitHub runner keeps
// the WebGPU device only with ANGLE on SwiftShader GL, the Claude Code cloud container only with ANGLE on Vulkan;
// PW_ANGLE overrides the choice
const angle = process.env.PW_ANGLE ?? (process.env.CLAUDE_CODE_REMOTE ? "vulkan" : "swiftshader");
const swiftshaderArgs = [
  "--enable-unsafe-webgpu",
  "--enable-unsafe-swiftshader",
  "--enable-features=Vulkan",
  "--use-vulkan=swiftshader",
  `--use-angle=${angle}`,
];

export default defineConfig({
  testDir: "e2e",
  timeout: 180_000,
  workers: 1,
  // tests stay one at a time (workers 1: software rendering takes every core); fullyParallel lets CI shard by test
  fullyParallel: true,
  reporter: process.env.CI ? [["line"], ["html", { open: "never" }]] : [["line"]],
  webServer: {
    command: "npm run build && npx vite preview --port 4173 --strictPort",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  use: { baseURL: "http://localhost:4173", screenshot: "only-on-failure" },
  projects: [
    {
      name: "webgl2-fallback",
      testIgnore: gameIgnore,
      use: { launchOptions: { executablePath } },
    },
    {
      name: "webgpu-swiftshader",
      testIgnore: gameIgnore,
      use: { launchOptions: { executablePath, args: swiftshaderArgs } },
    },
    { name: "sim-chromium", testMatch: determinism, use: { launchOptions: { executablePath } } },
    { name: "sim-firefox", testMatch: determinism, use: { browserName: "firefox" } },
    { name: "sim-webkit", testMatch: determinism, use: { browserName: "webkit" } },
  ],
});

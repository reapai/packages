#!/usr/bin/env node

const { execSync, spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const MCP_URL = "https://mcp.reap.video/mcp";
// Docs-search server that 0.1.1 and earlier installed by mistake.
const OLD_MCP_URL = "https://docs.reap.video/mcp";
const APP_URL = "https://reap.video";
const DOCS_URL = "https://docs.reap.video";
const API_URL = "https://docs.reap.video/api-reference";
const SKILLS_SOURCE = "https://docs.reap.video";

const args = process.argv.slice(2);
const command = args[0] || "";
const PKG = path.basename(process.argv[1]) || "reap-ai";

if (command === "mcp") {
  handleMcp(args.slice(1));
} else if (command === "setup") {
  handleSetup();
} else if (command === "help" || command === "--help" || command === "-h") {
  printHelp();
} else if (command === "") {
  handleDefault();
} else {
  printHelp();
}

function handleDefault() {
  console.log(`
\x1b[1m\x1b[36m🎬 reap — AI Video Clipping & Repurposing\x1b[0m

  Turn long videos into viral shorts, captions, and social posts.
  Powered by reap.video — 16,000+ creators, 1.3M+ videos created.

\x1b[1mInstall agent skills:\x1b[0m
  \x1b[33mnpx skills add ${SKILLS_SOURCE}\x1b[0m

\x1b[1mSet up MCP server:\x1b[0m
  \x1b[2mnpx ${PKG} mcp cursor\x1b[0m       Cursor IDE
  \x1b[2mnpx ${PKG} mcp claude\x1b[0m       Claude Desktop
  \x1b[2mnpx ${PKG} mcp vscode\x1b[0m       VS Code

\x1b[1mOr install MCP directly:\x1b[0m
  \x1b[33mnpx add-mcp ${MCP_URL}\x1b[0m

\x1b[1mLinks:\x1b[0m
  App       ${APP_URL}
  Docs      ${DOCS_URL}
  API       ${API_URL}
  MCP       ${MCP_URL}

\x1b[2mRun npx ${PKG} help for all commands.\x1b[0m
`);

  promptSkillsInstall();
}

function promptSkillsInstall() {
  if (!process.stdin.isTTY) return;

  process.stdout.write(
    "\x1b[1mInstall reap skills into your AI agent? (Y/n): \x1b[0m"
  );

  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.setEncoding("utf8");

  process.stdin.once("data", (key) => {
    process.stdin.setRawMode(false);
    process.stdin.pause();

    const answer = key.trim().toLowerCase();
    console.log(answer || "y");

    if (answer === "" || answer === "y" || answer === "yes") {
      console.log(
        `\n\x1b[36mRunning: npx skills add ${SKILLS_SOURCE}\x1b[0m\n`
      );
      try {
        const child = spawn("npx", ["skills", "add", SKILLS_SOURCE], {
          stdio: "inherit",
          shell: true,
        });
        child.on("close", (code) => {
          if (code === 0) {
            console.log(
              "\n\x1b[32m✓ reap skills installed successfully.\x1b[0m"
            );
          }
          process.exit(code || 0);
        });
        child.on("error", () => {
          console.log(
            `\n\x1b[33mCouldn't run skills CLI. Install manually:\x1b[0m`
          );
          console.log(`  npx skills add ${SKILLS_SOURCE}\n`);
          process.exit(0);
        });
      } catch {
        console.log(
          `\n\x1b[33mCouldn't run skills CLI. Install manually:\x1b[0m`
        );
        console.log(`  npx skills add ${SKILLS_SOURCE}\n`);
        process.exit(0);
      }
    } else {
      console.log(
        `\n\x1b[2mSkipped. Run later with: npx skills add ${SKILLS_SOURCE}\x1b[0m\n`
      );
      process.exit(0);
    }
  });
}

function handleSetup() {
  console.log(`
\x1b[1m\x1b[36m🎬 reap — Quick Start\x1b[0m

  \x1b[1m1.\x1b[0m Sign up at \x1b[36m${APP_URL}\x1b[0m
  \x1b[1m2.\x1b[0m Upload a video or paste a YouTube URL
  \x1b[1m3.\x1b[0m Get AI-generated clips, captions, and social posts

\x1b[1mFor AI agents:\x1b[0m
  Install skills:    \x1b[33mnpx skills add ${SKILLS_SOURCE}\x1b[0m
  Add MCP server:    \x1b[33mnpx add-mcp ${MCP_URL}\x1b[0m

\x1b[1mFor developers:\x1b[0m
  API docs:          ${API_URL}
  Get API key:       ${APP_URL} → Profile → Settings → API Keys
`);

  openBrowser(APP_URL);
}

function handleMcp(args) {
  const client = (args[0] || "").toLowerCase();

  const configs = {
    claude: {
      label: "Claude Desktop",
      steps: `  1. Open \x1b[36mhttps://claude.ai/settings/connectors\x1b[0m (or Settings → Connectors in the app)
  2. Click \x1b[1mAdd custom connector\x1b[0m
  3. Name: \x1b[36mReap\x1b[0m   URL: \x1b[36m${MCP_URL}\x1b[0m
  4. Click \x1b[1mConnect\x1b[0m and sign in to reap`,
    },
    "claude-code": {
      label: "Claude Code",
      steps: `  Run this in your terminal, then use \x1b[1m/mcp\x1b[0m in Claude Code to sign in:

  \x1b[36mclaude mcp add --transport http --scope user reap ${MCP_URL}\x1b[0m`,
    },
    cursor: {
      label: "Cursor",
      writePath: ".cursor/mcp.json",
      key: "mcpServers",
      server: { url: MCP_URL },
    },
    vscode: {
      label: "VS Code",
      writePath: ".vscode/mcp.json",
      key: "servers",
      server: { type: "http", url: MCP_URL },
    },
    windsurf: {
      label: "Windsurf",
      steps: `  In Cascade's MCP settings, choose \x1b[1mOpen MCP config file\x1b[0m, add this, and restart Windsurf:

\x1b[36m${JSON.stringify(
        { mcpServers: { reap: { serverUrl: MCP_URL } } },
        null,
        2
      )}\x1b[0m`,
    },
  };

  if (!client || !configs[client]) {
    console.log(`
\x1b[1m🔌 reap MCP Server\x1b[0m

  Choose your AI client:

  \x1b[2mnpx ${PKG} mcp cursor\x1b[0m        Cursor
  \x1b[2mnpx ${PKG} mcp claude\x1b[0m        Claude Desktop
  \x1b[2mnpx ${PKG} mcp claude-code\x1b[0m   Claude Code (CLI)
  \x1b[2mnpx ${PKG} mcp vscode\x1b[0m        VS Code
  \x1b[2mnpx ${PKG} mcp windsurf\x1b[0m      Windsurf

  Or use the universal installer:
  \x1b[33mnpx add-mcp ${MCP_URL}\x1b[0m

  Also install agent skills:
  \x1b[33mnpx skills add ${SKILLS_SOURCE}\x1b[0m
`);
    return;
  }

  const { label, steps, writePath, key, server } = configs[client];

  if (writePath) {
    writeConfig(writePath, key, server, label);
  } else {
    console.log(`
\x1b[1m🔌 reap MCP — ${label}\x1b[0m

${steps}

  \x1b[2mAlso install agent skills: npx skills add ${SKILLS_SOURCE}\x1b[0m
`);
  }
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function writeConfig(relPath, key, server, label) {
  const fullPath = path.resolve(process.cwd(), relPath);

  try {
    const raw = fs.existsSync(fullPath)
      ? fs.readFileSync(fullPath, "utf8").replace(/^\uFEFF/, "")
      : "";

    // Throws on comments or trailing commas, which editors allow in these
    // files. Never overwrite a config we can't fully read.
    const existing = raw.trim() ? JSON.parse(raw) : {};
    if (!isObject(existing)) throw new Error("unexpected config format");

    const servers = existing[key] === undefined ? {} : existing[key];
    if (!isObject(servers)) throw new Error("unexpected config format");

    const current = servers.reap;
    const isOutdated = isObject(current) && current.url === OLD_MCP_URL;

    if (current && !isOutdated) {
      console.log(`
\x1b[32m✓ reap MCP already configured in ${relPath}\x1b[0m

  \x1b[2mRestart ${label} to pick up any changes.\x1b[0m
  \x1b[2mAlso install agent skills: npx skills add ${SKILLS_SOURCE}\x1b[0m
`);
      return;
    }

    const merged = { ...existing, [key]: { ...servers, reap: server } };

    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, JSON.stringify(merged, null, 2) + "\n");

    console.log(`
\x1b[32m✓ reap MCP server ${isOutdated ? "updated in" : "added to"} ${relPath}\x1b[0m

  Restart ${label} to connect, then sign in to reap when prompted.

  \x1b[2mAlso install agent skills: npx skills add ${SKILLS_SOURCE}\x1b[0m
`);
  } catch {
    process.exitCode = 1;
    console.log(`
\x1b[1m🔌 reap MCP — ${label}\x1b[0m

  \x1b[33mCouldn't update ${relPath} automatically, so it was left unchanged.\x1b[0m
  Add this under \x1b[1m"${key}"\x1b[0m in \x1b[1m${relPath}\x1b[0m:

\x1b[36m"reap": ${JSON.stringify(server, null, 2)}\x1b[0m

  \x1b[2mAlso install agent skills: npx skills add ${SKILLS_SOURCE}\x1b[0m
`);
  }
}

function printHelp() {
  console.log(`
\x1b[1m\x1b[36m🎬 reap — AI Video Clipping & Repurposing\x1b[0m

\x1b[1mUsage:\x1b[0m
  npx ${PKG} [command]

\x1b[1mCommands:\x1b[0m
  (no command)    Install agent skills interactively
  mcp [client]    Set up MCP server for your AI client
  setup           Quick start guide (opens reap.video)
  help            Show this message

\x1b[1mExamples:\x1b[0m
  npx ${PKG}                  Install reap skills
  npx ${PKG} mcp cursor      Add MCP to Cursor
  npx ${PKG} mcp claude      Add MCP to Claude Desktop
  npx ${PKG} setup           Open reap.video

\x1b[1mDirect installers:\x1b[0m
  npx skills add ${SKILLS_SOURCE}
  npx add-mcp ${MCP_URL}

\x1b[1mLinks:\x1b[0m
  App       ${APP_URL}
  Docs      ${DOCS_URL}
  API       ${API_URL}
  MCP       ${MCP_URL}
`);
}

function openBrowser(url) {
  try {
    const plat = process.platform;
    if (plat === "darwin") execSync(`open ${url}`);
    else if (plat === "win32") execSync(`start ${url}`);
    else execSync(`xdg-open ${url}`);
  } catch {}
}

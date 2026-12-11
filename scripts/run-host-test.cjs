const { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { runTests } = require('@vscode/test-electron');

const root = resolve(__dirname, '..');
const sandbox = mkdtempSync(join(tmpdir(), 'svg-vscode-test-'));
const profile = join(sandbox, 'profile');
const workspace = join(sandbox, 'examples');
const captureDirectory = process.env.SVG_LAB_CAPTURE_DIR ?? '';
const captureArguments = captureDirectory === '' ? [] : ['--remote-debugging-port=0'];
cpSync(join(root, 'examples'), workspace, { recursive: true });
mkdirSync(join(profile, 'User'), { recursive: true });
writeFileSync(join(profile, 'User', 'settings.json'), JSON.stringify({
  'workbench.startupEditor': 'none',
  'workbench.colorTheme': 'Default Dark Modern',
  'workbench.editorAssociations': { '*.svg': 'default' },
  'outline.collapseItems': 'alwaysExpand',
  'git.enabled': false,
  'telemetry.telemetryLevel': 'off',
  'security.workspace.trust.enabled': false,
  'window.restoreWindows': 'none',
}));

runTests({
  version: '1.100.3',
  vscodeExecutablePath: process.env.SVG_LAB_VSCODE_EXECUTABLE,
  extensionDevelopmentPath: root,
  extensionTestsPath: join(root, 'dist', 'test', 'host.js'),
  launchArgs: [
    workspace, '--user-data-dir=' + profile,
    '--extensions-dir=' + join(profile, 'extensions'),
    '--skip-welcome', '--skip-release-notes', '--disable-workspace-trust',
    ...captureArguments,
  ],
  extensionTestsEnv: {
    SVG_LAB_CAPTURE_DIR: captureDirectory,
    SVG_LAB_DEVTOOLS_PORT_FILE: join(profile, 'DevToolsActivePort'),
  },
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => rmSync(sandbox, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }))
  .catch((error) => { console.error(error); process.exitCode = 1; });

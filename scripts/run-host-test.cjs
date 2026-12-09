const { mkdirSync, mkdtempSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { runTests } = require('@vscode/test-electron');

const root = resolve(__dirname, '..');
const profile = mkdtempSync(join(tmpdir(), 'svg-vscode-test-'));
mkdirSync(join(profile, 'User'));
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
  extensionDevelopmentPath: root,
  extensionTestsPath: join(root, 'dist', 'test', 'host.js'),
  launchArgs: [
    join(root, 'examples'), '--user-data-dir=' + profile,
    '--extensions-dir=' + join(profile, 'extensions'),
    '--skip-welcome', '--skip-release-notes', '--disable-workspace-trust',
    '--remote-debugging-port=9236',
  ],
  extensionTestsEnv: { SVG_LAB_CAPTURE_DIR: process.env.SVG_LAB_CAPTURE_DIR ?? '' },
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

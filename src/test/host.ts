import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import * as vscode from 'vscode';
import { SvgBadge } from '../SvgBadge';
import { WorkbenchCapture } from './WorkbenchCapture';

async function symbols(uri: vscode.Uri): Promise<vscode.DocumentSymbol[]> {
  return await vscode.commands.executeCommand<vscode.DocumentSymbol[]>('vscode.executeDocumentSymbolProvider', uri) ?? [];
}

export async function run(): Promise<void> {
  const root = vscode.workspace.workspaceFolders?.[0]?.uri;
  assert.ok(root);
  const extension = vscode.extensions.getExtension('lab26.svg-lab-explorer-outline');
  assert.ok(extension);
  await extension.activate();
  const uri = vscode.Uri.joinPath(root, 'diagram.svg');
  const badge = new SvgBadge();
  const token = new vscode.CancellationTokenSource();
  assert.equal((await badge.provideFileDecoration(uri, token.token))?.badge, '[]');
  assert.equal(await badge.provideFileDecoration(vscode.Uri.joinPath(root, 'notes.txt'), token.token), undefined);
  assert.equal(await badge.provideFileDecoration(vscode.Uri.joinPath(root, 'folder.svg'), token.token), undefined);
  token.dispose();

  const document = await vscode.workspace.openTextDocument(uri);
  const editor = await vscode.window.showTextDocument(document);
  const outline = (await symbols(uri)).find((symbol) => symbol.name === 'svg');
  assert.ok(outline);
  const flow = outline.children.find((symbol) => symbol.name === 'g#flow');
  assert.equal(flow?.children[0]?.name, 'rect#start');
  assert.equal(flow?.children[0]?.selectionRange.start.line, 2);
  assert.equal(flow?.children[1]?.children[0]?.name, 'text');
  const uppercase = vscode.Uri.joinPath(root, 'uppercase.SVG');
  await vscode.workspace.fs.writeFile(uppercase, Buffer.from('<svg><g id="uppercase"/></svg>'));
  await vscode.workspace.openTextDocument(uppercase);
  assert.equal((await symbols(uppercase)).find((symbol) => symbol.name === 'svg')?.children[0]?.name, 'g#uppercase');
  await vscode.workspace.fs.delete(uppercase);

  const original = document.getText();
  const replace = (text: string) => editor.edit((edit) => edit.replace(
    new vscode.Range(document.positionAt(0), document.positionAt(document.getText().length)), text,
  ));
  const screenshots = process.env.SVG_LAB_CAPTURE_DIR;
  if (screenshots) {
    await vscode.commands.executeCommand('workbench.view.explorer');
    const capture = new WorkbenchCapture(screenshots);
    const socket = await capture.open();
    try {
      await capture.waitFor(socket, 'document.querySelector(".explorer-viewlet")?.textContent.includes("diagram.svg") === true');
      await capture.screenshot(socket, 'vscode-svg-badge.png');
      await capture.clickLabel(socket, '.pane-header .title', 'outline');
      await capture.waitFor(socket, '[...document.querySelectorAll(".monaco-list-row")].some(n => n.textContent.trim() === "rect#start")');
      await delay(650);
      await capture.clickLabel(socket, '.monaco-list-row', 'rect#start', 2);
      for (let attempt = 0; attempt < 20 && vscode.window.activeTextEditor?.selection.active.line !== 2; attempt += 1) { await delay(150); }
      assert.equal(vscode.window.activeTextEditor?.selection.active.line, 2, 'clicking Outline jumps to line 3');
      await capture.screenshot(socket, 'vscode-svg-outline.png');
      await verifyEdits(uri, original, replace, async (state) => {
        if (state === 'edited') {
          await capture.waitFor(socket, '[...document.querySelectorAll(".monaco-list-row")].some(n => n.textContent.trim() === "g#edited")');
        } else {
          await capture.waitFor(socket, '![...document.querySelectorAll(".monaco-list-row")].some(n => n.textContent.trim() === "g#edited")');
          await capture.screenshot(socket, 'vscode-svg-incomplete.png');
        }
      });
    } catch (error) {
      console.error(error);
      await capture.screenshot(socket, 'vscode-outline-debug.png');
      throw error;
    } finally { socket.close(); }
  } else {
    await verifyEdits(uri, original, replace);
  }

  console.log('Verified Explorer badge, hierarchy, source ranges, and Outline refresh after valid and invalid edits.');
}

async function verifyEdits(
  uri: vscode.Uri,
  original: string,
  replace: (text: string) => Thenable<boolean>,
  observe?: (state: 'edited' | 'incomplete') => Promise<void>,
): Promise<void> {
  try {
    assert.ok(await replace('<svg><g id="edited"/></svg>'));
    assert.equal((await symbols(uri)).find((symbol) => symbol.name === 'svg')?.children[0]?.name, 'g#edited');
    await observe?.('edited');
    assert.ok(await replace('<svg><g'));
    assert.equal((await symbols(uri)).some((symbol) => symbol.name === 'svg'), false);
    await observe?.('incomplete');
  } finally { assert.ok(await replace(original)); }
  assert.equal((await symbols(uri)).find((symbol) => symbol.name === 'svg')?.children[0]?.name, 'g#flow');
}

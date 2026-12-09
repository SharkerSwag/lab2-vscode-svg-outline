import * as vscode from 'vscode';
import { SvgBadge } from './SvgBadge';
import { SvgSymbolProvider } from './SvgSymbolProvider';

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.window.registerFileDecorationProvider(new SvgBadge()),
    vscode.languages.registerDocumentSymbolProvider({ pattern: '**/*.svg' }, new SvgSymbolProvider(), { label: 'SVG' }),
  );
}

import * as vscode from 'vscode';
import { SvgOutline, type SvgElement } from './SvgOutline';

export class SvgSymbolProvider implements vscode.DocumentSymbolProvider {
  private readonly outline = new SvgOutline();

  provideDocumentSymbols(document: vscode.TextDocument, token: vscode.CancellationToken): vscode.DocumentSymbol[] {
    if (token.isCancellationRequested) { return []; }
    return this.outline.parse(document.getText()).map((element) => this.symbol(element, document));
  }

  private symbol(element: SvgElement, document: vscode.TextDocument): vscode.DocumentSymbol {
    const name = element.id ? `${element.name}#${element.id}` : element.name;
    const range = new vscode.Range(document.positionAt(element.start), document.positionAt(element.end));
    const selection = new vscode.Range(document.positionAt(element.nameStart), document.positionAt(element.nameStart + element.name.length));
    const kind = element.children.length > 0 ? vscode.SymbolKind.Namespace : vscode.SymbolKind.Object;
    const symbol = new vscode.DocumentSymbol(name, '', kind, range, selection);
    symbol.children = element.children.map((child) => this.symbol(child, document));
    return symbol;
  }
}

import * as vscode from 'vscode';

export class SvgBadge implements vscode.FileDecorationProvider {
  async provideFileDecoration(uri: vscode.Uri, token: vscode.CancellationToken): Promise<vscode.FileDecoration | undefined> {
    if (!/\.svg$/iu.test(uri.path) || token.isCancellationRequested) { return undefined; }
    try {
      const stat = await vscode.workspace.fs.stat(uri);
      if (!token.isCancellationRequested && (stat.type & vscode.FileType.File) !== 0) {
        return new vscode.FileDecoration('[]', 'SVG source');
      }
    } catch { /* The Explorer may ask about a file that has already been renamed. */ }
    return undefined;
  }
}

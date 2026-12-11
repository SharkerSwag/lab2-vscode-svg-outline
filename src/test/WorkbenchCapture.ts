import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import WebSocket from 'ws';

export class WorkbenchCapture {
  constructor(private readonly folder: string) {}

  async open(): Promise<WebSocket> {
    const portFile = process.env.SVG_LAB_DEVTOOLS_PORT_FILE;
    if (portFile === undefined) { throw new Error('Workbench debugging port file not configured'); }
    const port = Number((await readFile(portFile, 'utf8')).split(/\r?\n/u)[0]);
    if (!Number.isInteger(port) || port < 1 || port > 65535) { throw new Error('Invalid workbench debugging port'); }
    const response = await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(5000) });
    const pages = await response.json() as { url: string; webSocketDebuggerUrl: string }[];
    const page = pages.find((item) => item.url.includes('workbench.html'));
    if (page === undefined) { throw new Error('VS Code workbench target not found'); }
    const socket = new WebSocket(page.webSocketDebuggerUrl, { handshakeTimeout: 5000 });
    await new Promise<void>((ready, failed) => {
      socket.addEventListener('open', () => ready(), { once: true });
      socket.addEventListener('error', () => failed(new Error('Cannot connect to workbench devtools')), { once: true });
    });
    return socket;
  }

  async waitFor(socket: WebSocket, expression: string): Promise<void> {
    for (let attempt = 0; attempt < 28; attempt += 1) {
      const value = await this.evaluate(socket, expression);
      if (value === true) { return; }
      await delay(250);
    }
    throw new Error(`Workbench element did not become visible: ${expression}`);
  }

  async clickLabel(socket: WebSocket, selector: string, label: string, clicks = 1): Promise<void> {
    const position = await this.evaluate(socket, `(() => {
      const element = [...document.querySelectorAll(${JSON.stringify(selector)})]
        .find(node => node.textContent.trim().toLowerCase() === ${JSON.stringify(label.toLowerCase())});
      if (!element) return null;
      const target = element.querySelector('.monaco-highlighted-label') ?? element;
      const bounds = target.getBoundingClientRect();
      return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
    })()`) as { x: number; y: number } | null;
    if (position === null) { throw new Error(`Cannot locate ${label}`); }
    await this.request(socket, 'Input.dispatchMouseEvent', { ...position, type: 'mouseMoved' });
    for (let clickCount = 1; clickCount <= clicks; clickCount += 1) {
      await this.request(socket, 'Input.dispatchMouseEvent', { ...position, type: 'mousePressed', button: 'left', clickCount });
      await this.request(socket, 'Input.dispatchMouseEvent', { ...position, type: 'mouseReleased', button: 'left', clickCount });
    }
  }

  async screenshot(socket: WebSocket, name: string): Promise<void> {
    await mkdir(this.folder, { recursive: true });
    const result = await this.request(socket, 'Page.captureScreenshot', { format: 'png' }) as { data: string };
    await writeFile(join(this.folder, name), Buffer.from(result.data, 'base64'));
  }

  async evaluate(socket: WebSocket, expression: string): Promise<unknown> {
    const response = await this.request(socket, 'Runtime.evaluate', { expression, returnByValue: true }) as { result: { value: unknown } };
    return response.result.value;
  }

  private async request(socket: WebSocket, method: string, params: object): Promise<unknown> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const listener = (event: WebSocket.MessageEvent) => {
        const message = JSON.parse(String(event.data)) as { id?: number; result?: unknown; error?: unknown };
        if (message.id !== id) { return; }
        socket.removeEventListener('message', listener);
        if (message.error !== undefined) { reject(new Error(JSON.stringify(message.error))); }
        else { resolve(message.result); }
      };
      socket.addEventListener('message', listener);
      socket.send(JSON.stringify({ id, method, params }));
    });
  }

  private nextId = 1;
}

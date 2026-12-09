import { SaxesParser } from 'saxes';

export interface SvgElement {
  readonly name: string;
  readonly id: string | undefined;
  readonly start: number;
  readonly end: number;
  readonly nameStart: number;
  readonly children: readonly SvgElement[];
}

export class SvgOutline {
  parse(source: string): readonly SvgElement[] {
    const parser = new SaxesParser();
    const roots: SvgElement[] = [];
    const stack: Omit<SvgElement, 'end' | 'children'>[] = [];
    const children: SvgElement[][] = [];
    let opening = 0;
    let failed = false;
    parser.on('opentagstart', () => { opening = source.lastIndexOf('<', parser.position - 1); });
    parser.on('opentag', (tag) => {
      stack.push({ name: tag.name, id: tag.attributes.id, start: opening, nameStart: opening + 1 });
      children.push([]);
    });
    parser.on('closetag', () => {
      const node = stack.pop();
      const descendants = children.pop();
      if (node === undefined || descendants === undefined) { failed = true; return; }
      (children.at(-1) ?? roots).push({ ...node, end: parser.position, children: descendants });
    });
    parser.on('error', () => { failed = true; });
    parser.on('doctype', () => { failed = true; });
    try { parser.write(source).close(); }
    catch { return []; }
    return !failed && roots.length === 1 && roots[0]!.name.split(':').at(-1) === 'svg' ? roots : [];
  }
}

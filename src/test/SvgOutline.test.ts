import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SvgOutline } from '../SvgOutline';

const parse = new SvgOutline();

test('nested symbols retain ranges and ids even after comments, CRLF and Unicode', () => {
  const input = '<svg>\r\n<!-- 🖼️ --> <g id="flow"><rect id="r"/><text>开始</text></g></svg>';
  const [root] = parse.parse(input);
  assert.equal(root?.end, input.length);
  const [group] = root!.children;
  assert.equal(group?.id, 'flow');
  assert.equal(input.slice(group?.start, group?.end), '<g id="flow"><rect id="r"/><text>开始</text></g>');
  assert.deepEqual(group?.children.map(({ name, id }) => [name, id]), [['rect', 'r'], ['text', undefined]]);
  const rect = group!.children[0]!;
  assert.equal(input.slice(rect.nameStart, rect.nameStart + rect.name.length), 'rect');
});

test('edits replace old symbols, and incomplete or malformed XML clears the outline', () => {
  assert.equal(parse.parse('<svg><g id="old"/></svg>')[0]?.children[0]?.id, 'old');
  assert.deepEqual(parse.parse('<svg><g id="new"'), []);
  assert.deepEqual(parse.parse('<svg><g></svg>'), []);
  assert.deepEqual(parse.parse('<other/>'), []);
  assert.equal(parse.parse('<svg><g id="new"/></svg>')[0]?.children[0]?.id, 'new');
});

test('requires a supported SVG namespace and validates prefixes', () => {
  const source = '<s:svg xmlns:s="http://www.w3.org/2000/svg"><s:g id="flow"/></s:svg>';
  const [root] = parse.parse(source);
  assert.equal(root?.name, 's:svg');
  assert.equal(root?.children[0]?.id, 'flow');
  assert.deepEqual(parse.parse('<svg xmlns="urn:other"><g/></svg>'), []);
  assert.deepEqual(parse.parse('<s:svg><s:g/></s:svg>'), []);
});

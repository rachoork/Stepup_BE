import { parseCsv } from './csv.util';

describe('parseCsv', () => {
  it('parses simple csv', () => {
    const rows = parseCsv('a,b\n1,2\n');
    expect(rows).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('parses quoted commas and escaped quotes', () => {
    const rows = parseCsv('a,b\n"x,y","he said ""hi"""\n');
    expect(rows[1]).toEqual(['x,y', 'he said "hi"']);
  });

  it('parses newlines inside quotes', () => {
    const rows = parseCsv('a\n"line1\nline2"\n');
    expect(rows).toEqual([
      ['a'],
      ['line1\nline2'],
    ]);
  });
});


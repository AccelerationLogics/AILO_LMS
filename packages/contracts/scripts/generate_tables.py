"""Generate row schemas from ordered migrations, including additive columns."""
from pathlib import Path
import re

root = Path(__file__).resolve().parents[3]
sql = '\n'.join(path.read_text(encoding='utf-8') for path in sorted((root / 'supabase/migrations').glob('*.sql')))
out = Path(__file__).resolve().parents[1] / 'src/tables.ts'
tables = re.findall(r'create table public\.(\w+) \(\n(.*?)\n\);', sql, re.S | re.I)
additions = re.findall(r'alter table public\.(\w+) add column (\w+) (\w+)([^;]*);', sql, re.I)
types = {
    'uuid': 'z.uuid()', 'text': 'z.string()', 'integer': 'z.number().int()',
    'boolean': 'z.boolean()', 'timestamptz': 'z.iso.datetime({ offset: true })',
    'jsonb': 'z.unknown()', 'numeric': 'z.number()', 'uuid[]': 'z.array(z.uuid())'
}
lines = ['// Generated from ordered supabase/migrations/*.sql. Do not edit by hand.',
         'import { z } from "zod";', '']
names = []
def columns(body: str) -> list[str]:
    parts, current, depth, quoted = [], [], 0, False
    for char in body:
        if char == "'":
            quoted = not quoted
        elif not quoted and char == '(':
            depth += 1
        elif not quoted and char == ')':
            depth -= 1
        if char == ',' and depth == 0 and not quoted:
            parts.append(''.join(current).strip())
            current = []
        else:
            current.append(char)
    parts.append(''.join(current).strip())
    return parts

for table, body in tables:
    camel = ''.join(word.title() for word in table.split('_'))
    names.append((table, camel))
    lines.append(f'export const {camel}Row = z.object({{')
    extra_columns = [f'{field} {kind} {rest}' for target, field, kind, rest in additions if target == table]
    for line in [*columns(body), *extra_columns]:
        m = re.match(r'(\w+)\s+(uuid\[\]|uuid|text|integer|boolean|timestamptz|jsonb|numeric(?:\(\d+,\d+\))?)(?:\s|$)(.*)', line, re.I | re.S)
        if not m:
            continue
        field, kind, rest = m.groups()
        kind = 'numeric' if kind.startswith('numeric') else kind
        schema = types[kind]
        if 'not null' not in rest.lower() and 'primary key' not in rest.lower():
            schema += '.nullable()'
        lines.append(f'  {field}: {schema},')
    lines.append('});')
    lines.append(f'export type {camel}Row = z.infer<typeof {camel}Row>;')
    lines.append('')
lines.append('export const tableSchemas = {')
lines.extend(f'  {table}: {camel}Row,' for table, camel in names)
lines.append('} as const;')
lines.append('export type TableName = keyof typeof tableSchemas;')
lines.append('export type RowOf<T extends TableName> = z.infer<(typeof tableSchemas)[T]>;')
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text('\n'.join(lines) + '\n', encoding='utf-8')
print(f'Generated {len(names)} row schemas: {out}')

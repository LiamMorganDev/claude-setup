import { expect, test } from 'claude-code/testing'

import { classify, envDiff, envShape } from './lib'

const FILES: Record<string, string> = {
  '/repo/.env': '# ─── Database ───\n# where PB lives\nPOCKETBASE_URL=http://x\nPB_ADMIN_EMAIL=a@b\n',
  '/repo/.env.example': '# ─── Database ───\n# where PB lives\nPOCKETBASE_URL=\n',
}

test('classifies schema, types and zod files', () => {
  expect(classify('C:\\repo\\pb_schema.json')).toEqual(['schema'])
  expect(classify('/repo/shared/types/collections.ts')).toEqual(['types'])
  expect(classify('/repo/shared/schemas/user.ts')).toEqual(['zod'])
  expect(classify('/repo/src/db/schema.ts')).toEqual(['schema'])
  expect(classify('/repo/packages/db/src/schema.ts')).toEqual(['schema'])
  expect(classify('/repo/packages/shared/src/profile.ts')).toEqual(['types', 'zod'])
  expect(classify('/repo/packages/shared/src/profile.test.ts')).toEqual([])
  expect(classify('/repo/src/app.tsx')).toEqual([])
})

test('env diff ignores values, catches missing keys and order', () => {
  const a = envShape('A=1\n# ─── S ───\nB=2')
  expect(envDiff(a, envShape('A=\n# ─── S ───\nB='), 'x', 'y')).toEqual([])
  expect(envDiff(a, envShape('A=\n# ─── S ───'), 'x', 'y')).toEqual(['B in x, missing from y'])
  expect(envDiff(a, envShape('# ─── S ───\nA=\nB='), 'x', 'y')).toEqual(['order differs from A onward'])
})

test('editing .env with drift tells the model', async ($, on) => {
  const at = (path: string) => '/repo/' + path.replace(/\\/g, '/').split('/').pop()
  on('fs.exists', ($, e) => ({ value: at(e.path) in FILES }))
  on('fs.read', ($, e) => ({ value: FILES[at(e.path)] }))
  on('tool.call', () => ({ result: {} as never }))

  const ran = await $.tool.call({ tool: 'Edit', file_path: '/repo/.env', old_string: 'a', new_string: 'b' } as never)
  expect(ran.context?.join('\n')).toMatch(/PB_ADMIN_EMAIL in \.env, missing from \.env\.example/)
})

test('schema edit nudges once and stays quiet until the change is complete', async ($, on) => {
  on('tool.call', () => ({ result: {} as never }))
  const edit = (file_path: string) =>
    $.tool.call({ tool: 'Write', file_path, content: '' } as never)

  const first = await edit('/repo/pb_schema.json')
  expect(first.context?.join('\n')).toMatch(/Update types \+ zod/)
  const second = await edit('/repo/shared/types/collections.ts')
  expect(second.context).toBe(undefined)

  await edit('/repo/shared/schemas/collections.ts')
  const again = await edit('/repo/pb_schema.json')
  expect(again.context?.join('\n')).toMatch(/Update types \+ zod/)
})

test('packages/shared never nags by itself and completes a schema edit', async ($, on) => {
  on('tool.call', () => ({ result: {} as never }))
  const edit = (file_path: string) =>
    $.tool.call({ tool: 'Write', file_path, content: '' } as never)

  expect((await edit('/repo/packages/shared/src/slug.ts')).context).toBe(undefined)
  expect((await edit('/repo/packages/db/src/schema.ts')).context).toBe(undefined)
  const next = await edit('/repo/packages/db/src/schema.ts')
  expect(next.context?.join('\n')).toMatch(/Update types \+ zod/)
})

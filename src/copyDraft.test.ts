import { expect, it, vi } from 'vitest'
import { copyDraft } from './copyDraft'

function fakeField(value = 'hello draft') {
  const calls: string[] = []
  const field = {
    value,
    focused: false,
    selectionStart: -1,
    selectionEnd: -1,
    focus() {
      calls.push('focus')
      field.focused = true
    },
    select() {
      calls.push('select')
      field.selectionStart = 0
      field.selectionEnd = field.value.length
    },
  }
  return { field, calls }
}

it('success path copies and does not move focus or selection', async () => {
  const { field, calls } = fakeField()
  const writeText = vi.fn(async () => {})
  await expect(copyDraft(field, { writeText }, 'Win32')).resolves.toBe('Copied')
  expect(writeText).toHaveBeenCalledWith('hello draft')
  expect(calls).toEqual([])
  expect(field.focused).toBe(false)
})

it('rejected clipboard focuses then selects the whole draft (Ctrl+C wording)', async () => {
  const { field, calls } = fakeField()
  const writeText = vi.fn(async () => {
    throw new Error('denied')
  })
  await expect(copyDraft(field, { writeText }, 'Win32')).resolves.toBe(
    'Draft selected. Press Ctrl+C to copy',
  )
  expect(calls).toEqual(['focus', 'select'])
  expect(field.focused).toBe(true)
  expect(field.selectionStart).toBe(0)
  expect(field.selectionEnd).toBe(field.value.length)
})

it('unavailable clipboard falls back the same way (Command+C wording on Mac)', async () => {
  const { field, calls } = fakeField()
  await expect(copyDraft(field, undefined, 'MacIntel')).resolves.toBe(
    'Draft selected. Press Command+C to copy',
  )
  expect(calls).toEqual(['focus', 'select'])
  expect(field.selectionEnd).toBe(field.value.length)
})

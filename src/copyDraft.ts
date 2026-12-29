export type DraftField = {
  value: string
  focus: () => void
  select: () => void
}

type Clipboard = { writeText: (text: string) => Promise<void> }

// Copy the draft, or fall back to focusing and selecting it so the user can
// copy with the keyboard. Returns the status text to announce.
export async function copyDraft(
  field: DraftField,
  clipboard: Clipboard | undefined,
  platform: string,
): Promise<string> {
  try {
    if (!clipboard) throw new Error('Clipboard unavailable')
    await clipboard.writeText(field.value)
    return 'Copied'
  } catch {
    field.focus()
    field.select()
    return /Mac|iPhone|iPad/.test(platform)
      ? 'Draft selected. Press Command+C to copy'
      : 'Draft selected. Press Ctrl+C to copy'
  }
}

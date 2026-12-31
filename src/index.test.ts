import { beforeEach, describe, expect, it, vi } from 'vitest'
import { registerPlugin } from '@pexip/plugin-api'

const { addButton, button, events, setTextOverlay, showForm } = vi.hoisted(
  () => ({
    addButton: vi.fn(),
    setTextOverlay: vi.fn(),
    showForm: vi.fn(),
    button: { onClick: { add: vi.fn() }, update: vi.fn() },
    events: {
      languageSelect: { add: vi.fn() },
      participantsActivities: { add: vi.fn() },
      me: { add: vi.fn() }
    }
  })
)

vi.mock('@pexip/plugin-api', () => ({
  ParticipantActivities: { Join: 'join', Leave: 'leave', Update: 'update' },
  registerPlugin: vi.fn().mockResolvedValue({
    ui: { addButton, showForm },
    conference: { setTextOverlay },
    events
  })
}))

vi.mock('./i18n', () => ({
  i18next: { t: (key: string) => key, changeLanguage: vi.fn() },
  initI18n: vi.fn()
}))

const becomeChair = (): void => {
  events.me.add.mock.lastCall?.[0]({ participant: { role: 'chair' } })
}

const join = async (uuid: string): Promise<void> => {
  await events.participantsActivities.add.mock.lastCall?.[0]([
    {
      roomId: 'main',
      activity: {
        type: 'join',
        participant: { uuid, isIdpAuthenticated: false }
      }
    }
  ])
}

const submitForm = async (
  participantUuid: string,
  input: { name?: string }
): Promise<void> => {
  showForm.mockResolvedValueOnce(input)
  await button.onClick.add.mock.lastCall?.[0]({ participantUuid })
}

describe('plugin', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    addButton.mockReset().mockResolvedValue(button)
    vi.resetModules()
    await import('./index')
  })

  it('registers the plugin with a string id', () => {
    expect(registerPlugin).toHaveBeenCalledOnce()
    const [options] = vi.mocked(registerPlugin).mock.lastCall ?? []
    expect(options?.id).toBeTypeOf('string')
  })

  it('adds a single button when participants join concurrently', async () => {
    becomeChair()
    await Promise.all([join('a'), join('b')])

    expect(addButton).toHaveBeenCalledOnce()
    expect(button.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ participantIDs: ['a', 'b'] })
    )
  })

  it('retries adding the button after a failure', async () => {
    addButton.mockRejectedValueOnce(new Error('failed'))
    becomeChair()

    await expect(join('a')).rejects.toThrow('failed')
    await join('b')

    expect(addButton).toHaveBeenCalledTimes(2)
  })

  it('renames the participant with the submitted name', async () => {
    becomeChair()
    await join('a')
    await submitForm('a', { name: 'Alice' })

    expect(setTextOverlay).toHaveBeenCalledExactlyOnceWith({
      participantUuid: 'a',
      text: 'Alice'
    })
  })

  it.each([{}, { name: '' }])(
    'does not rename the participant when the form returns %j',
    async (input) => {
      becomeChair()
      await join('a')
      await submitForm('a', input)

      expect(showForm).toHaveBeenCalledOnce()
      expect(setTextOverlay).not.toHaveBeenCalled()
    }
  )
})

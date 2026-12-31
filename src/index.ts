import {
  type Button,
  type InfinityParticipant,
  type ParticipantActionButtonPayload,
  ParticipantActivities,
  type ParticipantID,
  registerPlugin
} from '@pexip/plugin-api'
import { i18next, initI18n } from './i18n'
import { RenameForm } from './forms'
import { logger } from './logger'

const {
  VITE_PLUGIN_NAME: pluginName,
  VITE_PLUGIN_VERSION: pluginVersion,
  VITE_GIT_HASH: gitHash,
  VITE_BUILD_DATE: buildDate
} = import.meta.env

const [majorVersion] = pluginVersion.split('.')
const version = Number(majorVersion)

logger.info(
  `Webapp3 plugin ${pluginName} v${pluginVersion} (${gitHash}, ${buildDate})`
)

const plugin = await registerPlugin({
  id: pluginName,
  version
})

// The participant action button. The promise is stored, instead of the button,
// so that concurrent setups never add the button twice
let renameAction: Promise<Button<'participantActions'>> | null = null

// The list of participants in the conference
let participantsList: InfinityParticipant[] = []

// The participant object of the user itself
let userParticipant: InfinityParticipant | null = null

// Initialize i18n before using it
await initI18n()

plugin.events.languageSelect.add(async (language) => {
  await i18next.changeLanguage(language)
  const button = await renameAction
  await button?.update(getSetup())
})

// SSO authenticated participants are not allowed to rename
const getMatchingParticipants = (): ParticipantID[] =>
  participantsList
    .filter((participant) => participant.isIdpAuthenticated === false)
    .map((p) => p.uuid)

// The setup object for the participant action
const getSetup = (): ParticipantActionButtonPayload => ({
  position: 'participantActions',
  label: i18next.t('rename'),
  icon: 'IconEdit',
  participantIDs: getMatchingParticipants()
})

// Add the participant action button and handle its clicks
const createRenameAction = async (): Promise<Button<'participantActions'>> => {
  try {
    const button = await plugin.ui.addButton(getSetup())

    button.onClick.add(async (clickedParticipant) => {
      const clickedParticipantName =
        participantsList.find(
          (participant) =>
            participant.uuid === clickedParticipant.participantUuid
        )?.overlayText ?? ''

      const input: { name?: string } = await plugin.ui.showForm(
        RenameForm(clickedParticipantName)
      )
      const { name } = input

      if (name !== undefined && name !== '') {
        await plugin.conference.setTextOverlay({
          participantUuid: clickedParticipant.participantUuid,
          text: name
        })
      }
    })

    return button
  } catch (error) {
    // Allow the next setup to try again
    renameAction = null
    throw error
  }
}

// Apply the setup object to the participant action
const applySetup = async (): Promise<void> => {
  // If the current user is not a chair, do not show the action
  if (userParticipant?.role !== 'chair') {
    return
  }

  if (renameAction === null) {
    renameAction = createRenameAction()
    await renameAction
  } else {
    // Synchronize the participant action with the latest participants
    const button = await renameAction
    await button.update(getSetup())
  }
}

// Type guard to check if activity uses 'activity' or 'type' property
// activity was replaced by tpye in later versions of the API
const getActivityType = (
  activity:
    { activity: ParticipantActivities } | { type: ParticipantActivities }
): ParticipantActivities =>
  'activity' in activity ? activity.activity : activity.type

// Initial setup
await applySetup()

// Update setup when participants change
plugin.events.participantsActivities.add(async (roomParticipantActivities) => {
  roomParticipantActivities.forEach((roomParticipantActivity) => {
    const { roomId, activity } = roomParticipantActivity

    if (roomId !== 'main') {
      return
    }
    switch (getActivityType(activity)) {
      case ParticipantActivities.Join:
        participantsList.push(activity.participant)
        break
      case ParticipantActivities.Leave:
        participantsList = participantsList.filter(
          (p) => p.uuid !== activity.participant.uuid
        )
        break
      case ParticipantActivities.Update:
        participantsList = participantsList.map((p) =>
          p.uuid === activity.participant.uuid ? activity.participant : p
        )
        break
    }
  })
  await applySetup()
})

// Get the identity of the current participant
plugin.events.me.add((me) => {
  const { participant } = me
  userParticipant = participant
})

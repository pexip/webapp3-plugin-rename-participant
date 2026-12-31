# Change Log

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](http://keepachangelog.com/) and this
project adheres to [Semantic Versioning](http://semver.org/).

## [Unreleased]

### Added

- Log the plugin name, version, git hash and build date when the plugin loads.
- `version.json` file in the build output with the same build information.
- `logger` and `PluginError` helpers that prefix logs and errors with the plugin
  name.
- Unit tests with Vitest.
- CI workflow that runs lint, formatting check, tests and build on pull
  requests.
- `.env.example` file, `AGENTS.md` and more development documentation in the
  README.

### Changed

- Updated dependencies to the latest versions, including `@pexip/plugin-api`
  22.4.1, i18next 27, TypeScript 6 and Vite 8.
- Development now requires Node.js 22 (22.19.0 or later), 24, or 26 and later.
- The build now type-checks the project and generates JavaScript files with a
  hash in their names.
- The development server now validates `VITE_DEV_SERVER_PORT` and fails if the
  port is already in use.
- Releases are now only created for `v*` tags that match the version in
  `package.json`.

### Fixed

- Prevent the rename button from being added more than once when several
  participant events arrive at the same time.

## [1.2.0]

### Added

- Internationalization (i18n) support with i18next
- Translation files for English (en), Dutch (nl), and German (de)
- Dynamic language switching via plugin.events.languageSelect
- Development server configuration with Vite proxy support

### Changed

- All UI labels and form text now use translation keys
- Form validation to check for both undefined and empty string values
- Updated dependencies to latest versions

### Fixed

- Updated ESLint configuration to remove 'utils' from ignored paths

## [1.1.2]

### Fixed

- Added type guard to handle both `activity.activity` and `activity.type`
  properties for API compatibility.

## [1.1.1] 2025-08-15

### Fixed

- Fixed unexpected error message when dialog was closed and input field was
  empty

## [1.1.0] 2025-08-14

### Added

- Icon for the rename button in the participant list.

### Changed

- Updated dependencies to the latest versions.
- Subscribe to event `participantsActivities` instead of `participants`.
- Use the participant `uuid` instead of `identity` for renaming participants.
- Rename `displayname` to `display name` in the rename participant form.

## [1.0.0] - 2025-05-21

### Added

- Button in the participant list to rename participants.

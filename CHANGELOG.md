# Changelog

All notable changes to MobileForge will be documented in this file.

## [Unreleased]

### Fixed
- Aligned the root `esbuild` development dependency with Vite 8's peer dependency range and added a lockfile for reproducible installs.
- Escaped user-provided project, artifact, group, and device values in generated Maven and TestNG XML.

### Changed
- Added `npm test` to run the existing generator and framework regression suite.

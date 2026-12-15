# Contributing

Use Node 22.15+ and npm ci. Read docs/architecture.md and docs/setup.md first. Reproduce the problem in demo or a controlled test account. Keep GitHub writes out of the app and avoid committing real private data.

Add tests for changes to the importer, account boundaries or priority rules. Update the rule version when interpretation changes. Include unknown and partial API responses. Run npm run lint, npm test, npm run build and npm run test:e2e. Check keyboard navigation, phone width and both themes. Report any checks that did not run. Keep API snapshots synthetic and remove credentials from logs and screenshots.

# Contributing to contriDeck

Thank you for helping make open-source contribution tracking easier. Documentation, accessibility fixes, tests and reproducible bug reports are just as welcome as code.

## Find a task

- [Good first issues](https://github.com/SiddheshCodes4554/ContriDeck/labels/good%20first%20issue): focused starting points.
- [Help wanted](https://github.com/SiddheshCodes4554/ContriDeck/labels/help%20wanted): tasks that may need more investigation.
- [Public roadmap](ROADMAP.md): the project's current priorities.

Read the acceptance criteria and check whether someone is already working on an issue. Comment with your proposed approach before starting substantial work.

## Set up locally

Install Node.js 22.15+ and npm. Fork the repository, then clone your fork:

```sh
git clone https://github.com/YOUR-USERNAME/ContriDeck.git
cd ContriDeck
npm ci
npm run dev
```

Open http://localhost:4173/demo. The demo needs no credentials or paid services. For changes to the client, rebuild with `npm run build` and refresh; restart the server after server changes. See [architecture](docs/architecture.md) and [setup](docs/setup.md) before working on authentication or persistence.

Create a focused branch, make the change, and run the relevant checks before opening a pull request.

```sh
npm run lint
npm test
npm run build
npm run test:e2e
```

End-to-end tests require Chrome/Chromium. Set `CHROME_PATH` when it is outside the script's default Windows location. Report any checks you could not run and why.

For manual checks, follow the [mobile and keyboard QA checklist](docs/mobile-keyboard-qa.md) using demo data.

## Pull request checklist

- Link the issue and explain what changed and why.
- Keep the scope narrow; avoid unrelated formatting or refactors.
- Add tests for changes to importer behavior, account boundaries and priority rules. Update the rule version when its interpretation changes.
- Include unknown and partial API responses when relevant.
- For UI changes, check keyboard navigation, narrow screens and both themes; include screenshots from the demo.
- Keep API fixtures synthetic. Never include personal contribution data, tokens, OAuth secrets, private logs or real user information.
- Keep GitHub writes out of the app. Notes, follow-ups and inbox actions remain private.

For security-sensitive problems, follow [SECURITY.md](SECURITY.md) rather than posting exploitable details publicly.

## Recognition

Contributors are recognized in the repository's [contributor history](https://github.com/SiddheshCodes4554/ContriDeck/graphs/contributors). Thank you for every improvement, including testing and feedback.

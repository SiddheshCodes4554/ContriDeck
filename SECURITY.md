# Security

Report issues privately to the installation owner or repository maintainer. Do not include real tokens, session cookies, databases or personal notes. Provide the affected version, a minimal reproduction with synthetic data and the expected isolation boundary.

Use HTTPS, restrict filesystem access, keep the encryption key outside the project and encrypt backups. Hosted GitHub credentials are encrypted at rest. Personal mode leaves credentials in GitHub CLI and authenticates a single local browser with a one-use code. Never share the pairing code or expose the personal server via a tunnel. Session identifiers are hashed. Notes, imports and preferences are readable by the server operator. Public detail lookups contact GitHub directly without credentials. Do not host on a shared or ephemeral filesystem.

When credentials may have leaked, disconnect affected workspaces, revoke grants in GitHub settings, rotate the client secret and restore from trusted backups if needed. Changing the encryption key invalidates access to existing credential envelopes. Plan reauthorization before changing it. Review the live-account and restore tests in docs before a public deployment.

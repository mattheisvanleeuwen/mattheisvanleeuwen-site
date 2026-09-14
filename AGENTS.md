# Shared GitHub / Cloud Project Rules

<!-- AI-WORKFLOW:GITHUB-CLOUD-SAVE:BEGIN -->
## GitHub/cloud save convention

- Mattheis works phone-first. Use available GitHub/cloud connectors directly and do not require MINI-REMOTE for normal repository work when cloud access is sufficient.
- If Mattheis says `opslaan`, `save` or `bewaar` while a repository file is open or edited, write the current edited version back to the same repository/path and create the required Git commit.
- Do not treat chat/editor edits as stored in GitHub until the write/commit succeeds.
- Before every write, fetch the latest target file/blob SHA. Never silently overwrite a newer upstream change; reconcile safely or ask only when a real conflict cannot be resolved automatically.
- Continue on the explicitly current branch. For routine personal document edits on the default branch, `opslaan` may commit directly there.
- If branch intent is unclear for risky/broad changes, code or dependency changes, or work that benefits from review, ask whether to create a new branch/PR. Do not create branches by default for simple saves.
- If one active file is clearly being edited, do not ask which file to save. If multiple files are genuinely ambiguous, ask which ones.
- `Open <bestand>` means fetch the newest GitHub version first and expose it as editable content when the interface supports that.
- When Mattheis selects a passage, change only that selection and preserve the rest literally unless asked otherwise.
- Use concise descriptive commit messages. After saving, report the file(s), branch and commit SHA briefly.
- GitHub is the source of truth for repository files. Do not ask Mattheis to run Git commands when the connector can perform the operation itself.
- This workflow does not authorize public publication, paid services, storing secrets, permission expansion, or destructive repository actions beyond the explicit request.
<!-- AI-WORKFLOW:GITHUB-CLOUD-SAVE:END -->

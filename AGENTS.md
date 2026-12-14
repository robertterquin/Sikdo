# Sikdo commit workflow

- Make one commit per coherent change. Include the code, assets, and tests needed to build, verify, or revert that change together.
- Split unrelated fixes, balance changes, refactors, and art updates, even when they are part of the same task. Order dependent commits so each leaves the project in a working state.
- Follow the recent `type(scope): concise summary` format. Use an imperative summary, such as `fix(render): preload fighter showcases`.
- Review the staged diff and run the relevant checks before committing. Stage only the files or hunks that belong to that commit.
- After the checks pass, push the completed task's commits to `origin/main` and verify the remote commit unless the user requests otherwise. Never force-push or include unrelated work.

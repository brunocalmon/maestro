# How to: docker

> **Agent:** fill each gap with the exact command of this project and say when to use it.
> Secrets and connection strings live only in `.env` / `.zshrc`. Check that `.env` is ignored (`git check-ignore -q .env`); if not, tell the human. Write them as `${VAR}` in commands; **never read, print or paste a value**. Commands that print resolved configuration (`docker compose config`, `docker inspect`, `env` inside a container) expose values: do not use them.
> Load variables in the same command, without showing them: `set -a; . ./.env >/dev/null 2>&1; set +a; <command>` (from `.zshrc`: `zsh -c '. ~/.zshrc >/dev/null 2>&1; <command>'`). Never use `set -x`.
> While any `<...>` is left, this runbook counts as missing: remove sections that do not apply, and write a per-run argument as a variable, such as `"$QUERY"`.

## Variables

> Names only, never values.

| Variable | Used for |
|---|---|
| `${DATABASE_URL}` | <database connection> |
| `${<VAR_NAME>}` | <purpose> |

## Build

**When:** <...>

```bash
<image build command>
```

## Containers

**When:** <start, stop, status>

```bash
<start command>
<status command>
<stop command>
```

## Tests

**When:** <...>

```bash
<test command in the container>
```

## Logs

**When:** <...>

```bash
docker compose logs --tail=<n> <service>
```

## Database queries

**When:** <...>

```bash
docker compose exec <db-service> psql "${DATABASE_URL}" -c "<query>"
```

# How to: local

> **Agent:** fill each gap with the exact command of this project and say when to use it.
> Secrets and connection strings live only in `.env` / `.zshrc` (kept in `.gitignore`). Write them as `${VAR}` in commands; **never read, print or paste a value** (no `cat .env`, no `echo`, no `env` or `printenv`).

## Variables

> Names only, never values.

| Variable | Used for |
|---|---|
| `${DATABASE_URL}` | <local database connection> |
| `${<VAR_NAME>}` | <purpose> |

## Build

**When:** <...>

```bash
<build command>
```

## Tests

**When:** <...>

```bash
<test command>
```

## Run

**When:** <...>

```bash
<run command>
```

## Logs

**When:** <...>

```bash
<log command>
```

## Database queries

**When:** <...>

```bash
psql "${DATABASE_URL}" -c "<query>"
```

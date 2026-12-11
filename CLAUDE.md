# CLAUDE.md

## Purpose

Maintain the existing Express, Prisma, SQLite, Zod, and TypeScript project. Prefer surgical changes that preserve API behavior and the local-development setup.

Read [`PRD.md`](PRD.md) before defining or changing product behavior, especially when working on media ownership, status transitions, ratings, or scope boundaries.

## Stack and Layout

- Node.js 24, Express 5, Prisma 7, SQLite, Zod 4, and strict TypeScript.
- Entry points: `src/server.ts` and `src/app.ts`.
- Auth code: `src/auth/`.
- Media code: `src/media/`.
- Shared middleware: `src/middleware/`.
- Shared helpers and configuration: `src/helpers/`, `src/config/`, and `src/db/`.
- Database schema: `prisma/schema.prisma`; generated Prisma client code is under `generated/`.

## Reuse Existing Code

### Request Validation

Use `validate` from `src/middleware/validate.ts` for body, query, and params validation. Do not parse or validate request data inline in controllers.

Use existing Zod schemas instead of creating duplicate definitions:

- `src/auth/auth.schema.ts`: `registerSchema`, `loginSchema`.
- `src/media/media.schema.ts`: `mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema`, `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema`, and `mediaIdParamsSchema`.
- `src/config/env.ts`: `envSchema` and the existing `env` export.

The media schemas use strict objects for request bodies. Preserve `.strictObject(...)` on new media request schemas and let `src/middleware/error-handler.ts` format Zod failures.

### Middleware

Reuse existing middleware and helpers:

- `authenticate`, `readSessionToken`, `setSessionCookie`, `clearSessionCookie`, and `getAuthUser` from `src/middleware/authenticate.ts`.
- `validate` from `src/middleware/validate.ts`.
- `errorHandler` and `notFound` from `src/middleware/error-handler.ts` and `src/middleware/not-found.ts`.
- `applyCompletionRule` from `src/media/completion-rule.ts` for status/rating transitions.
- `hashToken` from `src/helpers/hash-token.ts` for session token hashes.
- `prisma` from `src/db/prisma.ts` for database access.
- `env` from `src/config/env.ts` for environment configuration.

Follow the controller/service split: controllers obtain the authenticated user and response locals, while services perform Prisma operations and domain errors.

## Data Rules

- Every media query and mutation must include the authenticated `userId`. A record is reachable only by its owner.
- The media types are `book`, `movie`, `series`, and `game`.
- The media statuses are `planned`, `in_progress`, and `completed`.
- `rating` is an integer from 1 through 5 and is valid only for completed records.
- A non-completed record must have `rating: null` and `completedAt: null`.
- Moving to `completed` sets `completedAt`; leaving `completed` clears both `rating` and `completedAt`.
- Personal `notes` are optional, limited to 1000 characters, and available for records in any status.
- Implement title search and notes according to `PRD.md` and their specifications; do not add cross-user access or other features without a product requirement change.

## Prisma and Generated Code

- Edit `prisma/schema.prisma` for model or enum changes.
- Do not edit files under `generated/` by hand.
- Use `satisfies Prisma.MediaItemSelect` patterns and typed payload helpers for media query results.
- Catch known Prisma errors in the service layer when translating them to HTTP errors.

## Docs

Read [`PRD.md`](PRD.md) before product, domain, API, validation, or scope decisions. It is the source of truth for user privacy, media status/rating behavior, and explicit scope exclusions.
Read `ROADMAP.md` before choosing or planning future work to review the prioritized task list.
Read `specs/` before implementing a planned feature, and read the matching feature specification before changing code.
When changing an API endpoint, read `docs/openapi.yaml` and update it in the same change.

## Verification

Run these read-only checks:

```sh
npm run lint
npm run typecheck
npx prettier --check PRD.md CLAUDE.md
```

Lint and typecheck currently pass. Prettier's repository-wide `npm run format:check` currently reports existing skill-document formatting, but the two project documents can be checked directly with the targeted command above.

There is currently no test script and no automated test suite.

## Project Pitfalls

- Do not run `npm run db:reset`; it deletes SQLite data.
- Do not run `npm run format`; it modifies files.
- Do not run setup or migration commands while only checking or reviewing changes.
- `npm run dev` starts a local server and is not a verification command.
- The SQLite database URL comes from `DATABASE_URL` in the local environment file.
- `generate` is required after Prisma schema changes, but it does not belong in a read-only validation loop.

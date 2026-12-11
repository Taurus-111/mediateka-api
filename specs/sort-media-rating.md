## Goal

Add rating-based sorting to `GET /media` for the authenticated user's media list.

The request may provide:

- `sort=rating` to enable sorting by rating.
- `order=asc` or `order=desc` to choose ascending or descending rating order.
- `order` defaults to `desc`.
- Existing `status`, `page`, and `perPage` parameters remain supported and are applied together with sorting.

When `sort` is omitted or has no sorting value, the existing default order is preserved: `createdAt` descending, then `id` descending.

Rated items must be ordered by `rating` according to `order`. Items with `rating: null` must always appear after rated items. When ratings are equal, items must be ordered by `createdAt` descending and then `id` descending.

Sorting must happen before pagination. The existing response shape remains unchanged.

## Plan of changes

1. Extend `listMediaQuerySchema` in `src/media/media.schema.ts` with optional `sort` and `order` query fields.
   - `sort` accepts `rating`.
   - `order` accepts `asc` or `desc`.
   - `order` defaults to `desc`.
   - Keep the existing strict, owner-scoped media request behavior and use `validate` for parsing.
2. Extend the `ListMediaQuery` and `ListParams` types so the controller and service receive parsed sorting options.
3. Pass the sorting options from `src/media/media.controller.ts` to `mediaService.list`.
4. Update `mediaService.list` in `src/media/media.service.ts`:
   - Build the owner-scoped `where` object with `userId` and the optional `status`.
   - Preserve `createdAt`/`id` default ordering when rating sorting is not requested.
   - For `sort=rating`, place null ratings after rated items and apply the requested rating direction.
   - Use `createdAt` descending and `id` descending as deterministic tie-breakers.
   - Apply sorting before `skip` and `take`.
   - Keep the existing count query and pagination metadata.
5. Update `GET /media` in `docs/openapi.yaml`:
   - Add `sort` and `order` query parameters.
   - Document accepted values, defaults, null-rating behavior, and interaction with existing filters and pagination.
   - Keep authentication and existing `400`, `401`, and `500` response documentation accurate.
6. Add focused automated tests for sorting behavior and validation.

## New or changed files

### New files

- `specs/sort-media-rating.md` - this feature specification.
- `test/media.sort-rating.test.ts` - integration tests for `GET /media` rating sorting, if no repository-specific test convention is introduced first.

The test location may be adjusted only if a test convention is found while implementing the feature.

### Changed files

- `src/media/media.schema.ts`
- `src/media/media.controller.ts`
- `src/media/media.service.ts`
- `docs/openapi.yaml`
- `package.json` only if a test script is needed to run the new Vitest/Supertest suite

No Prisma schema or generated Prisma client changes are required.

## Endpoints

The endpoint shape and response type do not change:

```text
GET /media
```

Query parameters:

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `status` | `planned \| in_progress \| completed` | No | - | Filter by status |
| `sort` | `rating` | No | - | Sort by rating |
| `order` | `asc \| desc` | No | `desc` | Rating sort direction |
| `page` | integer | No | `1` | Page number, minimum `1` |
| `perPage` | integer | No | `20` | Items per page, minimum `1`, maximum `100` |

Unknown query parameters remain invalid through Zod validation.

Sorting examples:

```text
GET /media?sort=rating
GET /media?sort=rating&order=asc
GET /media?sort=rating&order=desc&status=completed&page=1&perPage=20
```

## Models

No database model or migration changes are required. The existing `MediaItem` fields are sufficient:

- `rating: number | null`
- `createdAt`
- `id`
- `status`
- `userId`

The in-memory and Prisma response types remain unchanged.

## Tests

Add focused tests that cover:

1. The default list order remains `createdAt` descending and `id` descending when `sort` is omitted.
2. `sort=rating&order=desc` returns rated items from `5` to `1`.
3. `sort=rating&order=asc` returns rated items from `1` to `5`.
4. Items with `rating: null` are after rated items for both ascending and descending order.
5. Equal ratings are ordered by `createdAt` descending and then `id` descending.
6. Sorting is combined with `status` filtering.
7. Sorting is applied before pagination.
8. `sort=type` or another unsupported value returns `400`.
9. `order=sideways` or another unsupported value returns `400`.
10. Missing authentication returns `401`.
11. Records belonging to another user are not included.

Tests must verify data order, not implementation details.

## Done when

- `GET /media` accepts `sort=rating` and optional `order=asc|desc`.
- `order` defaults to `desc`.
- Omitting sorting preserves the existing default media order.
- Descending and ascending rating orders are correct.
- Items with no rating are always last.
- Tie-breaking is deterministic.
- Sorting is correctly combined with status filtering and pagination.
- Invalid sort or order values return `400`.
- Authentication and owner isolation remain enforced.
- `docs/openapi.yaml` documents the new query parameters and is valid OpenAPI 3.0.
- `CLAUDE.md` remains accurate; no implementation step bypasses `validate`, `authenticate`, or the media controller/service split.
- `npm run lint` passes.
- `npm run typecheck` passes.
- The focused sorting tests pass.

## Edge cases

- A missing `sort` parameter must not change the current response order.
- A present `order` without `sort=rating` has no sorting effect and must not change the existing default order.
- No rated items: the response is ordered by the existing created-at/id fallback while null ratings remain last.
- All items have the same rating: use `createdAt` descending and then `id` descending.
- Sorting plus pagination must not allow a lower-rating item to replace a higher-rating item across page boundaries.
- Sorting plus status filtering must operate on the owner-scoped filtered set.
- Invalid enum values and invalid page/per-page values return `400` through the existing validation error format.
- A non-authenticated request returns `401` before media access.

## Out of scope

- Filtering by media type.
- Sorting by title, status, creation date, or completion date.
- Sorting separate from the `GET /media` list endpoint.
- Cross-user access or changing owner isolation.
- Database schema, migrations, or generated Prisma client changes.
- Adding title search or notes.
- Changing the media response shape.

## Open questions

None

## Goal

Add media-type filtering to `GET /media` for the authenticated user's media list.

The request may provide:

- `type=book`, `type=movie`, `type=series`, or `type=game` to return only records of that media type.
- Existing `status`, `sort`, `order`, `page`, and `perPage` parameters remain supported and are applied together with type filtering.

When `type` is omitted, filtering is disabled and existing list behavior is preserved. A provided `type` must exactly match one of the supported media-type enum values.

Filtering must be applied through the owner-scoped Prisma `where` object before pagination. The existing response shape remains unchanged.

## Plan of changes

1. Extend `listMediaQuerySchema` in `src/media/media.schema.ts` with an optional `type` query field.
   - Reuse `mediaTypeSchema`.
   - Do not create a duplicate enum or parse the value inline in the controller.
   - Keep the existing strict query-object behavior and use `validate` for parsing.
2. Extend the `ListMediaQuery` and `ListParams` types so the controller and service receive the parsed media type.
3. Pass `type` from `src/media/media.controller.ts` to `mediaService.list`.
4. Update `mediaService.list` in `src/media/media.service.ts`:
   - Build the owner-scoped `where` object with `userId` and the optional `type` and `status`.
   - Count and fetch only records matching the combined filters.
   - Preserve the existing rating sorting behavior and default `createdAt`/`id` ordering.
   - Apply combined filtering before rating sorting and pagination.
   - Keep the existing pagination metadata and owner isolation.
5. Update `GET /media` in `docs/openapi.yaml`:
   - Add the `type` query parameter.
   - Reuse `#/components/schemas/MediaType`.
   - Document that omission disables type filtering.
   - Document combinations with `status`, rating sorting, and pagination.
   - Keep authentication and existing `400`, `401`, and `500` response documentation accurate.
6. Add focused automated tests for type filtering and its combinations.

## New or changed files

### New files

- `specs/filter-media-type.md` - this feature specification.
- `test/media.filter-type.test.ts` - integration tests for `GET /media` type filtering, if no repository-specific test convention is introduced first.

The test location may be adjusted only if a test convention is found while implementing the feature.

### Changed files

- `src/media/media.schema.ts`
- `src/media/media.controller.ts`
- `src/media/media.service.ts`
- `docs/openapi.yaml`

No Prisma schema or generated Prisma client changes are required.

## Endpoints

The endpoint shape and response type do not change:

```text
GET /media
```

Query parameters:

| Name      | Type                                  | Required | Default | Description                                |
| --------- | ------------------------------------- | -------- | ------- | ------------------------------------------ |
| `type`    | `book \| movie \| series \| game`     | No       | -       | Filter by media type                       |
| `status`  | `planned \| in_progress \| completed` | No       | -       | Filter by status                           |
| `sort`    | `rating`                              | No       | -       | Sort by rating                             |
| `order`   | `asc \| desc`                         | No       | `desc`  | Rating sort direction                      |
| `page`    | integer                               | No       | `1`     | Page number, minimum `1`                   |
| `perPage` | integer                               | No       | `20`    | Items per page, minimum `1`, maximum `100` |

Unknown query parameters remain invalid through Zod validation.

Filtering examples:

```text
GET /media?type=movie
GET /media?type=book&status=completed
GET /media?type=series&sort=rating&order=desc
GET /media?type=game&status=planned&page=1&perPage=20
```

## Models

No database model or migration changes are required. The existing `MediaItem.type` field and `MediaType` enum are sufficient:

- `book`
- `movie`
- `series`
- `game`

The in-memory and Prisma response types remain unchanged.

## Tests

Add focused integration tests that cover:

1. Each supported type can be used to return only records with that type.
2. `type` is omitted: the list preserves existing behavior and returns owned records of all types.
3. `type=movie&status=completed` combines type and status filters.
4. `type=book&sort=rating&order=desc` combines type filtering with descending rating sorting.
5. `type=game&sort=rating&order=asc` combines type filtering with ascending rating sorting.
6. Type filtering is applied before pagination.
7. Pagination metadata uses only the type-filtered owner-scoped set.
8. An unsupported value such as `type=music` returns `400`.
9. An empty `type=` value returns `400`.
10. Unknown query parameters remain invalid and return `400`.
11. Missing authentication returns `401`.
12. Records belonging to another user are not included.

Tests must verify the returned data and pagination metadata, not implementation details.

## Done when

- `GET /media` accepts optional `type` values `book`, `movie`, `series`, and `game`.
- Omitting `type` preserves the existing list behavior.
- Invalid type values return `400` through the existing Zod validation and error format.
- Type filtering is combined with `status`, rating sorting, and pagination.
- Rating sorting remains correct within the filtered type set.
- Pagination totals and pages describe the filtered owner-scoped set.
- Authentication and owner isolation remain enforced.
- `docs/openapi.yaml` documents `type` using `MediaType` and remains valid OpenAPI 3.0.
- `CLAUDE.md` remains accurate; no implementation step bypasses `validate`, `authenticate`, or the media controller/service split.
- `npm run lint` passes.
- `npm run typecheck` passes.
- The focused type-filtering tests pass.

## Edge cases

- A missing `type` parameter must not change the current response order or pagination.
- A valid type with no matching owned records returns an empty `items` array and `totalItems: 0`.
- `type` is combined with `status`; both conditions must match the same media record.
- `type` is combined with rating sorting; filtering must happen before sorting and pagination.
- Equal ratings within a filtered type use the existing `createdAt` descending and `id` descending tie-breakers.
- Null ratings remain after rated items in both rating sort directions.
- Invalid enum values and invalid page/per-page values return `400` through the existing validation error format.
- A non-authenticated request returns `401` before media access.
- Filtering must never expose records owned by another user.

## Out of scope

- Title search or search by name.
- Filtering by multiple types in a single request.
- Case-insensitive or whitespace-normalized type values.
- Cross-user access or changing owner isolation.
- Sorting by title, status, creation date, or completion date.
- Database schema, migrations, or generated Prisma client changes.
- Adding notes or changing the media response shape.

## Open questions

None

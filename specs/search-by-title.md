# Search Media by Title Specification

## Overview
This specification defines the behavior for searching media items by title via the media list endpoint (`GET /media`).

## Requirements

### 1. Query Parameter
- **Parameter Name**: `search`
- **Validation**: 
  - Optional query parameter.
  - If provided, must be a string.
  - Trimmed of leading and trailing whitespace.
  - Must not be empty after trimming (minimum length of 1 character if provided). If an empty string or whitespace-only is provided, validation should reject it with a 400 Bad Request error (via Zod schema: `z.string().trim().min(1).optional()`).

### 2. Search Behavior
- **Target Field**: Exclusively the `title` field of `MediaItem`.
- **Match Type**: Partial match (`contains` in Prisma).
- **Case Sensitivity**: Case-insensitive search.

### 3. Combination with Filters and Sorting
- **Filters**: The `search` condition is combined via logical `AND` with existing filters (such as `status`).
- **Sorting**: Sorting (`sort=rating_asc` or `sort=rating_desc` or default `createdAt` desc) applies to the filtered and searched result set.
- **Pagination**: Pagination (`page`, `perPage`) applies to the final result set, and `totalItems` / `totalPages` reflect the filtered and searched count.

### 4. API Endpoint Integration
- **Endpoint**: `GET /media`
- **Query Schema (`listMediaQuerySchema` in `src/media/media.schema.ts`)**:
  - `status`: optional status enum
  - `search`: optional trimmed non-empty string
  - `sort`: optional rating sort enum
  - `page`: number (default 1)
  - `perPage`: number (default 20, max 100)

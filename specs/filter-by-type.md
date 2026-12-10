# Specification: Filter Media Items by Type

## Overview
This specification defines the behavior for filtering media items by type in the Mediateka API list endpoint (`GET /media`).

## Requirements

### 1. Query Parameter
- **Parameter Name**: `type`
- **Validation**:
  - Optional query parameter.
  - If provided, must be one of the valid media types (`book`, `movie`, `series`, `game`) defined by `MediaType` enum.
  - If an invalid type value is provided, validation fails with `400 Bad Request`.

### 2. Combination with Other Filters, Sorting and Pagination
- **Filters**: The `type` condition is combined via logical `AND` with existing filters (`status`, `search`).
- **Sorting**: Sorting (`sort=rating_asc`, `sort=rating_desc`, or default `createdAt` desc) applies to the filtered result set.
- **Pagination**: Pagination (`page`, `perPage`) applies to the final result set, and `totalItems` / `totalPages` reflect the filtered count.

### 3. API Endpoint Integration
- **Endpoint**: `GET /media`
- **Query Schema (`listMediaQuerySchema` in `src/media/media.schema.ts`)**:
  - `type`: optional media type enum (`book`, `movie`, `series`, `game`)
  - `status`: optional status enum
  - `search`: optional trimmed non-empty string
  - `sort`: optional rating sort enum
  - `page`: number (default 1)
  - `perPage`: number (default 20, max 100)

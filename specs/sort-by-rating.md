# Specification: Sorting Media Items by Rating

## Overview
This specification defines the behavior for sorting media items by rating in the Mediateka API list endpoint (`GET /media`).

## Requirements

### 1. Query Parameters
- Use the query parameter `sort` with one of the following values:
  - `rating_asc`: Sorts media items by rating in ascending order (lowest to highest).
  - `rating_desc`: Sorts media items by rating in descending order (highest to lowest).
- If the `sort` parameter is omitted, the default sorting applies (`createdAt: "desc"`, `id: "desc"`). If an invalid `sort` value is provided, validation fails with 400 Bad Request.

### 2. Default Direction & Tie-Breaker
- When `sort=rating_desc` is specified, items with the highest ratings appear first.
- When `sort=rating_asc` is specified, items with the lowest ratings appear first.
- Tie-breaker: If items share the exact same rating, secondary sorting falls back to `id: "desc"`.

### 3. Null Ratings (`rating: null`)
- Items without a rating (`rating: null`) are not filtered out.
- They are always placed at the **very end** of the list (nulls last) regardless of whether ascending (`rating_asc`) or descending (`rating_desc`) sort direction is selected.

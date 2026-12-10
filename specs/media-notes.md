# Specification: Personal Notes for Media Items

## Overview
This specification defines the personal notes (`notes`) feature for media items in Mediateka API. Users can attach, update, and remove personal notes/reviews for any media item in their library.

## Data Model (Prisma)
The `notes` field is added directly to the `MediaItem` model in `prisma/schema.prisma`:

```prisma
model MediaItem {
  id          Int         @id @default(autoincrement())
  title       String
  type        MediaType
  status      MediaStatus @default(planned)
  rating      Int?
  notes       String?     @db.Text // Optional personal notes / review
  completedAt DateTime?
  userId      Int
  user        User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt

  @@index([userId])
}
```

## Validation & Zod Schemas (`src/media/media.schema.ts`)
- **Field name**: `notes`
- **Type**: Optional string (`String?`)
- **Zod definition**: `z.string().trim().max(1000).optional()`
- **Behavior on empty / null**:
  - If a trimmed string or `null` / omitted is provided, it is validated and stored appropriately.
  - Passing an empty string `""` or whitespace-only string after `trim()` results in `null` or is treated as clearing the note upon update.

### CreateMediaInput & UpdateMediaInput
- Included as an optional field in both `createMediaSchema` and `updateMediaSchema`.

## Business Rules & Status Restrictions
- **Status Independence**: Unlike `rating` (which can only be assigned to `completed` items), `notes` can be added, read, and modified for media items in **any status** (`planned`, `in_progress`, `completed`).
- **Isolation**: Notes belong strictly to the user's media item and are isolated per user.

## API Response Payload
The `notes` field is included in all media item representations returned by API endpoints:
- `GET /media` (list with pagination, filtering, searching)
- `GET /media/:id`
- `POST /media`
- `PATCH /media/:id`

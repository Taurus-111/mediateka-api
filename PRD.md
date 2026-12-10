# Product Requirements Document (PRD): Mediateka API

## Overview
Mediateka API is a personal backend service designed for users to maintain, organize, and track their personal media library consisting of books, movies, series, and games. Each user maintains an isolated collection.

## Target Audience
- Individuals looking for a lightweight, self-hosted or personal REST API to track their consumed or planned media (books, movies, series, games).
- Developers and learners interacting with the API via HTTP clients or `curl`.

## Core Features
1. **Authentication**: User registration, login, logout, and session identification (`/auth/*`).
2. **Media Management (CRUD)**: Create, read, update, delete, and list personal media items (`/media/*`).
3. **Filtering, Sorting, Searching and Tracking**: Filter items by type (`book`, `movie`, `series`, `game`) and status (`planned`, `in_progress`, `completed`), search by title (case-insensitive partial match), sort by rating (`rating_asc`, `rating_desc` with nulls last), track ratings, personal notes/reviews (up to 1000 characters, available in any status), and completion dates.

## Business Rules
- **Isolation**: This is a personal media library — each user can view and edit only their own media list.
- **Ratings**: Ratings can only be assigned to completed items (`status: completed`).

## Open Questions / Future Roadmap
- Recommendations engine based on user history and ratings.
- Viewing statistics and analytics dashboards.
- Sharing lists and interacting with friends' collections.

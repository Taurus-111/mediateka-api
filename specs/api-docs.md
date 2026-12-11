## Goal

Provide API documentation for the Mediateka application with an OpenAPI 3.0 specification and an unauthenticated Swagger UI page.

The Swagger UI page must be available at `GET /api-docs` without authorization.

The OpenAPI 3.0 specification must be stored at `docs/openapi.yaml` and document all existing endpoints:

- `/health`
- `/auth/*`
- `/media/*`

For every documented endpoint, include request parameters, request body schemas, response schemas, and error responses for `400`, `401`, `404`, and `500` where applicable.

From `/api-docs`, a user must be able to log in as a demo user through `POST /auth/login` using the demo credentials included in the Swagger UI login description, then perform an authorized request using the session cookie.

## Done when

- `GET /api-docs` is publicly accessible and renders Swagger UI.
- `docs/openapi.yaml` is a valid OpenAPI 3.0 document.
- The specification documents all existing `/health`, `/auth/*`, and `/media/*` endpoints with parameters, body schemas, responses, and applicable `400`, `401`, `404`, and `500` errors.
- Swagger UI exposes demo login credentials and supports a cookie-based authenticated request after `POST /auth/login`.
- `CLAUDE.md` contains a line in the `## Docs` section stating that `docs/openapi.yaml` must be updated whenever an endpoint changes.

## Edge cases

- Requests to protected endpoints without a session cookie are documented as `401` responses.
- Invalid request parameters or bodies are documented as `400` responses.
- Unknown media resources are documented as `404` responses.
- Unexpected server failures are documented as `500` responses.
- Demo login must use credentials described in Swagger UI rather than requiring undocumented setup.

## Out of scope

- Changes to application code or API behavior.
- Changes to authentication, authorization, media data, or database models.
- Custom Swagger UI features unrelated to viewing and testing the documented API.

## Open questions

None

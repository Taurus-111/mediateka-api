import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { MediaStatus, MediaType } from "../generated/prisma/enums.ts";
import { app } from "../src/app.ts";
import { prisma } from "../src/db/prisma.ts";

type MediaTypeValue = (typeof MediaType)[keyof typeof MediaType];
type MediaStatusValue = (typeof MediaStatus)[keyof typeof MediaStatus];
type MediaPageResponse = {
  items: Array<{ title: string; type: MediaTypeValue }>;
  page: number;
  perPage: number;
  totalItems: number;
  totalPages: number;
};
type ValidationErrorResponse = {
  errors: Record<string, string[]>;
};

async function register(email: string) {
  const agent = request.agent(app);
  const response = await agent.post("/auth/register").send({
    email,
    password: "password123",
  });
  expect(response.status).toBe(201);
  return agent;
}

async function createMedia(
  userId: number,
  title: string,
  type: MediaTypeValue,
  status: MediaStatusValue = MediaStatus.planned,
  rating: number | null = null,
  createdAt = new Date(),
) {
  return prisma.mediaItem.create({
    data: {
      title,
      type,
      status,
      rating,
      completedAt:
        status === MediaStatus.completed
          ? new Date("2026-01-01T00:00:00.000Z")
          : null,
      createdAt,
      userId,
    },
  });
}

beforeEach(async () => {
  await prisma.mediaItem.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("GET /media type filtering", () => {
  it("filters by every supported type and returns all types when omitted", async () => {
    const agent = await register("filter-types@example.com");
    const user = await prisma.user.findUniqueOrThrow({
      where: { email: "filter-types@example.com" },
    });

    await createMedia(user.id, "Book", MediaType.book);
    await createMedia(user.id, "Movie", MediaType.movie);
    await createMedia(user.id, "Series", MediaType.series);
    await createMedia(user.id, "Game", MediaType.game);

    for (const type of Object.values(MediaType)) {
      const response = await agent.get(`/media?type=${type}`);
      expect(response.status).toBe(200);
      const body = response.body as MediaPageResponse;
      expect(body.items).toHaveLength(1);
      expect(body.items[0].type).toBe(type);
      expect(body.totalItems).toBe(1);
    }

    const allTypes = await agent.get("/media");
    expect(allTypes.status).toBe(200);
    const allTypesBody = allTypes.body as MediaPageResponse;
    expect(allTypesBody.items).toHaveLength(4);
    expect(allTypesBody.totalItems).toBe(4);
  });

  it("combines type and status filters and sorts within the filtered type", async () => {
    const agent = await register("filter-sort@example.com");
    const user = await prisma.user.findUniqueOrThrow({
      where: { email: "filter-sort@example.com" },
    });

    await createMedia(
      user.id,
      "Book 1",
      MediaType.book,
      MediaStatus.completed,
      1,
      new Date("2026-01-01T00:00:00.000Z"),
    );
    await createMedia(
      user.id,
      "Book 5",
      MediaType.book,
      MediaStatus.completed,
      5,
      new Date("2026-01-02T00:00:00.000Z"),
    );
    await createMedia(user.id, "Unrated book", MediaType.book);
    await createMedia(
      user.id,
      "Movie 5",
      MediaType.movie,
      MediaStatus.completed,
      5,
    );
    await createMedia(user.id, "Planned movie", MediaType.movie);

    const completed = await agent.get("/media?type=movie&status=completed");
    expect(completed.status).toBe(200);
    const completedBody = completed.body as MediaPageResponse;
    expect(completedBody.items.map((item) => item.title)).toEqual(["Movie 5"]);
    expect(completedBody.totalItems).toBe(1);

    const descending = await agent.get(
      "/media?type=book&sort=rating&order=desc",
    );
    expect(descending.status).toBe(200);
    const descendingBody = descending.body as MediaPageResponse;
    expect(descendingBody.items.map((item) => item.title)).toEqual([
      "Book 5",
      "Book 1",
      "Unrated book",
    ]);

    const ascending = await agent.get("/media?type=book&sort=rating&order=asc");
    expect(ascending.status).toBe(200);
    const ascendingBody = ascending.body as MediaPageResponse;
    expect(ascendingBody.items.map((item) => item.title)).toEqual([
      "Book 1",
      "Book 5",
      "Unrated book",
    ]);
  });

  it("filters before pagination and reports only owner-scoped matching totals", async () => {
    const owner = await register("filter-page-owner@example.com");
    const ownerUser = await prisma.user.findUniqueOrThrow({
      where: { email: "filter-page-owner@example.com" },
    });
    await register("filter-page-other@example.com");
    const otherUser = await prisma.user.findUniqueOrThrow({
      where: { email: "filter-page-other@example.com" },
    });

    await createMedia(ownerUser.id, "Movie 1", MediaType.movie);
    await createMedia(ownerUser.id, "Movie 2", MediaType.movie);
    await createMedia(ownerUser.id, "Movie 3", MediaType.movie);
    await createMedia(ownerUser.id, "Book", MediaType.book);
    await createMedia(otherUser.id, "Other user's movie", MediaType.movie);

    const response = await owner.get("/media?type=movie&page=2&perPage=2");
    expect(response.status).toBe(200);
    const body = response.body as MediaPageResponse;
    expect(body.items.map((item) => item.title)).toEqual(["Movie 1"]);
    expect(body).toMatchObject({
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("returns an empty page for a type without matching media", async () => {
    const agent = await register("filter-empty@example.com");
    const user = await prisma.user.findUniqueOrThrow({
      where: { email: "filter-empty@example.com" },
    });
    await createMedia(user.id, "Book", MediaType.book);

    const response = await agent.get("/media?type=game");
    expect(response.status).toBe(200);
    expect(response.body as MediaPageResponse).toMatchObject({
      items: [],
      totalItems: 0,
      totalPages: 0,
    });
  });

  it("rejects invalid and empty types and unknown query parameters", async () => {
    const agent = await register("filter-validation@example.com");

    const invalidType = await agent.get("/media?type=music");
    expect(invalidType.status).toBe(400);
    const invalidTypeBody = invalidType.body as ValidationErrorResponse;
    expect(invalidTypeBody.errors).toHaveProperty("type");

    const emptyType = await agent.get("/media?type=");
    expect(emptyType.status).toBe(400);
    const emptyTypeBody = emptyType.body as ValidationErrorResponse;
    expect(emptyTypeBody.errors).toHaveProperty("type");

    const unknownParameter = await agent.get("/media?type=book&extra=value");
    expect(unknownParameter.status).toBe(400);
  });

  it("requires authentication before applying the type filter", async () => {
    const response = await request(app).get("/media?type=movie");
    expect(response.status).toBe(401);
  });
});

import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app.ts";
import { prisma } from "../src/db/prisma.ts";
import { MediaStatus, MediaType } from "../generated/prisma/enums.ts";

async function register(email: string) {
  const agent = request.agent(app);
  const response = await agent.post("/auth/register").send({
    email,
    password: "password123",
  });
  expect(response.status).toBe(201);
  return agent;
}

beforeEach(async () => {
  await prisma.mediaItem.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("GET /media rating sorting", () => {
  it("sorts ratings in descending and ascending order with nulls last", async () => {
    const agent = await register("sort-owner@example.com");
    const user = await prisma.user.findUniqueOrThrow({
      where: { email: "sort-owner@example.com" },
    });
    await prisma.mediaItem.createMany({
      data: [
        {
          title: "Rating 5",
          type: MediaType.movie,
          status: MediaStatus.completed,
          rating: 5,
          completedAt: new Date("2026-01-01T00:00:00.000Z"),
          userId: user.id,
        },
        {
          title: "Rating 2",
          type: MediaType.book,
          status: MediaStatus.completed,
          rating: 2,
          completedAt: new Date("2026-01-01T00:00:00.000Z"),
          userId: user.id,
        },
        {
          title: "No rating",
          type: MediaType.game,
          status: MediaStatus.planned,
          rating: null,
          userId: user.id,
        },
        {
          title: "Rating 1",
          type: MediaType.series,
          status: MediaStatus.completed,
          rating: 1,
          completedAt: new Date("2026-01-01T00:00:00.000Z"),
          userId: user.id,
        },
      ],
    });

    const desc = await agent.get("/media?sort=rating&order=desc");
    expect(desc.status).toBe(200);
    const descBody = desc.body as {
      items: Array<{ rating: number | null }>;
    };
    expect(descBody.items.map((item) => item.rating))
      .toEqual([5, 2, 1, null]);

    const asc = await agent.get("/media?sort=rating&order=asc");
    expect(asc.status).toBe(200);
    const ascBody = asc.body as {
      items: Array<{ rating: number | null }>;
    };
    expect(ascBody.items.map((item) => item.rating))
      .toEqual([1, 2, 5, null]);
  });

  it("uses createdAt and id tie-breakers and applies status filtering", async () => {
    const agent = await register("tie-owner@example.com");
    const user = await prisma.user.findUniqueOrThrow({
      where: { email: "tie-owner@example.com" },
    });
    const older = await prisma.mediaItem.create({
      data: {
        title: "Older",
        type: MediaType.movie,
        status: MediaStatus.completed,
        rating: 4,
        completedAt: new Date("2026-01-01T00:00:00.000Z"),
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        userId: user.id,
      },
    });
    const newer = await prisma.mediaItem.create({
      data: {
        title: "Newer",
        type: MediaType.movie,
        status: MediaStatus.completed,
        rating: 4,
        completedAt: new Date("2026-01-02T00:00:00.000Z"),
        createdAt: new Date("2026-01-02T00:00:00.000Z"),
        userId: user.id,
      },
    });
    await prisma.mediaItem.create({
      data: {
        title: "Planned",
        type: MediaType.movie,
        status: MediaStatus.planned,
        rating: null,
        userId: user.id,
      },
    });
    expect(older.id).toBeLessThan(newer.id);

    const response = await agent.get(
      "/media?sort=rating&order=desc&status=completed",
    );
    expect(response.status).toBe(200);
    const responseBody = response.body as {
      items: Array<{ title: string }>;
    };
    expect(responseBody.items.map((item) => item.title))
      .toEqual(["Newer", "Older"]);
  });

  it("preserves default order, paginates sorted results, and isolates owners", async () => {
    const owner = await register("owner@example.com");
    const ownerUser = await prisma.user.findUniqueOrThrow({
      where: { email: "owner@example.com" },
    });
    await register("other@example.com");
    const otherUser = await prisma.user.findUniqueOrThrow({
      where: { email: "other@example.com" },
    });
    await prisma.mediaItem.createMany({
      data: [
        {
          title: "Low",
          type: MediaType.movie,
          status: MediaStatus.completed,
          rating: 1,
          completedAt: new Date(),
          createdAt: new Date("2026-01-01T00:00:00.000Z"),
          userId: ownerUser.id,
        },
        {
          title: "High",
          type: MediaType.movie,
          status: MediaStatus.completed,
          rating: 5,
          completedAt: new Date(),
          createdAt: new Date("2026-01-02T00:00:00.000Z"),
          userId: ownerUser.id,
        },
        {
          title: "Medium",
          type: MediaType.movie,
          status: MediaStatus.completed,
          rating: 3,
          completedAt: new Date(),
          createdAt: new Date("2026-01-03T00:00:00.000Z"),
          userId: ownerUser.id,
        },
        {
          title: "Other user",
          type: MediaType.movie,
          status: MediaStatus.completed,
          rating: 5,
          completedAt: new Date(),
          userId: otherUser.id,
        },
      ],
    });

    const defaultList = await owner.get("/media");
    const defaultBody = defaultList.body as {
      items: Array<{ title: string }>;
    };
    expect(defaultBody.items.map((item) => item.title))
      .toEqual(["Medium", "High", "Low"]);

    const firstPage = await owner.get(
      "/media?sort=rating&order=desc&page=1&perPage=2",
    );
    expect(firstPage.status).toBe(200);
    const firstPageBody = firstPage.body as {
      items: Array<{ title: string }>;
      totalItems: number;
    };
    expect(firstPageBody.items.map((item) => item.title))
      .toEqual(["High", "Medium"]);
    expect(firstPageBody.totalItems).toBe(3);
  });

  it("rejects unsupported sort and order values and missing authentication", async () => {
    const sortResponse = await request(app).get("/media?sort=type");
    expect(sortResponse.status).toBe(401);

    const agent = await register("validation@example.com");
    const invalidSort = await agent.get("/media?sort=type");
    expect(invalidSort.status).toBe(400);
    const invalidOrder = await agent.get("/media?order=sideways");
    expect(invalidOrder.status).toBe(400);

    const unauthenticated = await request(app).get(
      "/media?sort=rating&order=desc",
    );
    expect(unauthenticated.status).toBe(401);
  });
});

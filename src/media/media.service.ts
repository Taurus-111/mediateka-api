import createError from "http-errors";
import { Prisma } from "../../generated/prisma/client.ts";
import { prisma } from "../db/prisma.ts";
import { applyCompletionRule } from "./completion-rule.ts";
import type {
  CreateMediaInput,
  MediaStatusValue,
  MediaTypeValue,
  UpdateMediaInput,
} from "./media.schema.ts";

const MEDIA_NOT_FOUND = "Media item not found";

const mediaSelect = {
  id: true,
  title: true,
  type: true,
  status: true,
  rating: true,
  notes: true,
  completedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.MediaItemSelect;

export type MediaItem = Prisma.MediaItemGetPayload<{
  select: typeof mediaSelect;
}>;

type ListParams = {
  type?: MediaTypeValue;
  status?: MediaStatusValue;
  search?: string;
  sort?: "rating" | "rating_asc" | "rating_desc";
  order: "asc" | "desc";
  page: number;
  perPage: number;
};

type MediaPage = {
  items: MediaItem[];
  page: number;
  perPage: number;
  totalItems: number;
  totalPages: number;
};

export async function list(
  userId: number,
  { type, status, search, sort, order, page, perPage }: ListParams,
): Promise<MediaPage> {
  const where = {
    userId,
    type,
    status,
    ...(search ? { title: { contains: search } } : {}),
  };
  const ratingOrder =
    sort === "rating_asc"
      ? "asc"
      : sort === "rating_desc"
        ? "desc"
        : sort === "rating"
          ? order
          : undefined;
  const orderBy: Prisma.MediaItemOrderByWithRelationInput[] =
    ratingOrder === undefined
      ? [{ createdAt: "desc" }, { id: "desc" }]
      : [
          { rating: { sort: ratingOrder, nulls: "last" } },
          { createdAt: "desc" },
          { id: "desc" },
        ];
  const [items, totalItems] = await Promise.all([
    prisma.mediaItem.findMany({
      where,
      select: mediaSelect,
      orderBy,
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.mediaItem.count({ where }),
  ]);
  return {
    items,
    page,
    perPage,
    totalItems,
    totalPages: Math.ceil(totalItems / perPage),
  };
}

export async function getById(userId: number, id: number): Promise<MediaItem> {
  const item = await prisma.mediaItem.findFirst({
    where: { id, userId },
    select: mediaSelect,
  });
  if (item === null) {
    throw createError(404, MEDIA_NOT_FOUND);
  }
  return item;
}

export async function create(
  userId: number,
  input: CreateMediaInput,
): Promise<MediaItem> {
  const now = new Date();
  const state = applyCompletionRule(null, input, now);
  return prisma.mediaItem.create({
    data: {
      title: input.title,
      type: input.type,
      notes: input.notes,
      ...state,
      userId,
      createdAt: now,
    },
    select: mediaSelect,
  });
}

export async function update(
  userId: number,
  id: number,
  input: UpdateMediaInput,
): Promise<MediaItem> {
  const current = await getById(userId, id);
  const state = applyCompletionRule(current, input, new Date());
  try {
    return await prisma.mediaItem.update({
      where: { id, userId },
      data: {
        title: input.title,
        type: input.type,
        notes: input.notes,
        ...state,
      },
      select: mediaSelect,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw createError(404, MEDIA_NOT_FOUND);
    }
    throw error;
  }
}

export async function remove(userId: number, id: number): Promise<void> {
  const { count } = await prisma.mediaItem.deleteMany({
    where: { id, userId },
  });
  if (count === 0) {
    throw createError(404, MEDIA_NOT_FOUND);
  }
}

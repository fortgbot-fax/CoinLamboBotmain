import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, tokensTable, tokenActionsTable } from "@workspace/db";
import {
  ListTokensQueryParams,
  ListTokensResponse,
  CreateTokenBody,
  GetTokenParams,
  GetTokenResponse,
  UpdateTokenParams,
  UpdateTokenBody,
  UpdateTokenResponse,
  GetTokenActionsParams,
  GetTokenActionsResponse,
  RecordTokenActionParams,
  RecordTokenActionBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/tokens", async (req, res): Promise<void> => {
  const params = ListTokensQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const tokens = await db
    .select()
    .from(tokensTable)
    .where(eq(tokensTable.creatorWallet, params.data.walletAddress));
  res.json(ListTokensResponse.parse(tokens));
});

router.post("/tokens", async (req, res): Promise<void> => {
  const parsed = CreateTokenBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [token] = await db
    .insert(tokensTable)
    .values({ ...parsed.data, isLive: true })
    .returning();
  res.status(201).json(GetTokenResponse.parse(token));
});

router.get("/tokens/:mintAddress", async (req, res): Promise<void> => {
  const params = GetTokenParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const raw = Array.isArray(params.data.mintAddress)
    ? params.data.mintAddress[0]
    : params.data.mintAddress;
  const [token] = await db
    .select()
    .from(tokensTable)
    .where(eq(tokensTable.mintAddress, raw));
  if (!token) {
    res.status(404).json({ error: "Token not found" });
    return;
  }
  res.json(GetTokenResponse.parse(token));
});

router.patch("/tokens/:mintAddress", async (req, res): Promise<void> => {
  const params = UpdateTokenParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateTokenBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const raw = Array.isArray(params.data.mintAddress)
    ? params.data.mintAddress[0]
    : params.data.mintAddress;
  const [token] = await db
    .update(tokensTable)
    .set(parsed.data)
    .where(eq(tokensTable.mintAddress, raw))
    .returning();
  if (!token) {
    res.status(404).json({ error: "Token not found" });
    return;
  }
  res.json(UpdateTokenResponse.parse(token));
});

router.get("/tokens/:mintAddress/actions", async (req, res): Promise<void> => {
  const params = GetTokenActionsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const raw = Array.isArray(params.data.mintAddress)
    ? params.data.mintAddress[0]
    : params.data.mintAddress;
  const actions = await db
    .select()
    .from(tokenActionsTable)
    .where(eq(tokenActionsTable.mintAddress, raw));
  res.json(GetTokenActionsResponse.parse(actions));
});

router.post("/tokens/:mintAddress/actions", async (req, res): Promise<void> => {
  const params = RecordTokenActionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = RecordTokenActionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const raw = Array.isArray(params.data.mintAddress)
    ? params.data.mintAddress[0]
    : params.data.mintAddress;
  const [action] = await db
    .insert(tokenActionsTable)
    .values({ mintAddress: raw, ...parsed.data })
    .returning();
  res.status(201).json(action);
});

export default router;

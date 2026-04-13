import { Router, type IRouter } from "express";
import healthRouter from "./health";
import tokensRouter from "./tokens";
import marketRouter from "./market";

const router: IRouter = Router();

router.use(healthRouter);
router.use(tokensRouter);
router.use(marketRouter);

export default router;

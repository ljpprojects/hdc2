import { Hono } from "hono";
import { logger } from "hono/logger";
import { trimTrailingSlash } from "hono/trailing-slash";
import { env } from "cloudflare:workers";

const app = new Hono<{ Bindings: Cloudflare.Env }>();

app.use(trimTrailingSlash());

console.log(env.ENVIRONMENT);
app.use(logger());

export default app;

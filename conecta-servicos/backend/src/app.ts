import express from "express";
import cors from "cors";
import { errorHandler } from "./middleware/error";
import { authRoutes } from "./modules/auth/auth.routes";
import { providerRoutes } from "./modules/providers/providers.routes";
import { requestRoutes } from "./modules/requests/requests.routes";
import { reviewRoutes } from "./modules/reviews/reviews.routes";
import { catalogRoutes } from "./modules/catalog/catalog.routes";

export const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/auth", authRoutes);
app.use("/providers", providerRoutes);
app.use("/requests", requestRoutes);
app.use("/reviews", reviewRoutes);
app.use("/", catalogRoutes);

app.use(errorHandler);

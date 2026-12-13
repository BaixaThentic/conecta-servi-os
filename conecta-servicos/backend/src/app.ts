import express from "express";
import cors from "cors";
import { config } from "./config";
import { errorHandler } from "./middleware/error";
import { authRoutes } from "./modules/auth/auth.routes";
import { providerRoutes } from "./modules/providers/providers.routes";
import { requestRoutes } from "./modules/requests/requests.routes";
import { reviewRoutes } from "./modules/reviews/reviews.routes";
import { catalogRoutes } from "./modules/catalog/catalog.routes";
import { userRoutes } from "./modules/users/users.routes"; 
import { uploadRoutes } from "./modules/uploads/uploads.routes";
import { chatRoutes } from "./modules/chat/chat.routes";   // junto dos outros imports


export const app = express();
app.use(cors());
app.use(express.json({ limit: "8mb" }));   
app.use("/uploads", express.static(config.uploadsDir));

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/auth", authRoutes);
app.use("/providers", providerRoutes);
app.use("/requests", requestRoutes);
app.use("/chat", chatRoutes);                         
app.use("/reviews", reviewRoutes);
app.use("/", catalogRoutes);
app.use("/users", userRoutes);   

app.use("/uploads", express.static(config.uploadsDir));   
app.use("/uploads", uploadRoutes);                         

app.use(errorHandler);
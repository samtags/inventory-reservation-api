import express from "express";
import healthRoutes from "./routes/health.routes.js";
import itemsRoutes from "./routes/items.routes.js";
import reservationsRoutes from "./routes/reservations.routes.js";

const app = express();

app.use(healthRoutes);
app.use(itemsRoutes);
app.use(reservationsRoutes);

export default app;

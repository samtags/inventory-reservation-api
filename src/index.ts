import express from "express";
import healthRoutes from "./routes/health.routes.js";
import itemsRoutes from "./routes/items.routes.js";
import reservationsRoutes from "./routes/reservations.routes.js";
import maintenanceRoutes from "./routes/maintenance.routes.js";
import errorHandler from "./middlewares/errorHandler.js";
import docsRoutes from "./routes/docs.routes.js";
import notFoundHandler from "./middlewares/404.js";

const app = express();

app.use(express.json());

app.use(docsRoutes);
app.use(healthRoutes);
app.use(itemsRoutes);
app.use(reservationsRoutes);
app.use(maintenanceRoutes);
app.use(errorHandler);
app.use(notFoundHandler);

export default app;

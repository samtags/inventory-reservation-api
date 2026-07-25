import express from "express";
import swaggerUi from "swagger-ui-express";
import healthRoutes from "./routes/health.routes.js";
import itemsRoutes from "./routes/items.routes.js";
import reservationsRoutes from "./routes/reservations.routes.js";
import maintenanceRoutes from "./routes/maintenance.routes.js";
import errorHandler from "./middlewares/errorHandler.js";
import openapi from "./docs/openapi.js";

const app = express();

app.use(express.json());

app.get("/openapi.json", (_req, res) => res.json(openapi));
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapi));

app.use(healthRoutes);
app.use(itemsRoutes);
app.use(reservationsRoutes);
app.use(maintenanceRoutes);
app.use(errorHandler);

export default app;

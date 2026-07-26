import app from "./index.js";
import getFreePort from "./utils/port/getFreePort.js";
import handleDatabaseMigration from "./utils/db/migrate.js";

const port = await getFreePort();

app.listen(port, async () => {
  console.log(`Server running at http://localhost:${port}`);
  console.log(`Swagger UI: http://localhost:${port}/docs`);

  const isConnected = await handleDatabaseMigration().catch(() => false);

  if (isConnected) {
    console.log("Database connected successfully.");
  } else {
    if (!process.env.DATABASE_URL) {
      console.log(
        "DATABASE_URL is not set. Refer to the Environment Variables section in the README.md for more information.",
      );
    } else {
      console.error(
        "Database connection failed. Refer to the Database Setup section in the README.md for more information.",
      );
    }
  }
});

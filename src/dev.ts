import app from "./index.js";
import getFreePort from "./utils/port/getFreePort.js";

const port = await getFreePort();

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});

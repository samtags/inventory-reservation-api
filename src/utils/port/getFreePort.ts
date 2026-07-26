import net from "net";

export default function getFreePort(startPort = 3000): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.listen(startPort, () => {
      server.close(() => resolve(startPort));
    });
    server.on("error", (err: NodeJS.ErrnoException) => {
      if (err.code === "EADDRINUSE") {
        resolve(getFreePort(startPort + 1)); // try next port
      } else {
        reject(err);
      }
    });
  });
}

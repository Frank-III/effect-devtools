import { defineConfig, Plugin } from "vite";
import solidPlugin from "vite-plugin-solid";
import { runDevToolsServer } from "@effect-devtools/server";

// Create a Vite plugin to run the DevTools server
function effectDevToolsPlugin(): Plugin {
  let serverStarted = false;

  return {
    name: "effect-devtools-server",
    configureServer(server) {
      if (!serverStarted) {
        serverStarted = true;
        // Check if server is already running
        fetch("http://localhost:42069/health")
          .then(() => {
            console.log("Effect DevTools server already running on port 42069");
          })
          .catch(() => {
            console.log("Starting Effect DevTools server on port 42069...");
            runDevToolsServer();
          });
      }
    },
  };
}

export default defineConfig({
  plugins: [solidPlugin(), effectDevToolsPlugin()],
  server: {
    port: 3000,
    open: true,
  },
  build: {
    target: "esnext",
  },
  optimizeDeps: {
    include: ["solid-js", "solid-js/web", "solid-js/store"],
  },
});

import { defineConfig } from "vite";

export default defineConfig({
  server: {
    host: "0.0.0.0",
    open: "/"
  },
  plugins: [
    {
      name: "ygo-rare-hunters-duel-preview",
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          const requestUrl = req.url || "/";

          // No StackBlitz, abrir a raiz já leva diretamente ao duelo de teste.
          if (requestUrl === "/" || requestUrl.startsWith("/?")) {
            req.url = `/navegacao/duelo.html${requestUrl.slice(1)}`;
          }

          next();
        });
      }
    }
  ]
});

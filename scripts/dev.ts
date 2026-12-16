import { createServer } from 'vite';
import vagas from '../api/vagas.ts';

const server = await createServer({
  root: 'apps/web',
  appType: 'mpa',
  server: {
    host: '127.0.0.1',
    port: Number(process.env.PORT || 3000),
    strictPort: true,
    fs: { allow: ['.', '../../packages/core', '../../node_modules'] }
  },
  plugins: [
    {
      name: 'api-local',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url?.split('?')[0] === '/api/vagas') return vagas(req, res);
          next();
        });
      }
    }
  ]
});

await server.listen();
server.printUrls();

import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { criarContainer } from './container.js';
import { rotaNaoEncontrada, tratarErros } from './middlewares/erros.js';
import { criarRotas } from './routes/index.js';

export function criarApp() {
  const app = express();

  app.set('trust proxy', 1); // necessário atrás do proxy do Render/Railway
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()) }));
  app.use(express.json({ limit: '100kb' }));

  app.use('/api', criarRotas(criarContainer()));
  app.use(rotaNaoEncontrada);
  app.use(tratarErros);

  return app;
}

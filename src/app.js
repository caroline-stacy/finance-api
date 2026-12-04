import express from 'express';
import routes from './routes/index.js';
import { fileURLToPath } from 'node:url';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

// Интерфейс (статические файлы из папки public)
app.use(express.static(fileURLToPath(new URL('../public', import.meta.url))));

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;

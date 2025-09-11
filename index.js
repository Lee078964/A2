import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import bodyParser from 'body-parser';
import { cfg } from './config.js';

import authRoutes from './routes/auth.js';
import videoRoutes from './routes/videos.js';

const app = express();
app.use(cors());
app.use(morgan('dev'));
app.use(bodyParser.json({ limit: '2mb' }));

app.get('/status', (req, res) => {
  res.json({ status: 'The Server is running perfectly!' });
});

app.use('/auth', authRoutes);
app.use('/videos', videoRoutes);

// Not found
app.use((req, res) => res.status(404).json({ error: 'Not found' }));

// Error handler
app.use((err, req, res, _next) => {
  console.error(err);
  const status = err.statusCode || 500;
  res.status(status).json({ error: err.message || 'Server error' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`ElieVid-Converter (A2) on ${port}`);
  console.log(`Base: ${cfg.appBaseUrl}`);
});

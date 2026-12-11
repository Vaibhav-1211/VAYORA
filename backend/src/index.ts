import mongoose from 'mongoose';
import { getEnvConfig } from './config/env';
import { createApp } from './app';

const env = getEnvConfig();
const app = createApp(env);

mongoose
  .connect(env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(env.PORT, () => {
      console.log(`🚀 Backend running on port ${env.PORT} (${env.NODE_ENV})`);
      console.log(`   Health: /api/health`);
    });
  })
  .catch((err: Error) => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });

export default app;

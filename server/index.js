import app from './app.js';

if (!process.env.APP_URL || (process.env.JWT_SECRET?.length ?? 0) < 32) {
  console.error('Set APP_URL and a JWT_SECRET of at least 32 characters');
  process.exit(1);
}
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`FIN. U listening on ${port}`));

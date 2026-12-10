// vite.config.js
// VITE_BASE lets the same app be built for a subpath, e.g. /visualizer/ on the portfolio.
export default {
  base: process.env.VITE_BASE || '/',
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
};

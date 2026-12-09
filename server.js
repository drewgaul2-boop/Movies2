const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const PORT = process.env.PORT || 3000;
const DEFAULT_TARGET = 'https://cinejoy.pk';

// Add only domains you intentionally allow through your proxy
const ALLOWED_HOSTS = new Set(['nitro.car', 'www.nitro.car']);

function getTargetFromReq(req) {
  if (!req.query.url) return DEFAULT_TARGET;
  try {
    const parsed = new URL(req.query.url);
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    if (!ALLOWED_HOSTS.has(parsed.hostname)) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

app.use(
  '/fetch',
  createProxyMiddleware({
    router: (req) => getTargetFromReq(req),
    changeOrigin: true,
    cookieDomainRewrite: '',
    pathRewrite: (path, req) => {
      if (!req.query.url) return path;
      const parsed = new URL(req.query.url);
      return `${parsed.pathname}${parsed.search}` || '/';
    },
    on: {
      proxyReq: (proxyReq, req) => {
        if (!getTargetFromReq(req)) {
          proxyReq.destroy(new Error('Blocked or invalid target URL'));
        }
      },
      proxyRes: (proxyRes) => {
        delete proxyRes.headers['x-frame-options'];
        delete proxyRes.headers['content-security-policy'];
      },
      error: (err, req, res) => {
        if (!res.headersSent) {
          res.status(400).send('Invalid or disallowed target URL.');
        }
      },
    },
  })
);

app.use(
  '/',
  createProxyMiddleware({
    target: DEFAULT_TARGET,
    changeOrigin: true,
    cookieDomainRewrite: '',
    proxyTimeout: 120000,
    timeout: 120000,
    on: {
      proxyRes: (proxyRes) => {
        delete proxyRes.headers['x-frame-options'];
        delete proxyRes.headers['content-security-policy'];
      },
    },
  })
);

const server = app.listen(PORT, () => {
  console.log(`Proxy running on port ${PORT}`);
});
server.requestTimeout = 120000;
server.headersTimeout = 125000;

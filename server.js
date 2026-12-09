const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const PORT = process.env.PORT || 3000;
const TARGET_URL = 'https://cinejoy.pk';

const proxy = createProxyMiddleware({
  target: TARGET_URL,
  changeOrigin: true,
  cookieDomainRewrite: '',
  proxyTimeout: 120000, // 2 minutes for slow/long media responses
  timeout: 120000,
  on: {
    proxyRes: (proxyRes) => {
      delete proxyRes.headers['x-frame-options'];
      delete proxyRes.headers['content-security-policy'];
    },
  },
});

app.use('/', proxy);

const server = app.listen(PORT, () => {
  console.log(`Proxy running on port ${PORT}`);
});

server.requestTimeout = 120000;
server.headersTimeout = 125000;

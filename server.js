const path = require('path');
const fs = require('fs');
const express = require('express');
const compression = require('compression');

const app = express();
const port = process.env.PORT || 8080;

const candidates = [
  process.env.DIST_DIR,
  path.join(__dirname, 'dist', 'Nutrient', 'browser'),
  path.join(__dirname, 'dist', 'nutrient', 'browser'),
  path.join(__dirname, 'dist', 'Nutrient'),
  path.join(__dirname, 'dist', 'nutrient')
]
  .filter(Boolean)
  .map((dir) => path.resolve(dir));

const distDir = candidates.find((dir) => fs.existsSync(dir)) || candidates[0];

if (!fs.existsSync(distDir)) {
  // eslint-disable-next-line no-console
  console.warn(`[server] dist directory not found: ${distDir}`);
}

const shouldCompress = (req, res) => {
  if (req.path.endsWith('.wasm')) {
    return true;
  }

  return compression.filter(req, res);
};

app.use(
  compression({
    filter: shouldCompress
  })
);

app.use(
  express.static(distDir, {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.wasm')) {
        res.setHeader('Content-Type', 'application/wasm');
      }
    }
  })
);

app.get('/favicon.ico', (req, res) => {
  const iconPath = path.join(distDir, 'favicon.ico');
  if (fs.existsSync(iconPath)) {
    res.sendFile(iconPath);
    return;
  }
  res.status(204).end();
});

app.get(/.*/, (req, res) => {
  res.sendFile(path.join(distDir, 'index.html'), (err) => {
    if (err) {
      res.status(500).send('Missing index.html in dist directory.');
    }
  });
});

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`[server] listening on http://localhost:${port}`);
});

import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadConfig } from './config';
import { createS3Client, headAndStream } from './s3Stream';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());

const cfg = loadConfig();
const DATA_DIR = path.join(__dirname, '..', 'data');
const PDF_PATH = cfg.localPdfPath;

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/docs/:id/metadata', (req, res) => {
  const { id } = req.params;
  if (cfg.storage === 'S3') {
    res.setHeader('Cache-Control', 'public, max-age=60');
    return res.json({ id, name: cfg.s3?.key || 's3-object', size: -1, updatedAt: Date.now() });
  }
  if (!fs.existsSync(PDF_PATH)) {
    return res.status(404).json({ error: 'PDF missing. Place at backend/data/document.pdf' });
  }
  const stats = fs.statSync(PDF_PATH);
  res.setHeader('Cache-Control', 'public, max-age=60');
  return res.json({ id: 'local', name: 'Local Sample PDF', size: stats.size, updatedAt: stats.mtimeMs });
});

app.get('/api/docs/:id', (req, res) => {
  const { id } = req.params;
  const range = req.headers.range;
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'public, max-age=60');

  if (cfg.storage === 'S3' && cfg.s3) {
    const s3 = createS3Client(cfg.s3.region);
    headAndStream(s3, cfg.s3.bucket, cfg.s3.key, range)
      .then(({ body, contentLength, contentRange, statusCode, etag, lastModified }) => {
        if (etag) res.setHeader('ETag', etag);
        if (lastModified) res.setHeader('Last-Modified', lastModified);
        if (contentRange) res.setHeader('Content-Range', contentRange);
        res.writeHead(statusCode, {
          'Content-Type': 'application/pdf',
          'Content-Length': contentLength
        });
        body.pipe(res);
      })
      .catch(() => res.status(500).json({ error: 'S3 fetch failed' }));
    return;
  }

  if (!fs.existsSync(PDF_PATH)) {
    return res.status(404).json({ error: 'PDF missing. Place at backend/data/document.pdf' });
  }
  const stat = fs.statSync(PDF_PATH);
  const fileSize = stat.size;
  res.setHeader('ETag', `W/"${stat.mtimeMs}-${fileSize}"`);
  res.setHeader('Last-Modified', stat.mtime.toUTCString());

  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range || '');
    if (!match) {
      return res.status(416).end();
    }
    const start = match[1] ? parseInt(match[1], 10) : 0;
    const end = match[2] ? parseInt(match[2], 10) : fileSize - 1;
    if (start >= fileSize || end >= fileSize || start > end) {
      return res.status(416).end();
    }
    const chunkSize = end - start + 1;
    const file = fs.createReadStream(PDF_PATH, { start, end });
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': 'application/pdf'
    });
    file.pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': 'application/pdf'
    });
    fs.createReadStream(PDF_PATH).pipe(res);
  }
});

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.listen(cfg.port, () => {
  console.log(`Backend listening on http://localhost:${cfg.port}`);
  console.log(`Place sample PDF at ${PDF_PATH}`);
});



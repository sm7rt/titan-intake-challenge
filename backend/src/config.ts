import path from 'path';
import { fileURLToPath } from 'url';

export type StorageMode = 'LOCAL' | 'S3';

export interface AppConfig {
  port: number;
  storage: StorageMode;
  localPdfPath: string;
  s3?: {
    bucket: string;
    key: string;
    region?: string;
  };
}

export function loadConfig(): AppConfig {
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const port = process.env.PORT ? Number(process.env.PORT) : 4000;
  const storage = (process.env.STORAGE || 'LOCAL').toUpperCase() as StorageMode;
  const localPdfPath = process.env.LOCAL_PDF_PATH || path.join(__dirname, '..', 'data', 'document.pdf');
  const s3Bucket = process.env.S3_BUCKET || '';
  const s3Key = process.env.S3_KEY || '';
  const region = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION;
  return {
    port,
    storage,
    localPdfPath,
    s3: storage === 'S3' ? { bucket: s3Bucket, key: s3Key, region } : undefined
  };
}



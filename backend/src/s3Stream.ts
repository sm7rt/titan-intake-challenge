import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { Readable } from 'stream';

export function createS3Client(region?: string): S3Client {
  return new S3Client({ region });
}

export async function headAndStream(
  s3: S3Client,
  bucket: string,
  key: string,
  range?: string
): Promise<{ body: Readable; contentLength: number; contentRange?: string; statusCode: number; etag?: string; lastModified?: string }>
{
  const cmd = new GetObjectCommand({ Bucket: bucket, Key: key, Range: range });
  const res = await s3.send(cmd);
  const body = res.Body as Readable;
  const len = Number(res.ContentLength || 0);
  const rangeHdr = res.ContentRange;
  const statusCode = range ? 206 : 200;
  return { body, contentLength: len, contentRange: rangeHdr, statusCode, etag: res.ETag || undefined, lastModified: res.LastModified?.toUTCString() };
}



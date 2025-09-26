# Architecture

- Frontend (Vite + React): PDF.js renders one page on a . Worker is loaded via . Controls update current page; timings logged to console.
- Backend (Express TS):
  -  returns size/mtime.
  -  serves bytes. When , uses AWS SDK v3  with .
  - Sets , caching headers, validates ranges.
- Infra (Terraform): creates S3 bucket and IAM read-only user+access keys.

Run locally with  (default) or export  and set S3 envs.

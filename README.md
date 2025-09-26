# PDF Streaming/Viewer (Local + AWS S3 + Docker)

## Run locally (no AWS)
1) Generate sample PDF
```bash
cd backend
npm install
npm run seed
npm run dev
```
2) Start frontend
```bash
cd ../frontend
npm install
npm run dev
```
Open http://localhost:5173.

## Run with Docker
```bash
# Optional: export STORAGE=S3 and AWS env vars to use S3
# export STORAGE=S3
# export S3_BUCKET=your-bucket
# export S3_KEY=path/to/file.pdf
# export AWS_REGION=us-east-1
# export AWS_ACCESS_KEY_ID=...; export AWS_SECRET_ACCESS_KEY=...

cd /Users/mac/Downloads/local
docker compose up --build
```
- Frontend: http://localhost:5173
- Backend: http://localhost:4000

## Backend config
- `STORAGE=LOCAL|S3`
- `LOCAL_PDF_PATH` path for local file (default `backend/data/document.pdf`)
- For S3 set `S3_BUCKET`, `S3_KEY`, `AWS_REGION` (+ credentials).

## Endpoints
- `GET /api/docs/:id/metadata` – returns simple metadata.
- `GET /api/docs/:id` – streams PDF with Range support.
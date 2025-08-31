
# Detailing MVP – quick start

## Prereqs
- Node 20+, pnpm
- Docker Desktop
- ffmpeg in PATH

## Start
```sh
docker compose -f docker/docker-compose.yml up -d
pnpm install
pnpm --filter packages/db ts-node packages/db/seed.ts
pnpm run dev:web
pnpm run dev:worker
```

## URLs
- MinIO Console: http://localhost:9001 (minio/minio123)
- Public view: http://localhost:3000/t/{token}
- Dev uploader: http://localhost:3000/dev/{orderId}/{stageId}

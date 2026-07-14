import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

const imagePath = process.argv[2];

if (!imagePath) {
  console.error('用法：node upload.mjs "图片路径"');
  process.exit(1);
}

if (!fs.existsSync(imagePath)) {
  console.error(`找不到图片：${imagePath}`);
  process.exit(1);
}

const {
  R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY,
  R2_BUCKET,
  R2_PUBLIC_BASE_URL,
} = process.env;

if (
  !R2_ACCOUNT_ID ||
  !R2_ACCESS_KEY_ID ||
  !R2_SECRET_ACCESS_KEY ||
  !R2_BUCKET ||
  !R2_PUBLIC_BASE_URL
) {
  console.error("请检查 .env，R2 配置不完整");
  process.exit(1);
}

const client = new S3Client({
  region: "auto",
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

const originalName = path.basename(imagePath, path.extname(imagePath));
const safeName = originalName
  .replace(/[^\w\u4e00-\u9fa5-]+/g, "-")
  .replace(/-+/g, "-")
  .replace(/^-|-$/g, "");

const objectKey = `images/${Date.now()}-${safeName || "image"}.webp`;

const webp = await sharp(imagePath)
  .rotate()
  .webp({
    quality: 82,
  })
  .toBuffer();

await client.send(
  new PutObjectCommand({
    Bucket: R2_BUCKET,
    Key: objectKey,
    Body: webp,
    ContentType: "image/webp",
    CacheControl: "public, max-age=31536000, immutable",
  }),
);

console.log(`${R2_PUBLIC_BASE_URL}/${objectKey}`);
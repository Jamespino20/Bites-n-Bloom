"use strict";
require("dotenv").config();
const fs = require("fs");
const { put, del } = require("@vercel/blob");

const jobs = [
  [process.env.GLB_DIR + "/work-sibol-ktx.glb", "cafe-sibol-ktx.glb"],
  [process.env.GLB_DIR + "/work-interior-ktx.glb", "cafe-interior-ktx.glb"],
];
(async () => {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) throw new Error("BLOB_READ_WRITE_TOKEN missing in .env");
  for (const [src, name] of jobs) {
    console.log("uploading", name, (fs.statSync(src).size / 1048576).toFixed(1) + "MB…");
    const blob = await put(name, fs.readFileSync(src), {
      access: "public",
      contentType: "model/gltf-binary",
      token,
    });
    console.log("  ->", blob.url);
  }
  await del([
    "https://rr9ezkhgdgj0zz1t.public.blob.vercel-storage.com/work-sibol-ktx.glb",
    "https://rr9ezkhgdgj0zz1t.public.blob.vercel-storage.com/work-interior-ktx.glb",
  ], { token });
  console.log("temp blobs deleted");
})().catch((e) => { console.error("failed:", e.message); process.exit(1); });

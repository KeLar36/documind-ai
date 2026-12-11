import fs from "fs/promises";

export async function cleanupUploadedFiles(files?: Express.Multer.File[]) {
  if (!files || files.length === 0) return;

  await Promise.allSettled(files.map((file) => fs.unlink(file.path)));
}

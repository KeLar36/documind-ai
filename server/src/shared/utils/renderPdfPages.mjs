import fs from "fs/promises";
import path from "path";
import { pdf } from "pdf-to-img";

const [, , pdfPath, outDir, maxPagesStr] = process.argv;
const maxPages = Number(maxPagesStr) || 15;

async function main() {
  const pdfBuffer = await fs.readFile(pdfPath);
  const document = await pdf(pdfBuffer, { scale: 1.2 });

  let pageIndex = 0;
  const files = [];

  for await (const imageBuffer of document) {
    pageIndex += 1;
    if (pageIndex > maxPages) break;

    const outPath = path.join(outDir, `page-${pageIndex}.png`);
    await fs.writeFile(outPath, imageBuffer);
    files.push({ pageNumber: pageIndex, path: outPath });
  }

  process.stdout.write(JSON.stringify(files));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

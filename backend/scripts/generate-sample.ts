import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

const OUT_DIR = path.join(process.cwd(), 'data');
const OUT_PATH = path.join(OUT_DIR, 'document.pdf');

async function main(): Promise<void> {
  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });
  const doc = new PDFDocument({ size: 'LETTER', margin: 50 });
  const stream = fs.createWriteStream(OUT_PATH);
  doc.pipe(stream);
  const pages = 120;
  for (let i = 1; i <= pages; i++) {
    if (i > 1) doc.addPage();
    doc.fontSize(24).text(`Sample PDF – Page ${i}`, { align: 'center' });
    doc.moveDown();
    doc.fontSize(12);
    for (let p = 0; p < 40; p++) {
      doc.text(`This is some filler text for page ${i}. Line ${p + 1}. `.repeat(3));
    }
  }
  doc.end();
  await new Promise((res) => stream.on('finish', res));
  console.log(`Generated sample PDF at ${OUT_PATH}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});



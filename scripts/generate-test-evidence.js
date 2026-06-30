import fs from 'fs';
import path from 'path';
import { Document, Packer, Paragraph, HeadingLevel, ImageRun } from 'docx';

const screenshotDir = path.resolve(process.cwd(), 'screenshots');
const evidenceDir = path.resolve(process.cwd(), 'evidence');
const outputFile = path.join(evidenceDir, 'Playwright-Test-Evidence.docx');

const sanitizeCaption = (fileName) => fileName.replace(/[-_]+/g, ' ').replace(/\.(png|jpg|jpeg)$/i, '');

async function main() {
  await fs.promises.mkdir(evidenceDir, { recursive: true });

  let files = [];
  try {
    files = await fs.promises.readdir(screenshotDir);
  } catch (error) {
    console.error('No screenshots directory found. Run UI tests first to generate screenshots.');
  }

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({ text: 'Playwright Test Evidence', heading: HeadingLevel.TITLE }),
          new Paragraph({ text: `Generated: ${new Date().toLocaleString()}`, spacing: { after: 300 } }),
        ],
      },
    ],
  });

  if (!files || files.length === 0) {
    doc.addSection({ children: [new Paragraph('No screenshots were found.') ]});
  } else {
    const children = [
      new Paragraph({ text: 'Screenshot Evidence', heading: HeadingLevel.HEADING_1 }),
    ];

    files.sort();
    for (const file of files) {
      if (!file.match(/\.(png|jpg|jpeg)$/i)) continue;
      const filePath = path.join(screenshotDir, file);
      const imageData = await fs.promises.readFile(filePath);
      const caption = sanitizeCaption(file);
      children.push(new Paragraph({ text: caption, heading: HeadingLevel.HEADING_2 }));
      children.push(new Paragraph({
        children: [
          new ImageRun({
            data: imageData,
            transformation: { width: 600, height: 400 },
          }),
        ],
      }));
      children.push(new Paragraph({ text: '', spacing: { after: 200 } }));
    }

    doc.addSection({ children });
  }

  const buffer = await Packer.toBuffer(doc);
  await fs.promises.writeFile(outputFile, buffer);
  console.log(`Generated Word evidence: ${outputFile}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

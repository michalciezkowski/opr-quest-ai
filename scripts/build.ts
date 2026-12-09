import { readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = resolve(__dirname, '..');
const srcDir = join(projectRoot, 'src');

const tsFilesInOrder = [
  'types.ts',
  'data.ts',
  'glossary.ts',
  'parser.ts',
  'story.ts',
  'engine.ts',
  'storage.ts',
  'ui-helpers.ts',
  'ui-setup.ts',
  'ui-play.ts',
  'app.ts',
];

function stripModuleSyntax(jsCode: string): string {
  return jsCode
    .replace(/^\s*import\s[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^\s*export\s+(?=(?:const|let|var|async\s+function|function|class)\b)/gm, '');
}

function buildBundle(): string {
  const parts = tsFilesInOrder.map((fileName) => {
    const fullPath = join(srcDir, fileName);
    const tsSource = readFileSync(fullPath, 'utf8');
    const jsSource = stripTypeScriptTypes(tsSource, { mode: 'strip' });
    const cleaned = stripModuleSyntax(jsSource).trim();
    return `// --- ${fileName} ---\n${cleaned}`;
  });

  return `(function () {\n'use strict';\n\n${parts.join('\n\n')}\n})();`;
}

const template = readFileSync(join(srcDir, 'template.html'), 'utf8');
const styles = readFileSync(join(srcDir, 'styles.css'), 'utf8');
const script = buildBundle();

const outputHtml = template
  .replace('/* __STYLES__ */', () => styles)
  .replace('/* __SCRIPT__ */', () => script);

const outputPath = join(projectRoot, 'index.html');
writeFileSync(outputPath, outputHtml, 'utf8');

console.log(`Built standalone app: ${outputPath} (${outputHtml.length} bytes)`);

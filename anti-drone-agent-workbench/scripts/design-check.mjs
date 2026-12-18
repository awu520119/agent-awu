import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateDesign } from '../design/schema.mjs';
import { documentPath, readConfig } from './publication.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const designFile = new URL('../design/system.json', import.meta.url);
const design = validateDesign(JSON.parse(readFileSync(designFile, 'utf8')));
const manifest = readConfig(root, { requireViewer: false });
const routes = new Set(manifest.pages.map((page) => page.hash));
if (!routes.size || routes.size !== manifest.pages.length)
  throw new Error('至少登记一个页面，且 Hash 路由不能重复');
for (const page of manifest.pages) {
  if (!statSync(documentPath(root, page.doc), { throwIfNoEntry: false })?.isFile())
    throw new Error(`页面 ${page.id} 缺少说明文件 docs/${page.doc}`);
}
console.log(`设计配置与页面清单通过：${design.name}`);

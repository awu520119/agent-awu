import manifest from '../prototype-pages.json';
import { pageComponents } from './pages/registry';

const components = pageComponents as Record<
  string,
  (typeof pageComponents)[keyof typeof pageComponents]
>;
export const pages = manifest.pages.map((page) => {
  const component = components[page.id];
  if (!component) throw new Error(`页面 ${page.id} 缺少组件注册`);
  return { ...page, path: page.hash.slice(1), component };
});
export const defaultPath = pages[0].path;

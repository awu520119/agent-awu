const ranges = {
  layout: {
    sidebarWidth: [220, 280],
    readingWidth: [640, 840],
    panelWidth: [320, 480],
    headerHeight: [54, 72],
    gutter: [16, 40],
  },
  controls: { height: [36, 48], radius: [6, 12], cardRadius: [8, 16], composerRadius: [16, 24] },
  typography: { baseSize: [14, 16] },
};

export function validateDesign(design) {
  if (!design?.name?.trim() || !design.typography?.fontFamily?.trim())
    throw new Error('缺少工作台名称或字体设置');
  for (const name of [
    'canvas',
    'sidebar',
    'surface',
    'text',
    'muted',
    'border',
    'accent',
    'onAccent',
  ]) {
    if (!/^#[\da-f]{6}$/i.test(design.colors?.[name] ?? ''))
      throw new Error(`colors.${name} 必须是六位 HEX 颜色`);
  }
  for (const [section, fields] of Object.entries(ranges)) {
    for (const [name, [min, max]] of Object.entries(fields)) {
      const value = design[section]?.[name];
      if (!Number.isInteger(value) || value < min || value > max)
        throw new Error(`${section}.${name} 必须是 ${min}–${max} 的整数`);
    }
  }
  return design;
}

import design from '../../design/system.json';

export { design };
export const designVariables = {
  ...Object.fromEntries(
    Object.entries(design.colors).map(([key, value]) => [`--aw-${key}`, value]),
  ),
  ...Object.fromEntries(
    Object.entries({
      ...design.layout,
      ...design.controls,
      baseSize: design.typography.baseSize,
    }).map(([key, value]) => [`--aw-${key}`, `${value}px`]),
  ),
  '--aw-font': design.typography.fontFamily,
};

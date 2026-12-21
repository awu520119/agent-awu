import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { defaults, DesignProvider } from './system';

const accentStorageKey = 'a01-alert-agent-accent';
export const defaultAccent = defaults.colors.primary.toUpperCase();
export const accentChoices = [
  { name: '默认', value: defaultAccent },
  { name: '蓝色', value: '#1D5AC8' },
  { name: '青色', value: '#087B82' },
  { name: '绿色', value: '#13764F' },
  { name: '橙色', value: '#AD5424' },
  { name: '玫红', value: '#AC356B' },
];

export function normalizeAccent(input: string) {
  const hex = input.trim().replace(/^#/, '');
  return /^[0-9a-f]{6}$/i.test(hex) ? `#${hex.toUpperCase()}` : undefined;
}

function storedAccent() {
  try {
    const saved = normalizeAccent(localStorage.getItem(accentStorageKey) ?? '');
    return !saved || saved === '#4747C6' ? defaultAccent : saved;
  } catch {
    return defaultAccent;
  }
}

function colorChannels(color: string) {
  return [1, 3, 5].map((start) => Number.parseInt(color.slice(start, start + 2), 16));
}

function mix(color: string, target: number, amount: number) {
  return `#${colorChannels(color)
    .map((channel) =>
      Math.round(channel * (1 - amount) + target * amount)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

function contrastWithWhite(color: string) {
  const [red, green, blue] = colorChannels(color).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * red + 0.7152 * green + 0.0722 * blue + 0.05);
}

function themeForAccent(accent: string) {
  if (accent === defaultAccent) return defaults;
  let primary = accent;
  while (contrastWithWhite(primary) < 5.5) primary = mix(primary, 0, 0.035);
  return {
    ...defaults,
    colors: {
      ...defaults.colors,
      primary,
      primaryLight: mix(primary, 255, 0.91),
      primaryBorder: mix(primary, 255, 0.71),
    },
  };
}

const AccentContext = createContext({
  accent: defaultAccent,
  setAccent: (_color: string) => {},
});

export const useAccent = () => useContext(AccentContext);

export function WorkspaceTheme({ children }: { children: ReactNode }) {
  const [accent, updateAccent] = useState(storedAccent);
  const design = useMemo(() => themeForAccent(accent), [accent]);

  useEffect(() => {
    try {
      localStorage.setItem(accentStorageKey, accent);
    } catch {
      // A browser may limit storage for an offline file.
    }
  }, [accent]);

  function setAccent(input: string) {
    const color = normalizeAccent(input);
    if (color) updateAccent(color);
  }

  return (
    <AccentContext.Provider value={{ accent, setAccent }}>
      <DesignProvider design={design}>{children}</DesignProvider>
    </AccentContext.Provider>
  );
}

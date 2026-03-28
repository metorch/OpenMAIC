import { existsSync, readdirSync } from 'node:fs';
import { delimiter, join } from 'node:path';

function resolveJavaFromHome(javaHome: string | undefined): string | undefined {
  if (!javaHome) {
    return undefined;
  }

  const candidates = process.platform === 'win32'
    ? [join(javaHome, 'bin', 'java.exe'), join(javaHome, 'bin', 'java')]
    : [join(javaHome, 'bin', 'java')];

  return candidates.find((candidate) => existsSync(candidate));
}

function resolveJavaFromCommonWindowsHomes(): string | undefined {
  if (process.platform !== 'win32') {
    return undefined;
  }

  const baseDirs = [
    'C:\\Program Files\\Eclipse Adoptium',
    'C:\\Program Files\\Java',
    'C:\\Program Files\\Microsoft',
  ];

  for (const baseDir of baseDirs) {
    if (!existsSync(baseDir)) {
      continue;
    }

    const childDirs = readdirSync(baseDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => join(baseDir, entry.name))
      .sort()
      .reverse();

    for (const childDir of childDirs) {
      const candidate = resolveJavaFromHome(childDir);
      if (candidate) {
        return candidate;
      }
    }
  }

  return undefined;
}

export function resolveJavaExecutable(): string {
  return (
    resolveJavaFromHome(process.env.JAVA_HOME) ??
    resolveJavaFromCommonWindowsHomes() ??
    'java'
  );
}

export function ensureJavaRuntimeOnPath(): string {
  const javaBinary = resolveJavaExecutable();
  if (javaBinary === 'java') {
    return javaBinary;
  }

  const javaBinDir = join(javaBinary, '..');
  const currentPath = process.env.PATH ?? '';
  const pathEntries = currentPath.split(delimiter).filter(Boolean);
  if (!pathEntries.includes(javaBinDir)) {
    process.env.PATH = `${javaBinDir}${delimiter}${currentPath}`;
  }

  if (!process.env.JAVA_HOME) {
    process.env.JAVA_HOME = join(javaBinDir, '..');
  }

  return javaBinary;
}

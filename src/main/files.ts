import { dialog, shell, type BrowserWindow } from 'electron';
import {
  existsSync,
  readFileSync,
  readdirSync,
  statSync,
} from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import type { Attachment } from '../shared/types';

/**
 * Attachment plumbing for the composer. Everything here is local: the picker
 * returns absolute paths, the reader turns a file into an ACP block, and the
 * folder walker produces a bounded tree so a giant repository cannot blow up
 * the prompt. Nothing touches the network.
 */

const IMAGE_MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp',
};

const TEXT_EXT = new Set([
  '.txt', '.md', '.mdx', '.json', '.jsonc', '.js', '.jsx', '.ts', '.tsx',
  '.css', '.scss', '.sass', '.less', '.html', '.htm', '.vue', '.svelte',
  '.py', '.rb', '.php', '.go', '.rs', '.java', '.kt', '.kts', '.swift',
  '.c', '.h', '.cc', '.cpp', '.hpp', '.cs', '.fs', '.sql', '.sh', '.bash',
  '.zsh', '.ps1', '.bat', '.cmd', '.yml', '.yaml', '.toml', '.ini', '.cfg',
  '.env', '.gitignore', '.dockerfile', '.xml', '.svg', '.graphql', '.proto',
  '.lock', '.log', '.csv', '.tsv',
]);

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_TEXT_BYTES = 512 * 1024;
const MAX_FOLDER_ENTRIES = 240;
const IGNORED_DIRS = new Set([
  'node_modules', '.git', '.hg', '.svn', 'dist', 'build', 'release', 'out',
  '.next', '.nuxt', '.cache', 'coverage', '__pycache__', '.venv', 'venv',
  'target', 'vendor',
]);

export async function pickFiles(
  win: BrowserWindow | null,
  mode: 'images' | 'files',
  defaultPath?: string
): Promise<string[]> {
  if (!win) return [];
  const start =
    typeof defaultPath === 'string' && defaultPath.trim() && existsSync(defaultPath.trim())
      ? defaultPath.trim()
      : undefined;
  const result = await dialog.showOpenDialog(win, {
    properties: ['openFile', 'multiSelections'],
    title: mode === 'images' ? 'Attach photos' : 'Attach files',
    buttonLabel: 'Attach',
    defaultPath: start,
    filters:
      mode === 'images'
        ? [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }]
        : [{ name: 'All files', extensions: ['*'] }],
  });
  if (result.canceled) return [];
  return result.filePaths;
}

function attachmentBase(kind: Attachment['kind'], path: string): Attachment {
  const name = basename(path);
  const ext = extname(path).toLowerCase();
  const mimeType =
    kind === 'folder'
      ? 'inode/directory'
      : IMAGE_MIME[ext] ?? (TEXT_EXT.has(ext) ? 'text/plain' : 'application/octet-stream');
  return {
    id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    kind,
    name,
    path,
    mimeType,
    size: 0,
    mode: 'link',
  };
}

export function readAttachment(target: string): Attachment {
  const path = resolve(target);
  const stat = statSync(path);
  if (stat.isDirectory()) return folderSummary(path);
  const att = attachmentBase('file', path);
  att.size = stat.size;

  if (att.mimeType.startsWith('image/') && stat.size <= MAX_IMAGE_BYTES) {
    att.kind = 'image';
    att.mode = 'image';
    att.preview = `data:${att.mimeType};base64,${readFileSync(path).toString('base64')}`;
    return att;
  }

  if (stat.size <= MAX_TEXT_BYTES) {
    try {
      const buf = readFileSync(path);
      // Reject binary-looking files even when the extension claims text.
      if (!buf.includes(0)) {
        att.kind = 'file';
        att.mode = 'embedded';
        att.text = buf.toString('utf8');
        return att;
      }
    } catch {
      /* fall through to a link */
    }
  }

  att.kind = 'file';
  att.mode = 'link';
  return att;
}

export function folderSummary(target: string): Attachment {
  const path = resolve(target);
  const att = attachmentBase('folder', path);
  att.kind = 'folder';
  att.mode = 'link';

  let files = 0;
  let bytes = 0;
  let truncated = false;
  const lines: string[] = [];

  const walk = (dir: string, prefix: string, depth: number) => {
    if (lines.length >= MAX_FOLDER_ENTRIES) {
      truncated = true;
      return;
    }
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
        a.isDirectory() === b.isDirectory() ? a.name.localeCompare(b.name) : a.isDirectory() ? -1 : 1
      );
    } catch {
      return;
    }
    for (const entry of entries) {
      if (lines.length >= MAX_FOLDER_ENTRIES) {
        truncated = true;
        return;
      }
      if (entry.name.startsWith('.') && entry.name !== '.env') continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (depth > 0 || !IGNORED_DIRS.has(entry.name)) {
          lines.push(`${prefix}${entry.name}/`);
          walk(full, `${prefix}  `, depth + 1);
        }
      } else if (entry.isFile()) {
        files += 1;
        try {
          bytes += statSync(full).size;
        } catch {
          /* vanished */
        }
        lines.push(`${prefix}${entry.name}`);
      }
    }
  };

  walk(path, '', 0);
  att.files = files;
  att.size = bytes;
  att.truncated = truncated;
  att.tree = [`${basename(path)}/`, ...lines].join('\n');
  return att;
}

export async function openPath(target: string): Promise<{ ok: boolean; error?: string }> {
  if (typeof target !== 'string' || !target.trim()) return { ok: false, error: 'No path.' };
  const err = await shell.openPath(target);
  return err ? { ok: false, error: err } : { ok: true };
}

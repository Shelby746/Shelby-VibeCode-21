export const APP_NAME = 'SHELBY VIBECODER 02';
export const APP_VERSION = '2.0.0';
export const BUILD_STRING = 'SHELBY VIBE02 OFF';
export const SOURCE_LINE = 'OpenCode engine';
export const DEV_NAME = 'Shelby746';
export const DEV_ROLE = 'author / developer';
export const DEV_URL = 'https://github.com/Shelby746';

export const UPDATE_LINKS = [
  { id: 'github', label: 'GitHub', detail: 'Shelby746', url: DEV_URL },
  {
    id: 'channel',
    label: 'Telegram channel',
    detail: 'flashzingtoolx',
    url: 'https://t.me/flashzingtoolx',
  },
  {
    id: 'chat',
    label: 'Chats group',
    detail: 'flashzingtools',
    url: 'https://t.me/flashzingtools',
  },
  {
    id: 'support',
    label: 'Support group',
    detail: 'Infinix Note 40 5G',
    url: 'https://t.me/Infinix_Note_40_5G_Official',
  },
] as const;

export function openDeveloper(): void {
  void window.shelby.sys.openExternal(DEV_URL);
}

export function openLink(url: string): void {
  void window.shelby.sys.openExternal(url);
}

import { hasIcon, icon as deckIcon } from './deck-icons';

const ALIAS: Record<string, string> = {
  command: 'commandPalette',
  clear: 'eraser',
  note: 'notes',
  home: 'layout',
  translate: 'language',
  learn: 'slides',
  review: 'refresh',
  talk: 'agentChat',
  words: 'textBox',
  conversation: 'comments',
  camera: 'image',
  models: 'model3d',
  listen: 'speaker',
  speak: 'mic',
  swap: 'compare',
  streak: 'success',
  goal: 'check',
  quest: 'users',
  open: 'folderOpen',
  file: 'fileText',
  keyboard: 'commandPalette',
  pfLanguage: 'language',
  pfSpeech: 'mic',
  pfModels: 'model3d',
  pfNetwork: 'cloudOff',
  pfAgents: 'agent',
  pfLearning: 'slides',
  close16: 'close',
};

export function iconName(name: string): string {
  return hasIcon(name) ? name : ALIAS[name] ?? 'info';
}

export function icon(name: string, size = 16): string {
  return deckIcon(iconName(name), size);
}

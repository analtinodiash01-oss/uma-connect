import type { CSSProperties } from 'react';

const photos = new Map<string, string>();

export function registerAvatars(users: { id: string; avatarUrl?: string }[]) {
  for (const user of users) {
    if (user.avatarUrl) photos.set(user.id, user.avatarUrl);
  }
}

// Mostra a foto, se existir; caso contrário, a cor com as iniciais
export function avatarStyle(color: string | undefined, userId?: string): CSSProperties {
  const url = userId ? photos.get(userId) : undefined;
  if (!url) return { backgroundColor: color };
  return {
    backgroundColor: color,
    backgroundImage: `url("${url}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    color: 'transparent',
  };
}

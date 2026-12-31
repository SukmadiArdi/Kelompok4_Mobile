import type { User } from '../types';

export type UserRole = NonNullable<User['role']>;

export type Permission =
  | 'access_admin_panel'
  | 'moderate_hidden_gems'
  | 'inspect_storage_cloud'
  | 'broadcast_notifications'
  | 'contribute_hidden_gem'
  | 'book_experience';

export interface RoleMetadata {
  role: UserRole;
  label: string;
  shortLabel: string;
  description: string;
  icon: 'shield-checkmark' | 'compass' | 'color-palette' | 'map';
  tone: 'primary' | 'secondary' | 'accent' | 'ocean';
}

const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  admin: [
    'access_admin_panel',
    'moderate_hidden_gems',
    'inspect_storage_cloud',
    'broadcast_notifications',
    'contribute_hidden_gem',
    'book_experience',
  ],
  guide: ['contribute_hidden_gem', 'book_experience'],
  artisan: ['contribute_hidden_gem', 'book_experience'],
  traveler: ['contribute_hidden_gem', 'book_experience'],
};

const ROLE_METADATA: Record<UserRole, RoleMetadata> = {
  admin: {
    role: 'admin',
    label: 'Admin & Kurator',
    shortLabel: 'ADMIN',
    description: 'Akses penuh kurasi Hidden Gems, moderasi konten, diagnostik storage, dan broadcast notifikasi.',
    icon: 'shield-checkmark',
    tone: 'primary',
  },
  guide: {
    role: 'guide',
    label: 'Pemandu Lokal',
    shortLabel: 'GUIDE',
    description: 'Akses penjelajah dan pengelola pengalaman budaya lokal.',
    icon: 'map',
    tone: 'ocean',
  },
  artisan: {
    role: 'artisan',
    label: 'Pengrajin UMKM',
    shortLabel: 'ARTISAN',
    description: 'Akses penjelajah dan mitra pengrajin kriya Nusantara.',
    icon: 'color-palette',
    tone: 'accent',
  },
  traveler: {
    role: 'traveler',
    label: 'Traveler',
    shortLabel: 'TRAVELER',
    description: 'Akses jelajah destinasi, booking wisata, belanja kriya UMKM, dan berbagi Hidden Gems.',
    icon: 'compass',
    tone: 'secondary',
  },
};

export function getUserRole(user?: User | null): UserRole {
  return user?.role ?? 'traveler';
}

export function isAdminUser(user?: User | null): boolean {
  return getUserRole(user) === 'admin';
}

export function hasPermission(user: User | null | undefined, permission: Permission): boolean {
  if (!user) return false;
  const role = getUserRole(user);
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function getRoleMetadata(userOrRole?: User | UserRole | null): RoleMetadata {
  if (!userOrRole) return ROLE_METADATA.traveler;
  const role = typeof userOrRole === 'string' ? userOrRole : getUserRole(userOrRole);
  return ROLE_METADATA[role] ?? ROLE_METADATA.traveler;
}

export function getRolePermissions(user?: User | null): readonly Permission[] {
  if (!user) return [];
  return ROLE_PERMISSIONS[getUserRole(user)];
}

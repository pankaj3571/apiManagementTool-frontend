import type { AuthUser, ClientUserPermissions } from '../types/auth'

export function getDefaultPath(user: AuthUser | null): string {
  if (!user) return '/login'
  if (user.role === 'admin') return '/dashboard'
  if (user.clientId) return `/clients/${user.clientId}`
  return '/login'
}

export function isAdmin(user: AuthUser | null): boolean {
  return user?.role === 'admin'
}

export function isClientAdmin(user: AuthUser | null): boolean {
  return user?.role === 'client'
}

export function isClientUser(user: AuthUser | null): boolean {
  return user?.role === 'user'
}

export function canManageClientUsers(user: AuthUser | null): boolean {
  return isAdmin(user) || isClientAdmin(user)
}

export function canOnboardClients(user: AuthUser | null): boolean {
  return isAdmin(user)
}

export function canEditOrganization(user: AuthUser | null, clientId: string): boolean {
  if (!user) return false
  if (user.role === 'admin') return true
  return user.role === 'client' && user.clientId === clientId
}

export function canDeleteOrganization(user: AuthUser | null): boolean {
  return isAdmin(user)
}

export function canViewAllClients(user: AuthUser | null): boolean {
  return isAdmin(user)
}

export function canCreateProjects(user: AuthUser | null): boolean {
  if (!user) return false
  if (user.role === 'admin' || user.role === 'client') return true
  return Boolean(user.permissions?.canCreateProjects)
}

export function canCreateApis(user: AuthUser | null): boolean {
  if (!user) return false
  if (user.role === 'admin' || user.role === 'client') return true
  return Boolean(user.permissions?.canCreateApis)
}

export function canManageApis(user: AuthUser | null): boolean {
  return isAdmin(user) || isClientAdmin(user)
}

export function canAccessClient(user: AuthUser | null, clientId: string): boolean {
  if (!user) return false
  if (user.role === 'admin') return true
  return user.clientId === clientId
}

export function hasAnyClientPortalAccess(user: AuthUser | null): boolean {
  return user?.role === 'client' || user?.role === 'user'
}

export function fullPermissions(): ClientUserPermissions {
  return { canCreateApis: true, canCreateProjects: true }
}

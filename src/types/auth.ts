export type AuthRole = 'admin' | 'client' | 'user'

export type ClientUserPermissions = {
  canCreateApis: boolean
  canCreateProjects: boolean
}

export type AuthUser = {
  id: string
  email: string
  name?: string
  role: AuthRole
  clientId?: string
  permissions?: ClientUserPermissions
  status?: string
}

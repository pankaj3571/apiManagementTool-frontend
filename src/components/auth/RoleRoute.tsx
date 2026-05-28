import type { ReactNode } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { getAuthUser } from '../../services/auth'
import type { AuthRole } from '../../types/auth'
import { canAccessClient, getDefaultPath } from '../../utils/permissions'

type RoleRouteProps = {
  roles: AuthRole[]
  children: ReactNode
  requireClientMatch?: boolean
}

export function RoleRoute({ roles, children, requireClientMatch = false }: RoleRouteProps) {
  const user = getAuthUser()
  const { clientId } = useParams()

  if (!user || !roles.includes(user.role)) {
    return <Navigate to={getDefaultPath(user)} replace />
  }

  if (requireClientMatch && clientId && !canAccessClient(user, clientId)) {
    return <Navigate to={getDefaultPath(user)} replace />
  }

  return children
}

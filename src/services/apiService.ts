import axios from 'axios'
import { applyAuthSession, authApi, type LoginResponse } from './auth'

export type ApiMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
export type ApiStatus = 'active' | 'inactive' | 'deprecated'

export type ApiBodyType = 'json' | 'multipart' | 'form-data' | 'none'
export type ApiFieldType = 'string' | 'number' | 'boolean' | 'email' | 'text' | 'date'

export type ApiField = {
  name: string
  type: ApiFieldType
  required?: boolean
  description?: string
  defaultValue?: string
}

export type ApiFileField = {
  name: string
  required?: boolean
  accept?: string
  maxSizeMb?: number
  description?: string
}

export type ApiParam = {
  name: string
  value?: string
}

export type CreateProjectApiPayload = {
  name: string
  endpoint: string
  method: ApiMethod
  description?: string
  version?: string
  status?: ApiStatus
  baseUrl?: string
  bodyType?: ApiBodyType
  pathParams?: ApiParam[]
  queryParams?: ApiParam[]
  headers?: ApiParam[]
  bearerToken?: string
  fields?: ApiField[]
  fileFields?: ApiFileField[]
}

export type CreateAdminPayload = {
  name: string
  email: string
  mobile: string
  password: string
}

export type LoginPayload = {
  email: string
  password: string
}

export type ApiTestResponse = {
  success: boolean
  statusCode?: number
  statusText?: string
  responseBody?: string
  responseHeaders?: Record<string, string>
  requestHeaders?: Record<string, string>
  durationMs: number
  testedAt: string
  requestUrl: string
  errorMessage?: string
}

export type ApiRecord = CreateProjectApiPayload & {
  id: string
  version: string
  status: ApiStatus
  projectId?: string
  clientId?: string
  bodyType: ApiBodyType
  pathParams: ApiParam[]
  queryParams: ApiParam[]
  headers: ApiParam[]
  bearerToken?: string
  fields: ApiField[]
  fileFields: ApiFileField[]
  lastTestResponse?: ApiTestResponse
  createdAt: string
  updatedAt: string
}

export type AdminRecord = {
  id: string
  email: string
  name?: string
  mobile?: string
  createdAt: string
  updatedAt: string
}

export type ClientStatus = 'active' | 'inactive'

export type CreateClientPayload = {
  companyName: string
  contactName?: string
  email: string
  phone?: string
  status?: ClientStatus
  notes?: string
}

export type ClientRecord = CreateClientPayload & {
  id: string
  status: ClientStatus
  createdAt: string
  updatedAt: string
}

export type ClientUserPermissions = {
  canCreateApis: boolean
  canCreateProjects: boolean
}

export type CreateClientUserPayload = {
  name: string
  email: string
  password: string
  permissions?: Partial<ClientUserPermissions>
}

export type UpdateClientPayload = Partial<CreateClientPayload>

export type UpdateClientUserPayload = {
  name?: string
  email?: string
  password?: string
  status?: ClientStatus
  permissions?: Partial<ClientUserPermissions>
}

export type ClientUserRecord = {
  id: string
  name: string
  email: string
  clientId: string
  permissions: ClientUserPermissions
  status: ClientStatus
  createdAt: string
  updatedAt: string
}

export type CreateProjectPayload = {
  name: string
  description?: string
}

export type ProjectRecord = CreateProjectPayload & {
  id: string
  clientId: string
  createdBy: string
  status: 'active' | 'archived'
  createdAt: string
  updatedAt: string
}



const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

export { isAuthenticated, logout } from './auth'

async function authGet<T>(path: string): Promise<T> {
  const response = await authApi.get<T>(path)
  return response.data
}

async function authPost<T>(path: string, payload: unknown): Promise<T> {
  const response = await authApi.post<T>(path, payload)
  return response.data
}

async function authPut<T>(path: string, payload: unknown): Promise<T> {
  const response = await authApi.put<T>(path, payload)
  return response.data
}

async function authDelete(path: string): Promise<void> {
  await authApi.delete(path)
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (error.response?.data as { message?: string })?.message ?? error.message
  }
  if (error instanceof Error) {
    return error.message
  }
  return 'Something went wrong'
}

export async function createAdmin(payload: CreateAdminPayload): Promise<AdminRecord> {
  try {
    const response = await axios.post(`${API_BASE}/admin/create`, payload)
    return response.data
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function listClients(): Promise<ClientRecord[]> {
  try {
    return await authGet<ClientRecord[]>('/client')
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function getClient(id: string): Promise<ClientRecord> {
  try {
    return await authGet<ClientRecord>(`/client/${id}`)
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function createClient(payload: CreateClientPayload): Promise<ClientRecord> {
  try {
    return await authPost<ClientRecord>('/client/create', payload)
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function updateClient(id: string, payload: UpdateClientPayload): Promise<ClientRecord> {
  try {
    return await authPut<ClientRecord>(`/client/${id}`, payload)
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function deleteClient(id: string): Promise<void> {
  try {
    await authDelete(`/client/${id}`)
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function listClientUsers(clientId: string): Promise<ClientUserRecord[]> {
  try {
    return await authGet<ClientUserRecord[]>(`/client/${clientId}/users`)
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function createClientUser(
  clientId: string,
  payload: CreateClientUserPayload
): Promise<ClientUserRecord> {
  try {
    return await authPost<ClientUserRecord>(`/client/${clientId}/users`, payload)
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function updateClientUser(
  clientId: string,
  userId: string,
  payload: UpdateClientUserPayload
): Promise<ClientUserRecord> {
  try {
    return await authPut<ClientUserRecord>(`/client/${clientId}/users/${userId}`, payload)
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function deleteClientUser(clientId: string, userId: string): Promise<void> {
  try {
    await authDelete(`/client/${clientId}/users/${userId}`)
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function listClientProjects(clientId: string): Promise<ProjectRecord[]> {
  try {
    return await authGet<ProjectRecord[]>(`/client/${clientId}/projects`)
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function createProject(
  clientId: string,
  payload: CreateProjectPayload
): Promise<ProjectRecord> {
  try {
    return await authPost<ProjectRecord>(`/client/${clientId}/projects`, payload)
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function getProject(clientId: string, projectId: string): Promise<ProjectRecord> {
  try {
    return await authGet<ProjectRecord>(`/client/${clientId}/projects/${projectId}`)
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function listProjectApis(clientId: string, projectId: string): Promise<ApiRecord[]> {
  try {
    return await authGet<ApiRecord[]>(`/client/${clientId}/projects/${projectId}/apis`)
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function createProjectApi(
  clientId: string,
  projectId: string,
  payload: CreateProjectApiPayload
): Promise<ApiRecord> {
  try {
    return await authPost<ApiRecord>(`/client/${clientId}/projects/${projectId}/apis`, payload)
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function updateProjectApi(
  clientId: string,
  projectId: string,
  apiId: string,
  payload: CreateProjectApiPayload
): Promise<ApiRecord> {
  try {
    return await authPut<ApiRecord>(
      `/client/${clientId}/projects/${projectId}/apis/${apiId}`,
      payload
    )
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function deleteProjectApi(
  clientId: string,
  projectId: string,
  apiId: string
): Promise<void> {
  try {
    await authDelete(`/client/${clientId}/projects/${projectId}/apis/${apiId}`)
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

export async function login(payload: LoginPayload): Promise<LoginResponse> {
  try {
    const response = await axios.post<LoginResponse>(`${API_BASE}/login`, payload)
    if (response.status !== 200) {
      throw new Error('Login failed')
    }

    const session = response.data.data
    if (!session?.accessToken || !session?.refreshToken || !session?.user) {
      throw new Error('Invalid login response: session missing')
    }

    applyAuthSession(session)
    return response.data
  } catch (error) {
    throw new Error(getErrorMessage(error))
  }
}

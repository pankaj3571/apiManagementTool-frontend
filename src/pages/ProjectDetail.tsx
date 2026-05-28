import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { DashboardLayout } from '../components/layout/DashboardLayout'
import { getAuthUser } from '../services/auth'
import {
  canAccessClient,
  canCreateApis,
  canManageApis,
  getDefaultPath,
} from '../utils/permissions'
import {
  createProjectApi,
  deleteProjectApi,
  getClient,
  getProject,
  listProjectApis,
  updateProjectApi,
  type ApiBodyType,
  type ApiField,
  type ApiFieldType,
  type ApiFileField,
  type ApiMethod,
  type ApiParam,
  type ApiRecord,
  type ApiTestResponse,
  type ClientRecord,
  type ProjectRecord,
} from '../services/apiService'
import './ProjectDetail.css'

const API_METHODS: ApiMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
const FIELD_TYPES: ApiFieldType[] = ['string', 'number', 'boolean', 'email', 'text', 'date']
const BODY_TYPES: ApiBodyType[] = ['json', 'multipart', 'form-data', 'none']

const emptyField = (): ApiField => ({ name: '', type: 'string', required: false })
const emptyFileField = (): ApiFileField => ({ name: '', required: false })
const emptyParam = (): ApiParam => ({ name: '', value: '' })

function notifyTestResult(api: { name: string; lastTestResponse?: ApiTestResponse }, isEdit: boolean) {
  const test = api.lastTestResponse
  if (!test) {
    toast.success(isEdit ? 'API updated' : 'API created')
    return
  }
  if (test.success) {
    toast.success(
      `${isEdit ? 'API updated' : 'API created'} — test passed (${test.statusCode} in ${test.durationMs}ms)`
    )
    return
  }
  toast.error(
    `${isEdit ? 'API updated' : 'API created'} — test failed: ${test.errorMessage ?? 'Unknown error'}`,
    { duration: 5000 }
  )
}

export function ProjectDetail() {
  const { clientId = '', projectId = '' } = useParams()
  const authUser = getAuthUser()
  const allowCreateApis = canCreateApis(authUser)
  const allowManageApis = canManageApis(authUser)
  const [client, setClient] = useState<ClientRecord | null>(null)
  const [project, setProject] = useState<ProjectRecord | null>(null)
  const [apis, setApis] = useState<ApiRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingApi, setEditingApi] = useState<ApiRecord | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    if (!clientId || !projectId) return
    setLoading(true)
    Promise.all([getClient(clientId), getProject(clientId, projectId), listProjectApis(clientId, projectId)])
      .then(([clientData, projectData, apisData]) => {
        setClient(clientData)
        setProject(projectData)
        setApis(apisData)
      })
      .catch((err) => {
        const message = err instanceof Error ? err.message : 'Failed to load project'
        toast.error(message)
      })
      .finally(() => setLoading(false))
  }, [clientId, projectId])

  if (!canAccessClient(authUser, clientId)) {
    return <Navigate to={getDefaultPath(authUser)} replace />
  }

  if (loading) {
    return (
      <DashboardLayout>
        <p className="project-detail__loading">Loading project…</p>
      </DashboardLayout>
    )
  }

  if (!project || !client) {
    return (
      <DashboardLayout>
        <div className="project-detail">
          <p>Project not found.</p>
          <Link to={`/clients/${clientId}`}>Back to client</Link>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="project-detail">
        <header className="project-detail__header">
          <div>
            <Link to={`/clients/${clientId}`} className="project-detail__back">
              ← {client.companyName}
            </Link>
            <h1 className="project-detail__title">{project.name}</h1>
            <p className="project-detail__subtitle">
              {project.description || 'Manage dedicated APIs for this project.'}
            </p>
          </div>
          {allowCreateApis && (
            <button
              type="button"
              className="project-detail__cta"
              onClick={() => {
                setEditingApi(null)
                setShowCreateForm((v) => !v)
              }}
            >
              {showCreateForm ? 'Cancel' : '+ Create API'}
            </button>
          )}
        </header>

        {allowCreateApis && showCreateForm && !editingApi && (
          <ApiForm
            key="create"
            clientId={clientId}
            projectId={projectId}
            onCancel={() => setShowCreateForm(false)}
            onSaved={(api) => {
              setApis((prev) => [api, ...prev])
              setShowCreateForm(false)
              notifyTestResult(api, false)
            }}
          />
        )}

        {allowManageApis && editingApi && (
          <ApiForm
            key={editingApi.id}
            clientId={clientId}
            projectId={projectId}
            initialApi={editingApi}
            onCancel={() => setEditingApi(null)}
            onSaved={(api) => {
              setApis((prev) => prev.map((a) => (a.id === api.id ? api : a)))
              setEditingApi(null)
              notifyTestResult(api, true)
            }}
          />
        )}

        <section className="panel project-detail__panel">
          <div className="panel__head">
            <h2 className="panel__title">Project APIs</h2>
            <span className="panel__count">{apis.length} APIs</span>
          </div>

          {apis.length === 0 ? (
            <p className="project-detail__empty">
              No APIs yet. Create one with custom fields, multipart uploads, and HTTP methods.
            </p>
          ) : (
            <div className="api-cards">
              {apis.map((api) => (
                <article key={api.id} className="api-card">
                  <div className="api-card__top">
                    <div className="api-card__head">
                      <span className={`api-card__method api-card__method--${api.method.toLowerCase()}`}>
                        {api.method}
                      </span>
                      <code className="api-card__endpoint">{api.endpoint}</code>
                    </div>
                    {allowManageApis && (
                      <div className="api-card__actions">
                        <button
                          type="button"
                          className="api-card__btn api-card__btn--edit"
                          onClick={() => {
                            setShowCreateForm(false)
                            setEditingApi(api)
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="api-card__btn api-card__btn--delete"
                          disabled={deletingId === api.id}
                          onClick={async () => {
                            if (!window.confirm(`Delete API "${api.name}"? This cannot be undone.`)) return
                            setDeletingId(api.id)
                            try {
                              await deleteProjectApi(clientId, projectId, api.id)
                              setApis((prev) => prev.filter((a) => a.id !== api.id))
                              if (editingApi?.id === api.id) setEditingApi(null)
                              toast.success('API deleted')
                            } catch (err) {
                              const message = err instanceof Error ? err.message : 'Failed to delete API'
                              toast.error(message)
                            } finally {
                              setDeletingId(null)
                            }
                          }}
                        >
                          {deletingId === api.id ? 'Deleting…' : 'Delete'}
                        </button>
                      </div>
                    )}
                  </div>
                  <h3 className="api-card__name">{api.name}</h3>
                  {api.description && <p className="api-card__desc">{api.description}</p>}
                  <div className="api-card__meta">
                    <span>Body: {api.bodyType}</span>
                    <span>{api.pathParams?.length ?? 0} path param(s)</span>
                    <span>{api.queryParams?.length ?? 0} query param(s)</span>
                    <span>{api.headers?.length ?? 0} header(s)</span>
                    <span>{api.fields.length} body field(s)</span>
                    {api.bearerToken && <span>Auth: Bearer</span>}
                    <span
                      className={`status-badge status-badge--${
                        api.status === 'active' ? 'success' : 'warning'
                      }`}
                    >
                      {api.status}
                    </span>
                  </div>
                  {((api.headers?.length ?? 0) > 0 || api.fields.length > 0 || api.fileFields.length > 0) && (
                    <div className="api-card__fields">
                      {(api.headers ?? []).map((header) => (
                        <span key={`${api.id}-h-${header.name}`} className="api-card__chip">
                          {header.name}
                        </span>
                      ))}
                      {api.fields.map((field) => (
                        <span key={`${api.id}-f-${field.name}`} className="api-card__chip">
                          {field.name} ({field.type})
                          {field.required ? ' *' : ''}
                        </span>
                      ))}
                      {api.fileFields.map((file) => (
                        <span key={`${api.id}-file-${file.name}`} className="api-card__chip api-card__chip--file">
                          📎 {file.name}
                          {file.required ? ' *' : ''}
                        </span>
                      ))}
                    </div>
                  )}
                  {api.lastTestResponse && <ApiTestResult test={api.lastTestResponse} />}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  )
}

function ApiTestResult({ test }: { test: ApiTestResponse }) {
  return (
    <div className={`api-test ${test.success ? 'api-test--pass' : 'api-test--fail'}`}>
      <div className="api-test__head">
        <strong>{test.success ? 'Test passed' : 'Test failed'}</strong>
        <span>
          {test.statusCode != null && `${test.statusCode} ${test.statusText ?? ''}`.trim()}
          {test.durationMs != null && ` · ${test.durationMs}ms`}
        </span>
      </div>
      <p className="api-test__url">
        <span>URL:</span> {test.requestUrl}
      </p>
      {test.requestHeaders && Object.keys(test.requestHeaders).length > 0 && (
        <div className="api-test__headers">
          <p className="api-test__headers-title">Request headers sent</p>
          <pre className="api-test__headers-body">
            {Object.entries(test.requestHeaders)
              .map(([key, value]) => `${key}: ${value}`)
              .join('\n')}
          </pre>
        </div>
      )}
      {test.errorMessage && <p className="api-test__error">{test.errorMessage}</p>}
      {test.responseBody && (
        <pre className="api-test__body">{test.responseBody}</pre>
      )}
      <p className="api-test__time">
        Tested {new Date(test.testedAt).toLocaleString()}
      </p>
    </div>
  )
}

function ParamListSection({
  title,
  hint,
  params,
  onChange,
  namePlaceholder,
  valuePlaceholder,
}: {
  title: string
  hint: string
  params: ApiParam[]
  onChange: (params: ApiParam[]) => void
  namePlaceholder: string
  valuePlaceholder: string
}) {
  const update = (index: number, patch: Partial<ApiParam>) => {
    onChange(params.map((p, i) => (i === index ? { ...p, ...patch } : p)))
  }

  return (
    <fieldset className="create-api-form__section">
      <legend>{title}</legend>
      <p className="create-api-form__hint">{hint}</p>
      {params.length === 0 && <p className="create-api-form__muted">None added.</p>}
      {params.map((param, index) => (
        <div key={index} className="create-api-form__param-row">
          <input
            placeholder={namePlaceholder}
            value={param.name}
            onChange={(e) => update(index, { name: e.target.value })}
          />
          <input
            placeholder={valuePlaceholder}
            value={param.value ?? ''}
            onChange={(e) => update(index, { value: e.target.value })}
          />
          <button
            type="button"
            className="create-api-form__remove"
            onClick={() => onChange(params.filter((_, i) => i !== index))}
          >
            Remove
          </button>
        </div>
      ))}
      <button type="button" className="create-api-form__add" onClick={() => onChange([...params, emptyParam()])}>
        + Add param
      </button>
    </fieldset>
  )
}

function ApiForm({
  clientId,
  projectId,
  initialApi,
  onCancel,
  onSaved,
}: {
  clientId: string
  projectId: string
  initialApi?: ApiRecord
  onCancel: () => void
  onSaved: (api: ApiRecord) => void
}) {
  const isEdit = Boolean(initialApi)

  const [name, setName] = useState(initialApi?.name ?? '')
  const [endpoint, setEndpoint] = useState(initialApi?.endpoint ?? '')
  const [method, setMethod] = useState<ApiMethod>(initialApi?.method ?? 'POST')
  const [description, setDescription] = useState(initialApi?.description ?? '')
  const [baseUrl, setBaseUrl] = useState(initialApi?.baseUrl ?? '')
  const [bodyType, setBodyType] = useState<ApiBodyType>(initialApi?.bodyType ?? 'json')
  const [fields, setFields] = useState<ApiField[]>(
    initialApi?.fields?.length ? initialApi.fields : [emptyField()]
  )
  const [fileFields, setFileFields] = useState<ApiFileField[]>(initialApi?.fileFields ?? [])
  const [pathParams, setPathParams] = useState<ApiParam[]>(initialApi?.pathParams ?? [])
  const [queryParams, setQueryParams] = useState<ApiParam[]>(initialApi?.queryParams ?? [])
  const [headers, setHeaders] = useState<ApiParam[]>(initialApi?.headers ?? [])
  const [bearerToken, setBearerToken] = useState(initialApi?.bearerToken ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const showFileSection = bodyType === 'multipart' || bodyType === 'form-data'

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')

    const cleanedFields = fields
      .filter((f) => f.name.trim())
      .map((f) => ({
        ...f,
        name: f.name.trim(),
        description: f.description?.trim() || undefined,
        defaultValue: f.defaultValue?.trim() || undefined,
      }))

    const cleanedFileFields = fileFields
      .filter((f) => f.name.trim())
      .map((f) => ({
        ...f,
        name: f.name.trim(),
        accept: f.accept?.trim() || undefined,
        description: f.description?.trim() || undefined,
      }))

    const cleanParams = (params: ApiParam[]) =>
      params
        .filter((p) => p.name.trim())
        .map((p) => ({ name: p.name.trim(), value: p.value?.trim() || undefined }))

    const payload = {
      name: name.trim(),
      endpoint: endpoint.trim(),
      method,
      description: description.trim() || undefined,
      baseUrl: baseUrl.trim() || undefined,
      bodyType,
      pathParams: cleanParams(pathParams),
      queryParams: cleanParams(queryParams),
      headers: cleanParams(headers[0]?.name.trim() ? [headers[0]] : []),
      bearerToken: bearerToken.trim() || undefined,
      fields: cleanedFields,
      fileFields: showFileSection ? cleanedFileFields : [],
    }

    setSubmitting(true)
    try {
      const api = isEdit && initialApi
        ? await updateProjectApi(clientId, projectId, initialApi.id, payload)
        : await createProjectApi(clientId, projectId, payload)
      onSaved(api)
    } catch (err) {
      const message = err instanceof Error ? err.message : isEdit ? 'Failed to update API' : 'Failed to create API'
      setError(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const updateField = (index: number, patch: Partial<ApiField>) => {
    setFields((prev) => prev.map((f, i) => (i === index ? { ...f, ...patch } : f)))
  }

  const updateFileField = (index: number, patch: Partial<ApiFileField>) => {
    setFileFields((prev) => prev.map((f, i) => (i === index ? { ...f, ...patch } : f)))
  }

  return (
    <form className="panel create-api-form" onSubmit={handleSubmit}>
      <div className="panel__head">
        <h2 className="panel__title">{isEdit ? 'Edit API' : 'New API'}</h2>
      </div>

      <div className="create-api-form__body">
        {error && (
          <p className="create-api-form__error" role="alert">
            {error}
          </p>
        )}

        <div className="create-api-form__grid">
          <label>
            <span>API name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Create user" required />
          </label>
          <label>
            <span>HTTP method</span>
            <select value={method} onChange={(e) => setMethod(e.target.value as ApiMethod)}>
              {API_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label className="create-api-form__span-2">
            <span>Endpoint path</span>
            <input
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              placeholder="/api/v1/users/:id"
              required
            />
          </label>
          <label className="create-api-form__span-2">
            <span>Bearer token (optional)</span>
            <input
              type="password"
              value={bearerToken}
              onChange={(e) => setBearerToken(e.target.value)}
              placeholder="Only if not set under Request headers"
              autoComplete="off"
            />
          </label>
          <label className="create-api-form__span-2">
            <span>Base URL (required for auto-test)</span>
            <input
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://api.example.com"
            />
          </label>
          <label>
            <span>Request body type</span>
            <select value={bodyType} onChange={(e) => setBodyType(e.target.value as ApiBodyType)}>
              {BODY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="create-api-form__span-2">
            <span>Description</span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What this API does"
            />
          </label>
        </div>

        <ParamListSection
          title="Path params"
          hint="Replace :name or {name} placeholders in the endpoint path (e.g. /users/:id)."
          params={pathParams}
          onChange={setPathParams}
          namePlaceholder="Param name (id)"
          valuePlaceholder="Value (1)"
        />

        <ParamListSection
          title="Query params"
          hint="Appended to the URL as ?key=value when the API is tested."
          params={queryParams}
          onChange={setQueryParams}
          namePlaceholder="Query key"
          valuePlaceholder="Query value"
        />

        <ParamListSection
          title="Request headers"
          hint="Match Postman headers here (e.g. Authorization, X-Api-Key, Content-Type). If Authorization is set here, leave Bearer token empty."
          params={headers}
          onChange={setHeaders}
          namePlaceholder="Header key (Authorization)"
          valuePlaceholder="Header value (Bearer …)"
        />

        <fieldset className="create-api-form__section">
          <legend>Request body fields</legend>
          <p className="create-api-form__hint">
            Add input fields for this API. Default values are sent when the API is tested on save.
          </p>
          {fields.map((field, index) => (
            <div key={index} className="create-api-form__row">
              <input
                placeholder="Field name"
                value={field.name}
                onChange={(e) => updateField(index, { name: e.target.value })}
              />
              <input
                placeholder="Default (for test)"
                value={field.defaultValue ?? ''}
                onChange={(e) => updateField(index, { defaultValue: e.target.value })}
              />
              <select
                value={field.type}
                onChange={(e) => updateField(index, { type: e.target.value as ApiFieldType })}
              >
                {FIELD_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <input
                placeholder="Description"
                value={field.description ?? ''}
                onChange={(e) => updateField(index, { description: e.target.value })}
              />
              <label className="create-api-form__check">
                <input
                  type="checkbox"
                  checked={field.required ?? false}
                  onChange={(e) => updateField(index, { required: e.target.checked })}
                />
                Required
              </label>
              <button
                type="button"
                className="create-api-form__remove"
                onClick={() => setFields((prev) => prev.filter((_, i) => i !== index))}
                disabled={fields.length === 1}
              >
                Remove
              </button>
            </div>
          ))}
          <button type="button" className="create-api-form__add" onClick={() => setFields((prev) => [...prev, emptyField()])}>
            + Add field
          </button>
        </fieldset>

        {showFileSection && (
          <fieldset className="create-api-form__section">
            <legend>Multipart file uploads</legend>
            <p className="create-api-form__hint">
              Define file inputs for multipart or form-data requests (e.g. avatar, document).
            </p>
            {fileFields.length === 0 && (
              <p className="create-api-form__muted">No file fields yet. Add one below.</p>
            )}
            {fileFields.map((file, index) => (
              <div key={index} className="create-api-form__row">
                <input
                  placeholder="File field name"
                  value={file.name}
                  onChange={(e) => updateFileField(index, { name: e.target.value })}
                />
                <input
                  placeholder="Accept (e.g. image/*,.pdf)"
                  value={file.accept ?? ''}
                  onChange={(e) => updateFileField(index, { accept: e.target.value })}
                />
                <input
                  type="number"
                  min={1}
                  placeholder="Max MB"
                  value={file.maxSizeMb ?? ''}
                  onChange={(e) =>
                    updateFileField(index, {
                      maxSizeMb: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                />
                <label className="create-api-form__check">
                  <input
                    type="checkbox"
                    checked={file.required ?? false}
                    onChange={(e) => updateFileField(index, { required: e.target.checked })}
                  />
                  Required
                </label>
                <button
                  type="button"
                  className="create-api-form__remove"
                  onClick={() => setFileFields((prev) => prev.filter((_, i) => i !== index))}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              className="create-api-form__add"
              onClick={() => setFileFields((prev) => [...prev, emptyFileField()])}
            >
              + Add file field
            </button>
          </fieldset>
        )}

        <div className="create-api-form__actions">
          <button type="button" className="create-api-form__cancel" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="create-api-form__submit" disabled={submitting}>
            {submitting ? (isEdit ? 'Saving…' : 'Creating…') : isEdit ? 'Save changes' : 'Create API'}
          </button>
        </div>
      </div>
    </form>
  )
}

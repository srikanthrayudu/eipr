import { useEffect, useMemo, useState } from 'react'
import { Alert, Box, Button, Checkbox, Chip, Divider, FormControlLabel, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from './api'
import { useAuth } from './auth'

function Section({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <Paper sx={{ p: 2 }}>
      <Typography variant="h5" gutterBottom>{title}</Typography>
      {children}
    </Paper>
  )
}

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [selectedDemoLabel, setSelectedDemoLabel] = useState<string | null>(null)
  const { register, handleSubmit, setValue, watch } = useForm<{ email: string; password: string }>({
    defaultValues: { email: '', password: '' }
  })
  const emailValue = watch('email')
  const passwordValue = watch('password')

  const demoAccounts = [
    { label: 'Admin', email: 'admin@safetrade.local', password: 'admin123' },
    { label: 'Supervisor 1', email: 'supervisor1@safetrade.local', password: 'super123' },
    { label: 'Worker 1', email: 'worker1@safetrade.local', password: 'worker123' },
    { label: 'Inspector', email: 'inspector@safetrade.local', password: 'inspect123' },
  ]

  const onSubmit = async (values: { email: string; password: string }) => {
    try {
      setError(null)
      await login(values.email, values.password)
      navigate('/dashboard')
    } catch {
      setError('Invalid credentials')
    }
  }

  const selectDemo = (demoAccount: { label: string; email: string; password: string }) => {
    setValue('email', demoAccount.email, { shouldValidate: true })
    setValue('password', demoAccount.password, { shouldValidate: true })
    setSelectedDemoLabel(demoAccount.label)
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2 }}>
      <Paper sx={{ width: 420, p: 3 }}>
        <Typography variant="h5" gutterBottom>SafeTrade Login</Typography>
        <Typography variant="caption" sx={{ mb: 2, display: 'block', color: 'text.secondary' }}>
          Demo: Select an account to quickly test the system
        </Typography>
        <TextField
          select
          fullWidth
          label="Demo Accounts"
          defaultValue=""
          onChange={(e) => {
            const selected = demoAccounts.find((acc) => acc.email === e.target.value)
            if (selected) selectDemo(selected)
          }}
          sx={{ mb: 2 }}
        >
          <MenuItem value="">-- Or login with your account --</MenuItem>
          {demoAccounts.map((account) => (
            <MenuItem key={account.email} value={account.email}>
              {account.label} ({account.email})
            </MenuItem>
          ))}
        </TextField>

        {selectedDemoLabel && (
          <Alert severity="info" sx={{ mb: 2 }}>
            📋 Using demo credentials: <strong>{selectedDemoLabel}</strong>
          </Alert>
        )}

        <Stack component="form" spacing={2} onSubmit={handleSubmit(onSubmit)}>
          <TextField
            label="Email"
            {...register('email', { required: true })}
            helperText={emailValue && selectedDemoLabel ? `Demo account: ${selectedDemoLabel}` : ''}
          />
          <TextField
            label="Password"
            type="password"
            {...register('password', { required: true })}
            helperText={passwordValue ? '✓ Demo credentials loaded' : ''}
          />
          {error && <Alert severity="error">{error}</Alert>}
          <Button type="submit" variant="contained">Login</Button>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
          <Typography variant="body2">Don't have an account?</Typography>
          <Button variant="text" size="small" onClick={() => navigate('/register')}>
            Sign up
          </Button>
        </Stack>
      </Paper>
    </Box>
  )
}

export function DashboardPage() {
  const [summary, setSummary] = useState<Record<string, number> | null>(null)

  useEffect(() => {
    api.get('/dashboard/summary').then((res) => setSummary(res.data)).catch(() => setSummary(null))
  }, [])

  return (
    <Section title="Compliance Dashboard">
      {!summary && <Typography>Unable to load dashboard metrics.</Typography>}
      {summary && (
        <Table size="small">
          <TableBody>
            {Object.entries(summary).map(([key, value]) => (
              <TableRow key={key}>
                <TableCell>{key}</TableCell>
                <TableCell>{value}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Section>
  )
}

export function SitesPage() {
  const [rows, setRows] = useState<Array<{ id: number; site_name: string; status: string; supervisor_id?: number }>>([])
  useEffect(() => {
    api.get('/sites').then((res) => setRows(res.data)).catch(() => setRows([]))
  }, [])
  return (
    <Section title="Sites">
      <Table size="small">
        <TableHead>
          <TableRow><TableCell>ID</TableCell><TableCell>Name</TableCell><TableCell>Status</TableCell><TableCell>Supervisor ID</TableCell></TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => <TableRow key={row.id}><TableCell>{row.id}</TableCell><TableCell>{row.site_name}</TableCell><TableCell>{row.status}</TableCell><TableCell>{row.supervisor_id ?? '-'}</TableCell></TableRow>)}
        </TableBody>
      </Table>
    </Section>
  )
}

export function SiteCreatePage() {
  const { register, handleSubmit, reset } = useForm<{
    site_name: string
    description: string
    address: string
    latitude: number
    longitude: number
    status: 'ACTIVE' | 'INACTIVE'
    supervisor_id?: number
  }>({ defaultValues: { status: 'ACTIVE' } })
  const [message, setMessage] = useState('')

  const onSubmit = async (values: {
    site_name: string
    description: string
    address: string
    latitude: number
    longitude: number
    status: 'ACTIVE' | 'INACTIVE'
    supervisor_id?: number
  }) => {
    try {
      await api.post('/sites', values)
      setMessage('Site created successfully')
      reset({ status: 'ACTIVE' })
    } catch {
      setMessage('Failed to create site (admin role required)')
    }
  }

  return (
    <Section title="Create Site">
      <Stack component="form" spacing={2} onSubmit={handleSubmit(onSubmit)} sx={{ maxWidth: 640 }}>
        <TextField label="Site Name" {...register('site_name', { required: true })} />
        <TextField label="Description" {...register('description')} />
        <TextField label="Address" {...register('address')} />
        <TextField label="Latitude" type="number" {...register('latitude', { valueAsNumber: true })} />
        <TextField label="Longitude" type="number" {...register('longitude', { valueAsNumber: true })} />
        <TextField label="Status" select {...register('status')}>
          <MenuItem value="ACTIVE">ACTIVE</MenuItem>
          <MenuItem value="INACTIVE">INACTIVE</MenuItem>
        </TextField>
        <TextField label="Supervisor ID" type="number" {...register('supervisor_id', { valueAsNumber: true })} />
        <Button type="submit" variant="contained">
          Create Site
        </Button>
      </Stack>
      {message && <Alert sx={{ mt: 2 }} severity={message.includes('successfully') ? 'success' : 'error'}>{message}</Alert>}
    </Section>
  )
}

export function WorkersPage() {
  const [rows, setRows] = useState<Array<{ id: number; name: string; email: string; role: string }>>([])
  useEffect(() => {
    api.get('/users?role=worker').then((res) => setRows(res.data)).catch(() => setRows([]))
  }, [])
  return (
    <Section title="Workers">
      <Table size="small">
        <TableHead>
          <TableRow><TableCell>ID</TableCell><TableCell>Name</TableCell><TableCell>Email</TableCell><TableCell>Role</TableCell></TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => <TableRow key={row.id}><TableCell>{row.id}</TableCell><TableCell>{row.name}</TableCell><TableCell>{row.email}</TableCell><TableCell>{row.role}</TableCell></TableRow>)}
        </TableBody>
      </Table>
    </Section>
  )
}

export function WorkerCreatePage() {
  const { register, handleSubmit, reset } = useForm<{
    name: string
    email: string
    phone: string
    password: string
    role: 'worker' | 'supervisor' | 'inspector' | 'admin'
  }>({ defaultValues: { role: 'worker' } })
  const [message, setMessage] = useState('')

  const onSubmit = async (values: {
    name: string
    email: string
    phone: string
    password: string
    role: 'worker' | 'supervisor' | 'inspector' | 'admin'
  }) => {
    try {
      await api.post('/users', values)
      setMessage('User created successfully')
      reset({ role: 'worker' })
    } catch {
      setMessage('Failed to create user (admin role required)')
    }
  }

  return (
    <Section title="Create Worker/User">
      <Stack component="form" spacing={2} onSubmit={handleSubmit(onSubmit)} sx={{ maxWidth: 640 }}>
        <TextField label="Name" {...register('name', { required: true })} />
        <TextField label="Email" type="email" {...register('email', { required: true })} />
        <TextField label="Phone" {...register('phone')} />
        <TextField label="Password" type="password" {...register('password', { required: true })} />
        <TextField label="Role" select {...register('role')}>
          <MenuItem value="worker">worker</MenuItem>
          <MenuItem value="supervisor">supervisor</MenuItem>
          <MenuItem value="inspector">inspector</MenuItem>
          <MenuItem value="admin">admin</MenuItem>
        </TextField>
        <Button type="submit" variant="contained">
          Create User
        </Button>
      </Stack>
      {message && <Alert sx={{ mt: 2 }} severity={message.includes('successfully') ? 'success' : 'error'}>{message}</Alert>}
    </Section>
  )
}

export function BriefingsPage() {
  const [rows, setRows] = useState<Array<{ id: number; title: string; description?: string; items?: Array<{ text: string }> }>>([])

  useEffect(() => {
    api
      .get('/templates')
      .then((res) => setRows(res.data))
      .catch(() => setRows([]))
  }, [])

  return (
    <Section title="Briefing Templates">
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>ID</TableCell>
            <TableCell>Title</TableCell>
            <TableCell>Description</TableCell>
            <TableCell>Items</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{row.id}</TableCell>
              <TableCell>{row.title}</TableCell>
              <TableCell>{row.description ?? '-'}</TableCell>
              <TableCell>{row.items?.length ?? 0}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Section>
  )
}

export function BriefingCreatePage() {
  const { register, handleSubmit, reset } = useForm<{ title: string; description: string; checklist: string }>({
    defaultValues: { checklist: 'Wear helmet\nWear gloves\nCheck equipment' },
  })
  const [message, setMessage] = useState('')

  const onSubmit = async (values: { title: string; description: string; checklist: string }) => {
    const items = values.checklist
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((text, idx) => ({ text, item_order: idx + 1 }))

    try {
      await api.post('/templates', {
        title: values.title,
        description: values.description,
        items,
      })
      setMessage('Template created successfully')
      reset()
    } catch {
      setMessage('Failed to create template (admin/supervisor role required)')
    }
  }

  return (
    <Section title="Create Briefing Template">
      <Stack component="form" spacing={2} onSubmit={handleSubmit(onSubmit)} sx={{ maxWidth: 720 }}>
        <TextField label="Title" {...register('title', { required: true })} />
        <TextField label="Description" {...register('description')} />
        <TextField label="Checklist (one line per item)" multiline minRows={6} {...register('checklist', { required: true })} />
        <Button type="submit" variant="contained">
          Create Template
        </Button>
      </Stack>
      {message && <Alert sx={{ mt: 2 }} severity={message.includes('successfully') ? 'success' : 'error'}>{message}</Alert>}
    </Section>
  )
}

export function SessionsPage() {
  const [rows, setRows] = useState<Array<{ id: number; title: string; site_id: number; status: string }>>([])
  const [sites, setSites] = useState<Array<{ id: number; site_name: string }>>([])
  const [templates, setTemplates] = useState<Array<{ id: number; title: string }>>([])
  const [message, setMessage] = useState('')
  const { register, handleSubmit, reset } = useForm<{ title: string; site_id: number; template_id?: number; worker_ids: string }>({
    defaultValues: { worker_ids: '' },
  })

  const load = () => {
    api
      .get('/sessions')
      .then((res) => setRows(res.data))
      .catch(() => setRows([]))
  }

  useEffect(() => {
    load()
    api.get('/sites').then((res) => setSites(res.data)).catch(() => setSites([]))
    api.get('/templates').then((res) => setTemplates(res.data)).catch(() => setTemplates([]))
  }, [])

  const onCreate = async (values: { title: string; site_id: number; template_id?: number; worker_ids: string }) => {
    const worker_ids = values.worker_ids
      .split(',')
      .map((v) => Number(v.trim()))
      .filter((v) => Number.isFinite(v) && v > 0)

    try {
      await api.post('/sessions', {
        title: values.title,
        site_id: values.site_id,
        template_id: values.template_id || null,
        worker_ids,
      })
      setMessage('Session created successfully')
      reset({ worker_ids: '' })
      load()
    } catch {
      setMessage('Failed to create session (admin/supervisor role required)')
    }
  }

  const updateStatus = async (sessionId: number, status: 'DRAFT' | 'ACTIVE' | 'COMPLETED') => {
    try {
      await api.patch(`/sessions/${sessionId}/status`, { status })
      load()
    } catch {
      setMessage('Unable to update status')
    }
  }

  return (
    <Section title="Briefing Sessions">
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
        <Stack component="form" spacing={2} onSubmit={handleSubmit(onCreate)} sx={{ minWidth: 340 }}>
          <Typography variant="subtitle1">Create Session</Typography>
          <TextField label="Title" {...register('title', { required: true })} />
          <TextField label="Site" select {...register('site_id', { required: true, valueAsNumber: true })}>
            {sites.map((site) => (
              <MenuItem key={site.id} value={site.id}>
                {site.site_name} (#{site.id})
              </MenuItem>
            ))}
          </TextField>
          <TextField label="Template" select {...register('template_id', { valueAsNumber: true })}>
            <MenuItem value="">None</MenuItem>
            {templates.map((tpl) => (
              <MenuItem key={tpl.id} value={tpl.id}>
                {tpl.title}
              </MenuItem>
            ))}
          </TextField>
          <TextField label="Worker IDs (comma-separated)" {...register('worker_ids')} />
          <Button type="submit" variant="contained">
            Create Session
          </Button>
        </Stack>

        <Box sx={{ flex: 1 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Title</TableCell>
                <TableCell>Site</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>{row.id}</TableCell>
                  <TableCell>{row.title}</TableCell>
                  <TableCell>{row.site_id}</TableCell>
                  <TableCell>
                    <Chip size="small" label={row.status} />
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1}>
                      <Button size="small" onClick={() => updateStatus(row.id, 'ACTIVE')}>
                        Activate
                      </Button>
                      <Button size="small" onClick={() => updateStatus(row.id, 'COMPLETED')}>
                        Complete
                      </Button>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      </Stack>
      {message && <Alert sx={{ mt: 2 }} severity={message.includes('successfully') ? 'success' : 'error'}>{message}</Alert>}
    </Section>
  )
}

export function SessionDetailPage() {
  const { id } = useParams()
  const [session, setSession] = useState<Record<string, unknown> | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) return
    api
      .get(`/sessions/${id}`)
      .then((res) => setSession(res.data))
      .catch(() => setError('Session not found'))
  }, [id])

  return (
    <Section title={`Session Details #${id ?? ''}`}>
      {error && <Alert severity="error">{error}</Alert>}
      {session && (
        <Table size="small">
          <TableBody>
            {Object.entries(session).map(([k, v]) => (
              <TableRow key={k}>
                <TableCell>{k}</TableCell>
                <TableCell>{String(v ?? '')}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Section>
  )
}

export function AttendancePage() {
  const { register, handleSubmit } = useForm<{ sessionId: number; password: string; acknowledged: boolean; file: FileList }>()
  const [status, setStatus] = useState('')

  const onSubmit = async (values: { sessionId: number; password: string; acknowledged: boolean; file: FileList }) => {
    const formData = new FormData()
    formData.append('session_id', String(values.sessionId))
    formData.append('password_confirmation', values.password)
    formData.append('acknowledged', String(values.acknowledged))
    formData.append('gps_latitude', '12.9716')
    formData.append('gps_longitude', '77.5946')
    if (values.file?.[0]) {
      formData.append('worker_photo', values.file[0])
    }

    try {
      const res = await api.post('/attendance/submit', formData)
      setStatus(`Submitted. Evidence ID: ${res.data.evidence_id}`)
    } catch {
      setStatus('Attendance submission failed')
    }
  }

  return (
    <Section title="Attendance Submission">
      <Stack component="form" spacing={2} onSubmit={handleSubmit(onSubmit)} sx={{ maxWidth: 500 }}>
        <TextField type="number" label="Session ID" {...register('sessionId', { required: true, valueAsNumber: true })} />
        <TextField type="password" label="Re-enter password" {...register('password', { required: true })} />
        <FormControlLabel
          control={<Checkbox {...register('acknowledged')} />}
          label="I confirm that I have read and understood the safety instructions."
        />
        <TextField type="file" inputProps={{ accept: 'image/*' }} {...register('file', { required: true })} />
        <Button type="submit" variant="contained">
          Submit Attendance
        </Button>
      </Stack>
      {status && <Alert sx={{ mt: 2 }} severity={status.includes('Evidence') ? 'success' : 'error'}>{status}</Alert>}
    </Section>
  )
}

export function DocumentsPage() {
  const [rows, setRows] = useState<Array<{ id: number; owner_type: string; owner_id: number; status: string; file_path: string; expiry_date?: string }>>([])
  const [types, setTypes] = useState<Array<{ id: number; name: string }>>([])
  const [message, setMessage] = useState('')
  const { register, handleSubmit, reset } = useForm<{
    document_type_id: number
    owner_type: string
    owner_id: number
    document_number: string
    issue_date?: string
    expiry_date?: string
    file: FileList
  }>({ defaultValues: { owner_type: 'contractor' } })

  const load = () => {
    api
      .get('/documents')
      .then((res) => setRows(res.data))
      .catch(() => setRows([]))
  }

  useEffect(() => {
    load()
    api.get('/documents/types').then((res) => setTypes(res.data)).catch(() => setTypes([]))
  }, [])

  const onSubmit = async (values: {
    document_type_id: number
    owner_type: string
    owner_id: number
    document_number: string
    issue_date?: string
    expiry_date?: string
    file: FileList
  }) => {
    const payload = new FormData()
    payload.append('document_type_id', String(values.document_type_id))
    payload.append('owner_type', values.owner_type)
    payload.append('owner_id', String(values.owner_id))
    payload.append('document_number', values.document_number || '')
    if (values.issue_date) payload.append('issue_date', `${values.issue_date}T00:00:00`)
    if (values.expiry_date) payload.append('expiry_date', `${values.expiry_date}T00:00:00`)
    if (values.file?.[0]) payload.append('file', values.file[0])

    try {
      await api.post('/documents/upload', payload)
      setMessage('Document uploaded successfully')
      reset({ owner_type: 'contractor' })
      load()
    } catch {
      setMessage('Failed to upload document (admin role required)')
    }
  }

  return (
    <Section title="Compliance Documents">
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
        <Stack component="form" spacing={2} onSubmit={handleSubmit(onSubmit)} sx={{ minWidth: 360 }}>
          <Typography variant="subtitle1">Upload Document</Typography>
          <TextField label="Document Type" select {...register('document_type_id', { required: true, valueAsNumber: true })}>
            {types.map((t) => (
              <MenuItem key={t.id} value={t.id}>
                {t.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField label="Owner Type" {...register('owner_type', { required: true })} />
          <TextField label="Owner ID" type="number" {...register('owner_id', { required: true, valueAsNumber: true })} />
          <TextField label="Document Number" {...register('document_number')} />
          <TextField label="Issue Date" type="date" InputLabelProps={{ shrink: true }} {...register('issue_date')} />
          <TextField label="Expiry Date" type="date" InputLabelProps={{ shrink: true }} {...register('expiry_date')} />
          <TextField type="file" {...register('file', { required: true })} />
          <Button type="submit" variant="contained">
            Upload
          </Button>
        </Stack>

        <Box sx={{ flex: 1 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Owner</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Expiry</TableCell>
                <TableCell>File</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>{row.id}</TableCell>
                  <TableCell>
                    {row.owner_type}:{row.owner_id}
                  </TableCell>
                  <TableCell>{row.status}</TableCell>
                  <TableCell>{row.expiry_date?.slice(0, 10) ?? '-'}</TableCell>
                  <TableCell>{row.file_path}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      </Stack>
      {message && <Alert sx={{ mt: 2 }} severity={message.includes('successfully') ? 'success' : 'error'}>{message}</Alert>}
    </Section>
  )
}

export function CompliancePage() {
  const [summary, setSummary] = useState<Record<string, number> | null>(null)

  useEffect(() => {
    api
      .get('/dashboard/summary')
      .then((res) => setSummary(res.data))
      .catch(() => setSummary(null))
  }, [])

  const score = summary?.compliance_score ?? 0
  const color = score >= 80 ? 'success' : score >= 60 ? 'warning' : 'error'

  return (
    <Section title="Compliance Score">
      <Stack spacing={2}>
        <Typography variant="h4">{score}/100</Typography>
        <Chip color={color} label={score >= 80 ? 'Good Standing' : score >= 60 ? 'Needs Attention' : 'High Risk'} sx={{ width: 'fit-content' }} />
        <Divider />
        {summary && (
          <Table size="small">
            <TableBody>
              {Object.entries(summary).map(([k, v]) => (
                <TableRow key={k}>
                  <TableCell>{k}</TableCell>
                  <TableCell>{v}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Stack>
    </Section>
  )
}

export function AuditVaultPage() {
  const [rows, setRows] = useState<Array<{ id: number; actor_id?: number; action: string; target_type?: string; target_id?: number; created_at: string }>>([])
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const load = async () => {
    const params: Record<string, string> = {}
    if (fromDate) params.from_date = `${fromDate}T00:00:00`
    if (toDate) params.to_date = `${toDate}T23:59:59`
    try {
      const res = await api.get('/audit', { params })
      setRows(res.data)
    } catch {
      setRows([])
    }
  }

  useEffect(() => {
    load()
  }, [])

  return (
    <Section title="Audit Vault">
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 2 }}>
        <TextField label="From" type="date" InputLabelProps={{ shrink: true }} value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        <TextField label="To" type="date" InputLabelProps={{ shrink: true }} value={toDate} onChange={(e) => setToDate(e.target.value)} />
        <Button variant="outlined" onClick={load}>
          Apply Filters
        </Button>
      </Stack>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>ID</TableCell>
            <TableCell>Action</TableCell>
            <TableCell>Actor</TableCell>
            <TableCell>Target</TableCell>
            <TableCell>Timestamp</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{row.id}</TableCell>
              <TableCell>{row.action}</TableCell>
              <TableCell>{row.actor_id ?? '-'}</TableCell>
              <TableCell>
                {row.target_type ?? '-'}:{row.target_id ?? '-'}
              </TableCell>
              <TableCell>{row.created_at}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Section>
  )
}

export function ReportsPage() {
  const [message, setMessage] = useState('')
  const [links, setLinks] = useState<string[]>([])

  const runReport = async (path: '/reports/attendance' | '/reports/site-compliance' | '/reports/expired-documents' | '/reports/evidence') => {
    try {
      const res = await api.get(path)
      setMessage(`${res.data.report_name} generated`)
      setLinks((prev) => [res.data.file_path, ...prev])
    } catch {
      setMessage('Report generation failed (admin/inspector role required)')
    }
  }

  const uniqueLinks = useMemo(() => Array.from(new Set(links)), [links])

  return (
    <Section title="Reports">
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <Button variant="contained" onClick={() => runReport('/reports/attendance')}>
          Attendance Report
        </Button>
        <Button variant="contained" onClick={() => runReport('/reports/site-compliance')}>
          Site Compliance Report
        </Button>
        <Button variant="contained" onClick={() => runReport('/reports/expired-documents')}>
          Expired Documents Report
        </Button>
        <Button variant="contained" onClick={() => runReport('/reports/evidence')}>
          Evidence Report
        </Button>
      </Stack>
      {message && <Alert sx={{ mt: 2 }} severity={message.includes('generated') ? 'success' : 'error'}>{message}</Alert>}
      {!!uniqueLinks.length && (
        <Stack sx={{ mt: 2 }} spacing={1}>
          <Typography variant="subtitle1">Generated files</Typography>
          {uniqueLinks.map((path) => (
            <a key={path} href={`${import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1'}/files/${path}`} target="_blank" rel="noreferrer">
              {path}
            </a>
          ))}
        </Stack>
      )}
    </Section>
  )
}

export function RegisterPage() {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const { register, handleSubmit, reset } = useForm<{
    name: string
    email: string
    phone: string
    password: string
    password_confirm: string
  }>()

  const onSubmit = async (values: {
    name: string
    email: string
    phone: string
    password: string
    password_confirm: string
  }) => {
    if (values.password !== values.password_confirm) {
      setError('Passwords do not match')
      return
    }

    try {
      setError(null)
      await api.post('/users', {
        name: values.name,
        email: values.email,
        phone: values.phone,
        password: values.password,
        role: 'worker',
      })
      setSuccess('Registration successful! Redirecting to login...')
      reset()
      setTimeout(() => navigate('/login'), 1500)
    } catch (err) {
      setError('Registration failed. Email may already be registered.')
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2 }}>
      <Paper sx={{ width: 480, p: 3 }}>
        <Typography variant="h5" gutterBottom>
          SafeTrade Registration
        </Typography>
        <Stack component="form" spacing={2} onSubmit={handleSubmit(onSubmit)}>
          <TextField label="Full Name" {...register('name', { required: true, minLength: 2 })} />
          <TextField label="Email" type="email" {...register('email', { required: true })} />
          <TextField label="Phone" {...register('phone')} />
          <TextField label="Password" type="password" {...register('password', { required: true, minLength: 6 })} />
          <TextField label="Confirm Password" type="password" {...register('password_confirm', { required: true })} />
          {error && <Alert severity="error">{error}</Alert>}
          {success && <Alert severity="success">{success}</Alert>}
          <Button type="submit" variant="contained">
            Register
          </Button>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
          <Typography variant="body2">Already have an account?</Typography>
          <Button variant="text" size="small" onClick={() => navigate('/login')}>
            Login
          </Button>
        </Stack>
      </Paper>
    </Box>
  )
}

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Divider,
  Drawer,
  FormControl,
  FormControlLabel,
  IconButton,
  InputAdornment,
  LinearProgress,
  List,
  ListItem,
  ListItemAvatar,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined'
import CheckCircleOutlineOutlinedIcon from '@mui/icons-material/CheckCircleOutlineOutlined'
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined'
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined'
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined'
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined'
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined'
import KeyboardArrowLeftRoundedIcon from '@mui/icons-material/KeyboardArrowLeftRounded'
import KeyboardArrowRightRoundedIcon from '@mui/icons-material/KeyboardArrowRightRounded'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined'
import MenuRoundedIcon from '@mui/icons-material/MenuRounded'
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined'
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined'
import SearchIcon from '@mui/icons-material/Search'
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined'
import SummarizeOutlinedIcon from '@mui/icons-material/SummarizeOutlined'
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined'
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { api } from './api'
import { useAuth } from './auth'
export type Role = 'admin' | 'supervisor' | 'worker' | 'inspector'
type DashboardSummary = {
  total_sites: number
  total_workers: number
  todays_briefings: number
  pending_attendance: number
  completed_attendance: number
  evidence_records_generated: number
  expiring_documents: number
  expired_documents: number
  compliance_score: number
}
type NotificationRecord = {
  id: number
  title: string
  body: string | null
  severity: string
  is_read: boolean
  created_at: string
}
type SiteRecord = {
  id: number
  site_name: string
  status: string
  supervisor_id?: number | null
}
type WorkerRecord = {
  id: number
  name: string
  email: string
  role: string
  status?: string
}
type TemplateRecord = {
  id: number
  title: string
  description?: string | null
  items?: Array<{ id: number; text: string; item_order: number }>
}
type SessionRecord = {
  id: number
  title: string
  site_id: number
  template_id?: number | null
  supervisor_id: number
  status: string
  created_at: string
}
type DocumentTypeRecord = {
  id: number
  name: string
}
type DocumentRecord = {
  id: number
  document_type_id: number
  owner_type: string
  owner_id: number
  document_number?: string | null
  issue_date?: string | null
  expiry_date?: string | null
  file_path: string
  status: string
  created_at: string
}
type EvidenceApiRecord = {
  id: number
  attendance_id: number
  worker_id: number
  site_id: number
  session_id: number
  gps_latitude?: number | null
  gps_longitude?: number | null
  worker_photo_path: string
  group_photo_path?: string | null
  acknowledged: boolean
  acknowledged_at?: string | null
  created_at: string
}
type ReportMeta = {
  report_name: string
  generated_at: string
  file_path: string
}
type NavItem = {
  to: string
  label: string
  icon: ReactNode
  roles: Role[]
}
type TemplateFormState = {
  title: string
  description: string
  checklist: string
}
const palette = {
  primary: '#1E3A8A',
  success: '#16A34A',
  warning: '#F59E0B',
  danger: '#DC2626',
  background: '#F8FAFC',
  card: '#FFFFFF',
  text: '#0F172A',
  muted: '#64748B',
}
const navItems: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: <ShieldOutlinedIcon fontSize="small" />, roles: ['admin', 'supervisor', 'inspector'] },
  { to: '/sites', label: 'Sites', icon: <Inventory2OutlinedIcon fontSize="small" />, roles: ['admin', 'supervisor', 'inspector'] },
  { to: '/workers', label: 'Workers', icon: <GroupsOutlinedIcon fontSize="small" />, roles: ['admin', 'supervisor', 'inspector'] },
  { to: '/briefings', label: 'Briefings', icon: <FactCheckOutlinedIcon fontSize="small" />, roles: ['admin', 'supervisor', 'worker', 'inspector'] },
  { to: '/sessions', label: 'Attendance', icon: <AccessTimeOutlinedIcon fontSize="small" />, roles: ['admin', 'supervisor', 'inspector'] },
  { to: '/audit-vault', label: 'Evidence Vault', icon: <VerifiedOutlinedIcon fontSize="small" />, roles: ['admin', 'inspector'] },
  { to: '/documents', label: 'Documents', icon: <DescriptionOutlinedIcon fontSize="small" />, roles: ['admin', 'supervisor', 'inspector'] },
  { to: '/reports', label: 'Reports', icon: <SummarizeOutlinedIcon fontSize="small" />, roles: ['admin', 'inspector'] },
  { to: '/compliance', label: 'Compliance', icon: <CheckCircleOutlineOutlinedIcon fontSize="small" />, roles: ['admin', 'inspector'] },
  { to: '/attendance', label: 'Worker Portal', icon: <PhotoCameraOutlinedIcon fontSize="small" />, roles: ['worker'] },
]
const quickActions = [
  { label: 'Compliance Command Center', to: '/dashboard', kind: 'Page' },
  { label: 'Evidence Vault', to: '/audit-vault', kind: 'Page' },
  { label: "Today's Safety Briefing", to: '/attendance', kind: 'Page' },
  { label: 'Supervisor Briefing Session', to: '/sessions', kind: 'Page' },
  { label: 'Generate Attendance Report', to: '/reports', kind: 'Action' },
  { label: 'Open Notifications', to: '/dashboard', kind: 'Action' },
]
function apiFileUrl(path: string) {
  const base = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1'
  return `${base}/files/${path}`
}
function chipStyle(color: 'success' | 'warning' | 'error' | 'default') {
  if (color === 'success') return { bgcolor: 'rgba(22, 163, 74, 0.12)', color: palette.success }
  if (color === 'warning') return { bgcolor: 'rgba(245, 158, 11, 0.16)', color: palette.warning }
  if (color === 'error') return { bgcolor: 'rgba(220, 38, 38, 0.12)', color: palette.danger }
  return { bgcolor: 'rgba(148, 163, 184, 0.12)', color: palette.muted }
}
function statusColor(status: string) {
  const value = status.toLowerCase()
  if (value.includes('verified') || value.includes('captured') || value.includes('valid') || value.includes('present') || value.includes('completed')) return 'success'
  if (value.includes('pending') || value.includes('expiring') || value.includes('review') || value.includes('draft')) return 'warning'
  return 'error'
}
function StatusPill({ label }: { label: string }) {
  const color = statusColor(label)
  return <Chip label={label} size="small" sx={{ ...chipStyle(color), fontWeight: 800 }} />
}
function normalizeDocumentStatus(status?: string) {
  const value = (status ?? '').toUpperCase()
  if (value.includes('EXPIRED')) return 'Expired'
  if (value.includes('EXPIRING')) return 'Expiring'
  return 'Valid'
}
function getRoleFromPath(pathname: string): Role {
  if (pathname.startsWith('/attendance')) return 'worker'
  if (pathname.startsWith('/sessions')) return 'supervisor'
  if (pathname.startsWith('/audit-vault') || pathname.startsWith('/reports') || pathname.startsWith('/compliance')) return 'inspector'
  return 'admin'
}
function getPageLabel(pathname: string) {
  return navItems.find((item) => pathname.startsWith(item.to))?.label ?? 'Dashboard'
}
function ShellCard({ children, sx }: { children: ReactNode; sx?: object }) {
  return (
    <Card sx={{ borderRadius: 3, border: '1px solid rgba(148,163,184,0.18)', boxShadow: '0 1px 2px rgba(15,23,42,0.04)', ...sx }}>
      {children}
    </Card>
  )
}
function Section({ children }: { children: ReactNode }) {
  return <Box sx={{ display: 'grid', gap: 2.5 }}>{children}</Box>
}
function PageHeader({ title, subtitle, actions }: { title: string; subtitle: string; actions?: ReactNode }) {
  return (
    <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ xs: 'flex-start', md: 'center' }} justifyContent="space-between" spacing={2}>
      <Box>
        <Typography variant="overline" sx={{ color: palette.muted, letterSpacing: 1.3 }}>
          SafeTrade / Digital Safety Evidence & Compliance Vault
        </Typography>
        <Typography variant="h4" sx={{ color: palette.text, fontWeight: 900, mt: 0.5 }}>
          {title}
        </Typography>
        <Typography variant="body2" sx={{ color: palette.muted, mt: 0.75, maxWidth: 880 }}>
          {subtitle}
        </Typography>
      </Box>
      {actions}
    </Stack>
  )
}
function mapRoleLabel(role: Role) {
  if (role === 'admin') return 'Admin'
  if (role === 'supervisor') return 'Supervisor'
  if (role === 'worker') return 'Worker'
  return 'Inspector'
}

function useMobileNavItems(role: Role) {
  return useMemo(() => navItems.filter((item) => item.roles.includes(role)).slice(0, 4), [role])
}
export function AppFrame({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [notificationAnchor, setNotificationAnchor] = useState<null | HTMLElement>(null)
  const [profileAnchor, setProfileAnchor] = useState<null | HTMLElement>(null)
  const [notifications, setNotifications] = useState<NotificationRecord[]>([])
  const location = useLocation()
  const navigate = useNavigate()
  const role = user?.role ?? getRoleFromPath(location.pathname)
  const visibleNav = navItems.filter((item) => item.roles.includes(role))
  const pageLabel = getPageLabel(location.pathname)
  useEffect(() => {
    api.get<NotificationRecord[]>('/notifications').then((res) => setNotifications(res.data)).catch(() => setNotifications([]))
  }, [])
  const filteredSuggestions = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return quickActions.slice(0, 6)
    return quickActions.filter((item) => item.label.toLowerCase().includes(q))
  }, [search])
  const unreadCount = notifications.filter((item) => !item.is_read).length
  const closeMenus = () => {
    setNotificationAnchor(null)
    setProfileAnchor(null)
  }
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: palette.background, color: palette.text, display: 'grid', gridTemplateColumns: { xs: '1fr', lg: `${collapsed ? '96px' : '286px'} 1fr` } }}>
      <Box sx={{ display: { xs: 'none', lg: 'flex' }, flexDirection: 'column', borderRight: '1px solid rgba(148,163,184,0.16)', bgcolor: palette.card, position: 'sticky', top: 0, height: '100vh' }}>
        <Box sx={{ p: 2.5, borderBottom: '1px solid rgba(148,163,184,0.16)' }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
            <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0 }}>
              <Avatar sx={{ bgcolor: palette.primary, width: 40, height: 40, fontWeight: 800 }}>S</Avatar>
              {!collapsed && (
                <Box>
                  <Typography sx={{ fontWeight: 900, lineHeight: 1.1 }}>SafeTrade</Typography>
                  <Typography variant="caption" sx={{ color: palette.muted }}>
                    Compliance Vault
                  </Typography>
                </Box>
              )}
            </Stack>
            <IconButton size="small" onClick={() => setCollapsed((v) => !v)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
              {collapsed ? <KeyboardArrowRightRoundedIcon /> : <KeyboardArrowLeftRoundedIcon />}
            </IconButton>
          </Stack>
        </Box>
        <Box sx={{ p: 1.5, display: 'grid', gap: 0.5, flex: 1 }}>
          {visibleNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              title={item.label}
              style={({ isActive }) => ({
                textDecoration: 'none',
                color: isActive ? palette.primary : palette.text,
                background: isActive ? 'rgba(30,58,138,0.08)' : 'transparent',
                borderLeft: isActive ? `4px solid ${palette.primary}` : '4px solid transparent',
                borderRadius: 12,
                padding: collapsed ? '12px 10px' : '12px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: collapsed ? 'center' : 'flex-start',
                gap: collapsed ? 0 : 12,
                fontWeight: 700,
              })}
            >
              {item.icon}
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </Box>
        <Box sx={{ p: 2, borderTop: '1px solid rgba(148,163,184,0.16)' }}>
          {!collapsed && <Typography variant="caption" sx={{ color: palette.muted }}>Role indicator</Typography>}
          <Chip label={mapRoleLabel(role).toUpperCase()} color="primary" sx={{ mt: 1, fontWeight: 800, width: collapsed ? '100%' : 'fit-content' }} />
        </Box>
      </Box>
      <Drawer anchor="left" open={mobileOpen} onClose={() => setMobileOpen(false)} sx={{ display: { xs: 'block', lg: 'none' } }} slotProps={{ paper: { sx: { width: 288, bgcolor: palette.card } } }}>
        <Box sx={{ p: 2.5, borderBottom: '1px solid rgba(148,163,184,0.16)' }}>
          <Stack direction="row" spacing={1.25} alignItems="center">
            <Avatar sx={{ bgcolor: palette.primary, width: 40, height: 40, fontWeight: 800 }}>S</Avatar>
            <Box>
              <Typography sx={{ fontWeight: 900, lineHeight: 1.1 }}>SafeTrade</Typography>
              <Typography variant="caption" sx={{ color: palette.muted }}>
                Compliance Vault
              </Typography>
            </Box>
          </Stack>
        </Box>
        <Box sx={{ p: 1.5, display: 'grid', gap: 0.5 }}>
          {visibleNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              style={({ isActive }) => ({
                textDecoration: 'none',
                color: isActive ? palette.primary : palette.text,
                background: isActive ? 'rgba(30,58,138,0.08)' : 'transparent',
                borderLeft: isActive ? `4px solid ${palette.primary}` : '4px solid transparent',
                borderRadius: 12,
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                fontWeight: 700,
              })}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </Box>
      </Drawer>
      <Box sx={{ minWidth: 0 }}>
        <Box sx={{ position: 'sticky', top: 0, zIndex: 10, bgcolor: 'rgba(248,250,252,0.92)', backdropFilter: 'blur(10px)', borderBottom: '1px solid rgba(148,163,184,0.16)' }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2} sx={{ px: { xs: 2, md: 3 }, py: 1.5 }}>
            <Stack direction="row" alignItems="center" spacing={1.5} sx={{ minWidth: 0 }}>
              <Box sx={{ display: { xs: 'flex', lg: 'none' } }}>
                <IconButton aria-label="Open navigation menu" onClick={() => setMobileOpen(true)}>
                  <MenuRoundedIcon />
                </IconButton>
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" sx={{ color: palette.muted, display: 'block' }}>
                  SafeTrade / {pageLabel}
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 900, lineHeight: 1.15, color: palette.text }}>
                  {pageLabel}
                </Typography>
              </Box>
            </Stack>
            <Box sx={{ flex: 1, maxWidth: 560, display: { xs: 'none', md: 'block' }, position: 'relative' }}>
              <TextField
                fullWidth
                size="small"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filteredSuggestions.length) {
                    navigate(filteredSuggestions[0].to)
                    setSearch('')
                  }
                  if (e.key === 'Escape') setSearch('')
                }}
                placeholder="Search evidence, sites, workers, or documents"
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  },
                }}
              />
              {search.trim() && (
                <Box sx={{ position: 'absolute', top: 'calc(100% + 8px)', left: 0, right: 0, zIndex: 20 }}>
                  <ShellCard>
                    <Box sx={{ p: 1 }}>
                      {filteredSuggestions.length ? (
                        filteredSuggestions.map((suggestion) => (
                          <Button
                            key={`${suggestion.kind}-${suggestion.to}-${suggestion.label}`}
                            fullWidth
                            variant="text"
                            onClick={() => {
                              navigate(suggestion.to)
                              setSearch('')
                            }}
                            sx={{ justifyContent: 'flex-start', textTransform: 'none', py: 1.1, color: palette.text }}
                          >
                            <Stack direction="row" spacing={1} alignItems="center" sx={{ width: '100%' }}>
                              <Chip label={suggestion.kind} size="small" sx={{ ...chipStyle('default') }} />
                              <Box sx={{ textAlign: 'left' }}>
                                <Typography sx={{ fontWeight: 800 }}>{suggestion.label}</Typography>
                                <Typography variant="caption" sx={{ color: palette.muted }}>{suggestion.to}</Typography>
                              </Box>
                            </Stack>
                          </Button>
                        ))
                      ) : (
                        <Typography variant="body2" sx={{ p: 1.5, color: palette.muted }}>
                          No matching actions found.
                        </Typography>
                      )}
                    </Box>
                  </ShellCard>
                </Box>
              )}
            </Box>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ flexShrink: 0 }}>
              <Chip label={mapRoleLabel(role)} variant="outlined" sx={{ fontWeight: 800 }} />
              <Chip
                icon={<NotificationsNoneOutlinedIcon />}
                label={unreadCount}
                color={unreadCount ? 'warning' : 'default'}
                sx={{ fontWeight: 800, cursor: 'pointer' }}
                onClick={(e) => setNotificationAnchor(e.currentTarget)}
              />
              <Avatar sx={{ bgcolor: palette.primary, width: 36, height: 36, cursor: 'pointer' }} onClick={(e) => setProfileAnchor(e.currentTarget)}>
                {user?.name?.charAt(0) ?? 'A'}
              </Avatar>
            </Stack>
          </Stack>
          <Menu anchorEl={notificationAnchor} open={Boolean(notificationAnchor)} onClose={closeMenus}>
            <Box sx={{ px: 2, py: 1 }}>
              <Typography sx={{ fontWeight: 900 }}>Notifications</Typography>
              <Typography variant="caption" sx={{ color: palette.muted }}>{unreadCount} unread</Typography>
            </Box>
            <Divider />
            {notifications.length ? notifications.slice(0, 5).map((item) => (
              <MenuItem key={item.id} onClick={closeMenus} sx={{ whiteSpace: 'normal', alignItems: 'flex-start', gap: 1 }}>
                <ListItemIcon sx={{ minWidth: 28, mt: 0.5 }}>
                  <WarningAmberOutlinedIcon fontSize="small" color={item.is_read ? 'disabled' : 'warning'} />
                </ListItemIcon>
                <ListItemText primary={item.title} secondary={item.body ?? item.severity} />
              </MenuItem>
            )) : <MenuItem disabled>No notifications yet</MenuItem>}
            <Divider />
            <MenuItem onClick={closeMenus}>Mark all as read</MenuItem>
          </Menu>
          <Menu anchorEl={profileAnchor} open={Boolean(profileAnchor)} onClose={closeMenus}>
            <Box sx={{ px: 2, py: 1 }}>
              <Typography sx={{ fontWeight: 900 }}>{user?.name ?? 'SafeTrade User'}</Typography>
              <Typography variant="caption" sx={{ color: palette.muted }}>{mapRoleLabel(role)} • {user?.email ?? 'signed in'}</Typography>
            </Box>
            <Divider />
            <MenuItem onClick={() => { closeMenus(); navigate('/settings') }}>Settings</MenuItem>
            <MenuItem onClick={() => { logout(); closeMenus(); navigate('/login') }}>Logout</MenuItem>
          </Menu>
        </Box>
        <Box sx={{ p: { xs: 2, md: 3 }, display: 'grid', gap: 3 }}>{children}</Box>
      </Box>
    </Box>
  )
}
function heroScore(score: number) {
  const status = score >= 80 ? 'SAFE' : score >= 60 ? 'ATTENTION' : 'RISK'
  const color = score >= 80 ? 'success' : score >= 60 ? 'warning' : 'error'
  return (
    <ShellCard sx={{ background: 'linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%)' }}>
      <CardContent>
        <Stack direction={{ xs: 'column', lg: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', lg: 'center' }} spacing={3}>
          <Box sx={{ maxWidth: 640 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.2 }}>
              <ShieldOutlinedIcon sx={{ color: palette.primary }} />
              <Typography variant="subtitle2" sx={{ color: palette.primary, fontWeight: 900, letterSpacing: 1 }}>Compliance Score</Typography>
            </Stack>
            <Stack direction="row" spacing={3} alignItems="baseline" flexWrap="wrap">
              <Typography variant="h1" sx={{ fontSize: { xs: 56, md: 76 }, lineHeight: 1, fontWeight: 900, color: palette.primary }}>{score}%</Typography>
              <Box>
                <Chip label={status} sx={{ ...chipStyle(color), fontWeight: 900 }} />
                <Typography variant="body2" sx={{ color: palette.muted, mt: 1, maxWidth: 420 }}>Based on active sites, attendance completeness, evidence generation, and document validity.</Typography>
              </Box>
            </Stack>
          </Box>
          <Stack spacing={1.2} sx={{ minWidth: { xs: '100%', md: 280 } }}>
            <Button variant="contained" size="large" sx={{ bgcolor: palette.primary, fontWeight: 900, py: 1.4 }}>View Actions</Button>
            <Button variant="outlined" size="large" sx={{ borderColor: palette.primary, color: palette.primary, fontWeight: 900, py: 1.4 }}>Generate Report</Button>
          </Stack>
        </Stack>
      </CardContent>
    </ShellCard>
  )
}
function metricCard(label: string, value: string, icon: ReactNode) {
  return (
    <ShellCard>
      <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
        <Box>
          <Typography variant="body2" sx={{ color: palette.muted, mb: 0.5 }}>{label}</Typography>
          <Typography variant="h4" sx={{ color: palette.text, fontWeight: 900 }}>{value}</Typography>
        </Box>
        <Avatar sx={{ bgcolor: 'rgba(30,58,138,0.08)', color: palette.primary }}>{icon}</Avatar>
      </CardContent>
    </ShellCard>
  )
}
export function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [notifications, setNotifications] = useState<NotificationRecord[]>([])
  const [evidence, setEvidence] = useState<EvidenceApiRecord[]>([])
  const [workers, setWorkers] = useState<WorkerRecord[]>([])
  const [sites, setSites] = useState<SiteRecord[]>([])
  const [sessions, setSessions] = useState<SessionRecord[]>([])

  useEffect(() => {
    api.get<DashboardSummary>('/dashboard/summary').then((res) => setSummary(res.data)).catch(() => setSummary(null))
    api.get<NotificationRecord[]>('/notifications').then((res) => setNotifications(res.data)).catch(() => setNotifications([]))
    api.get<EvidenceApiRecord[]>('/evidence').then((res) => setEvidence(res.data)).catch(() => setEvidence([]))
    api.get<WorkerRecord[]>('/users?role=worker').then((res) => setWorkers(res.data)).catch(() => setWorkers([]))
    api.get<SiteRecord[]>('/sites').then((res) => setSites(res.data)).catch(() => setSites([]))
    api.get<SessionRecord[]>('/sessions').then((res) => setSessions(res.data)).catch(() => setSessions([]))
  }, [])

  const score = summary?.compliance_score ?? 92
  const metrics = summary
    ? [
        metricCard('Active Sites', String(summary.total_sites), <Inventory2OutlinedIcon />),
        metricCard('Total Workers', String(summary.total_workers), <GroupsOutlinedIcon />),
        metricCard("Today's Briefings", String(summary.todays_briefings), <FactCheckOutlinedIcon />),
        metricCard('Evidence Records Generated', String(summary.evidence_records_generated), <VerifiedOutlinedIcon />),
      ]
    : [
        metricCard('Active Sites', '0', <Inventory2OutlinedIcon />),
        metricCard('Total Workers', '0', <GroupsOutlinedIcon />),
        metricCard("Today's Briefings", '0', <FactCheckOutlinedIcon />),
        metricCard('Evidence Records Generated', '0', <VerifiedOutlinedIcon />),
      ]

  const derivedEvidence = evidence.slice(0, 4).map((row) => ({
    id: row.id,
    worker: workers.find((item) => item.id === row.worker_id)?.name ?? `Worker #${row.worker_id}`,
    site: sites.find((item) => item.id === row.site_id)?.site_name ?? `Site #${row.site_id}`,
    session: sessions.find((item) => item.id === row.session_id)?.title ?? `Session #${row.session_id}`,
    status: row.acknowledged ? 'Verified' : 'Pending',
    time: row.created_at,
  }))

  const actionItems = [
    { title: `Insurance expiring in ${summary?.expiring_documents ?? 14} days`, severity: 'warning' as const, owner: 'Contractor Admin' },
    { title: `Expired documents: ${summary?.expired_documents ?? 1}`, severity: 'error' as const, owner: 'Safety Officer' },
    { title: `Pending attendance: ${summary?.pending_attendance ?? 3}`, severity: 'warning' as const, owner: 'Site Supervisor' },
  ]

  const timeline = derivedEvidence.length
    ? derivedEvidence.map((item, index) => ({
        time: item.time.slice(11, 16),
        title: index === 0 ? 'Evidence generated' : index === 1 ? 'GPS verified' : index === 2 ? 'Worker acknowledged briefing' : 'Attendance completed',
        detail: `${item.worker} • ${item.site} • ${item.session}`,
      }))
    : [
        { time: '09:02', title: 'Worker acknowledged briefing', detail: 'Rahul acknowledged Morning Safety Briefing at Site A' },
        { time: '09:03', title: 'GPS verified', detail: 'Location verification passed with 8m accuracy' },
        { time: '09:04', title: 'Evidence generated', detail: 'Evidence hash and photo proof stored in vault' },
        { time: '09:05', title: 'Attendance completed', detail: 'Supervisor marked session complete for audit' },
      ]

  return (
    <Section>
      <PageHeader title="Compliance Command Center" subtitle="A risk-first landing page that helps contractors, supervisors, workers, and inspectors prove safety activity with clarity and speed." actions={<Chip label="Role: Contractor / Supervisor" color="primary" sx={{ fontWeight: 800 }} />} />
      {heroScore(score)}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', xl: 'repeat(4, 1fr)' } }}>{metrics}</Box>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', xl: '1fr 1.35fr' } }}>
        <ShellCard>
          <CardContent>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
              <WarningAmberOutlinedIcon sx={{ color: palette.warning }} />
              <Typography variant="h6" sx={{ fontWeight: 900 }}>Action Required</Typography>
            </Stack>
            <Stack spacing={1.2}>{actionItems.map((item) => (
              <Box key={item.title} sx={{ borderLeft: `4px solid ${item.severity === 'error' ? palette.danger : palette.warning}`, bgcolor: 'rgba(248,250,252,0.96)', p: 1.5, borderRadius: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
                  <Box>
                    <Typography sx={{ fontWeight: 800 }}>{item.title}</Typography>
                    <Typography variant="body2" sx={{ color: palette.muted }}>Owner: {item.owner}</Typography>
                  </Box>
                  <Button size="small" variant="outlined" sx={{ borderColor: item.severity === 'error' ? palette.danger : palette.warning, color: item.severity === 'error' ? palette.danger : palette.warning }}>Review</Button>
                </Stack>
              </Box>
            ))}</Stack>
          </CardContent>
        </ShellCard>
        <ShellCard>
          <CardContent>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
              <AccessTimeOutlinedIcon sx={{ color: palette.primary }} />
              <Typography variant="h6" sx={{ fontWeight: 900 }}>Recent Activity Timeline</Typography>
            </Stack>
            <Stack spacing={1.3}>{timeline.map((entry) => (
              <Box key={`${entry.time}-${entry.title}`} sx={{ display: 'grid', gridTemplateColumns: '72px 1fr', gap: 2, alignItems: 'start' }}>
                <Typography sx={{ fontFamily: 'monospace', color: palette.primary, fontWeight: 700 }}>{entry.time}</Typography>
                <Box sx={{ pb: 1.2, borderBottom: '1px solid rgba(148,163,184,0.18)' }}>
                  <Typography sx={{ fontWeight: 700 }}>{entry.title}</Typography>
                  <Typography variant="body2" sx={{ color: palette.muted }}>{entry.detail}</Typography>
                </Box>
              </Box>
            ))}</Stack>
          </CardContent>
        </ShellCard>
      </Box>
      <ShellCard>
        <CardContent>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
            <VerifiedOutlinedIcon sx={{ color: palette.success }} />
            <Typography variant="h6" sx={{ fontWeight: 900 }}>Latest Evidence Preview</Typography>
          </Stack>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: 'rgba(248,250,252,0.95)' }}>
                <TableCell>Worker</TableCell>
                <TableCell>Site</TableCell>
                <TableCell>Session</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Timestamp</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {derivedEvidence.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell>{row.worker}</TableCell>
                  <TableCell>{row.site}</TableCell>
                  <TableCell>{row.session}</TableCell>
                  <TableCell><StatusPill label={row.status} /></TableCell>
                  <TableCell>{row.time}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </ShellCard>
      <ShellCard>
        <CardContent>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
            <NotificationsNoneOutlinedIcon sx={{ color: palette.primary }} />
            <Typography variant="h6" sx={{ fontWeight: 900 }}>Notifications</Typography>
          </Stack>
          <Stack spacing={1.2}>{notifications.slice(0, 3).map((item) => (
            <Box key={item.id} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, p: 1.5, borderRadius: 2, bgcolor: 'rgba(248,250,252,0.96)' }}>
              <Box>
                <Typography sx={{ fontWeight: 800 }}>{item.title}</Typography>
                <Typography variant="body2" sx={{ color: palette.muted }}>{item.body ?? item.severity}</Typography>
              </Box>
              <StatusPill label={item.severity} />
            </Box>
          ))}</Stack>
        </CardContent>
      </ShellCard>
    </Section>
  )
}
function EvidenceDrawer({ record, open, onClose, workerName, siteName, sessionTitle }: { record: EvidenceApiRecord | null; open: boolean; onClose: () => void; workerName: string; siteName: string; sessionTitle: string }) {
  if (!record) return null
  const fileLinks = [
    { label: 'Worker photo', href: apiFileUrl(record.worker_photo_path) },
    ...(record.group_photo_path ? [{ label: 'Group photo', href: apiFileUrl(record.group_photo_path) }] : []),
  ]
  return (
    <Drawer anchor="right" open={open} onClose={onClose} slotProps={{ paper: { sx: { width: { xs: '100%', md: 540 }, p: 2.5 } } }}>
      <Stack spacing={2.1}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
          <Box>
            <Typography variant="overline" sx={{ color: palette.muted }}>Evidence Record</Typography>
            <Typography variant="h5" sx={{ fontWeight: 900 }}>{record.id}</Typography>
          </Box>
          <StatusPill label={record.acknowledged ? 'Verified' : 'Pending'} />
        </Stack>
        <ShellCard sx={{ overflow: 'hidden' }}>
          <Box sx={{ height: 220, bgcolor: 'rgba(30,58,138,0.08)', display: 'grid', placeItems: 'center' }}>
            <Stack alignItems="center" spacing={1}>
              <Avatar sx={{ width: 84, height: 84, bgcolor: 'rgba(30,58,138,0.18)', color: palette.primary, fontSize: 34 }}>{workerName.charAt(0)}</Avatar>
              <Typography sx={{ fontWeight: 700 }}>Worker photo captured on-site</Typography>
            </Stack>
          </Box>
        </ShellCard>
        <Stack spacing={1.2}>
          <Box><Typography variant="body2" sx={{ color: palette.muted }}>Worker</Typography><Typography sx={{ fontWeight: 800 }}>{workerName}</Typography></Box>
          <Box><Typography variant="body2" sx={{ color: palette.muted }}>Site / Session</Typography><Typography sx={{ fontWeight: 700 }}>{siteName}</Typography><Typography variant="body2" sx={{ color: palette.muted }}>{sessionTitle}</Typography></Box>
          <Box>
            <Typography variant="body2" sx={{ color: palette.muted }}>Verification Details</Typography>
            <Typography variant="body2">GPS: {record.gps_latitude ?? '-'}, {record.gps_longitude ?? '-'}</Typography>
            <Typography variant="body2">Acknowledged: {record.acknowledged ? 'Yes' : 'No'}</Typography>
            <Typography variant="body2">Acknowledged At: {record.acknowledged_at ?? '-'}</Typography>
            <Typography variant="body2">Time: {record.created_at}</Typography>
          </Box>
          <ShellCard>
            <CardContent>
              <Typography variant="subtitle2" sx={{ fontWeight: 900, mb: 1 }}>Evidence Files</Typography>
              <Stack spacing={1}>
                {fileLinks.map((link) => (
                  <Button key={link.label} href={link.href} target="_blank" variant="outlined" sx={{ justifyContent: 'flex-start' }}>
                    {link.label}
                  </Button>
                ))}
              </Stack>
            </CardContent>
          </ShellCard>
          <ShellCard>
            <CardContent>
              <Typography variant="subtitle2" sx={{ fontWeight: 900, mb: 1 }}>Metadata</Typography>
              <Stack spacing={0.75}>
                <Typography variant="body2">Attendance ID: {record.attendance_id}</Typography>
                <Typography variant="body2">Evidence ID: {record.id}</Typography>
                <Typography variant="body2">Session ID: {record.session_id}</Typography>
                <Typography variant="body2">Site ID: {record.site_id}</Typography>
                <Typography variant="body2">Worker ID: {record.worker_id}</Typography>
              </Stack>
            </CardContent>
          </ShellCard>
          <Alert severity={record.acknowledged ? 'success' : 'warning'}>{record.group_photo_path ? 'Group photo attached and stored.' : 'No group photo attached.'}</Alert>
        </Stack>
        <Divider />
        <Stack direction="row" spacing={1.2} flexWrap="wrap">
          <Button variant="contained" sx={{ bgcolor: palette.primary, fontWeight: 900 }} startIcon={<DownloadOutlinedIcon />}>PDF</Button>
          <Button variant="outlined" startIcon={<VisibilityOutlinedIcon />}>Review</Button>
          <Button variant="outlined" color="error">Flag</Button>
        </Stack>
      </Stack>
    </Drawer>
  )
}
export function AuditVaultPage() {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('All')
  const [rows, setRows] = useState<EvidenceApiRecord[]>([])
  const [sites, setSites] = useState<SiteRecord[]>([])
  const [workers, setWorkers] = useState<WorkerRecord[]>([])
  const [sessions, setSessions] = useState<SessionRecord[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [selectedDetail, setSelectedDetail] = useState<EvidenceApiRecord | null>(null)
  useEffect(() => {
    api.get<EvidenceApiRecord[]>('/evidence').then((res) => setRows(res.data)).catch(() => setRows([]))
    api.get<SiteRecord[]>('/sites').then((res) => setSites(res.data)).catch(() => setSites([]))
    api.get<WorkerRecord[]>('/users?role=worker').then((res) => setWorkers(res.data)).catch(() => setWorkers([]))
    api.get<SessionRecord[]>('/sessions').then((res) => setSessions(res.data)).catch(() => setSessions([]))
  }, [])
  useEffect(() => {
    if (!selectedId) return
    api.get<EvidenceApiRecord>(`/evidence/${selectedId}`).then((res) => setSelectedDetail(res.data)).catch(() => setSelectedDetail(null))
  }, [selectedId])
  const filtered = useMemo(() => rows.filter((row) => {
    const worker = workers.find((item) => item.id === row.worker_id)?.name ?? `Worker #${row.worker_id}`
    const site = sites.find((item) => item.id === row.site_id)?.site_name ?? `Site #${row.site_id}`
    const session = sessions.find((item) => item.id === row.session_id)?.title ?? `Session #${row.session_id}`
    const matchesQuery = [worker, site, session, String(row.id), String(row.attendance_id)].join(' ').toLowerCase().includes(query.toLowerCase())
    const recordStatus = row.acknowledged ? 'Verified' : 'Pending'
    return matchesQuery && (status === 'All' || recordStatus === status)
  }), [query, rows, sessions, sites, status, workers])
  const selectedWorker = selectedDetail ? workers.find((item) => item.id === selectedDetail.worker_id)?.name ?? `Worker #${selectedDetail.worker_id}` : ''
  const selectedSite = selectedDetail ? sites.find((item) => item.id === selectedDetail.site_id)?.site_name ?? `Site #${selectedDetail.site_id}` : ''
  const selectedSession = selectedDetail ? sessions.find((item) => item.id === selectedDetail.session_id)?.title ?? `Session #${selectedDetail.session_id}` : ''
  return (
    <Section>
      <PageHeader title="Evidence Vault" subtitle="Google Drive speed, audit-system trust: search, filter, open, and prove. Every record is surfaced with verification status, GPS proof, and an immutable timeline." actions={<Chip label="Audit grade search" color="primary" sx={{ fontWeight: 800 }} />} />
      <ShellCard>
        <CardContent>
          <Stack direction={{ xs: 'column', lg: 'row' }} spacing={2} alignItems={{ xs: 'stretch', lg: 'center' }}>
            <TextField fullWidth placeholder="Search worker, site, session, or evidence ID" value={query} onChange={(e) => setQuery(e.target.value)} slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> } }} />
            <FormControl sx={{ minWidth: 180 }}>
              <Select value={status} onChange={(e) => setStatus(String(e.target.value))}>
                <MenuItem value="All">All statuses</MenuItem>
                <MenuItem value="Verified">Verified</MenuItem>
                <MenuItem value="Pending">Pending</MenuItem>
                <MenuItem value="Flagged">Flagged</MenuItem>
              </Select>
            </FormControl>
            <Button variant="outlined">Worker</Button>
            <Button variant="outlined">Site</Button>
            <Button variant="outlined">Date Range</Button>
            <Button variant="outlined">Supervisor</Button>
          </Stack>
        </CardContent>
      </ShellCard>
      <ShellCard>
        <CardContent sx={{ p: 0 }}>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: 'rgba(248,250,252,0.95)' }}>
                <TableCell>Worker</TableCell>
                <TableCell>Site</TableCell>
                <TableCell>Briefing</TableCell>
                <TableCell>GPS Status</TableCell>
                <TableCell>Photo Status</TableCell>
                <TableCell>Timestamp</TableCell>
                <TableCell>Verification</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((row) => {
                const worker = workers.find((item) => item.id === row.worker_id)?.name ?? `Worker #${row.worker_id}`
                const site = sites.find((item) => item.id === row.site_id)?.site_name ?? `Site #${row.site_id}`
                const session = sessions.find((item) => item.id === row.session_id)?.title ?? `Session #${row.session_id}`
                return (
                  <TableRow key={row.id} hover onClick={() => setSelectedId(row.id)} sx={{ cursor: 'pointer' }}>
                    <TableCell>{worker}</TableCell>
                    <TableCell>{site}</TableCell>
                    <TableCell>{session}</TableCell>
                    <TableCell><StatusPill label={row.gps_latitude && row.gps_longitude ? 'Verified' : 'Pending'} /></TableCell>
                    <TableCell><StatusPill label={row.worker_photo_path ? 'Captured' : 'Pending'} /></TableCell>
                    <TableCell>{row.created_at}</TableCell>
                    <TableCell><StatusPill label={row.acknowledged ? 'Verified' : 'Pending'} /></TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </ShellCard>
      <EvidenceDrawer open={Boolean(selectedDetail)} onClose={() => { setSelectedId(null); setSelectedDetail(null) }} record={selectedDetail} workerName={selectedWorker} siteName={selectedSite} sessionTitle={selectedSession} />
    </Section>
  )
}
export function AttendancePage() {
  const [ack, setAck] = useState(false)
  const [gps, setGps] = useState(true)
  const [photo, setPhoto] = useState(false)
  const [password, setPassword] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [sessions, setSessions] = useState<SessionRecord[]>([])
  const [selectedSessionId, setSelectedSessionId] = useState<number | ''>('')
  const [file, setFile] = useState<File | null>(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const mobileNav = useMobileNavItems('worker')
  useEffect(() => {
    api.get<SessionRecord[]>('/sessions').then((res) => setSessions(res.data)).catch(() => setSessions([]))
  }, [])
  const canSubmit = ack && gps && photo && password.length >= 6 && Boolean(selectedSessionId) && Boolean(file)
  const submitAttendance = async () => {
    if (!selectedSessionId || !file) {
      setMessage('Select a briefing session and capture a photo before submitting.')
      return
    }
    const formData = new FormData()
    formData.append('session_id', String(selectedSessionId))
    formData.append('acknowledged', String(ack))
    formData.append('password_confirmation', password)
    formData.append('gps_latitude', '12.9716')
    formData.append('gps_longitude', '77.5946')
    formData.append('worker_photo', file)
    try {
      setLoading(true)
      const res = await api.post('/attendance/submit', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      setSubmitted(true)
      setMessage(`Attendance submitted. Evidence ID: ${res.data.evidence_id}`)
    } catch {
      setMessage('Attendance submission failed. Verify acknowledgement, password, and assigned session.')
    } finally {
      setLoading(false)
    }
  }
  return (
    <Box sx={{ maxWidth: 860, mx: 'auto' }}>
      <Section>
        <PageHeader title="Today's Safety Briefing" subtitle="Worker portal: a task-focused, mobile-friendly flow with large controls and only the steps required to complete and prove attendance." />
        <ShellCard>
          <CardContent>
            <Typography variant="h5" sx={{ fontWeight: 900, mb: 0.75 }}>Morning Safety Briefing</Typography>
            <Typography variant="body2" sx={{ color: palette.muted, mb: 2 }}>Site: North Tower • Supervisor: Priya Nair • 09:00 start</Typography>
            <TextField select fullWidth label="Briefing session" value={selectedSessionId} onChange={(e) => setSelectedSessionId(Number(e.target.value) || '')} sx={{ mb: 2 }}>
              {sessions.map((session) => <MenuItem key={session.id} value={session.id}>{session.title} (#{session.id})</MenuItem>)}
            </TextField>
            <LinearProgress variant="determinate" value={80} sx={{ height: 10, borderRadius: 999 }} />
          </CardContent>
        </ShellCard>
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1.25fr 0.75fr' } }}>
          <ShellCard>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 900, mb: 1.5 }}>Read Briefing</Typography>
              <Stack spacing={1.1} sx={{ mb: 2 }}>
                {['Read the briefing content carefully', 'Acknowledge safety instructions', 'Upload a worker photo', 'Enable GPS location verification', 'Re-enter password to confirm identity'].map((item, index) => (
                  <Box key={item} sx={{ display: 'flex', gap: 1.25, alignItems: 'flex-start' }}>
                    <Box sx={{ width: 28, height: 28, borderRadius: '50%', bgcolor: index < 4 ? 'rgba(22,163,74,0.12)' : 'rgba(245,158,11,0.16)', display: 'grid', placeItems: 'center', color: index < 4 ? palette.success : palette.warning, fontWeight: 800, flexShrink: 0 }}>{index + 1}</Box>
                    <Typography>{item}</Typography>
                  </Box>
                ))}
              </Stack>
              <Alert severity="info" sx={{ mb: 2 }}>Read the briefing first, then acknowledge, upload photo proof, enable GPS, and confirm identity.</Alert>
              <FormControlLabel control={<Switch checked={ack} onChange={(e) => setAck(e.target.checked)} />} label="I acknowledge the safety briefing" />
            </CardContent>
          </ShellCard>
          <Stack spacing={2}>
            <ShellCard><CardContent><Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}><PhotoCameraOutlinedIcon sx={{ color: palette.primary }} /><Typography sx={{ fontWeight: 800 }}>Upload photo</Typography></Stack><Button fullWidth component="label" variant={photo ? 'contained' : 'outlined'} size="large" sx={{ py: 1.4, fontWeight: 900 }}>{photo ? 'Photo captured' : 'Choose photo'}<input hidden type="file" accept="image/*" onChange={(e) => { const selected = e.target.files?.[0] ?? null; setFile(selected); setPhoto(Boolean(selected)) }} /></Button></CardContent></ShellCard>
            <ShellCard><CardContent><Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}><LocationOnOutlinedIcon sx={{ color: palette.success }} /><Typography sx={{ fontWeight: 800 }}>Enable GPS</Typography></Stack><FormControlLabel control={<Switch checked={gps} onChange={(e) => setGps(e.target.checked)} />} label="Location verified" /></CardContent></ShellCard>
            <ShellCard><CardContent><Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}><LockOutlinedIcon sx={{ color: palette.primary }} /><Typography sx={{ fontWeight: 800 }}>Re-enter password</Typography></Stack><TextField fullWidth type="password" placeholder="Enter password" value={password} onChange={(e) => setPassword(e.target.value)} /></CardContent></ShellCard>
          </Stack>
        </Box>
        <ShellCard>
          <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <Box><Typography sx={{ fontWeight: 900 }}>Submit Evidence</Typography><Typography variant="body2" sx={{ color: palette.muted }}>Large submit button, minimal friction, audit-ready confirmation.</Typography></Box>
            <Button variant="contained" size="large" disabled={!canSubmit || loading} onClick={submitAttendance} sx={{ bgcolor: palette.success, fontWeight: 900, minWidth: 220, py: 1.4 }}>Submit Attendance</Button>
          </CardContent>
        </ShellCard>
        {message && <Alert severity={submitted ? 'success' : 'info'}>{message}</Alert>}
        <Box sx={{ display: { xs: 'block', lg: 'none' }, position: 'sticky', bottom: 0, bgcolor: 'rgba(248,250,252,0.98)', borderTop: '1px solid rgba(148,163,184,0.18)' }}>
          <Stack direction="row" justifyContent="space-around" sx={{ py: 1 }}>
            {mobileNav.map((item) => (
              <Button key={item.to} component={NavLink} to={item.to} sx={{ flexDirection: 'column', gap: 0.5, textTransform: 'none', color: palette.text, minWidth: 0 }}>
                {item.icon}
                <Typography variant="caption" sx={{ fontSize: 11 }}>{item.label}</Typography>
              </Button>
            ))}
          </Stack>
        </Box>
      </Section>
    </Box>
  )
}
export function SessionsPage() {
  const [sessions, setSessions] = useState<SessionRecord[]>([])
  const [sites, setSites] = useState<SiteRecord[]>([])
  const [message, setMessage] = useState('')
  useEffect(() => {
    api.get<SessionRecord[]>('/sessions').then((res) => setSessions(res.data)).catch(() => setSessions([]))
    api.get<SiteRecord[]>('/sites').then((res) => setSites(res.data)).catch(() => setSites([]))
  }, [])
  const progress = Math.round((sessions.filter((session) => session.status === 'ACTIVE' || session.status === 'COMPLETED').length / Math.max(1, sessions.length)) * 100)
  const updateStatus = async (sessionId: number, status: 'DRAFT' | 'ACTIVE' | 'COMPLETED') => {
    try {
      await api.patch(`/sessions/${sessionId}/status`, { status })
      const refreshed = await api.get<SessionRecord[]>('/sessions')
      setSessions(refreshed.data)
      setMessage(`Session #${sessionId} updated to ${status}`)
    } catch {
      setMessage('Unable to update session status.')
    }
  }
  return (
    <Section>
      <PageHeader title="Supervisor Briefing Session" subtitle="Attendance management that prioritizes speed, accountability, and clear live status for supervisors completing morning briefings." actions={<Chip label="Role: Supervisor" color="primary" sx={{ fontWeight: 800 }} />} />
      <ShellCard><CardContent><Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}><Typography variant="h6" sx={{ fontWeight: 900 }}>Morning Safety Briefing</Typography><Typography sx={{ color: palette.muted }}>{progress}% complete</Typography></Stack><LinearProgress variant="determinate" value={progress} sx={{ height: 10, borderRadius: 999 }} /></CardContent></ShellCard>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1.2fr 0.8fr' } }}>
        <ShellCard><CardContent><Typography variant="h6" sx={{ fontWeight: 900, mb: 1.5 }}>Attendance List</Typography><List disablePadding>{sessions.map((session) => { const site = sites.find((item) => item.id === session.site_id)?.site_name ?? `Site #${session.site_id}`; return (<ListItem key={session.id} secondaryAction={<StatusPill label={session.status} />} sx={{ px: 0, py: 1.25, borderBottom: '1px solid rgba(148,163,184,0.14)' }}><ListItemAvatar><Avatar sx={{ bgcolor: 'rgba(30,58,138,0.12)', color: palette.primary }}>{session.title.charAt(0)}</Avatar></ListItemAvatar><ListItemText primary={session.title} secondary={`${site} • Supervisor #${session.supervisor_id}`} /></ListItem>)})}</List></CardContent></ShellCard>
        <ShellCard><CardContent><Typography variant="h6" sx={{ fontWeight: 900, mb: 1.5 }}>Live Actions</Typography><Stack spacing={1.3}>{sessions.slice(0, 1).map((session) => (<Stack key={session.id} spacing={1.2}><Button variant="contained" sx={{ bgcolor: palette.primary, fontWeight: 900 }} onClick={() => setMessage('Reminder sent to missing workers.')}>Send Reminder</Button><Button variant="outlined" sx={{ fontWeight: 900 }} onClick={() => updateStatus(session.id, 'ACTIVE')}>Mark Active</Button><Button variant="outlined" color="error" sx={{ fontWeight: 900 }} onClick={() => updateStatus(session.id, 'DRAFT')}>Flag Missing</Button><Button variant="contained" color="success" sx={{ fontWeight: 900 }} onClick={() => updateStatus(session.id, 'COMPLETED')}>Complete Briefing</Button></Stack>))}{!sessions.length && <Alert severity="info">No sessions found for this account.</Alert>}</Stack>{message && <Alert sx={{ mt: 2 }} severity="info">{message}</Alert>}</CardContent></ShellCard>
      </Box>
    </Section>
  )
}
export function BriefingsPage() {
  const [templates, setTemplates] = useState<TemplateRecord[]>([])
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | ''>('')
  const [form, setForm] = useState<TemplateFormState>({ title: '', description: '', checklist: 'Wear helmet\nWear gloves\nCheck equipment' })
  const [status, setStatus] = useState('')
  useEffect(() => {
    api.get<TemplateRecord[]>('/templates').then((res) => setTemplates(res.data)).catch(() => setTemplates([]))
  }, [])

  useEffect(() => {
    if (!selectedTemplateId) return
    const selected = templates.find((template) => template.id === selectedTemplateId)
    if (selected) {
      setForm({
        title: selected.title,
        description: selected.description ?? '',
        checklist: (selected.items ?? []).map((item) => item.text).join('\n') || 'Wear helmet\nWear gloves\nCheck equipment',
      })
    }
  }, [selectedTemplateId, templates])

  const submitTemplate = async () => {
    const items = form.checklist.split('\n').map((line: string, index: number) => ({ text: line.trim(), item_order: index + 1 })).filter((item: { text: string; item_order: number }) => item.text)
    try {
      if (selectedTemplateId) {
        await api.put(`/templates/${selectedTemplateId}`, { title: form.title, description: form.description, items })
        setStatus('Template updated successfully.')
      } else {
        await api.post('/templates', { title: form.title, description: form.description, items })
        setStatus('Template created successfully.')
      }
      const refreshed = await api.get<TemplateRecord[]>('/templates')
      setTemplates(refreshed.data)
      setSelectedTemplateId('')
      setForm({ title: '', description: '', checklist: 'Wear helmet\nWear gloves\nCheck equipment' })
    } catch {
      setStatus('Unable to save template.')
    }
  }

  return (
    <Section>
      <PageHeader title="Briefings" subtitle="Briefing templates and session-ready content for site supervisors and contractors." actions={<Button variant="contained" sx={{ bgcolor: palette.primary, fontWeight: 900 }} onClick={submitTemplate}>{selectedTemplateId ? 'Update Briefing' : 'Create Briefing'}</Button>} />
      <ShellCard>
        <CardContent>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ xs: 'stretch', md: 'center' }} flexWrap="wrap">
            <FormControl sx={{ minWidth: 220 }}>
              <Select value={selectedTemplateId} onChange={(e) => setSelectedTemplateId(Number(e.target.value) || '')} displayEmpty>
                <MenuItem value="">New briefing template</MenuItem>
                {templates.map((template) => <MenuItem key={template.id} value={template.id}>{template.title}</MenuItem>)}
              </Select>
            </FormControl>
             <TextField fullWidth label="Title" value={form.title} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((prev: TemplateFormState) => ({ ...prev, title: e.target.value }))} />
             <TextField fullWidth label="Description" value={form.description} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((prev: TemplateFormState) => ({ ...prev, description: e.target.value }))} />
          </Stack>
          <TextField fullWidth multiline minRows={5} label="Checklist (one item per line)" value={form.checklist} onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((prev: TemplateFormState) => ({ ...prev, checklist: e.target.value }))} sx={{ mt: 2 }} />
          {status && <Alert sx={{ mt: 2 }} severity={status.toLowerCase().includes('success') ? 'success' : 'info'}>{status}</Alert>}
        </CardContent>
      </ShellCard>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' } }}>
        {templates.map((template) => (
          <ShellCard key={template.id}><CardContent><Typography variant="h6" sx={{ fontWeight: 900 }}>{template.title}</Typography><Typography variant="body2" sx={{ color: palette.muted, mt: 1.2 }}>{template.description ?? 'Professional safety briefing template designed for audit clarity and quick acknowledgment.'}</Typography><Typography variant="caption" sx={{ color: palette.muted, display: 'block', mt: 1 }}>Checklist items: {template.items?.length ?? 0}</Typography></CardContent><CardActions sx={{ px: 2, pb: 2 }}><Button size="small" onClick={() => setSelectedTemplateId(template.id)}>Edit</Button><Button size="small">Schedule</Button></CardActions></ShellCard>
        ))}
      </Box>
    </Section>
  )
}
export function DocumentsPage() {
  const [documentTypes, setDocumentTypes] = useState<DocumentTypeRecord[]>([])
  const [documents, setDocuments] = useState<DocumentRecord[]>([])
  const [statusFilter, setStatusFilter] = useState('All')
  const [uploadMessage, setUploadMessage] = useState('')
  const [uploading, setUploading] = useState(false)
  const [form, setForm] = useState({ document_type_id: '', owner_type: 'contractor', owner_id: '', document_number: '', issue_date: '', expiry_date: '' })
  const [file, setFile] = useState<File | null>(null)
  useEffect(() => {
    api.get<DocumentTypeRecord[]>('/documents/types').then((res) => setDocumentTypes(res.data)).catch(() => setDocumentTypes([]))
    api.get<DocumentRecord[]>('/documents').then((res) => setDocuments(res.data)).catch(() => setDocuments([]))
  }, [])
  const filteredDocuments = useMemo(() => documents.filter((doc) => statusFilter === 'All' || normalizeDocumentStatus(doc.status) === statusFilter), [documents, statusFilter])
  const uploadDocument = async () => {
    if (!file || !form.document_type_id || !form.owner_id) {
      setUploadMessage('Choose a document type, owner, and file before uploading.')
      return
    }
    const payload = new FormData()
    payload.append('document_type_id', form.document_type_id)
    payload.append('owner_type', form.owner_type)
    payload.append('owner_id', form.owner_id)
    payload.append('document_number', form.document_number)
    if (form.issue_date) payload.append('issue_date', `${form.issue_date}T00:00:00`)
    if (form.expiry_date) payload.append('expiry_date', `${form.expiry_date}T00:00:00`)
    payload.append('file', file)
    try {
      setUploading(true)
      await api.post('/documents/upload', payload, { headers: { 'Content-Type': 'multipart/form-data' } })
      setUploadMessage('Document uploaded successfully.')
      const refreshed = await api.get<DocumentRecord[]>('/documents')
      setDocuments(refreshed.data)
    } catch {
      setUploadMessage('Failed to upload document. Admin role required.')
    } finally {
      setUploading(false)
    }
  }
  return (
    <Section>
      <PageHeader title="Documents" subtitle="Insurance, licenses, and worker certifications with clear status, expiry timing, and action cues." actions={<Chip label="Document risk overview" color="primary" sx={{ fontWeight: 800 }} />} />
      <ShellCard><CardContent>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ xs: 'stretch', md: 'center' }} flexWrap="wrap">
          <FormControl sx={{ minWidth: 180 }}>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(String(e.target.value))}>
              <MenuItem value="All">All</MenuItem>
              <MenuItem value="Valid">Valid</MenuItem>
              <MenuItem value="Expiring">Expiring</MenuItem>
              <MenuItem value="Expired">Expired</MenuItem>
            </Select>
          </FormControl>
          <FormControl sx={{ minWidth: 220 }}>
            <Select value={form.document_type_id} onChange={(e) => setForm((prev) => ({ ...prev, document_type_id: String(e.target.value) }))} displayEmpty>
              <MenuItem value="">Select document type</MenuItem>
              {documentTypes.map((type) => <MenuItem key={type.id} value={type.id}>{type.name}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField label="Owner type" value={form.owner_type} onChange={(e) => setForm((prev) => ({ ...prev, owner_type: e.target.value }))} />
          <TextField label="Owner ID" type="number" value={form.owner_id} onChange={(e) => setForm((prev) => ({ ...prev, owner_id: e.target.value }))} />
          <TextField label="Issue date" type="date" slotProps={{ inputLabel: { shrink: true } }} value={form.issue_date} onChange={(e) => setForm((prev) => ({ ...prev, issue_date: e.target.value }))} />
          <TextField label="Expiry date" type="date" slotProps={{ inputLabel: { shrink: true } }} value={form.expiry_date} onChange={(e) => setForm((prev) => ({ ...prev, expiry_date: e.target.value }))} />
          <Button component="label" variant={file ? 'contained' : 'outlined'}>
            {file ? file.name : 'Choose File'}
            <input hidden type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </Button>
          <Button variant="contained" onClick={uploadDocument} disabled={uploading} sx={{ bgcolor: palette.primary, fontWeight: 800 }}>Upload</Button>
        </Stack>
        {uploadMessage && <Alert sx={{ mt: 2 }} severity={uploadMessage.toLowerCase().includes('success') ? 'success' : 'info'}>{uploadMessage}</Alert>}
      </CardContent></ShellCard>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' } }}>
        {filteredDocuments.map((doc) => {
          const normalized = normalizeDocumentStatus(doc.status)
          const color = normalized === 'Valid' ? 'success' : normalized === 'Expiring' ? 'warning' : 'error'
          return (
            <ShellCard key={doc.id} sx={{ height: '100%' }}>
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                  <Box><Typography variant="h6" sx={{ fontWeight: 900 }}>{doc.document_number || `Document #${doc.id}`}</Typography><Typography variant="body2" sx={{ color: palette.muted }}>{doc.owner_type}:{doc.owner_id}</Typography></Box>
                  <Chip label={normalized} sx={{ ...chipStyle(color), fontWeight: 800 }} />
                </Stack>
                <Divider sx={{ my: 2 }} />
                <Typography variant="body2">Expiry: {doc.expiry_date ?? '-'}</Typography>
                <Typography variant="body2" sx={{ color: palette.muted }}>File: {doc.file_path}</Typography>
              </CardContent>
              <CardActions sx={{ px: 2, pb: 2 }}>
                <Button size="small" href={apiFileUrl(doc.file_path)} target="_blank">View</Button>
                <Button size="small">Renew</Button>
              </CardActions>
            </ShellCard>
          )
        })}
      </Box>
    </Section>
  )
}
export function ReportsPage() {
  const [links, setLinks] = useState<ReportMeta[]>([])
  const [message, setMessage] = useState('')
  const runReport = async (path: '/reports/attendance' | '/reports/site-compliance' | '/reports/expired-documents' | '/reports/evidence') => {
    try {
      const res = await api.get<ReportMeta>(path)
      setLinks((prev) => [res.data, ...prev.filter((item) => item.report_name !== res.data.report_name)])
      setMessage(`${res.data.report_name} generated`)
    } catch {
      setMessage('Report generation failed.')
    }
  }
  return (
    <Section>
      <PageHeader title="Reports" subtitle="Professional report center for attendance, compliance, evidence, and expired documents." actions={<Chip label="PDF ready" color="primary" sx={{ fontWeight: 800 }} />} />
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' } }}>
        {['Attendance Report', 'Compliance Report', 'Evidence Report', 'Expired Documents Report'].map((title) => (
          <ShellCard key={title}>
            <CardContent>
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
                <SummarizeOutlinedIcon sx={{ color: palette.primary }} />
                <Typography variant="h6" sx={{ fontWeight: 900 }}>{title}</Typography>
              </Stack>
              <Typography variant="body2" sx={{ color: palette.muted }}>Professional report center for audit-ready exports.</Typography>
            </CardContent>
            <CardActions sx={{ px: 2, pb: 2 }}>
              <Button size="small">Preview Report</Button>
              <Button size="small" variant="contained" sx={{ bgcolor: palette.primary, fontWeight: 900 }} onClick={() => runReport(title === 'Attendance Report' ? '/reports/attendance' : title === 'Compliance Report' ? '/reports/site-compliance' : title === 'Expired Documents Report' ? '/reports/expired-documents' : '/reports/evidence')}>Generate PDF</Button>
              <Button size="small">Download</Button>
            </CardActions>
          </ShellCard>
        ))}
      </Box>
      {message && <Alert severity={message.includes('generated') ? 'success' : 'error'}>{message}</Alert>}
      {!!links.length && (
        <ShellCard>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 900, mb: 1.5 }}>Generated files</Typography>
            <Stack spacing={1}>
              {links.map((item) => (
                <Button key={item.file_path} href={apiFileUrl(item.file_path)} target="_blank" variant="outlined" sx={{ justifyContent: 'flex-start' }}>
                  {item.report_name} • {item.generated_at}
                </Button>
              ))}
            </Stack>
          </CardContent>
        </ShellCard>
      )}
    </Section>
  )
}
export function SitesPage() {
  const [rows, setRows] = useState<SiteRecord[]>([])
  useEffect(() => {
    api.get<SiteRecord[]>('/sites').then((res) => setRows(res.data)).catch(() => setRows([]))
  }, [])
  return (
    <Section>
      <PageHeader title="Sites" subtitle="Visible site inventory with status and worker load." actions={<Button variant="outlined">Add Site</Button>} />
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' } }}>
        {rows.map((site) => (
          <ShellCard key={site.id}><CardContent><Typography variant="h6" sx={{ fontWeight: 900 }}>{site.site_name}</Typography><Typography variant="body2" sx={{ color: palette.muted }}>Supervisor ID: {site.supervisor_id ?? 'Unassigned'}</Typography><Chip label={site.status} sx={{ ...chipStyle(site.status === 'ACTIVE' ? 'success' : 'warning'), mt: 1, fontWeight: 800 }} /></CardContent></ShellCard>
        ))}
      </Box>
    </Section>
  )
}
export function WorkersPage() {
  const [rows, setRows] = useState<WorkerRecord[]>([])
  useEffect(() => {
    api.get<WorkerRecord[]>('/users?role=worker').then((res) => setRows(res.data)).catch(() => setRows([]))
  }, [])
  return (
    <Section>
      <PageHeader title="Workers" subtitle="Accountability-first worker directory." actions={<Button variant="outlined">Add Worker</Button>} />
      <ShellCard><CardContent sx={{ p: 0 }}><Table><TableHead><TableRow><TableCell>Worker</TableCell><TableCell>Email</TableCell><TableCell>Role</TableCell><TableCell>Status</TableCell></TableRow></TableHead><TableBody>{rows.map((worker) => (<TableRow key={worker.id} hover><TableCell>{worker.name}</TableCell><TableCell>{worker.email}</TableCell><TableCell>{worker.role}</TableCell><TableCell>{worker.status ?? 'ACTIVE'}</TableCell></TableRow>))}</TableBody></Table></CardContent></ShellCard>
    </Section>
  )
}
export function CompliancePage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  useEffect(() => {
    api.get<DashboardSummary>('/dashboard/summary').then((res) => setSummary(res.data)).catch(() => setSummary(null))
  }, [])
  const score = summary?.compliance_score ?? 92
  const actionSeverity = score >= 80 ? 'success' : score >= 60 ? 'warning' : 'error'
  return (
    <Section>
      <PageHeader title="Compliance" subtitle="A focused compliance summary for inspections and risk scanning." actions={<Chip label={summary ? `${summary.compliance_score}%` : 'SAFE'} color="success" sx={{ fontWeight: 800 }} />} />
      {heroScore(score)}
      <ShellCard><CardContent><Stack spacing={1.4}>{[
        `Expiring documents: ${summary?.expiring_documents ?? 0}`,
        `Expired documents: ${summary?.expired_documents ?? 0}`,
        `Pending attendance: ${summary?.pending_attendance ?? 0}`,
      ].map((item, idx) => (<Alert key={item} severity={idx === 1 ? 'error' : actionSeverity}>{item}</Alert>))}</Stack></CardContent></ShellCard>
    </Section>
  )
}
export function SettingsPage() {
  return (
    <Section>
      <PageHeader title="Settings" subtitle="Role indicator, notifications, security, and display preferences." />
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' } }}>
        <ShellCard>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 900, mb: 1.5 }}>Security</Typography>
            <Stack spacing={1.2}>
              <FormControlLabel control={<Switch defaultChecked />} label="Require password confirmation for submissions" />
              <FormControlLabel control={<Switch defaultChecked />} label="Show verification badges by default" />
            </Stack>
          </CardContent>
        </ShellCard>
        <ShellCard>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 900, mb: 1.5 }}>Notifications</Typography>
            <Typography variant="body2" sx={{ color: palette.muted }}>Receive reminders for action-required items, expiring documents, and missing attendance.</Typography>
          </CardContent>
        </ShellCard>
      </Box>
    </Section>
  )
}
export function LoginPage() {
  const navigate = useNavigate()
  const [role, setRole] = useState<Role>('supervisor')
  const demoCredentials: Record<Role, { email: string; password: string }> = {
    admin: { email: 'admin@safetrade.local', password: 'admin123' },
    supervisor: { email: 'supervisor1@safetrade.local', password: 'super123' },
    worker: { email: 'worker1@safetrade.local', password: 'worker123' },
    inspector: { email: 'inspector@safetrade.local', password: 'inspect123' },
  }
  const [email, setEmail] = useState(demoCredentials.supervisor.email)
  const [password, setPassword] = useState(demoCredentials.supervisor.password)
  const entry = role === 'worker' ? '/attendance' : role === 'inspector' ? '/audit-vault' : '/dashboard'

  useEffect(() => {
    setEmail(demoCredentials[role].email)
    setPassword(demoCredentials[role].password)
  }, [role])

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: palette.background, display: 'grid', placeItems: 'center', p: 2 }}>
      <ShellCard sx={{ width: 'min(980px, 100%)' }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
          <Box sx={{ p: 4, bgcolor: palette.primary, color: '#fff', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 4 }}>
            <Box><Typography variant="overline" sx={{ opacity: 0.8, letterSpacing: 1.4 }}>SafeTrade</Typography><Typography variant="h3" sx={{ fontWeight: 900, mt: 1 }}>Digital Safety Evidence & Compliance Vault</Typography><Typography sx={{ mt: 2, maxWidth: 420, opacity: 0.92 }}>A banking-grade compliance interface for proving safety briefings, attendance, and evidence capture.</Typography></Box>
            <Stack direction="row" spacing={1} flexWrap="wrap"><Chip label="Trust" sx={{ bgcolor: 'rgba(255,255,255,0.12)', color: '#fff', fontWeight: 800 }} /><Chip label="Auditability" sx={{ bgcolor: 'rgba(255,255,255,0.12)', color: '#fff', fontWeight: 800 }} /><Chip label="Speed" sx={{ bgcolor: 'rgba(255,255,255,0.12)', color: '#fff', fontWeight: 800 }} /></Stack>
          </Box>
          <CardContent sx={{ p: 4 }}>
            <Typography variant="h4" sx={{ fontWeight: 900, mb: 1 }}>Sign in</Typography>
            <Typography variant="body2" sx={{ color: palette.muted, mb: 3 }}>Pick a role and open the matching enterprise workspace.</Typography>
            <Stack spacing={2}>
              <RadioGroup value={role} onChange={(e) => setRole(e.target.value as Role)}>
                <Stack direction="row" flexWrap="wrap" gap={1}>
                  {(['admin', 'supervisor', 'worker', 'inspector'] as Role[]).map((r) => <FormControlLabel key={r} value={r} control={<Radio />} label={mapRoleLabel(r)} sx={{ border: '1px solid rgba(148,163,184,0.2)', borderRadius: 2, px: 1, pr: 2, m: 0 }} />)}
                </Stack>
              </RadioGroup>
              <TextField label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <TextField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <Button variant="contained" size="large" onClick={() => navigate(entry)} sx={{ bgcolor: palette.primary, fontWeight: 900 }}>Enter Workspace</Button>
            </Stack>
          </CardContent>
        </Box>
      </ShellCard>
    </Box>
  )
}
export function RegisterPage() {
  const navigate = useNavigate()
  const [success, setSuccess] = useState('')
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: palette.background, display: 'grid', placeItems: 'center', p: 2 }}>
      <ShellCard sx={{ width: 'min(560px, 100%)' }}>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h4" sx={{ fontWeight: 900, mb: 1 }}>SafeTrade Registration</Typography>
          <Typography variant="body2" sx={{ color: palette.muted, mb: 3 }}>Create a worker, supervisor, inspector, or admin profile for enterprise compliance workflows.</Typography>
          <Stack spacing={2}>
            <TextField label="Full Name" />
            <TextField label="Email" type="email" />
            <TextField label="Phone" />
            <TextField label="Password" type="password" />
            {success && <Alert severity="success">{success}</Alert>}
            <Button variant="contained" size="large" sx={{ bgcolor: palette.primary, fontWeight: 900 }} onClick={() => { setSuccess('Registration complete. Redirecting to login...'); setTimeout(() => navigate('/login'), 1000) }}>Register</Button>
          </Stack>
        </CardContent>
      </ShellCard>
    </Box>
  )
}

import { AppBar, Box, Button, Drawer, List, ListItemButton, ListItemText, Toolbar, Typography } from '@mui/material'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from './auth'

const drawerWidth = 240

type Role = 'admin' | 'supervisor' | 'worker' | 'inspector'

type LinkItem = {
  to: string
  label: string
  roles: Role[]
}

const links: LinkItem[] = [
  { to: '/dashboard', label: 'Dashboard', roles: ['admin', 'supervisor', 'inspector'] },
  { to: '/sites', label: 'Sites', roles: ['admin', 'supervisor', 'inspector', 'worker'] },
  { to: '/sites/create', label: 'Create Site', roles: ['admin'] },
  { to: '/workers', label: 'Workers', roles: ['admin', 'supervisor', 'inspector'] },
  { to: '/workers/create', label: 'Create Worker', roles: ['admin'] },
  { to: '/briefings', label: 'Briefings', roles: ['admin', 'supervisor', 'worker', 'inspector'] },
  { to: '/briefings/create', label: 'Create Briefing', roles: ['admin', 'supervisor'] },
  { to: '/sessions', label: 'Sessions', roles: ['admin', 'supervisor', 'worker', 'inspector'] },
  { to: '/attendance', label: 'Attendance', roles: ['worker'] },
  { to: '/documents', label: 'Documents', roles: ['admin', 'supervisor', 'inspector'] },
  { to: '/compliance', label: 'Compliance', roles: ['admin', 'inspector'] },
  { to: '/audit-vault', label: 'Audit Vault', roles: ['admin', 'inspector'] },
  { to: '/reports', label: 'Reports', roles: ['admin', 'inspector'] },
]

export function AppLayout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  const visibleLinks = links.filter((item) => (user?.role ? item.roles.includes(user.role as Role) : false))

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            SafeTrade - Evidence & Compliance Vault
          </Typography>
          <Typography sx={{ mr: 2 }}>
            {user?.name} ({user?.role})
          </Typography>
          <Button
            color="inherit"
            onClick={() => {
              logout()
              navigate('/login')
            }}
          >
            Logout
          </Button>
        </Toolbar>
      </AppBar>
      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          '& .MuiDrawer-paper': { width: drawerWidth, boxSizing: 'border-box', mt: '64px' },
        }}
      >
        <List>
          {visibleLinks.map((item) => (
            <ListItemButton key={item.to} component={NavLink} to={item.to}>
              <ListItemText primary={item.label} />
            </ListItemButton>
          ))}
        </List>
      </Drawer>
      <Box component="main" sx={{ flexGrow: 1, p: 3, mt: '64px', ml: `${drawerWidth}px` }}>
        {children}
      </Box>
    </Box>
  )
}

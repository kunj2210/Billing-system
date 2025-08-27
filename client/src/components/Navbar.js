import React, { useState } from 'react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Container,
  Tooltip,
  useMediaQuery,
  useTheme,
  IconButton,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Receipt as ReceiptIcon,
  People as PeopleIcon,
  Inventory as InventoryIcon,
  Menu as MenuIcon,
  Store as StoreIcon,
} from '@mui/icons-material';

const navItems = [
  { text: 'Dashboard', icon: <DashboardIcon />, path: '/' },
  { text: 'Bills', icon: <ReceiptIcon />, path: '/bills' },
  { text: 'Customers', icon: <PeopleIcon />, path: '/customers' },
  { text: 'Products', icon: <InventoryIcon />, path: '/products' },
];

function Navbar() {
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const drawer = (
    <Box onClick={handleDrawerToggle} sx={{ textAlign: 'center' }}>
      <Box sx={{ 
        p: 3, 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: theme.palette.background.gradient,
        color: 'white'
      }}>
        <StoreIcon sx={{ mr: 1.5, fontSize: 28 }} />
        <Typography variant="h5" component="div" fontWeight="700">
          R.K TEX FEB
        </Typography>
      </Box>
      <Divider />
      <List>
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <ListItem 
              key={item.text} 
              component={RouterLink} 
              to={item.path}
              sx={{
                backgroundColor: isActive ? 'rgba(99, 102, 241, 0.08)' : 'transparent',
                borderLeft: isActive ? `4px solid ${theme.palette.primary.main}` : '4px solid transparent',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                my: 0.5,
                borderRadius: '0 8px 8px 0',
                mx: 1,
                '&:hover': {
                  backgroundColor: 'rgba(99, 102, 241, 0.12)',
                  transform: 'translateX(4px)'
                },
              }}
            >
              <ListItemIcon 
                sx={{ 
                  color: isActive ? theme.palette.primary.main : theme.palette.text.primary,
                  minWidth: 40
                }}
              >
                {item.icon}
              </ListItemIcon>
              <ListItemText 
                primary={item.text} 
                primaryTypographyProps={{ 
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? theme.palette.primary.main : theme.palette.text.primary,
                  fontSize: '0.95rem'
                }} 
              />
            </ListItem>
          );
        })}
      </List>
    </Box>
  );

  return (
    <AppBar 
      position="sticky" 
      elevation={0}
      sx={{ 
        backgroundColor: 'white', 
        borderBottom: '1px solid rgba(0, 0, 0, 0.05)',
        color: theme.palette.text.primary,
        backdropFilter: 'blur(20px)',
        background: 'rgba(255, 255, 255, 0.9)',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
        transition: 'all 0.3s ease'
      }}
    >
      <Container maxWidth="xl">
        <Toolbar disableGutters sx={{ py: 1 }}>
          {isMobile ? (
            <>
              <IconButton
                color="inherit"
                aria-label="open drawer"
                edge="start"
                onClick={handleDrawerToggle}
                sx={{ 
                  mr: 2,
                  transition: 'transform 0.2s',
                  '&:hover': { transform: 'rotate(10deg)' } 
                }}
              >
                <MenuIcon />
              </IconButton>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Box 
                  sx={{ 
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: theme.palette.background.gradient,
                    color: 'white',
                    width: 36,
                    height: 36,
                    borderRadius: '10px',
                    mr: 1.5,
                    transition: 'transform 0.3s',
                    '&:hover': { transform: 'rotate(5deg) scale(1.05)' }
                  }}
                >
                  <StoreIcon fontSize="small" />
                </Box>
                <Typography
                  variant="h6"
                  noWrap
                  component="div"
                  sx={{ 
                    flexGrow: 1, 
                    fontWeight: 700,
                    background: theme.palette.background.gradient,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    letterSpacing: '0.5px'
                  }}
                >
                  R.K TEX FEB
                </Typography>
              </Box>
              <Drawer
                variant="temporary"
                open={mobileOpen}
                onClose={handleDrawerToggle}
                ModalProps={{
                  keepMounted: true, // Better open performance on mobile
                }}
                sx={{
                  display: { xs: 'block', md: 'none' },
                  '& .MuiDrawer-paper': { boxSizing: 'border-box', width: 240 },
                }}
              >
                {drawer}
              </Drawer>
            </>
          ) : (
            <>
              <Box sx={{ display: 'flex', alignItems: 'center', mr: 4 }}>
                <Box 
                  sx={{ 
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: theme.palette.background.gradient,
                    color: 'white',
                    width: 40,
                    height: 40,
                    borderRadius: '12px',
                    mr: 2,
                    transition: 'transform 0.3s',
                    '&:hover': { transform: 'rotate(5deg) scale(1.05)' }
                  }}
                >
                  <StoreIcon />
                </Box>
                <Typography
                  variant="h6"
                  noWrap
                  component="div"
                  sx={{ 
                    fontWeight: 700,
                    background: theme.palette.background.gradient,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    letterSpacing: '0.5px'
                  }}
                >
                  R.K TEX FEB
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 1, ml: 'auto' }}>
                {navItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <Tooltip key={item.text} title={item.text} arrow>
                      <Button
                        component={RouterLink}
                        to={item.path}
                        color={isActive ? 'primary' : 'inherit'}
                        startIcon={item.icon}
                        sx={{
                          fontWeight: isActive ? 600 : 500,
                          position: 'relative',
                          overflow: 'hidden',
                          '&:hover': {
                            backgroundColor: 'rgba(99, 102, 241, 0.08)',
                            transform: 'translateY(-2px)',
                          },
                          '&::after': {
                            content: '""',
                            position: 'absolute',
                            bottom: 0,
                            left: '50%',
                            width: isActive ? '80%' : '0%',
                            height: '3px',
                            backgroundColor: theme.palette.primary.main,
                            transition: 'all 0.3s ease',
                            transform: 'translateX(-50%)',
                            borderRadius: '3px 3px 0 0',
                          },
                          '&:hover::after': {
                            width: '80%',
                          },
                        }}
                      >
                        {item.text}
                      </Button>
                    </Tooltip>
                  );
                })}
              </Box>
            </>
          )}
        </Toolbar>
      </Container>
    </AppBar>
  );
}

export default Navbar;
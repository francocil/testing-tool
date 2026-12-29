import { useRef, useEffect } from "react";

import {

  Drawer,

  List,

  ListItemButton,

  ListItemIcon,

  ListItemText,

  Toolbar,

  Box,

  useTheme,

  Tooltip,

  ListSubheader,

  Divider,

} from "@mui/material";

import DashboardIcon from "@mui/icons-material/Dashboard";

import AssignmentIcon from "@mui/icons-material/Assignment";

import DashboardCustomizeIcon from "@mui/icons-material/DashboardCustomize";

import PeopleIcon from "@mui/icons-material/People";

import PersonIcon from "@mui/icons-material/Person";

import SecurityIcon from "@mui/icons-material/Security";

import SettingsIcon from "@mui/icons-material/Settings";
import SmartToyIcon from "@mui/icons-material/SmartToy";

import PaletteIcon from "@mui/icons-material/Palette";

import BarChartIcon from "@mui/icons-material/BarChart";

import LayersIcon from "@mui/icons-material/Layers";
import BugReportIcon from "@mui/icons-material/BugReport";

import { useNavigate, useLocation } from "react-router-dom";

import usePermission from "/src/hooks/usePermission";



const drawerWidth = 240;

const collapsedWidth = 70;



export default function Sidebar({ open, onOpen, onClose }) {

  const theme = useTheme();

  const navigate = useNavigate();

  const location = useLocation();

  const { can, hasRole } = usePermission();

  const isDark = theme.palette.mode === "dark";



  const hoverTimeoutRef = useRef(null);



  const handleMouseEnter = () => {

    if (hoverTimeoutRef.current) {

      clearTimeout(hoverTimeoutRef.current);

      hoverTimeoutRef.current = null;

    }

    if (!open && onOpen) {

      onOpen();

    }

  };



  const handleMouseLeave = () => {

    if (hoverTimeoutRef.current) {

      clearTimeout(hoverTimeoutRef.current);

    }

    hoverTimeoutRef.current = setTimeout(() => {

      if (onClose) {

        onClose();

      }

    }, 180);

  };



  useEffect(() => {

    return () => {

      if (hoverTimeoutRef.current) {

        clearTimeout(hoverTimeoutRef.current);

      }

    };

  }, []);



  const handleItemClick = (path) => {

    if (hoverTimeoutRef.current) {

      clearTimeout(hoverTimeoutRef.current);

      hoverTimeoutRef.current = null;

    }

    navigate(path);

    if (onClose) {

      onClose();

    }

  };





  // Sidebar neutro en ambos modos: omite el color de fondo de la paleta
  const glassBackground = isDark
    ? "rgba(10, 10, 10, 0.85)"
    : "rgba(255, 255, 255, 0.80)";

  // Omite el color secundario/acento en ambos modos: usa siempre el Primario (con contraste WCAG)
  const getItemColor = (isActive) => {
    const primaryReadable = theme.palette.custom?.sidebarText || theme.palette.primary.main;
    if (isActive) {
      return primaryReadable;
    }
    return primaryReadable;
  };



  const sections = [

    {

      title: "General",

      items: [

        {

          label: "Dashboard",

          icon: <DashboardIcon />,

          path: "/",

        },

      ],

    },

    {

      title: "Gestión",

      items: [

        {

          label: "Proyectos",

          icon: <AssignmentIcon />,

          path: "/proyectos",

          permiso: "proyecto_ver_todos",

        },

        {

          label: "Casos Fallidos",

          icon: <BugReportIcon />,

          path: "/casos-fallidos",

          permiso: "caso_ver_modulo",

        },

        {

          label: "Reporte de Calidad",

          icon: <BarChartIcon />,

          path: "/reportes/global",

          permiso: "reporte_calidad_ver",

        },

        {

          label: "Gestión de APIs",

          icon: <LayersIcon />,

          path: "/apis",

          permiso: "api_ver",

        },

      ],

    },

    {

      title: "Administración",

      items: [

        {

          label: "Dash. Administración",

          icon: <DashboardCustomizeIcon />,

          path: "/admin",

          permiso: "seguridad_permiso_ver",

        },

        {

          label: "Agentes",

          icon: <PeopleIcon />,

          path: "/administracion/agentes",

          permiso: "seguridad_usuario_ver",

        },

        {

          label: "Usuarios",

          icon: <PersonIcon />,

          path: "/administracion/usuarios",

          permiso: "seguridad_usuario_ver",

        },

        {

          label: "Roles",

          icon: <SecurityIcon />,

          path: "/administracion/roles",

          permiso: "seguridad_rol_ver",

        },

        {

          label: "Configuración",

          icon: <SettingsIcon />,

          path: "/administracion/parametros",

          permiso: "parametro_ver",

        },

        {

          label: "Perfiles de Bots",

          icon: <SmartToyIcon />,

          path: "/administracion/perfiles-bots",

          permiso: "ejecucion_ver_todos",

        },

        {

          label: "Configuración Visual",

          icon: <PaletteIcon />,

          path: "/administracion/apariencia",
          permiso: "apariencia_ver",
        },

      ],

    },

  ];



  const isVisible = (item) => {

    if (item.permiso && !can(item.permiso)) return false;

    if (item.permisos) {

      const ok = item.permisos.some((p) => can(p));

      if (!ok) return false;

    }

    if (item.roles?.length) {

      const ok = item.roles.some((r) => hasRole(r));

      if (!ok) return false;

    }

    return true;

  };



  return (

    <Drawer

      variant="permanent"

      onMouseEnter={handleMouseEnter}

      onMouseLeave={handleMouseLeave}

      sx={{

        position: "fixed",

        height: "100vh",

        width: open ? drawerWidth : collapsedWidth,

        flexShrink: 0,

        whiteSpace: "nowrap",

        transition: "width 0.3s ease",

        zIndex: (theme) => theme.zIndex.appBar - 1,

        "& .MuiDrawer-paper": {

          width: open ? drawerWidth : collapsedWidth,

          transition: "width 0.3s ease",

          overflowX: "hidden",

          background: glassBackground,

          backdropFilter: "blur(12px)",

          WebkitBackdropFilter: "blur(12px)",

          borderRight: `1px solid ${theme.palette.divider}`,

          display: "flex",

          flexDirection: "column",
          fontFamily: theme.typography.fontFamily,

        },

      }}

    >

      <Toolbar />

      <Box sx={{ overflow: "auto", flexGrow: 1 }}>

        {sections.map((section) => {

          const visibleItems = section.items.filter(isVisible);

          if (visibleItems.length === 0) return null;



          const subheaderComponent = open ? (

            <ListSubheader

              sx={{

                bgcolor: "transparent",

                color: theme.palette.primary.main,
                fontFamily: theme.typography.fontFamily,
                letterSpacing: 0.5,

                fontWeight: 700,

                fontSize: "0.9rem",

              }}

            >

              {section.title}

            </ListSubheader>

          ) : null;



          return (

            <List key={section.title} subheader={subheaderComponent}>

              {visibleItems.map((item) => {

                const isActive =

                  location.pathname === item.path ||

                  (item.path !== "/" && location.pathname.startsWith(item.path));



                const itemColor = getItemColor(isActive);



                const button = (

                  <ListItemButton

                    key={`btn-${item.path}`}

                    onClick={() => handleItemClick(item.path)}

                    selected={isActive}

                    sx={{

                      px: open ? 2 : 1,

                      justifyContent: open ? "flex-start" : "center",

                      position: "relative",

                      transition: "all 0.3s ease",

                      "&.Mui-selected": {

                        backgroundColor: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 92, 162, 0.08)",

                      },

                      "&.Mui-selected::before": {

                        content: '""',

                        position: "absolute",

                        left: 0,

                        top: 0,

                        bottom: 0,

                        width: "4px",

                        backgroundColor: theme.palette.custom?.sidebarText || theme.palette.primary.main,
                        borderRadius: "0 4px 4px 0",

                        transition: "all 0.3s ease",

                      },

                    }}

                  >

                    <ListItemIcon

                      sx={{

                        minWidth: open ? 40 : "auto",

                        justifyContent: "center",

                        color: itemColor,

                      }}

                    >

                      {item.icon}

                    </ListItemIcon>

                    {open && (

                      <ListItemText

                        primary={item.label}

                        primaryTypographyProps={{

                          fontSize: "0.9rem",

                          fontWeight: isActive ? 700 : 500,

                          color: itemColor,
                          fontFamily: theme.typography.fontFamily,

                        }}

                      />

                    )}

                  </ListItemButton>

                );



                if (open) return button;



                return (

                  <Tooltip

                    key={`tip-${item.path}`}

                    title={item.label}

                    placement="right"

                  >

                    {button}

                  </Tooltip>

                );

              })}

            </List>

          );

        })}

      </Box>

      <Divider />

      <Box sx={{ p: 2, textAlign: "center", opacity: 0.9 }}>

        <img

          src="/EscudoTucuman.png"

          alt="Escudo Tucumán"

          style={{

            height: open ? "auto" : "30px",

            maxHeight: "30px",

            width: "auto",

            objectFit: "contain",

            transition: "all 0.3s ease",

            display: "block",

            margin: "0 auto",

          }}

        />

      </Box>

    </Drawer>

  );

}


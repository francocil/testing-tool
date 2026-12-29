import React from "react";

import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "../pages/Login/Login";

import Dashboard from "../pages/dashboard/Dashboard";

import Unauthorized from "../pages/unauthorized/Unauthorized";

import AuthGuard from "../guards/AuthGuard";

import PermissionGuard from "../guards/PermissionGuard";

import AppLayout from "../components/layout/AppLayout";



// ADMINISTRACIÓN

import AdminDashboard from "../pages/administracion/AdminDashboard";

import Agentes from "../pages/administracion/Agentes";

import Parametros from "../pages/administracion/Parametros";
import PerfilesBots from "../pages/administracion/PerfilesBots";

import ConfiguracionVisual from "../pages/administracion/ConfiguracionVisual";

import AuditoriaPage from "../pages/administracion/AuditoriaPage";

import UsuariosPage from "../pages/administracion/UsuariosPage";

import RolesPage from "../pages/administracion/RolesPage";



// PROYECTOS

import ProjectList from "../pages/proyectos/ProjectList";

import ProjectForm from "../pages/proyectos/ProjectForm";

import ProjectDetail from "../pages/proyectos/ProjectDetail";

import ProjectQualityPage from "../pages/proyectos/ProjectQualityPage";



// MÓDULOS

import ModuleForm from "../pages/modulos/ModuleForm";

import ModuleDetail from "../pages/modulos/ModuleDetail";



// CASOS DE PRUEBA

import CaseList from "../pages/casos/CaseList";

import CaseForm from "../pages/casos/CaseForm";

import CaseDetail from "../pages/casos/CaseDetail";

import FailedCasesPage from "../pages/casos/FailedCasesPage";



// PASOS

import StepDetail from "../components/steps/StepDetail";



// EJECUCIÓN

import CaseExecution from "../pages/casos/CaseExecution";

import EjecucionCreatePage from "../pages/ejecuciones/EjecucionCreatePage";



// APIs

import ApiList from "../pages/apis/ApiList";

import ApiForm from "../pages/apis/ApiForm";

import ApiDetail from "../pages/apis/ApiDetail";

import ApiTester from "../pages/apis/ApiTester";



// RECUPERACIÓN

import ForgotPassword from "../pages/Login/ForgotPassword";

import ResetPassword from "../pages/Login/ResetPassword";



// EJECUCIONES

import EjecucionesPage from "../pages/ejecuciones/EjecucionesPage";



// RANKING DE REPORTES GLOBAL

import GlobalQualityPage from "../pages/proyectos/GlobalQualityPage";

import GlobalSessionTimeout from "../components/common/GlobalSessionTimeout";



const AppRouter = () => {

  return (

    <BrowserRouter>

      {/* Control global de expiración de sesión e inactividad (TIME_SESSION) */}

      <GlobalSessionTimeout />

      <Routes>

        {/* RUTAS PÚBLICAS */}

        <Route path="/login" element={<Login />} />

        <Route path="/unauthorized" element={<Unauthorized />} />

        <Route path="/recuperar" element={<ForgotPassword />} />

        <Route path="/reset-password" element={<ResetPassword />} />



        {/* DASHBOARD CENTRAL (Acceso para cualquier usuario autenticado) */}

        <Route

          path="/"

          element={

            <AuthGuard>

              <AppLayout>

                <Dashboard />

              </AppLayout>

            </AuthGuard>

          }

        />



        {/* ADMINISTRACIÓN Y SEGURIDAD */}

        <Route

          path="/admin"

          element={

            <AuthGuard>

              <PermissionGuard permiso="seguridad_permiso_ver">

                <AppLayout>

                  <AdminDashboard />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        {/* RUTA DE AUDITORÍA PRINCIPAL */}

        <Route

          path="/admin/auditoria"

          element={

            <AuthGuard>

              <PermissionGuard permiso="auditoria_ver">

                <AppLayout>

                  <AuditoriaPage />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        {/* ALIAS INSTITUCIONAL DE AUDITORÍA (SDD-06) */}

        <Route

          path="/administracion/auditoria"

          element={

            <AuthGuard>

              <PermissionGuard permiso="auditoria_ver">

                <AppLayout>

                  <AuditoriaPage />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/administracion/agentes"

          element={

            <AuthGuard>

              <PermissionGuard permiso="seguridad_usuario_ver">

                <AppLayout>

                  <Agentes />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/administracion/usuarios"

          element={

            <AuthGuard>

              <PermissionGuard permiso="seguridad_usuario_ver">

                <AppLayout>

                  <UsuariosPage />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/administracion/roles"

          element={

            <AuthGuard>

              <PermissionGuard permiso="seguridad_rol_ver">

                <AppLayout>

                  <RolesPage />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/administracion/parametros"

          element={

            <AuthGuard>

              <PermissionGuard permiso="parametro_ver">

                <AppLayout>

                  <Parametros />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/administracion/perfiles-bots"

          element={

            <AuthGuard>

              <PermissionGuard permiso="ejecucion_ver_todos">

                <AppLayout>

                  <PerfilesBots />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/administracion/apariencia"

          element={

            <AuthGuard>

              <PermissionGuard permiso="apariencia_ver">

                <AppLayout>

                  <ConfiguracionVisual />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        {/* GESTIÓN DE PROYECTOS */}

        <Route

          path="/proyectos"

          element={

            <AuthGuard>

              <PermissionGuard permiso="proyecto_ver_todos">

                <AppLayout>

                  <ProjectList />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/proyectos/crear"

          element={

            <AuthGuard>

              <PermissionGuard permiso="proyecto_crear">

                <AppLayout>

                  <ProjectForm />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/proyectos/:id"

          element={

            <AuthGuard>

              <PermissionGuard permiso="proyecto_ver_todos">

                <AppLayout>

                  <ProjectDetail />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/proyectos/:id/editar"

          element={

            <AuthGuard>

              <PermissionGuard permiso="proyecto_editar">

                <AppLayout>

                  <ProjectForm />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/proyectos/:id/calidad"

          element={

            <AuthGuard>

              <PermissionGuard permiso="reporte_calidad_ver">

                <AppLayout>

                  <ProjectQualityPage />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        {/* MÓDULOS */}

        <Route

          path="/proyectos/:id/modulos/crear"

          element={

            <AuthGuard>

              <PermissionGuard permiso="modulo_crear">

                <AppLayout>

                  <ModuleForm />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/proyectos/:id/modulos/:moduloId"

          element={

            <AuthGuard>

              <PermissionGuard permiso="modulo_ver">

                <AppLayout>

                  <ModuleDetail />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/proyectos/:id/modulos/:moduloId/editar"

          element={

            <AuthGuard>

              <PermissionGuard permiso="modulo_editar">

                <AppLayout>

                  <ModuleForm />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        {/* CASOS DE PRUEBA */}

        <Route

          path="/proyectos/:id/modulos/:moduloId/casos"

          element={

            <AuthGuard>

              <PermissionGuard permiso="caso_ver_modulo">

                <AppLayout>

                  <CaseList />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        {/* CASOS DE PRUEBA FALLIDOS (DESARROLLADOR / QA) */}
        <Route
          path="/casos-fallidos"
          element={
            <AuthGuard>
              <PermissionGuard permiso="caso_ver_modulo">
                <AppLayout>
                  <FailedCasesPage />
                </AppLayout>
              </PermissionGuard>
            </AuthGuard>
          }
        />

        <Route

          path="/proyectos/:id/modulos/:moduloId/casos/crear"

          element={

            <AuthGuard>

              <PermissionGuard permiso="caso_crear">

                <AppLayout>

                  <CaseForm />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/proyectos/:id/modulos/:moduloId/casos/:casoId"

          element={

            <AuthGuard>

              <PermissionGuard permiso="caso_ver_modulo">

                <AppLayout>

                  <CaseDetail />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/proyectos/:id/modulos/:moduloId/casos/:casoId/editar"

          element={

            <AuthGuard>

              <PermissionGuard permiso="caso_editar">

                <AppLayout>

                  <CaseForm />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        {/* EJECUCIÓN Y PASOS */}

        <Route

          path="/proyectos/:id/modulos/:moduloId/casos/:casoId/ejecucion/:ejecucionId?"

          element={

            <AuthGuard>

              <PermissionGuard permiso="ejecucion_ejecutar">

                <AppLayout>

                  <CaseExecution />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        {/* ALIAS (plural) usado por CaseExecution y enlaces del historial */}

        <Route

          path="/proyectos/:id/modulos/:moduloId/casos/:casoId/ejecuciones/:ejecucionId"

          element={

            <AuthGuard>

              <PermissionGuard permiso="ejecucion_ejecutar">

                <AppLayout>

                  <CaseExecution />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/proyectos/:id/modulos/:moduloId/casos/:casoId/pasos/:pasoId"

          element={

            <AuthGuard>

              <PermissionGuard permiso="paso_ver_caso">

                <AppLayout>

                  <StepDetail />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        {/* ALIAS SIN MODULO ID PARA COMPATIBILIDAD DIRECTA */}

        <Route

          path="/proyectos/:id/casos/:casoId"

          element={

            <AuthGuard>

              <PermissionGuard permiso="caso_ver_modulo">

                <AppLayout>

                  <CaseDetail />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/proyectos/:id/casos/:casoId/pasos/:pasoId"

          element={

            <AuthGuard>

              <PermissionGuard permiso="paso_ver_caso">

                <AppLayout>

                  <StepDetail />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        {/* GESTIÓN GLOBAL DE EJECUCIONES */}

        <Route

          path="/ejecuciones"

          element={

            <AuthGuard>

              <PermissionGuard permiso="ejecucion_ver_todos">

                <AppLayout>

                  <EjecucionesPage />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/ejecuciones/crear"

          element={

            <AuthGuard>

              <PermissionGuard permiso="ejecucion_crear">

                <AppLayout>

                  <EjecucionCreatePage />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        {/* APIs REGISTRADAS */}

        <Route

          path="/apis"

          element={

            <AuthGuard>

              <PermissionGuard permiso="api_ver">

                <AppLayout>

                  <ApiList />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/apis/nueva"

          element={

            <AuthGuard>

              <PermissionGuard permiso="api_crear">

                <AppLayout>

                  <ApiForm />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/apis/:apiId"

          element={

            <AuthGuard>

              <PermissionGuard permiso="api_ver">

                <AppLayout>

                  <ApiDetail />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/apis/:apiId/editar"

          element={

            <AuthGuard>

              <PermissionGuard permiso="api_editar">

                <AppLayout>

                  <ApiForm />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route

          path="/apis/tester"

          element={

            <AuthGuard>

              <PermissionGuard permiso="api_probar">

                <AppLayout>

                  <ApiTester />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        {/* RANKING DE REPORTES GLOBAL */}

        <Route

          path="/reportes/global"

          element={

            <AuthGuard>

              <PermissionGuard permiso="reporte_calidad_ver">

                <AppLayout>

                  <GlobalQualityPage />

                </AppLayout>

              </PermissionGuard>

            </AuthGuard>

          }

        />



        <Route path="*" element={<Unauthorized />} />

      </Routes>

    </BrowserRouter>

  );

};



export default AppRouter;


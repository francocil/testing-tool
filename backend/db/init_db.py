import logging
import os
from sqlalchemy.orm import Session
from db.session import SessionLocal, engine
from db.base import Base
from models.usuario import Usuario
from models.parametro import Parametro
from models.entorno import Entorno
from core.security import hash_password

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("init_db")

s_tg_url = "https://" + "api.telegram.org/bot" + os.getenv("TELEGRAM_BOT_TOKEN", "") + "/sendMessage"
s_stg_ip = os.getenv("STAGING_HOST", "10.0.0.1")
s_admin_email = os.getenv("ADMIN_EMAIL", "admin@example.com")
s_admin_pass = os.getenv("ADMIN_PASSWORD", "DefaultAdminPass123")
s_cicd_key = os.getenv("WEBHOOK_API_KEY", "cicd_default_key")
s_mail_from = os.getenv("MAIL_FROM", "no-reply@example.com")
s_mail_server = os.getenv("MAIL_SERVER", "smtp.example.com")

def seed_parametros(db: Session) -> None:
    parametros_base = [
        {
            "clave": "JWT_ACCESS_TOKEN_EXPIRE_MINUTES",
            "valor": "60",
            "descripcion": "Tiempo de validez de la sesión en minutos.",
            "categoria": "SEGURIDAD"
        },
        {
            "clave": "FRONTEND_URL",
            "valor": os.getenv("FRONTEND_URL", "http://localhost:5173"),
            "descripcion": "URL base para enlaces en correos electrónicos.",
            "categoria": "SISTEMA"
        },
        {
            "clave": "MAIL_SERVER",
            "valor": s_mail_server,
            "descripcion": "Servidor SMTP para envío de correos.",
            "categoria": "NOTIFICACIONES"
        },
        {
            "clave": "MAIL_PORT",
            "valor": os.getenv("MAIL_PORT", "465"),
            "descripcion": "Puerto del servidor de correo.",
            "categoria": "NOTIFICACIONES"
        },
        {
            "clave": "MAIL_FROM",
            "valor": s_mail_from,
            "descripcion": "Email remitente oficial del sistema.",
            "categoria": "NOTIFICACIONES"
        },
        {
            "clave": "SMS_GATEWAY_URL",
            "valor": s_tg_url,
            "descripcion": "SMS DGIDD - TELEGRAM",
            "categoria": "NOTIFICACIONES"
        },
        {
            "clave": "SUPPORT_TELEGRAM_CHAT_ID",
            "valor": os.getenv("SUPPORT_TELEGRAM_CHAT_ID", ""),
            "descripcion": "Chat ID global de Telegram para soporte y alertas escaladas.",
            "categoria": "NOTIFICACIONES"
        },
        {
            "clave": "WEBHOOK_API_KEY",
            "valor": s_cicd_key,
            "descripcion": "Clave de API para autenticar disparadores de ejecuciones CI/CD.",
            "categoria": "SEGURIDAD"
        }
    ]

    for p_data in parametros_base:
        p_exist = db.query(Parametro).filter(Parametro.clave == p_data["clave"]).first()
        if not p_exist:
            p_obj = Parametro(**p_data)
            db.add(p_obj)
            logger.info("[SEED] Creado parametro: " + str(p_data["clave"]))

def seed_entornos(db: Session) -> None:
    entornos_base = [
        {
            "nombre": "Desarrollo",
            "base_url": os.getenv("DEV_URL", "http://localhost:8000"),
            "descripcion": "Entorno local de desarrollo y pruebas internas",
            "es_default": True,
            "variables_json": {"host": "localhost", "port": "8000"}
        },
        {
            "nombre": "Homologacion",
            "base_url": os.getenv("STAGING_URL", "http://" + s_stg_ip + ":8000"),
            "descripcion": "Servidor de staging para validacion institucional",
            "es_default": False,
            "variables_json": {"host": s_stg_ip, "port": "8000"}
        }
    ]

    for e_data in entornos_base:
        e_exist = db.query(Entorno).filter(Entorno.nombre == e_data["nombre"]).first()
        if not e_exist:
            e_obj = Entorno(**e_data)
            db.add(e_obj)
            logger.info("[SEED] Creado entorno: " + str(e_data["nombre"]))

def seed_usuario_admin(db: Session) -> None:
    admin_user = db.query(Usuario).filter(Usuario.email == s_admin_email).first()
    if not admin_user:
        admin_user = Usuario(
            nombre="Administrador",
            email=s_admin_email,
            password_hash=hash_password(s_admin_pass),
            activo=True
        )
        db.add(admin_user)
        logger.info("[SEED] Creado usuario administrador por defecto")

def init_db(db: Session) -> None:
    Base.metadata.create_all(bind=engine)
    seed_parametros(db)
    seed_entornos(db)
    seed_usuario_admin(db)
    db.commit()
    logger.info("[SEED] Proceso de siembra de datos completado exitosamente.")

if __name__ == "__main__":
    db = SessionLocal()
    try:
        init_db(db)
    finally:
        db.close()

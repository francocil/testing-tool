import os
from datetime import datetime, timedelta
from typing import Optional, cast
from jose import jwt, JWTError
from passlib.context import CryptContext
from dotenv import load_dotenv
from sqlalchemy.orm import Session

# ============================================================
# CARGA DEL ARCHIVO .env
# ============================================================
load_dotenv()

# ============================================================
# VARIABLES DE ENTORNO
# ============================================================
SECRET_KEY = cast(str, os.getenv("ACCESS_SECRET"))
REFRESH_SECRET_KEY = cast(str, os.getenv("REFRESH_SECRET"))

if not SECRET_KEY:
    raise RuntimeError("Falta ACCESS_SECRET en el archivo .env")
if not REFRESH_SECRET_KEY:
    raise RuntimeError("Falta REFRESH_SECRET en el archivo .env")

# ============================================================
# CONFIGURACIÓN JWT
# ============================================================
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60
REFRESH_TOKEN_EXPIRE_DAYS = 7

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# ============================================================
# HASHING DE CONTRASEÑAS
# ============================================================
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

# ============================================================
# LECTURA DINÁMICA DE CONFIGURACIÓN
# ============================================================
def _get_expire_minutes(db: Optional[Session] = None) -> int:
    if db is not None:
        try:
            from models.parametro import Parametro
            # Prioridad 1: TIME_SESSION (Administración de Parámetros)
            p = db.query(Parametro).filter(Parametro.clave == "TIME_SESSION").first()
            if not p:
                p = db.query(Parametro).filter(Parametro.clave == "JWT_ACCESS_TOKEN_EXPIRE_MINUTES").first()
            if p and p.valor and str(p.valor).strip().isdigit():
                return int(str(p.valor).strip())
        except Exception:
            pass
    else:
        try:
            from db.session import SessionLocal
            from models.parametro import Parametro
            with SessionLocal() as session:
                p = session.query(Parametro).filter(Parametro.clave == "TIME_SESSION").first()
                if not p:
                    p = session.query(Parametro).filter(Parametro.clave == "JWT_ACCESS_TOKEN_EXPIRE_MINUTES").first()
                if p and p.valor and str(p.valor).strip().isdigit():
                    return int(str(p.valor).strip())
        except Exception:
            pass

    env_val = os.getenv("TIME_SESSION") or os.getenv("JWT_ACCESS_TOKEN_EXPIRE_MINUTES")
    if env_val and env_val.isdigit():
        return int(env_val)
    return ACCESS_TOKEN_EXPIRE_MINUTES

# ============================================================
# GENERACIÓN DE TOKENS JWT
# ============================================================
def create_access_token(data: dict, db: Optional[Session] = None) -> str:
    to_encode = data.copy()
    expire_mins = _get_expire_minutes(db)
    expire = datetime.utcnow() + timedelta(minutes=expire_mins)
    to_encode.update({
        "exp": expire,
        "iat": datetime.utcnow(),
        "token_type": "access"
    })
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def _get_refresh_expire_days(db: Optional[Session] = None) -> int:
    if db is not None:
        try:
            from models.parametro import Parametro
            p = db.query(Parametro).filter(Parametro.clave == "REFRESH_TOKEN_EXPIRE_DAYS").first()
            if p and p.valor and str(p.valor).strip().isdigit():
                return int(str(p.valor).strip())
        except Exception:
            pass
    else:
        try:
            from db.session import SessionLocal
            from models.parametro import Parametro
            with SessionLocal() as session:
                p = session.query(Parametro).filter(Parametro.clave == "REFRESH_TOKEN_EXPIRE_DAYS").first()
                if p and p.valor and str(p.valor).strip().isdigit():
                    return int(str(p.valor).strip())
        except Exception:
            pass

    env_val = os.getenv("REFRESH_TOKEN_EXPIRE_DAYS")
    if env_val and env_val.isdigit():
        return int(env_val)
    return REFRESH_TOKEN_EXPIRE_DAYS

def create_refresh_token(data: dict, db: Optional[Session] = None) -> str:
    to_encode = data.copy()
    expire_days = _get_refresh_expire_days(db)
    expire = datetime.utcnow() + timedelta(days=expire_days)
    to_encode.update({
        "exp": expire,
        "iat": datetime.utcnow(),
        "token_type": "refresh"
    })
    return jwt.encode(to_encode, REFRESH_SECRET_KEY, algorithm=ALGORITHM)

# ============================================================
# DECODIFICACIÓN DE TOKENS
# ============================================================
def decode_access_token(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        return None

def decode_refresh_token(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, REFRESH_SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        return None

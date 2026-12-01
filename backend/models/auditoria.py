from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, BigInteger, JSON, func
from sqlalchemy.orm import relationship
from db.base import Base

class Auditoria(Base):
    __tablename__ = "auditoria"

    id = Column(Integer, primary_key=True, index=True)
    usuario_id = Column(Integer, ForeignKey("usuario.id"), nullable=True)
    accion = Column(String(100), nullable=False)
    entidad_tipo = Column(String, nullable=True)
    entidad_id = Column(BigInteger, nullable=True)
    detalles = Column(JSON, nullable=True)
    ip = Column(String(50), nullable=True)
    user_agent = Column(String(300), nullable=True)
    fecha = Column(DateTime, server_default=func.now())

    # Relación institucional con el Operador/Usuario
    usuario = relationship("Usuario")

    @property
    def usuario_nombre(self) -> str | None:
        """Retorna el nombre real del usuario operador de forma segura."""
        return self.usuario.nombre if self.usuario else None

    def __repr__(self):
        return f"<Auditoria id={self.id} accion={self.accion} entidad={self.entidad_tipo}:{self.entidad_id}>"

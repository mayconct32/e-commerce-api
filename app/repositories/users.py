from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User
from app.repositories.interfaces import UserRepository as UserRepositoryProtocol


class UserRepository(UserRepositoryProtocol):
    """Implementação SQLAlchemy de persistência de usuários."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def get_by_id(self, user_id: int) -> User | None:
        """Recupera o usuário pelo id, ou None se inexistente."""
        return await self.db.get(User, user_id)

    async def get_by_email(self, email: str) -> User | None:
        """Recupera o usuário pelo e-mail, ou None se inexistente."""
        statement = select(User).where(User.email == email)
        return (await self.db.scalars(statement)).first()

    async def create(self, user: User) -> User:
        """Persiste um novo usuário e devolve a instância recarregada."""
        self.db.add(user)
        await self.db.commit()
        await self.db.refresh(user)
        return user

    async def update(self, user: User) -> User:
        """Efetiva alterações pendentes e devolve a instância recarregada."""
        await self.db.commit()
        await self.db.refresh(user)
        return user

    async def list(self, offset: int = 0, limit: int = 50) -> list[User]:
        """Lista paginada de usuários, ordenada por id."""
        statement = select(User).order_by(User.id).offset(offset).limit(limit)
        return list((await self.db.scalars(statement)).all())

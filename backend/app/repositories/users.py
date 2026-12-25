from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User
from app.repositories.interfaces import UserRepository as UserRepositoryProtocol


class UserRepository(UserRepositoryProtocol):
    """Implementação SQLAlchemy de persistência de usuários."""

    def __init__(self, db: AsyncSession) -> None:
        """Inicializa o repositório com a sessão do banco.

        Args:
            db: Sessão assíncrona usada nas consultas.
        """
        self.db = db

    async def get_by_id(self, user_id: int) -> User | None:
        """Busca um usuário pelo identificador.

        Args:
            user_id: Identificador do usuário.

        Returns:
            Usuário encontrado ou ``None``.
        """
        return await self.db.get(User, user_id)

    async def get_by_email(self, email: str) -> User | None:
        """Busca um usuário pelo e-mail.

        Args:
            email: E-mail usado na consulta.

        Returns:
            Usuário encontrado ou ``None``.
        """
        statement = select(User).where(User.email == email)
        return (await self.db.scalars(statement)).first()

    async def create(self, user: User) -> User:
        """Persiste um novo usuário.

        Args:
            user: Entidade que será gravada.

        Returns:
            Usuário gravado e recarregado.
        """
        self.db.add(user)
        await self.db.commit()
        await self.db.refresh(user)
        return user

    async def update(self, user: User) -> User:
        """Persiste alterações em um usuário.

        Args:
            user: Entidade com os campos alterados.

        Returns:
            Usuário atualizado e recarregado.
        """
        await self.db.commit()
        await self.db.refresh(user)
        return user

    async def list(self, offset: int = 0, limit: int = 50) -> list[User]:
        """Lista usuários com paginação.

        Args:
            offset: Quantidade de registros ignorados.
            limit: Quantidade máxima de registros retornados.

        Returns:
            Lista de usuários ordenada por identificador.
        """
        statement = select(User).order_by(User.id).offset(offset).limit(limit)
        return list((await self.db.scalars(statement)).all())

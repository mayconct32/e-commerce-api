import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listUsers } from '../../api/auth';
import type { User } from '../../api/types';
import { AdminNav } from '../../components/admin/AdminNav';
import { UserEditForm } from '../../components/admin/UserEditForm';
import { Icon } from '../../components/ui/Icon';
import { PageMascot } from '../../components/world/PageMascot';
import { LoadingBlock, PixelLoader } from '../../components/ui/PixelLoader';
import { useAuth } from '../../context/AuthContext';
import { usePageTitle } from '../../hooks/usePageTitle';
import { getErrorMessage } from '../../utils/errors';
import { pluralize } from '../../utils/format';
import '../../styles/admin.css';

const USERS_PAGE_SIZE = 50;

interface UsersState {
  attempt: number;
  status: 'loading' | 'ready' | 'error';
  users: User[];
  error: string | null;
  hasMore: boolean;
}

export default function AdminUsersPage() {
  usePageTitle('Admin · Usuários');
  const { user: currentUser } = useAuth();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<UsersState>({
    attempt: 0,
    status: 'loading',
    users: [],
    error: null,
    hasMore: false,
  });
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectionNotice, setSelectionNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listUsers({ skip: 0, limit: USERS_PAGE_SIZE })
      .then((users) => {
        if (!active) return;
        setState({
          attempt,
          status: 'ready',
          users,
          error: null,
          hasMore: users.length === USERS_PAGE_SIZE,
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setState({
          attempt,
          status: 'error',
          users: [],
          error: getErrorMessage(error, 'Não foi possível carregar os usuários agora.'),
          hasMore: false,
        });
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const current: UsersState =
    state.attempt === attempt
      ? state
      : { attempt, status: 'loading', users: [], error: null, hasMore: false };

  const selectedUser =
    current.status === 'ready' && selectedId !== null
      ? (current.users.find((user) => user.id === selectedId) ?? null)
      : null;

  function updateReady(updater: (previous: UsersState) => UsersState) {
    setState((previous) =>
      previous.attempt === attempt && previous.status === 'ready' ? updater(previous) : previous,
    );
  }

  function handleRefresh() {
    if (current.status === 'loading' || loadingMore) return;
    setSelectedId(null);
    setSelectionNotice(null);
    setLoadMoreError(null);
    setAttempt((value) => value + 1);
  }

  async function handleLoadMore() {
    if (loadingMore || current.status !== 'ready' || !current.hasMore) return;
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const chunk = await listUsers({ skip: current.users.length, limit: USERS_PAGE_SIZE });
      updateReady((previous) => {
        const known = new Set(previous.users.map((user) => user.id));
        const merged = [...previous.users, ...chunk.filter((user) => !known.has(user.id))];
        return {
          ...previous,
          users: merged,
          hasMore: chunk.length === USERS_PAGE_SIZE,
        };
      });
    } catch (error) {
      setLoadMoreError(
        getErrorMessage(error, 'Não foi possível carregar mais usuários agora.'),
      );
    } finally {
      setLoadingMore(false);
    }
  }

  function handleSelect(user: User) {
    setSelectedId(user.id);
    setSelectionNotice(null);
  }

  function handleSaved(updated: User) {
    updateReady((previous) => ({
      ...previous,
      users: previous.users.map((user) => (user.id === updated.id ? updated : user)),
    }));
  }

  function handleCloseForm() {
    setSelectedId(null);
    setSelectionNotice(
      'O formulário foi fechado sem descartar alterações já salvas. Selecione um usuário para editar novamente.',
    );
  }

  return (
    <div className="page-shell admin-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Navegação estrutural">
          <Link to="/">Início</Link>
          <span aria-hidden="true">›</span>
          <Link to="/conta">Minha conta</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">Administração · Usuários</span>
        </nav>

        <header className="page-title-block page-title-block--mascot">
          <div className="page-title-block__text">
            <p className="eyebrow">Sala restrita do mercador</p>
            <h1>Administração de usuários</h1>
            <p>
              Consulte as contas cadastradas e atualize nome completo ou e-mail quando
              necessário. A API não permite criar, remover, alterar papel ou redefinir senha
              por este painel.
            </p>
          </div>
          <PageMascot npc="zoologist" />
        </header>

        <AdminNav />

        <div className="admin-info" role="note">
          <Icon name="info" size={16} />
          <span>
            A listagem de usuários é exclusiva para administradores e não informa o total de
            contas: se uma página vier cheia, use “Carregar mais usuários”. Novos usuários entram
            apenas pelo cadastro público, sempre com papel de aventureiro. Cada rota aceita até
            6 requisições por minuto.
          </span>
        </div>

        <div className="admin-layout">
          <section
            className="panel admin-list-panel"
            aria-labelledby="admin-users-title"
            aria-busy={current.status === 'loading'}
          >
            <div className="admin-panel__head">
              <div>
                <h2 id="admin-users-title">Usuários cadastrados</h2>
                <p className="admin-panel__sub">
                  {current.status === 'ready'
                    ? `${current.users.length} ${pluralize(current.users.length, 'usuário carregado', 'usuários carregados')}`
                    : 'Contas do empório'}
                </p>
              </div>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={handleRefresh}
                disabled={current.status === 'loading' || loadingMore}
              >
                <Icon name="clock" size={16} />
                Atualizar lista
              </button>
            </div>

            {selectionNotice && (
              <div className="alert alert--info" role="status">
                <span className="alert__icon" aria-hidden="true">
                  <Icon name="info" size={20} />
                </span>
                <div className="alert__body">{selectionNotice}</div>
              </div>
            )}

            {current.status === 'loading' && (
              <LoadingBlock label="Carregando os usuários do empório…" />
            )}

            {current.status === 'error' && (
              <div className="state-panel admin-inline-state" role="alert">
                <span className="state-panel__art" aria-hidden="true">
                  <Icon name="alert" size={40} />
                </span>
                <h3 className="state-panel__title">Não foi possível abrir os usuários</h3>
                <p className="state-panel__text">{current.error}</p>
                <div className="state-panel__actions">
                  <button type="button" className="btn btn--gold" onClick={handleRefresh}>
                    Tentar novamente
                  </button>
                </div>
              </div>
            )}

            {current.status === 'ready' && current.users.length === 0 && (
              <div className="state-panel admin-inline-state">
                <span className="state-panel__art" aria-hidden="true">
                  <Icon name="user" size={42} />
                </span>
                <h3 className="state-panel__title">Nenhum usuário listado</h3>
                <p className="state-panel__text">
                  A API não retornou contas. Novos cadastros são feitos pela tela pública de
                  cadastro.
                </p>
              </div>
            )}

            {current.status === 'ready' && current.users.length > 0 && (
              <>
                <ul className="admin-user-list">
                  {current.users.map((user) => {
                    const isSelected = selectedId === user.id;
                    const isSelf = currentUser?.id === user.id;
                    return (
                      <li
                        key={user.id}
                        className={`admin-user-card${isSelected ? ' admin-user-card--selected' : ''}`}
                      >
                        <div className="admin-user-card__avatar" aria-hidden="true">
                          <Icon name="user" size={22} />
                        </div>
                        <div className="admin-user-card__main">
                          <div className="admin-user-card__title-row">
                            <h3>{user.full_name}</h3>
                            <span
                              className={`badge ${user.role === 'admin' ? 'badge--admin' : 'badge--user'}`}
                            >
                              {user.role === 'admin' ? 'Administrador' : 'Aventureiro'}
                            </span>
                            {isSelf && <span className="badge badge--neutral">Você</span>}
                          </div>
                          <p className="admin-user-card__meta">
                            Código #{user.id} · {user.email}
                          </p>
                        </div>
                        <div className="admin-user-card__actions">
                          <button
                            type="button"
                            className="btn btn--wood btn--sm"
                            onClick={() => handleSelect(user)}
                            aria-pressed={isSelected}
                          >
                            <Icon name="edit" size={15} />
                            {isSelected ? 'Em edição' : 'Editar'}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {loadMoreError && (
                  <div className="alert alert--error admin-load-more" role="alert">
                    <span className="alert__icon" aria-hidden="true">
                      <Icon name="alert" size={20} />
                    </span>
                    <div className="alert__body">{loadMoreError}</div>
                  </div>
                )}

                {current.hasMore && (
                  <div className="admin-load-more">
                    <button
                      type="button"
                      className="btn btn--ghost"
                      onClick={() => void handleLoadMore()}
                      disabled={loadingMore}
                    >
                      {loadingMore ? (
                        <>
                          <PixelLoader label="Carregando mais usuários" />
                          Carregando mais usuários…
                        </>
                      ) : (
                        'Carregar mais usuários'
                      )}
                    </button>
                  </div>
                )}
              </>
            )}
          </section>

          {selectedUser ? (
            <UserEditForm
              key={selectedUser.id}
              user={selectedUser}
              onSaved={handleSaved}
              onCancel={handleCloseForm}
            />
          ) : (
            <section className="panel admin-form-panel admin-empty-panel" aria-labelledby="admin-user-empty-title">
              <header className="admin-panel__head">
                <div>
                  <p className="eyebrow">Edição de cadastro</p>
                  <h2 id="admin-user-empty-title">Selecione um usuário</h2>
                </div>
              </header>
              <p className="admin-empty-panel__text">
                Escolha uma conta na lista para editar nome completo ou e-mail. O papel exibido
                em cada cartão vem do servidor e não pode ser alterado por aqui.
              </p>
              <ul className="admin-limitations">
                <li>
                  <Icon name="check" size={15} />
                  <span>Editar nome completo e e-mail de qualquer conta.</span>
                </li>
                <li>
                  <Icon name="close" size={15} />
                  <span>Criar usuários, remover contas ou alterar papel e senha.</span>
                </li>
                <li>
                  <Icon name="info" size={15} />
                  <span>
                    A listagem não traz total de contas; “Carregar mais usuários” busca a próxima
                    página de 50.
                  </span>
                </li>
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

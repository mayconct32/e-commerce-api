import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/errors';
import type { UserUpdatePayload } from '../api/types';
import { Icon } from '../components/ui/Icon';
import { PixelLoader } from '../components/ui/PixelLoader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { validateEmail, validateFullName } from '../utils/validation';

interface AccountFieldErrors {
  fullName?: string;
  email?: string;
}

export default function AccountPage() {
  usePageTitle('Minha conta');
  const { user, isAdmin, updateProfile, logout } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [fieldErrors, setFieldErrors] = useState<AccountFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!user) return null;
  const currentUser = user;

  const trimmedName = fullName.trim();
  const trimmedEmail = email.trim();
  const dirty = trimmedName !== currentUser.full_name || trimmedEmail !== currentUser.email;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors: AccountFieldErrors = {};
    const nameError = validateFullName(fullName);
    const emailError = validateEmail(email);
    if (nameError) nextErrors.fullName = nameError;
    if (emailError) nextErrors.email = emailError;
    setFieldErrors(nextErrors);
    if (nameError || emailError) {
      document.getElementById(nameError ? 'account-name' : 'account-email')?.focus();
      return;
    }

    const payload: UserUpdatePayload = {};
    if (trimmedName !== currentUser.full_name) payload.full_name = trimmedName;
    if (trimmedEmail !== currentUser.email) payload.email = trimmedEmail;

    if (Object.keys(payload).length === 0) {
      setFormError(null);
      pushToast('Nenhuma alteração para salvar.', { tone: 'info' });
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const updated = await updateProfile(payload);
      setFullName(updated.full_name);
      setEmail(updated.email);
      pushToast('Perfil atualizado.', { tone: 'success' });
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        const mapped: AccountFieldErrors = {};
        if (error.fieldErrors.full_name) mapped.fullName = error.fieldErrors.full_name;
        if (error.fieldErrors.email) mapped.email = error.fieldErrors.email;
        if (error.status === 409 && !mapped.email) {
          mapped.email = 'Este e-mail já está cadastrado.';
        }
        setFieldErrors(mapped);
        const firstInvalid = mapped.fullName
          ? 'account-name'
          : mapped.email
            ? 'account-email'
            : null;
        if (firstInvalid) document.getElementById(firstInvalid)?.focus();
      } else {
        setFormError('Não foi possível atualizar o perfil agora. Tente novamente.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setFullName(currentUser.full_name);
    setEmail(currentUser.email);
    setFieldErrors({});
    setFormError(null);
  }

  function handleLogout() {
    logout();
    pushToast('Você saiu da conta. Até a próxima jornada!', { tone: 'info' });
    navigate('/', { replace: true });
  }

  return (
    <div className="page-shell account-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Trilha de navegação">
          <Link to="/">Início</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">Minha conta</span>
        </nav>

        <header className="page-title-block">
          <p className="eyebrow">Sua conta</p>
          <h1>Minha conta</h1>
          <p>
            Confira os dados do seu perfil e acompanhe seus pedidos. Nome e e-mail podem ser
            atualizados aqui; senha e papel são definidos pelo servidor.
          </p>
        </header>

        <div className="account-layout">
          <aside className="panel account-card" aria-label="Resumo do perfil">
            <div className="account-card__avatar" aria-hidden="true">
              <Icon name="user" size={42} />
            </div>
            <h2 className="account-card__name">{user.full_name}</h2>
            <p className="account-card__email">{user.email}</p>
            <span className={`badge ${isAdmin ? 'badge--admin' : 'badge--user'}`}>
              {isAdmin ? 'Administrador' : 'Aventureiro'}
            </span>

            <dl className="account-card__meta">
              <div>
                <dt>Código do usuário</dt>
                <dd>#{user.id}</dd>
              </div>
              <div>
                <dt>Permissões</dt>
                <dd>
                  {isAdmin
                    ? 'Administra produtos e usuários no empório.'
                    : 'Compra no catálogo e acompanha os próprios pedidos.'}
                </dd>
              </div>
            </dl>

            <div className="account-card__actions">
              <Link to="/pedidos" className="btn btn--gold btn--block">
                <Icon name="package" size={18} />
                Ver meus pedidos
              </Link>
              {isAdmin && (
                <Link to="/admin/produtos" className="btn btn--wood btn--block">
                  <Icon name="lock" size={18} />
                  Administração
                </Link>
              )}
              <button type="button" className="btn btn--ghost btn--block" onClick={handleLogout}>
                <Icon name="logout" size={18} />
                Sair da conta
              </button>
            </div>
          </aside>

          <section className="panel account-edit" aria-labelledby="account-edit-title">
            <header className="account-edit__head">
              <h2 id="account-edit-title">Dados do perfil</h2>
              <p>
                Altere seu nome ou e-mail quando precisar. A API não oferece troca de senha por
                esta tela e o papel da conta não pode ser alterado pelo cliente.
              </p>
            </header>

            {formError && (
              <div className="alert alert--error" role="alert">
                <span className="alert__icon" aria-hidden="true">
                  <Icon name="alert" size={20} />
                </span>
                <div className="alert__body">{formError}</div>
              </div>
            )}

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              <div className="field">
                <label htmlFor="account-name" className="field__label">
                  Nome completo <span className="req" aria-hidden="true">*</span>
                </label>
                <input
                  id="account-name"
                  className="input"
                  type="text"
                  value={fullName}
                  onChange={(event) => {
                    setFullName(event.target.value);
                    if (fieldErrors.fullName) {
                      setFieldErrors((current) => ({ ...current, fullName: undefined }));
                    }
                  }}
                  autoComplete="name"
                  maxLength={100}
                  required
                  aria-invalid={fieldErrors.fullName ? 'true' : undefined}
                  aria-describedby={fieldErrors.fullName ? 'account-name-error' : undefined}
                />
                {fieldErrors.fullName && (
                  <span id="account-name-error" className="field__error" role="alert">
                    <Icon name="alert" size={14} />
                    {fieldErrors.fullName}
                  </span>
                )}
              </div>

              <div className="field">
                <label htmlFor="account-email" className="field__label">
                  E-mail <span className="req" aria-hidden="true">*</span>
                </label>
                <input
                  id="account-email"
                  className="input"
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((current) => ({ ...current, email: undefined }));
                    }
                  }}
                  autoComplete="email"
                  inputMode="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  aria-invalid={fieldErrors.email ? 'true' : undefined}
                  aria-describedby={
                    fieldErrors.email
                      ? 'account-email-hint account-email-error'
                      : 'account-email-hint'
                  }
                />
                <span id="account-email-hint" className="field__hint">
                  Se alterar o e-mail, use o novo endereço nos próximos logins.
                </span>
                {fieldErrors.email && (
                  <span id="account-email-error" className="field__error" role="alert">
                    <Icon name="alert" size={14} />
                    {fieldErrors.email}
                  </span>
                )}
              </div>

              <div className="form-actions">
                <button type="submit" className="btn btn--gold" disabled={submitting}>
                  {submitting ? (
                    <>
                      <PixelLoader label="Salvando alterações" />
                      Salvando…
                    </>
                  ) : (
                    <>
                      <Icon name="check" size={18} />
                      Salvar alterações
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="btn btn--ghost"
                  disabled={!dirty || submitting}
                  onClick={handleReset}
                >
                  Descartar mudanças
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}

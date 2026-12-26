import { useState, type FormEvent } from 'react';
import { ApiError } from '../../api/errors';
import { updateUser } from '../../api/auth';
import type { User, UserUpdatePayload } from '../../api/types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validateEmail, validateFullName } from '../../utils/validation';
import { Icon } from '../ui/Icon';
import { PixelLoader } from '../ui/PixelLoader';

interface UserEditFormProps {
  user: User;
  onSaved: (updated: User) => void;
  onCancel: () => void;
}

interface UserFormErrors {
  fullName?: string;
  email?: string;
}

export function UserEditForm({ user, onSaved, onCancel }: UserEditFormProps) {
  const { user: currentUser, updateProfile } = useAuth();
  const { pushToast } = useToast();
  const [fullName, setFullName] = useState(user.full_name);
  const [email, setEmail] = useState(user.email);
  const [errors, setErrors] = useState<UserFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [formNotice, setFormNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const trimmedName = fullName.trim();
  const trimmedEmail = email.trim();
  const dirty = trimmedName !== user.full_name || trimmedEmail !== user.email;
  const roleLabel = user.role === 'admin' ? 'Administrador' : 'Aventureiro';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors: UserFormErrors = {};
    const nameError = validateFullName(fullName);
    const emailError = validateEmail(email);
    if (nameError) nextErrors.fullName = nameError;
    if (emailError) nextErrors.email = emailError;
    setErrors(nextErrors);
    setFormNotice(null);
    if (nameError || emailError) {
      setFormError(null);
      document.getElementById(nameError ? 'admin-user-name' : 'admin-user-email')?.focus();
      return;
    }

    const payload: UserUpdatePayload = {};
    if (trimmedName !== user.full_name) payload.full_name = trimmedName;
    if (trimmedEmail !== user.email) payload.email = trimmedEmail;

    if (Object.keys(payload).length === 0) {
      setFormError(null);
      setFormNotice('Nenhuma alteração para salvar.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const updated =
        currentUser?.id === user.id
          ? await updateProfile(payload)
          : await updateUser(user.id, payload);
      setFullName(updated.full_name);
      setEmail(updated.email);
      setErrors({});
      pushToast(
        currentUser?.id === user.id
          ? 'Seu perfil foi atualizado.'
          : `Usuário #${user.id} atualizado.`,
        { tone: 'success' },
      );
      onSaved(updated);
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        const mapped: UserFormErrors = {};
        if (error.fieldErrors.full_name) mapped.fullName = error.fieldErrors.full_name;
        if (error.fieldErrors.email) mapped.email = error.fieldErrors.email;
        if (error.status === 409 && !mapped.email) {
          mapped.email = 'Este e-mail já está cadastrado.';
        }
        setErrors(mapped);
        const firstInvalid = mapped.fullName
          ? 'admin-user-name'
          : mapped.email
            ? 'admin-user-email'
            : null;
        if (firstInvalid) document.getElementById(firstInvalid)?.focus();
      } else {
        setFormError('Não foi possível atualizar o usuário agora. Tente novamente.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="panel admin-form-panel" aria-labelledby="admin-user-form-title">
      <header className="admin-panel__head">
        <div>
          <p className="eyebrow">Cadastro do usuário</p>
          <h2 id="admin-user-form-title">Editar usuário #{user.id}</h2>
        </div>
        <span className={`badge ${user.role === 'admin' ? 'badge--admin' : 'badge--user'}`}>
          {roleLabel}
        </span>
      </header>

      <div className="admin-user-summary">
        <div className="admin-user-summary__avatar" aria-hidden="true">
          <Icon name="user" size={28} />
        </div>
        <div>
          <p className="admin-user-summary__name">{user.full_name}</p>
          <p className="admin-user-summary__email">{user.email}</p>
        </div>
      </div>

      <p className="admin-form-note">
        A API permite alterar apenas nome completo e e-mail. Papel ({roleLabel.toLowerCase()}),
        senha e remoção de conta não têm operação de alteração neste painel; para mudar o papel,
        é necessário atuar no banco/servidor.
      </p>

      {formError && (
        <div className="alert alert--error" role="alert">
          <span className="alert__icon" aria-hidden="true">
            <Icon name="alert" size={20} />
          </span>
          <div className="alert__body">{formError}</div>
        </div>
      )}

      {formNotice && !formError && (
        <div className="alert alert--info" role="status">
          <span className="alert__icon" aria-hidden="true">
            <Icon name="info" size={20} />
          </span>
          <div className="alert__body">{formNotice}</div>
        </div>
      )}

      <form className="admin-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="admin-user-name" className="field__label">
            Nome completo <span className="req" aria-hidden="true">*</span>
          </label>
          <input
            id="admin-user-name"
            className="input"
            type="text"
            value={fullName}
            onChange={(event) => {
              setFullName(event.target.value);
              setFormNotice(null);
              if (errors.fullName) {
                setErrors((current) => ({ ...current, fullName: undefined }));
              }
            }}
            autoComplete="off"
            maxLength={100}
            required
            aria-invalid={errors.fullName ? 'true' : undefined}
            aria-describedby={errors.fullName ? 'admin-user-name-error' : undefined}
          />
          {errors.fullName && (
            <span id="admin-user-name-error" className="field__error" role="alert">
              <Icon name="alert" size={14} />
              {errors.fullName}
            </span>
          )}
        </div>

        <div className="field">
          <label htmlFor="admin-user-email" className="field__label">
            E-mail <span className="req" aria-hidden="true">*</span>
          </label>
          <input
            id="admin-user-email"
            className="input"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setFormNotice(null);
              if (errors.email) {
                setErrors((current) => ({ ...current, email: undefined }));
              }
            }}
            autoComplete="off"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            aria-invalid={errors.email ? 'true' : undefined}
            aria-describedby={
              errors.email
                ? 'admin-user-email-hint admin-user-email-error'
                : 'admin-user-email-hint'
            }
          />
          <span id="admin-user-email-hint" className="field__hint">
            Se alterar o e-mail, o usuário deverá usá-lo no próximo login.
          </span>
          {errors.email && (
            <span id="admin-user-email-error" className="field__error" role="alert">
              <Icon name="alert" size={14} />
              {errors.email}
            </span>
          )}
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn--gold" disabled={submitting}>
            {submitting ? (
              <>
                <PixelLoader label="Salvando usuário" />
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
            onClick={onCancel}
            disabled={submitting}
          >
            Fechar
          </button>
        </div>
        {!dirty && (
          <p className="field__hint">
            Altere o nome ou o e-mail para habilitar uma atualização; o botão continua disponível
            para avisar quando não há mudanças.
          </p>
        )}
      </form>
    </section>
  );
}

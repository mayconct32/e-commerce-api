import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { registerUser } from '../api/auth';
import { ApiError } from '../api/errors';
import { AuthAside } from '../components/auth/AuthAside';
import { Icon } from '../components/ui/Icon';
import { PasswordInput } from '../components/ui/PasswordInput';
import { PixelLoader } from '../components/ui/PixelLoader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { buildLoginUrl, getSafeRedirect } from '../utils/redirect';
import {
  firstName,
  validateEmail,
  validateFullName,
  validatePassword,
} from '../utils/validation';

interface RegisterFieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

function resolveTargetRedirect(raw: string | null): string {
  const safe = getSafeRedirect(raw, '/');
  if (
    safe === '/login' ||
    safe === '/cadastro' ||
    safe.startsWith('/login?') ||
    safe.startsWith('/cadastro?')
  ) {
    return '/';
  }
  return safe;
}

export default function RegisterPage() {
  usePageTitle('Criar conta');
  const { login, isAuthenticated } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = resolveTargetRedirect(searchParams.get('redirect'));

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={redirectTarget} replace />;
  }

  const loginTo = redirectTarget === '/' ? '/login' : buildLoginUrl(redirectTarget);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors: RegisterFieldErrors = {};
    const nameError = validateFullName(fullName);
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
    if (nameError) nextErrors.fullName = nameError;
    if (emailError) nextErrors.email = emailError;
    if (passwordError) nextErrors.password = passwordError;
    if (!passwordError) {
      if (confirmPassword.length === 0) {
        nextErrors.confirmPassword = 'Repita a senha para confirmar.';
      } else if (confirmPassword !== password) {
        nextErrors.confirmPassword = 'As senhas não coincidem.';
      }
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormError(null);
      const firstInvalid = nextErrors.fullName
        ? 'register-name'
        : nextErrors.email
          ? 'register-email'
          : nextErrors.password
            ? 'register-password'
            : 'register-confirm-password';
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setSubmitting(true);
    setFormError(null);
    const cleanName = fullName.trim();
    const cleanEmail = email.trim();

    try {
      await registerUser({ full_name: cleanName, email: cleanEmail, password });
      try {
        const profile = await login(cleanEmail, password);
        pushToast(`Conta criada. Bem-vindo, ${firstName(profile.full_name)}!`, {
          tone: 'success',
        });
        navigate(redirectTarget, { replace: true });
      } catch {
        const loginPath = buildLoginUrl(redirectTarget);
        const separator = loginPath.includes('?') ? '&' : '?';
        pushToast(
          'Conta criada, mas não foi possível entrar automaticamente. Entre com sua senha.',
          { tone: 'warn' },
        );
        navigate(
          `${loginPath}${separator}cadastrado=1&email=${encodeURIComponent(cleanEmail)}`,
          { replace: true },
        );
      }
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        const mapped: RegisterFieldErrors = {};
        if (error.fieldErrors.full_name) mapped.fullName = error.fieldErrors.full_name;
        if (error.fieldErrors.email) mapped.email = error.fieldErrors.email;
        if (error.fieldErrors.password) mapped.password = error.fieldErrors.password;
        if (error.status === 409 && !mapped.email) {
          mapped.email = 'Este e-mail já está cadastrado.';
        }
        setFieldErrors(mapped);
        const firstInvalid = mapped.fullName
          ? 'register-name'
          : mapped.email
            ? 'register-email'
            : mapped.password
              ? 'register-password'
              : null;
        if (firstInvalid) document.getElementById(firstInvalid)?.focus();
      } else {
        setFormError('Não foi possível criar a conta agora. Tente novamente em instantes.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-shell auth-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Trilha de navegação">
          <Link to="/">Início</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">Criar conta</span>
        </nav>

        <div className="auth-layout">
          <section className="auth-card panel" aria-labelledby="register-title">
            <header className="auth-card__head">
              <p className="eyebrow">Nova conta</p>
              <h1 id="register-title">Criar conta de aventureiro</h1>
              <p className="auth-card__lead">
                Uma conta comum é suficiente para montar pedidos, pagar e acompanhar seu
                histórico. O papel vem definido pelo servidor.
              </p>
            </header>

            {formError && (
              <div className="alert alert--error" role="alert">
                <span className="alert__icon" aria-hidden="true">
                  <Icon name="alert" size={20} />
                </span>
                <div className="alert__body">
                  <span className="alert__title">Não foi possível cadastrar</span>
                  {formError}
                </div>
              </div>
            )}

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              <div className="field">
                <label htmlFor="register-name" className="field__label">
                  Nome completo <span className="req" aria-hidden="true">*</span>
                </label>
                <input
                  id="register-name"
                  className="input"
                  type="text"
                  value={fullName}
                  onChange={(event) => {
                    setFullName(event.target.value);
                    if (fieldErrors.fullName) {
                      setFieldErrors((current) => ({ ...current, fullName: undefined }));
                    }
                  }}
                  placeholder="Como o mercador deve chamar você"
                  autoComplete="name"
                  maxLength={100}
                  required
                  autoFocus
                  aria-invalid={fieldErrors.fullName ? 'true' : undefined}
                  aria-describedby={fieldErrors.fullName ? 'register-name-error' : undefined}
                />
                {fieldErrors.fullName && (
                  <span id="register-name-error" className="field__error" role="alert">
                    <Icon name="alert" size={14} />
                    {fieldErrors.fullName}
                  </span>
                )}
              </div>

              <div className="field">
                <label htmlFor="register-email" className="field__label">
                  E-mail <span className="req" aria-hidden="true">*</span>
                </label>
                <input
                  id="register-email"
                  className="input"
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((current) => ({ ...current, email: undefined }));
                    }
                  }}
                  placeholder="voce@exemplo.com"
                  autoComplete="email"
                  inputMode="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  aria-invalid={fieldErrors.email ? 'true' : undefined}
                  aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
                />
                {fieldErrors.email && (
                  <span id="register-email-error" className="field__error" role="alert">
                    <Icon name="alert" size={14} />
                    {fieldErrors.email}
                  </span>
                )}
              </div>

              <div className="field-row">
                <PasswordInput
                  id="register-password"
                  value={password}
                  onChange={(value) => {
                    setPassword(value);
                    if (fieldErrors.password) {
                      setFieldErrors((current) => ({ ...current, password: undefined }));
                    }
                  }}
                  error={fieldErrors.password}
                  hint="De 8 a 64 caracteres."
                  autoComplete="new-password"
                  placeholder="Crie uma senha"
                />
                <PasswordInput
                  id="register-confirm-password"
                  label="Confirmar senha"
                  value={confirmPassword}
                  onChange={(value) => {
                    setConfirmPassword(value);
                    if (fieldErrors.confirmPassword) {
                      setFieldErrors((current) => ({ ...current, confirmPassword: undefined }));
                    }
                  }}
                  error={fieldErrors.confirmPassword}
                  autoComplete="new-password"
                  placeholder="Repita a senha"
                />
              </div>

              <div className="form-actions">
                <button type="submit" className="btn btn--gold btn--lg" disabled={submitting}>
                  {submitting ? (
                    <>
                      <PixelLoader label="Criando sua conta" />
                      Criando conta…
                    </>
                  ) : (
                    <>
                      Criar conta
                      <Icon name="arrowRight" size={18} />
                    </>
                  )}
                </button>
              </div>
            </form>

            <footer className="auth-footer">
              <span>Já tem uma conta?</span>
              <Link to={loginTo} className="link-quiet">
                Entrar no empório
              </Link>
            </footer>

            <Link to="/" className="link-arrow auth-back">
              <Icon name="arrowLeft" size={16} />
              Voltar ao início
            </Link>
          </section>

          <AuthAside
            title="Prepare o saco antes da estrada"
            text="Sua conta guarda pedidos e pagamentos. O saco de compras fica neste navegador e segue com você depois do login."
          />
        </div>
      </div>
    </div>
  );
}

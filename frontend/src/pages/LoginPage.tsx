import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiError } from '../api/errors';
import { AuthAside } from '../components/auth/AuthAside';
import { Icon } from '../components/ui/Icon';
import { PasswordInput } from '../components/ui/PasswordInput';
import { PixelLoader } from '../components/ui/PixelLoader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { buildRegisterUrl, getSafeRedirect } from '../utils/redirect';
import { firstName, validateEmail } from '../utils/validation';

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

export default function LoginPage() {
  usePageTitle('Entrar');
  const { login, isAuthenticated } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const redirectTarget = resolveTargetRedirect(searchParams.get('redirect'));
  const registered = searchParams.get('cadastrado') === '1';
  const prefillEmail = searchParams.get('email') ?? '';

  const [email, setEmail] = useState(prefillEmail);
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={redirectTarget} replace />;
  }

  const registerTo = redirectTarget === '/' ? '/cadastro' : buildRegisterUrl(redirectTarget);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors: { email?: string; password?: string } = {};
    const emailError = validateEmail(email);
    if (emailError) nextErrors.email = emailError;
    if (password.length === 0) nextErrors.password = 'Informe sua senha.';
    setFieldErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) {
      setFormError(null);
      document
        .getElementById(nextErrors.email ? 'login-email' : 'login-password')
        ?.focus();
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const profile = await login(email.trim(), password);
      pushToast(`Bem-vindo de volta, ${firstName(profile.full_name)}!`, { tone: 'success' });
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        if (error.fieldErrors.username) {
          setFieldErrors((current) => ({ ...current, email: error.fieldErrors.username }));
        }
        if (error.fieldErrors.password) {
          setFieldErrors((current) => ({ ...current, password: error.fieldErrors.password }));
        }
        const firstInvalid = error.fieldErrors.username
          ? 'login-email'
          : error.fieldErrors.password
            ? 'login-password'
            : null;
        if (firstInvalid) document.getElementById(firstInvalid)?.focus();
      } else {
        setFormError('Não foi possível entrar agora. Tente novamente em instantes.');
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
          <span aria-current="page">Entrar</span>
        </nav>

        <div className="auth-layout">
          <section className="auth-card panel" aria-labelledby="login-title">
            <header className="auth-card__head">
              <p className="eyebrow">Sua conta</p>
              <h1 id="login-title">Entrar na conta</h1>
              <p className="auth-card__lead">
                Seu saco e seus pedidos esperam por você. Entre para finalizar compras e
                acompanhar o que já pediu ao mercador.
              </p>
            </header>

            {registered && !formError && (
              <div className="alert alert--success" role="status">
                <span className="alert__icon" aria-hidden="true">
                  <Icon name="check" size={20} />
                </span>
                <div className="alert__body">
                  <span className="alert__title">Conta criada</span>
                  Entre com seu e-mail e senha para começar a montar o saco.
                </div>
              </div>
            )}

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
                <label htmlFor="login-email" className="field__label">
                  E-mail <span className="req" aria-hidden="true">*</span>
                </label>
                <input
                  id="login-email"
                  className="input"
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (fieldErrors.email) setFieldErrors((current) => ({ ...current, email: undefined }));
                  }}
                  placeholder="voce@exemplo.com"
                  autoComplete="email"
                  inputMode="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  autoFocus
                  aria-invalid={fieldErrors.email ? 'true' : undefined}
                  aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                />
                {fieldErrors.email && (
                  <span id="login-email-error" className="field__error" role="alert">
                    <Icon name="alert" size={14} />
                    {fieldErrors.email}
                  </span>
                )}
              </div>

              <PasswordInput
                id="login-password"
                value={password}
                onChange={(value) => {
                  setPassword(value);
                  if (fieldErrors.password) {
                    setFieldErrors((current) => ({ ...current, password: undefined }));
                  }
                }}
                error={fieldErrors.password}
                autoComplete="current-password"
                placeholder="Sua senha"
              />

              <div className="form-actions">
                <button type="submit" className="btn btn--gold btn--lg" disabled={submitting}>
                  {submitting ? (
                    <>
                      <PixelLoader label="Entrando na conta" />
                      Entrando…
                    </>
                  ) : (
                    <>
                      Entrar
                      <Icon name="arrowRight" size={18} />
                    </>
                  )}
                </button>
              </div>
            </form>

            <footer className="auth-footer">
              <span>Novo por aqui?</span>
              <Link to={registerTo} className="link-quiet">
                Criar uma conta de aventureiro
              </Link>
            </footer>

            <Link to="/" className="link-arrow auth-back">
              <Icon name="arrowLeft" size={16} />
              Voltar ao início
            </Link>
          </section>

          <AuthAside
            title="Sua jornada fica guardada"
            text="Entre para fechar o pedido, pagar com segurança e rever seu histórico sem perder o que já separou no saco."
          />
        </div>
      </div>
    </div>
  );
}

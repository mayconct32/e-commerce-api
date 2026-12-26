import { useState, type FormEvent } from 'react';
import { ApiError } from '../../api/errors';
import { createProduct, updateProduct } from '../../api/products';
import type {
  Product,
  ProductCreatePayload,
  ProductUpdatePayload,
} from '../../api/types';
import { Icon } from '../ui/Icon';
import { PixelLoader } from '../ui/PixelLoader';
import { parsePriceInput } from '../../utils/format';

const MAX_PRICE = 100_000;
const MIN_PRICE = 0.01;
const MAX_NAME = 140;
const MAX_DESCRIPTION = 2000;

interface ProductFormProps {
  /** Produto selecionado para edição; `null` cria um novo. */
  editing: Product | null;
  onSaved: (product: Product, mode: 'created' | 'updated') => void;
  onCancelEdit: () => void;
}

interface FormErrors {
  name?: string;
  description?: string;
  price?: string;
}

function validatePrice(raw: string): { value: number | null; error: string | null } {
  const trimmed = raw.trim();
  if (trimmed === '') return { value: null, error: 'Informe o preço do produto.' };
  const parsed = parsePriceInput(trimmed);
  if (parsed === null) {
    return { value: null, error: 'Informe um preço válido, como 19,90.' };
  }
  if (parsed < MIN_PRICE) return { value: null, error: 'O preço mínimo é R$ 0,01.' };
  if (parsed > MAX_PRICE) return { value: null, error: 'O preço máximo é R$ 100.000,00.' };
  const cents = Math.round(parsed * 100);
  if (Math.abs(parsed * 100 - cents) > 1e-6) {
    return { value: null, error: 'Use no máximo duas casas decimais.' };
  }
  return { value: cents / 100, error: null };
}

function formatPriceInput(price: number): string {
  return price.toFixed(2).replace('.', ',');
}

export function ProductForm({ editing, onSaved, onCancelEdit }: ProductFormProps) {
  const [name, setName] = useState(() => editing?.name ?? '');
  const [description, setDescription] = useState(() => editing?.description ?? '');
  const [price, setPrice] = useState(() => (editing ? formatPriceInput(editing.price) : ''));
  const [isActive, setIsActive] = useState(() => editing?.is_active ?? true);
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [formNotice, setFormNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors: FormErrors = {};
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();

    if (trimmedName.length === 0) {
      nextErrors.name = 'Informe o nome do produto.';
    } else if (trimmedName.length > MAX_NAME) {
      nextErrors.name = `Use no máximo ${MAX_NAME} caracteres.`;
    }
    if (trimmedDescription.length > MAX_DESCRIPTION) {
      nextErrors.description = `Use no máximo ${MAX_DESCRIPTION} caracteres.`;
    }
    const priceCheck = validatePrice(price);
    if (priceCheck.error) nextErrors.price = priceCheck.error;

    setErrors(nextErrors);
    setFormNotice(null);
    if (Object.keys(nextErrors).length > 0 || priceCheck.value === null) {
      setFormError(null);
      const firstInvalid = nextErrors.name
        ? 'admin-product-name'
        : nextErrors.description
          ? 'admin-product-description'
          : 'admin-product-price';
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      if (editing) {
        const payload: ProductUpdatePayload = {};
        if (trimmedName !== editing.name) payload.name = trimmedName;
        if (trimmedDescription !== (editing.description ?? '')) {
          // A API ignora `null` no PATCH; string vazia limpa o texto.
          payload.description = trimmedDescription;
        }
        if (priceCheck.value !== editing.price) payload.price = priceCheck.value;
        if (isActive !== editing.is_active) payload.is_active = isActive;

        if (Object.keys(payload).length === 0) {
          setFormError(null);
          setErrors({});
          setFormNotice('Nenhuma alteração para salvar.');
          setSubmitting(false);
          return;
        }

        const updated = await updateProduct(editing.id, payload);
        onSaved(updated, 'updated');
      } else {
        const payload: ProductCreatePayload = {
          name: trimmedName,
          description: trimmedDescription === '' ? null : trimmedDescription,
          price: priceCheck.value,
        };
        const created = await createProduct(payload);
        onSaved(created, 'created');
        setName('');
        setDescription('');
        setPrice('');
        setErrors({});
        setFormNotice(null);
      }
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        const mapped: FormErrors = {};
        if (error.fieldErrors.name) mapped.name = error.fieldErrors.name;
        if (error.fieldErrors.description) mapped.description = error.fieldErrors.description;
        if (error.fieldErrors.price) mapped.price = error.fieldErrors.price;
        setErrors(mapped);
        const firstInvalid = mapped.name
          ? 'admin-product-name'
          : mapped.description
            ? 'admin-product-description'
            : mapped.price
              ? 'admin-product-price'
              : null;
        if (firstInvalid) document.getElementById(firstInvalid)?.focus();
      } else {
        setFormError(
          editing
            ? 'Não foi possível atualizar o produto agora. Tente novamente.'
            : 'Não foi possível cadastrar o produto agora. Tente novamente.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  const heading = editing ? `Editar produto #${editing.id}` : 'Novo produto';

  return (
    <section className="panel admin-form-panel" aria-labelledby="admin-product-form-title">
      <header className="admin-panel__head">
        <div>
          <p className="eyebrow">{editing ? 'Ajuste o balcão' : 'Entrada no balcão'}</p>
          <h2 id="admin-product-form-title">{heading}</h2>
        </div>
        {editing && (
          <span className={`badge ${editing.is_active ? 'badge--active' : 'badge--inactive'}`}>
            {editing.is_active ? 'Ativo' : 'Inativo'}
          </span>
        )}
      </header>

      {!editing && (
        <p className="admin-form-note">
          Produtos cadastrados entram ativos no catálogo. A API não possui campos de imagem,
          estoque ou categoria: a arte é gerada localmente a partir do nome.
        </p>
      )}
      {editing && !editing.is_active && (
        <div className="alert alert--warn">
          <span className="alert__icon" aria-hidden="true">
            <Icon name="alert" size={20} />
          </span>
          <div className="alert__body">
            Este produto está inativo e não aparece na listagem do catálogo. Salve com “Produto
            ativo” marcado para reativá-lo, ou desmarque para desativar um produto ativo.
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
          <label htmlFor="admin-product-name" className="field__label">
            Nome <span className="req" aria-hidden="true">*</span>
          </label>
          <input
            id="admin-product-name"
            className="input"
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setFormNotice(null);
              if (errors.name) setErrors((current) => ({ ...current, name: undefined }));
            }}
            placeholder="Ex.: Espada de cobre"
            maxLength={MAX_NAME}
            required
            aria-invalid={errors.name ? 'true' : undefined}
            aria-describedby={errors.name ? 'admin-product-name-error' : undefined}
          />
          {errors.name && (
            <span id="admin-product-name-error" className="field__error" role="alert">
              <Icon name="alert" size={14} />
              {errors.name}
            </span>
          )}
        </div>

        <div className="field">
          <label htmlFor="admin-product-description" className="field__label">
            Descrição
          </label>
          <textarea
            id="admin-product-description"
            className="textarea"
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
              setFormNotice(null);
              if (errors.description) {
                setErrors((current) => ({ ...current, description: undefined }));
              }
            }}
            placeholder="Conte o que este item faz ou traz para a jornada."
            maxLength={MAX_DESCRIPTION}
            rows={4}
            aria-invalid={errors.description ? 'true' : undefined}
            aria-describedby={
              errors.description
                ? 'admin-product-description-hint admin-product-description-error'
                : 'admin-product-description-hint'
            }
          />
          <span id="admin-product-description-hint" className="field__hint">
            Opcional, até {MAX_DESCRIPTION.toLocaleString('pt-BR')} caracteres.
          </span>
          {errors.description && (
            <span id="admin-product-description-error" className="field__error" role="alert">
              <Icon name="alert" size={14} />
              {errors.description}
            </span>
          )}
        </div>

        <div className="field">
          <label htmlFor="admin-product-price" className="field__label">
            Preço em reais (R$) <span className="req" aria-hidden="true">*</span>
          </label>
          <input
            id="admin-product-price"
            className="input"
            type="text"
            inputMode="decimal"
            value={price}
            onChange={(event) => {
              setPrice(event.target.value);
              setFormNotice(null);
              if (errors.price) setErrors((current) => ({ ...current, price: undefined }));
            }}
            placeholder="19,90"
            required
            aria-invalid={errors.price ? 'true' : undefined}
            aria-describedby={
              errors.price
                ? 'admin-product-price-hint admin-product-price-error'
                : 'admin-product-price-hint'
            }
          />
          <span id="admin-product-price-hint" className="field__hint">
            De R$ 0,01 a R$ 100.000,00, com até duas casas decimais.
          </span>
          {errors.price && (
            <span id="admin-product-price-error" className="field__error" role="alert">
              <Icon name="alert" size={14} />
              {errors.price}
            </span>
          )}
        </div>

        {editing && (
          <div className="check-field">
            <input
              id="admin-product-active"
              type="checkbox"
              checked={isActive}
              onChange={(event) => {
                setIsActive(event.target.checked);
                setFormNotice(null);
              }}
              aria-describedby="admin-product-active-hint"
            />
            <label htmlFor="admin-product-active">Produto ativo no catálogo</label>
            <span id="admin-product-active-hint" className="field__hint">
              Desmarcar tira o produto do catálogo ativo; ele pode ser reativado depois pelo
              código ou por esta tela.
            </span>
          </div>
        )}

        <div className="form-actions">
          <button type="submit" className="btn btn--gold" disabled={submitting}>
            {submitting ? (
              <>
                <PixelLoader label={editing ? 'Salvando produto' : 'Cadastrando produto'} />
                {editing ? 'Salvando…' : 'Cadastrando…'}
              </>
            ) : editing ? (
              <>
                <Icon name="check" size={18} />
                Salvar alterações
              </>
            ) : (
              <>
                <Icon name="plus" size={18} />
                Cadastrar produto
              </>
            )}
          </button>
          {editing && (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={onCancelEdit}
              disabled={submitting}
            >
              Cancelar edição
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

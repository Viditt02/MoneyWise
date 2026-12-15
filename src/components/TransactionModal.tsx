import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowDownLeft, ArrowUpRight, X } from 'lucide-react';
import type { Transaction, TransactionType } from '../types/moneywise';
import { paiseToInputString } from '../utils/currency';
import {
  getCategoriesForType,
  MAX_NOTE_LENGTH,
  validateTransactionDraft,
  type TransactionDraft,
} from '../utils/validation';

interface TransactionModalProps {
  open: boolean;
  editingTransaction: Transaction | null;
  todayStr: string;
  onSave: (payload: {
    id?: string;
    date: string;
    type: TransactionType;
    category: Transaction['category'];
    amountPaise: number;
    note: string;
  }) => void;
  onClose: () => void;
}

export function TransactionModal({
  open,
  editingTransaction,
  todayStr,
  onSave,
  onClose,
}: TransactionModalProps) {
  const [date, setDate] = useState(todayStr);
  const [type, setType] = useState<TransactionType>('money_out');
  const [category, setCategory] = useState<string>('Food & Snacks');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Partial<Record<keyof TransactionDraft, string>>>({});
  const submittingRef = useRef(false);
  const amountInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    submittingRef.current = false;
    setErrors({});

    if (editingTransaction) {
      setDate(editingTransaction.date);
      setType(editingTransaction.type);
      setCategory(editingTransaction.category);
      setAmount(paiseToInputString(editingTransaction.amountPaise));
      setNote(editingTransaction.note);
    } else {
      setDate(todayStr);
      setType('money_out');
      setCategory('Food & Snacks');
      setAmount('');
      setNote('');
    }
  }, [open, editingTransaction, todayStr]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const availableCategories = getCategoriesForType(type);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const nextCategories = getCategoriesForType(nextType);
    if (!(nextCategories as readonly string[]).includes(category)) {
      setCategory(nextCategories[0]);
    }
    setErrors((prev) => ({ ...prev, type: undefined, category: undefined }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const result = validateTransactionDraft(
      { date, type, category, amount, note },
      todayStr
    );

    if (!result.valid || !result.sanitized) {
      setErrors(result.errors);
      return;
    }

    submittingRef.current = true;
    onSave({
      id: editingTransaction?.id,
      ...result.sanitized,
    });
  };

  const isEditing = Boolean(editingTransaction);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-lg dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h2
              id="tx-modal-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              {isEditing ? 'Edit Transaction' : 'Add Transaction'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Record completed fictional pocket money or expenses (today or earlier).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close transaction form"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {/* Transaction Type */}
          <fieldset>
            <legend className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Transaction type <span className="text-[#DC2626]" aria-hidden="true">*</span>
            </legend>
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleTypeChange('money_in')}
                aria-pressed={type === 'money_in'}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  type === 'money_in'
                    ? 'border-[#16A34A] bg-emerald-50 text-[#047857] dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <ArrowDownLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Money In</span>
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('money_out')}
                aria-pressed={type === 'money_out'}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  type === 'money_out'
                    ? 'border-[#DC2626] bg-red-50 text-[#DC2626] dark:border-red-500 dark:bg-red-950/50 dark:text-red-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Money Out</span>
              </button>
            </div>
            {errors.type && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-[#DC2626] dark:text-red-400">
                {errors.type}
              </p>
            )}
          </fieldset>

          {/* Date & Amount row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tx-date"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Transaction date <span className="text-[#DC2626]" aria-hidden="true">*</span>
              </label>
              <input
                id="tx-date"
                type="date"
                max={todayStr}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setErrors((prev) => ({ ...prev, date: undefined }));
                }}
                required
                aria-invalid={Boolean(errors.date)}
                aria-describedby={errors.date ? 'tx-date-error' : undefined}
                className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              {errors.date && (
                <p
                  id="tx-date-error"
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-[#DC2626] dark:text-red-400"
                >
                  {errors.date}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="tx-amount"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Amount (₹) <span className="text-[#DC2626]" aria-hidden="true">*</span>
              </label>
              <div className="relative mt-1.5">
                <span
                  className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-medium text-slate-500 dark:text-slate-400"
                  aria-hidden="true"
                >
                  ₹
                </span>
                <input
                  ref={amountInputRef}
                  id="tx-amount"
                  type="text"
                  inputMode="decimal"
                  placeholder="e.g. 250 or 45.50"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    setErrors((prev) => ({ ...prev, amount: undefined }));
                  }}
                  required
                  aria-invalid={Boolean(errors.amount)}
                  aria-describedby={errors.amount ? 'tx-amount-error' : 'tx-amount-help'}
                  className="block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-7 text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              {errors.amount ? (
                <p
                  id="tx-amount-error"
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-[#DC2626] dark:text-red-400"
                >
                  {errors.amount}
                </p>
              ) : (
                <p id="tx-amount-help" className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Positive rupee amount, up to 2 decimal places.
                </p>
              )}
            </div>
          </div>

          {/* Category */}
          <div>
            <label
              htmlFor="tx-category"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Category <span className="text-[#DC2626]" aria-hidden="true">*</span>
            </label>
            <select
              id="tx-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setErrors((prev) => ({ ...prev, category: undefined }));
              }}
              required
              aria-invalid={Boolean(errors.category)}
              aria-describedby={errors.category ? 'tx-category-error' : undefined}
              className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {errors.category && (
              <p
                id="tx-category-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-[#DC2626] dark:text-red-400"
              >
                {errors.category}
              </p>
            )}
          </div>

          {/* Optional Note */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="tx-note"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Note <span className="font-normal text-slate-500 dark:text-slate-400">(optional)</span>
              </label>
              <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {note.trim().length} / {MAX_NOTE_LENGTH}
              </span>
            </div>
            <input
              id="tx-note"
              type="text"
              maxLength={MAX_NOTE_LENGTH + 10}
              placeholder="Short description (e.g. Canteen lunch or bus fare)"
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setErrors((prev) => ({ ...prev, note: undefined }));
              }}
              aria-invalid={Boolean(errors.note)}
              aria-describedby={errors.note ? 'tx-note-error' : undefined}
              className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            {errors.note && (
              <p
                id="tx-note-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-[#DC2626] dark:text-red-400"
              >
                {errors.note}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 pt-4 dark:border-slate-800 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-lg bg-[#047857] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 whitespace-nowrap"
            >
              {isEditing ? 'Save Changes' : 'Save Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

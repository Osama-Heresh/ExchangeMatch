import { Download, Printer, X } from 'lucide-react';
import { useI18n } from '../engine/i18n/i18nContext';
import type { InvoiceRecord } from '../types/billing';

interface InvoiceDetailModalProps {
  invoice: InvoiceRecord;
  onClose: () => void;
}

export function InvoiceDetailModal({ invoice, onClose }: InvoiceDetailModalProps) {
  const { t, formatDate, formatCurrency } = useI18n();
  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(invoice, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invoice.invoiceNumber}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-navy-950/60 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Invoice ${invoice.invoiceNumber}`}
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full p-6 sm:p-8 space-y-6 my-8">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-emerald-700">
              {invoice.environmentLabel}
            </p>
            <h2 className="font-display text-2xl font-bold text-navy-900 font-mono">
              <bdi>{invoice.invoiceNumber}</bdi>
            </h2>
            <p className="text-xs text-slate-500">
              <span className="font-mono"><bdi>{invoice.invoiceId}</bdi></span> ·{' '}
              <span className="font-mono"><bdi>{invoice.subscriptionId || t('billing.statusPending')}</bdi></span>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('common.print')}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="px-3 py-1.5 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('common.downloadJson')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('common.close')}
              className="p-2 text-slate-500 hover:text-navy-900 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Billing Parties & Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
          <div className="space-y-1">
            <p className="font-semibold text-navy-900">{t('billing.billedTo')}</p>
            <p className="font-semibold text-slate-900"><bdi>{invoice.customerBillingName}</bdi></p>
            <p className="text-slate-600"><bdi>{invoice.billingEmail}</bdi></p>
            <p className="text-slate-600">{invoice.billingAddress || '—'}</p>
            {invoice.taxRegistrationNumber && (
              <p className="font-mono text-slate-600">
                <bdi>{invoice.taxRegistrationNumber}</bdi>
              </p>
            )}
          </div>
          <div className="space-y-1 sm:text-end tabular-nums">
            <p className="font-semibold text-navy-900">
              {t('common.status')}:{' '}
              <span className="uppercase text-emerald-700">{invoice.status.replace('_', ' ')}</span>
            </p>
            <p className="text-slate-600">
              {t('common.date')}: <span className="font-mono"><bdi>{formatDate(invoice.issueDate)}</bdi></span>
            </p>
            {invoice.dueDate && (
              <p className="text-slate-600">
                <span className="font-mono"><bdi>{formatDate(invoice.dueDate)}</bdi></span>
              </p>
            )}
            {invoice.paidDate && (
              <p className="text-slate-600">
                {t('billing.statusPaid')}: <span className="font-mono"><bdi>{formatDate(invoice.paidDate)}</bdi></span>
              </p>
            )}
            <p className="text-slate-600">
              <span className="font-mono">
                <bdi>{formatDate(invoice.billingPeriodStart)} – {formatDate(invoice.billingPeriodEnd)}</bdi>
              </span>
            </p>
          </div>
        </div>

        {/* Line Items */}
        <div className="overflow-x-auto border-t border-b border-slate-200 py-3">
          <table className="w-full text-start text-xs border-collapse tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pe-4 font-semibold">{t('billing.lineItem')}</th>
                <th className="py-2 px-3 text-end font-semibold">{t('common.quantity')}</th>
                <th className="py-2 px-3 text-end font-semibold">{t('common.unitPrice')}</th>
                <th className="py-2 ps-3 text-end font-semibold">
                  {t('common.amount')} ({invoice.currency})
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoice.lineItems.map((item) => (
                <tr key={item.lineId}>
                  <td className="py-2.5 pe-4 text-slate-800">{item.description}</td>
                  <td className="py-2.5 px-3 text-end font-mono">{item.quantity}</td>
                  <td className="py-2.5 px-3 text-end font-mono">
                    <bdi>{formatCurrency(item.unitAmountUsd, invoice.currency)}</bdi>
                  </td>
                  <td className="py-2.5 ps-3 text-end font-mono font-semibold text-navy-900">
                    <bdi>{formatCurrency(item.amountUsd, invoice.currency)}</bdi>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-xs tabular-nums">
          <div className="space-y-1 text-slate-600 max-w-md">
            <p>
              <strong className="text-navy-900">{invoice.planName}</strong> (v{invoice.planVersion} ·{' '}
              {invoice.billingInterval})
            </p>
            {invoice.relatedTransactionId && (
              <p className="font-mono"><bdi>{invoice.relatedTransactionId}</bdi></p>
            )}
            <p>{t('billing.zeroOverageNotice')}</p>
          </div>

          <div className="space-y-1.5 min-w-[220px] text-end">
            <div className="flex justify-between gap-6 text-slate-600">
              <span>{t('common.subtotal')}</span>
              <span className="font-mono"><bdi>{formatCurrency(invoice.subtotalUsd, invoice.currency)}</bdi></span>
            </div>
            {invoice.prorationCreditUsd > 0 && (
              <div className="flex justify-between gap-6 text-emerald-700">
                <span>{t('billing.prorationCreditLabel')}</span>
                <span className="font-mono">
                  <bdi>-{formatCurrency(invoice.prorationCreditUsd, invoice.currency)}</bdi>
                </span>
              </div>
            )}
            {invoice.discountUsd > 0 && (
              <div className="flex justify-between gap-6 text-emerald-700">
                <span>{t('billing.discountLabel')}</span>
                <span className="font-mono">
                  <bdi>-{formatCurrency(invoice.discountUsd, invoice.currency)}</bdi>
                </span>
              </div>
            )}
            <div className="flex justify-between gap-6 text-slate-600">
              <span>{t('billing.taxLabel', { rate: invoice.taxRatePercent })}</span>
              <span className="font-mono"><bdi>{formatCurrency(invoice.taxAmountUsd, invoice.currency)}</bdi></span>
            </div>
            <div className="flex justify-between gap-6 text-sm font-bold text-navy-900 pt-1.5 border-t border-slate-200">
              <span>{t('common.total')} ({invoice.currency})</span>
              <span className="font-mono"><bdi>{formatCurrency(invoice.totalUsd, invoice.currency)}</bdi></span>
            </div>
            {invoice.refundedAmountUsd > 0 && (
              <div className="flex justify-between gap-6 text-rose-700 font-semibold">
                <span>{t('billing.statusRefunded')}</span>
                <span className="font-mono">
                  <bdi>-{formatCurrency(invoice.refundedAmountUsd, invoice.currency)}</bdi>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Refund Audit History */}
        {invoice.refunds.length > 0 && (
          <div className="pt-3 border-t border-slate-200 space-y-2 text-xs">
            <p className="font-semibold text-navy-900">{t('billing.refundRecordsTitle')}</p>
            <div className="divide-y divide-slate-100">
              {invoice.refunds.map((rf) => (
                <div key={rf.refundId} className="py-2 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-mono font-semibold text-navy-900"><bdi>{rf.refundId}</bdi></span> ·{' '}
                    <span className="capitalize">{rf.refundType}</span> ({rf.status}) — {rf.reason}
                  </div>
                  <span className="font-mono font-semibold text-rose-700 tabular-nums">
                    <bdi>-{formatCurrency(rf.amountUsd, invoice.currency)}</bdi>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

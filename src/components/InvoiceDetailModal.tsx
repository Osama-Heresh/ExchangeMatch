import { Download, Printer, X } from 'lucide-react';
import type { InvoiceRecord } from '../types/billing';

interface InvoiceDetailModalProps {
  invoice: InvoiceRecord;
  onClose: () => void;
}

export function InvoiceDetailModal({ invoice, onClose }: InvoiceDetailModalProps) {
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
              {invoice.environmentLabel} · Immutable Historical Invoice
            </p>
            <h2 className="font-display text-2xl font-bold text-navy-900 font-mono">
              {invoice.invoiceNumber}
            </h2>
            <p className="text-xs text-slate-500">
              Invoice ID: <span className="font-mono">{invoice.invoiceId}</span> · Subscription:{' '}
              <span className="font-mono">{invoice.subscriptionId || 'Pending'}</span>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="px-3 py-1.5 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>JSON</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice preview"
              className="p-2 text-slate-500 hover:text-navy-900 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Billing Parties & Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
          <div className="space-y-1">
            <p className="font-semibold text-navy-900">Billed To</p>
            <p className="font-semibold text-slate-900">{invoice.customerBillingName}</p>
            <p className="text-slate-600">{invoice.billingEmail}</p>
            <p className="text-slate-600">{invoice.billingAddress || 'No address provided'}</p>
            {invoice.taxRegistrationNumber && (
              <p className="font-mono text-slate-600">
                Tax / VAT ID: {invoice.taxRegistrationNumber}
              </p>
            )}
          </div>
          <div className="space-y-1 sm:text-right tabular-nums">
            <p className="font-semibold text-navy-900">
              Status:{' '}
              <span className="uppercase text-emerald-700">{invoice.status.replace('_', ' ')}</span>
            </p>
            <p className="text-slate-600">
              Issue Date: <span className="font-mono">{new Date(invoice.issueDate).toLocaleDateString()}</span>
            </p>
            {invoice.dueDate && (
              <p className="text-slate-600">
                Due Date: <span className="font-mono">{new Date(invoice.dueDate).toLocaleDateString()}</span>
              </p>
            )}
            {invoice.paidDate && (
              <p className="text-slate-600">
                Paid Date: <span className="font-mono">{new Date(invoice.paidDate).toLocaleDateString()}</span>
              </p>
            )}
            <p className="text-slate-600">
              Period:{' '}
              <span className="font-mono">
                {new Date(invoice.billingPeriodStart).toLocaleDateString()} –{' '}
                {new Date(invoice.billingPeriodEnd).toLocaleDateString()}
              </span>
            </p>
          </div>
        </div>

        {/* Line Items */}
        <div className="overflow-x-auto border-t border-b border-slate-200 py-3">
          <table className="w-full text-left text-xs border-collapse tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4 font-semibold">Line Item</th>
                <th className="py-2 px-3 text-right font-semibold">Qty</th>
                <th className="py-2 px-3 text-right font-semibold">Unit</th>
                <th className="py-2 pl-3 text-right font-semibold">Amount ({invoice.currency})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoice.lineItems.map((item) => (
                <tr key={item.lineId}>
                  <td className="py-2.5 pr-4 text-slate-800">{item.description}</td>
                  <td className="py-2.5 px-3 text-right font-mono">{item.quantity}</td>
                  <td className="py-2.5 px-3 text-right font-mono">
                    ${item.unitAmountUsd.toFixed(2)}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono font-semibold text-navy-900">
                    ${item.amountUsd.toFixed(2)}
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
              Plan: <strong className="text-navy-900">{invoice.planName}</strong> (v{invoice.planVersion} ·{' '}
              {invoice.billingInterval})
            </p>
            {invoice.relatedTransactionId && (
              <p className="font-mono">Transaction: {invoice.relatedTransactionId}</p>
            )}
            <p>
              ExchangeMatch never charges automatic overage fees beyond plan ceilings.
            </p>
          </div>

          <div className="space-y-1.5 min-w-[220px] text-right">
            <div className="flex justify-between gap-6 text-slate-600">
              <span>Subtotal</span>
              <span className="font-mono">${invoice.subtotalUsd.toFixed(2)}</span>
            </div>
            {invoice.prorationCreditUsd > 0 && (
              <div className="flex justify-between gap-6 text-emerald-700">
                <span>Proration Credit</span>
                <span className="font-mono">-${invoice.prorationCreditUsd.toFixed(2)}</span>
              </div>
            )}
            {invoice.discountUsd > 0 && (
              <div className="flex justify-between gap-6 text-emerald-700">
                <span>Discount</span>
                <span className="font-mono">-${invoice.discountUsd.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between gap-6 text-slate-600">
              <span>Tax ({invoice.taxRatePercent}%)</span>
              <span className="font-mono">${invoice.taxAmountUsd.toFixed(2)}</span>
            </div>
            <div className="flex justify-between gap-6 text-sm font-bold text-navy-900 pt-1.5 border-t border-slate-200">
              <span>Total ({invoice.currency})</span>
              <span className="font-mono">${invoice.totalUsd.toFixed(2)}</span>
            </div>
            {invoice.refundedAmountUsd > 0 && (
              <div className="flex justify-between gap-6 text-rose-700 font-semibold">
                <span>Refunded</span>
                <span className="font-mono">-${invoice.refundedAmountUsd.toFixed(2)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Refund Audit History */}
        {invoice.refunds.length > 0 && (
          <div className="pt-3 border-t border-slate-200 space-y-2 text-xs">
            <p className="font-semibold text-navy-900">Refund Records</p>
            <div className="divide-y divide-slate-100">
              {invoice.refunds.map((rf) => (
                <div key={rf.refundId} className="py-2 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-mono font-semibold text-navy-900">{rf.refundId}</span> ·{' '}
                    <span className="capitalize">{rf.refundType}</span> ({rf.status}) — {rf.reason}
                  </div>
                  <span className="font-mono font-semibold text-rose-700 tabular-nums">
                    -${rf.amountUsd.toFixed(2)}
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

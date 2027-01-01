import { useEffect, useState } from 'react'
import { Search, Download, Eye, ReceiptText, RefreshCw, MessageCircle } from 'lucide-react'
import { apiRequest } from '../api'

const API_BASE_URL = 'http://127.0.0.1:8000'

type Invoice = {
    id?: number | string
    invoice_id?: number | string
    invoice_number?: string
    customer_name?: string
    customer_id?: number | string | null
    customer?: { id?: number | string; name?: string; phone?: string | null; email?: string | null }
    total?: number | string
    grand_total?: number | string
    payment_status?: string
    status?: string
    created_at?: string
}

export default function Invoices() {
    const [invoices, setInvoices] = useState<Invoice[]>([])
    const [customers, setCustomers] = useState<any[]>([])
    const [search, setSearch] = useState('')
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [selectedInvoice, setSelectedInvoice] = useState<any>(null)
    const [viewLoading, setViewLoading] = useState(false)
    const [clearingPayment, setClearingPayment] = useState(false)
    const [clearMethod, setClearMethod] = useState('Cash')
    const [sendingInvoiceId, setSendingInvoiceId] = useState<string | number | null>(null)

    async function loadInvoices() {
        setLoading(true)
        setError('')
        try {
            const [data, custData] = await Promise.all([
                apiRequest<any>('/invoices/'),
                apiRequest<any>('/customers/').catch(() => []),
            ])
            setInvoices(
                Array.isArray(data) ? data : Array.isArray(data.invoices) ? data.invoices : [],
            )
            setCustomers(
                Array.isArray(custData) ? custData : Array.isArray(custData.customers) ? custData.customers : [],
            )
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not load invoices')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadInvoices()
    }, [])

    function getCustomerName(invoice: any) {
        if (!invoice) return 'Walk-in Customer'
        if (invoice.customer_name) return invoice.customer_name
        if (invoice.customer?.name) return invoice.customer.name
        if (invoice.customer_id) {
            const match = customers.find(
                (c: any) => String(c.id ?? c.customer_id) === String(invoice.customer_id)
            )
            if (match) return match.name ?? match.customer_name
        }
        return 'Walk-in Customer'
    }

    const filteredInvoices = invoices.filter((invoice) => {
        const query = search.toLowerCase()
        const custName = getCustomerName(invoice).toLowerCase()
        const invNum = String(invoice.invoice_number ?? invoice.invoice_id ?? invoice.id ?? '').toLowerCase()
        return invNum.includes(query) || custName.includes(query)
    })



    function getInvoiceId(invoice: Invoice) {
        return invoice.id ?? invoice.invoice_id
    }

    async function viewInvoice(invoice: Invoice) {
        const id = getInvoiceId(invoice)
        if (id == null) {
            setError('Invoice ID is missing.')
            return
        }

        setViewLoading(true)
        setError('')
        try {
            const details = await apiRequest<any>(`/invoices/${id}`)
            setSelectedInvoice(details)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not load invoice details')
        } finally {
            setViewLoading(false)
        }
    }

    async function downloadPdf(invoice: Invoice) {
        const id = getInvoiceId(invoice)
        if (id == null) {
            setError('Invoice ID is missing. Cannot download PDF.')
            return
        }

        try {
            setError('')
            const response = await fetch(
                `${API_BASE_URL}/invoices/${encodeURIComponent(String(id))}/pdf`,
            )
            if (!response.ok) {
                throw new Error(`PDF request failed (${response.status})`)
            }

            const blob = await response.blob()
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = `${invoice.invoice_number ?? `invoice-${id}`}.pdf`
            document.body.appendChild(link)
            link.click()
            link.remove()
            URL.revokeObjectURL(url)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not download PDF')
        }
    }

    async function sendInvoiceWhatsApp(invoice: Invoice) {
        const id = getInvoiceId(invoice)

        if (id == null) {
            setError('Invoice ID is missing.')
            return
        }

        if (!invoice.customer_id || !invoice.customer?.phone) {
            setError('This invoice has no registered customer with a phone number.')
            return
        }

        try {
            setSendingInvoiceId(id)
            setError('')

            await apiRequest(`/invoices/${encodeURIComponent(String(id))}/send-whatsapp`, {
                method: 'POST',
                body: JSON.stringify({}),
            })

            window.alert('Invoice sent successfully via WhatsApp.')
        } catch (err) {
            setError(err instanceof Error ? err.message : 'WhatsApp sending failed.')
        } finally {
            setSendingInvoiceId(null)
        }
    }

    const lineItems = selectedInvoice
        ? selectedInvoice.items ?? selectedInvoice.invoice_items ?? []
        : []

    return (
        <div className="space-y-6">
            {viewLoading && (
                <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm dark:bg-slate-950/80">
                    <div className="size-16 animate-spin rounded-full border-4 border-slate-200 border-t-black dark:border-t-white" />
                    <p className="mt-4 text-sm font-medium text-slate-600 dark:text-slate-300">
                        Loading invoice details...
                    </p>
                </div>
            )}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <p className="text-sm text-slate-500">
                        All invoices saved in your billing database
                    </p>
                    <p className="mt-2 text-sm text-slate-500">
                        Total invoices:{' '}
                        <strong className="text-slate-900 dark:text-slate-100">
                            {invoices.length}
                        </strong>
                    </p>
                </div>

                <button
                    onClick={loadInvoices}
                    disabled={loading}
                    title="Refresh invoices"
                    className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            <div className="relative max-w-md">
                <Search
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search invoice number or customer..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-900"
                />
            </div>

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                    {error}
                </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                {loading ? (
                    <div className="space-y-3 p-5 animate-pulse">
                        {[1, 2, 3, 4, 5].map((i) => (
                            <div key={i} className="h-12 rounded-xl bg-slate-100 dark:bg-white/5" />
                        ))}
                    </div>
                ) : filteredInvoices.length === 0 ? (
                    <div className="p-12 text-center">
                        <ReceiptText size={36} className="mx-auto mb-3 text-slate-400" />
                        <p className="font-semibold">
                            {search ? 'No matching invoices found' : 'No invoices yet'}
                        </p>
                        <p className="mt-2 text-sm text-slate-500">
                            {search
                                ? 'Try a different invoice number or customer name.'
                                : 'Invoices will appear here after you create a bill.'}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800/60">
                                <tr>
                                    <th className="px-5 py-4 font-medium">Invoice</th>
                                    <th className="px-5 py-4 font-medium">Customer</th>
                                    <th className="px-5 py-4 font-medium">Date</th>
                                    <th className="px-5 py-4 font-medium">Amount</th>
                                    <th className="px-5 py-4 font-medium">Payment Status</th>
                                    <th className="px-5 py-4 text-right font-medium">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredInvoices.map((invoice, index) => (
                                    <tr
                                        key={getInvoiceId(invoice) ?? invoice.invoice_number ?? index}
                                        className="border-t border-slate-100 dark:border-slate-800"
                                    >
                                        <td className="whitespace-nowrap px-5 py-4 font-semibold">
                                            {invoice.invoice_number ?? invoice.invoice_id ?? invoice.id ?? '—'}
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                                            {invoice.customer_name ?? invoice.customer?.name ?? 'Walk-in Customer'}
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                                            {invoice.created_at
                                                ? new Date(invoice.created_at).toLocaleDateString('en-IN')
                                                : '—'}
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-4 font-medium">
                                            ₹
                                            {Number(invoice.total ?? invoice.grand_total ?? 0).toLocaleString(
                                                'en-IN',
                                                { minimumFractionDigits: 2, maximumFractionDigits: 2 },
                                            )}
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-4">
                                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                                                {invoice.payment_status ?? invoice.status ?? 'Created'}
                                            </span>
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-4">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => sendInvoiceWhatsApp(invoice)}
                                                    disabled={sendingInvoiceId !== null}
                                                    title="Send invoice on WhatsApp"
                                                    className="rounded-lg border border-green-200 p-2 text-green-700 hover:bg-green-50 disabled:opacity-50 dark:border-green-900 dark:hover:bg-green-950"
                                                >
                                                    {sendingInvoiceId === getInvoiceId(invoice) ? (
                                                        <RefreshCw size={16} className="animate-spin" />
                                                    ) : (
                                                        <MessageCircle size={16} />
                                                    )}
                                                </button>

                                                <button
                                                    onClick={() => viewInvoice(invoice)}
                                                    disabled={viewLoading}
                                                    title="View Invoice"
                                                    className="rounded-lg border border-slate-200 p-2 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
                                                >
                                                    <Eye size={16} />
                                                </button>
                                                <button
                                                    onClick={() => downloadPdf(invoice)}
                                                    title="Download PDF"
                                                    className="rounded-lg border border-slate-200 p-2 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                                                >
                                                    <Download size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {selectedInvoice && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">
                        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-700">
                            <div>
                                <h2 className="text-xl font-bold">Invoice Details</h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    {selectedInvoice.invoice_number ??
                                        `Invoice #${selectedInvoice.id ?? selectedInvoice.invoice_id ?? ''}`}
                                </p>
                            </div>
                            <button
                                onClick={() => setSelectedInvoice(null)}
                                className="rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                            >
                                Close
                            </button>
                        </div>

                        <div className="grid gap-4 py-5 sm:grid-cols-2">
                            <div>
                                <p className="text-xs text-slate-500">Customer</p>
                                <p className="mt-1 font-medium">
                                    {selectedInvoice.customer_name ??
                                        selectedInvoice.customer?.name ??
                                        'Walk-in Customer'}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500">Payment Status</p>
                                <p className="mt-1 font-medium">
                                    {selectedInvoice.payment_status ?? selectedInvoice.status ?? '—'}
                                </p>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800">
                                    <tr>
                                        <th className="p-3">Item</th>
                                        <th className="p-3">Qty</th>
                                        <th className="p-3">Price</th>
                                        <th className="p-3 text-right">Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {lineItems.map((item: any, index: number) => (
                                        <tr
                                            key={item.id ?? index}
                                            className="border-b border-slate-100 dark:border-slate-800"
                                        >
                                            <td className="p-3">
                                                {item.product_name ?? item.product?.name ?? item.name ?? 'Item'}
                                            </td>
                                            <td className="p-3">{item.quantity ?? item.qty ?? '—'}</td>
                                            <td className="p-3">
                                                ₹{Number(item.unit_price ?? item.price ?? 0).toLocaleString('en-IN')}
                                            </td>
                                            <td className="p-3 text-right">
                                                ₹
                                                {Number(
                                                    item.total ??
                                                    item.line_total ??
                                                    Number(item.quantity ?? item.qty ?? 0) *
                                                    Number(item.unit_price ?? item.price ?? 0),
                                                ).toLocaleString('en-IN')}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="ml-auto mt-5 max-w-xs space-y-2 border-t border-slate-200 pt-4 text-sm dark:border-slate-700">
                            <div className="flex justify-between">
                                <span className="text-slate-500">Subtotal</span>
                                <span>₹{Number(selectedInvoice.subtotal ?? 0).toLocaleString('en-IN')}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Tax</span>
                                <span>₹{Number(selectedInvoice.tax ?? 0).toLocaleString('en-IN')}</span>
                            </div>
                            <div className="flex justify-between text-lg font-bold">
                                <span>Total</span>
                                <span>
                                    ₹
                                    {Number(
                                        selectedInvoice.total ?? selectedInvoice.grand_total ?? 0,
                                    ).toLocaleString('en-IN', {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                    })}
                                </span>
                            </div>
                        </div>

                        {['pending', 'partial', 'unpaid', 'created'].includes(
                            String(selectedInvoice.payment_status ?? selectedInvoice.status ?? '').toLowerCase()
                        ) && (
                            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/40 dark:bg-amber-950/20">
                                <div>
                                    <p className="text-xs font-bold text-amber-800 dark:text-amber-300">
                                        Pending / Partial Payment
                                    </p>
                                    <p className="text-[11px] text-amber-700/80 dark:text-amber-400/80">
                                        Select payment method to clear this invoice balance
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <select
                                        value={clearMethod}
                                        onChange={(e) => setClearMethod(e.target.value)}
                                        className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium outline-none dark:border-slate-700 dark:bg-slate-800"
                                    >
                                        <option value="Cash">Cash</option>
                                        <option value="UPI">UPI</option>
                                        <option value="Card">Card</option>
                                        <option value="Bank Transfer">Bank Transfer</option>
                                    </select>
                                    <button
                                        disabled={clearingPayment}
                                        onClick={async () => {
                                            const invId = selectedInvoice.id ?? selectedInvoice.invoice_id
                                            setClearingPayment(true)
                                            try {
                                                await apiRequest(`/invoices/${invId}/pay`, {
                                                    method: 'POST',
                                                    body: JSON.stringify({ payment_method: clearMethod }),
                                                })
                                                setSelectedInvoice({
                                                    ...selectedInvoice,
                                                    payment_status: 'Paid',
                                                    payment_method: clearMethod,
                                                })
                                                loadInvoices()
                                            } catch (err) {
                                                alert(err instanceof Error ? err.message : 'Failed to clear payment')
                                            } finally {
                                                setClearingPayment(false)
                                            }
                                        }}
                                        className="rounded-xl bg-black px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-slate-200 transition"
                                    >
                                        {clearingPayment ? 'Clearing...' : 'Mark as Paid'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}

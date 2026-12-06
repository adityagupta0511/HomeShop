import {currency} from '@/utils/format.js'

export function OrderSummary({order}) {
  return <><div className="page-heading"><div><h3>Order #{order.id.slice(0,8).toUpperCase()}</h3><p className="muted">{new Date(order.createdAt).toLocaleString('en-IN')}</p></div><span className="order-status">{order.status}</span></div><p>{order.items.map(item=>item.name+' × '+item.quantity).join(', ')}</p><div className="summary-line"><span>{order.method==='online'?'Online payment':'Cash on delivery'}</span><b>{currency(order.total)}</b></div></>
}

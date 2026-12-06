import {api} from '@/services/api.js'
import {currency, formValues} from '@/utils/format.js'
import {useEffect, useState} from 'react'

export function StoreSettings() {
  const [settings,setSettings]=useState(null)
  const [result,setResult]=useState({})
  const [busy,setBusy]=useState(false)
  useEffect(()=>{api('/admin/shopping').then(setSettings).catch(error=>setResult({error:error.message}))},[])
  async function save(path,data,message) {
    setBusy(true);setResult({})
    try{const response=await api(path,'PUT',data);setResult({message});return response}
    catch(error){setResult({error:error.message})}
    finally{setBusy(false)}
  }
  return <section className="two-col">
    <form className="panel form" onSubmit={async event=>{
      event.preventDefault()
      const values=formValues(event)
      const list=await save('/admin/coupons',{...values,active:values.active==='on',percent:Number(values.percent),minimum:Number(values.minimum),maximum:Number(values.maximum),expires:values.expires?new Date(values.expires).toISOString():null},'Coupon saved.')
      if(list)setSettings(current=>({...current,coupons:list}))
    }}><h2>Coupons</h2>
    <div className="coupon-admin-list">{settings?.coupons.map(coupon=><p key={coupon.code}><b>{coupon.code}</b> · {coupon.percent}% up to {currency(coupon.maximum)} · minimum {currency(coupon.minimum)} · {coupon.active?'Enabled':'Disabled'}</p>)}</div>
    <label>Coupon code<input name="code" required maxLength={25} placeholder="FRESH10"/></label>
    <label>Discount (%)<input name="percent" required type="number" min="1" max="90"/></label>
    <label>Minimum subtotal (₹)<input name="minimum" required type="number" min="0"/></label>
    <label>Maximum discount (₹)<input name="maximum" required type="number" min="1"/></label>
    <label>Expiration<input name="expires" type="datetime-local"/></label>
    <label className="radio"><input type="checkbox" name="active" defaultChecked/> Active</label>
    <p className="muted">Use the same code to update a coupon.</p><button className="button" disabled={busy}>Save coupon</button></form>
    <div className="form">
    <form className="panel form" key={settings?'loaded':'loading'} onSubmit={async event=>{
      event.preventDefault()
      const {zones}=formValues(event)
      const values=zones.split('\n').map(row=>row.trim()).filter(Boolean).map(row=>{
        const [pin,eta]=row.split(',').map(value=>value.trim())
        return {pin,etaMinutes:eta?Number(eta):null}
      })
      const response=await save('/admin/delivery',values,'Delivery zones saved.')
      if(response)setSettings(current=>({...current,zones:response}))
    }}><h2>Delivery zones</h2><p>Enter one delivery PIN code per line. Add a comma and a verified ETA in minutes if available.</p>
      <label>Delivery PIN codes<textarea rows={6} name="zones" disabled={!settings} placeholder="110001" defaultValue={Object.entries(settings?.zones||{}).map(([pin,eta])=>pin+(eta?','+eta:'')).join('\n')}/></label>
      <button className="button" disabled={busy||!settings}>Save delivery zones</button>
    </form>
    {result.error&&<p className="error" role="alert">{result.error}</p>}{result.message&&<p className="success" role="status">{result.message}</p>}
    </div>
  </section>
}

export function TicketUpdate({ticket,onSaved}) {
  const [status,setStatus]=useState('')
  const [busy,setBusy]=useState(false)
  return <form className="form ticket-form" onSubmit={async event=>{
    event.preventDefault()
    const data=formValues(event)
    setBusy(true);setStatus('')
    try{await api('/admin/tickets/'+ticket.id,'PATCH',data);await onSaved();setStatus('Request updated.')}
    catch(error){setStatus(error.message)}
    finally{setBusy(false)}
  }}>
    <label>Request status<select name="status" defaultValue={ticket.status||'Open'}>{['Open','In review','Resolved'].map(value=><option key={value}>{value}</option>)}</select></label>
    <label>Reply<textarea name="reply" maxLength={2000} defaultValue={ticket.reply||''}/></label><button className="secondary" disabled={busy}>Update request</button>
    {status&&<p role="status">{status}</p>}
  </form>
}

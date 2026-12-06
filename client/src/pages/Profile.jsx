import {AddressFields} from '@/components/Checkout/AddressFields.jsx'
import {Heart, MapPin, Package} from 'lucide-react'
import {Link, useLocation, useNavigate} from 'react-router-dom'
import {LoadingPage, SignInRequired, Status} from '@/components/common/Status.jsx'
import {api} from '@/services/api.js'
import {formValues} from '@/utils/format.js'
import {useEffect, useRef, useState} from 'react'

export function Account({shop}) {
  const {user,setUser,notice}=shop
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const nav=useNavigate()
  const {search}=useLocation()
  const addressesRef=useRef(null)
  const showAddresses=new URLSearchParams(search).get('section')==='addresses'
  useEffect(()=>{
    if(!showAddresses||!user)return
    const frame=requestAnimationFrame(()=>{
      addressesRef.current?.focus({preventScroll:true})
      addressesRef.current?.scrollIntoView({block:'start'})
    })
    return()=>cancelAnimationFrame(frame)
  },[showAddresses,user?.id])
  if(shop.sessionLoading)return <LoadingPage message="Loading your account…"/>
  if(!user)return <SignInRequired next={showAddresses?'/account?section=addresses':'/account'}/>
  async function update(path,method,body,message,form) {
    setBusy(true);setError('')
    try{setUser(await api(path,method,body));notice(message);form?.reset()}
    catch(error){setError(error.message)}
    finally{setBusy(false)}
  }
  return <main className="wrap page account-page"><div className="page-heading account-heading"><div><h1>My account</h1><p className="account-name">{user.name}</p><p className="muted">{user.email}</p></div><button className="secondary" disabled={busy} onClick={async()=>{
    setBusy(true)
    try{await api('/logout','POST',{});setUser(null);nav('/')}
    catch(error){setError(error.message)}
    finally{setBusy(false)}
  }}>Sign out</button></div>
    <nav className="account-links account-shortcuts" aria-label="Account shortcuts"><Link className="secondary" to="/lists">My grocery lists</Link><Link className="secondary" to="/orders"><Package size={18}/> My orders</Link><Link className="secondary" to="/favorites"><Heart size={18}/> Favorites</Link>{user.role!=='customer'&&<Link className="secondary" to="/dashboard">Dashboard</Link>}</nav>
    <Status message={error} error/>
    {shop.config.emailEnabled&&!user.verified&&<p className="verification"><button className="secondary" disabled={busy} onClick={async()=>{
      setBusy(true)
      try{await api('/send-verification','POST',{});notice('Check your inbox for a verification link.')}
      catch(error){setError(error.message)}
      finally{setBusy(false)}
    }}>Send email verification link</button></p>}
    <div className="two-col"><section className="panel"><h2>Profile</h2><form className="form" onSubmit={event=>{event.preventDefault();update('/me','PATCH',formValues(event),'Profile saved')}}><label>Full name<input name="name" defaultValue={user.name} required minLength={2}/></label><label>Mobile number<input name="phone" type="tel" defaultValue={user.phone} required minLength={9}/></label><button className="button" disabled={busy}>Save profile</button></form></section>
    <section className="panel account-addresses" ref={addressesRef} tabIndex={-1}><h2>Saved addresses</h2>{user.addresses.map(address=><div className="saved-address" key={address.id}><div className="address-card"><MapPin size={19}/><p><b>{address.name}</b><br/>{address.line}, {address.city} {address.pin}</p></div><button className="text-link" type="button" disabled={busy} onClick={()=>update('/addresses/'+address.id,'DELETE',{},'Address removed')}>Remove</button></div>)}
      <details className="add-address" open={!user.addresses.length}><summary>Add an address</summary><form className="form" onSubmit={event=>{event.preventDefault();update('/addresses','POST',formValues(event),'Address saved',event.currentTarget)}}><label>Address label<select name="label"><option>Home</option><option>Work</option><option>Other</option></select></label><AddressFields value={{name:user.name,phone:user.phone}}/><button className="button" disabled={busy}>Save address</button></form></details>
    </section></div>
  </main>
}

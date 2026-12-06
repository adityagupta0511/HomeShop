import {Compass, MapPin} from 'lucide-react'
import {api} from '@/services/api.js'
import {useEffect, useState} from 'react'

export function DeliveryPicker({shop,onSelect}) {
  const [pin,setPin]=useState(shop.delivery?.pin||'')
  const [city,setCity]=useState(shop.delivery?.city||'')
  const [query,setQuery]=useState('')
  const [places,setPlaces]=useState([])
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  useEffect(()=>{
    if(!shop.config.placesEnabled||query.trim().length<3)return
    let active=true
    const timer=setTimeout(()=>api('/places?q='+encodeURIComponent(query)).then(items=>{if(active)setPlaces(items)}).catch(error=>{if(active)setMessage(error.message)}),300)
    return()=>{active=false;clearTimeout(timer)}
  },[query,shop.config.placesEnabled])
  async function check(candidate) {
    if(!/^\d{6}$/.test(candidate.pin)){setMessage('Enter a six-digit delivery PIN code.');return}
    setBusy(true);setMessage('')
    try{
      const status=await api('/delivery/'+candidate.pin)
      if(status.status==='unavailable'){setMessage('Delivery is unavailable for this PIN code. Try a different address.');return}
      onSelect({...candidate,...status})
    }catch(error){setMessage(error.message)}
    finally{setBusy(false)}
  }
  function locate() {
    if(!navigator.geolocation){setMessage('Location detection is unavailable in this browser.');return}
    setBusy(true);setMessage('')
    navigator.geolocation.getCurrentPosition(async({coords})=>{
      try{
        if(shop.config.geocodingEnabled){
          const address=await api('/geocode?lat='+coords.latitude+'&lng='+coords.longitude)
          setCity(address.city);setPin(address.pin);setMessage('Check the detected PIN code before continuing.')
        }else setMessage('Location detected. Enter your delivery PIN code to check availability.')
      }catch(error){setMessage(error.message)}
      finally{setBusy(false)}
    },()=>{setBusy(false);setMessage('Location could not be detected. You can enter your PIN code below.')},{timeout:9000,maximumAge:60000})
  }
  return <div className="form delivery-picker">
    {shop.user?.addresses.map(address=><button type="button" className="secondary address-option" key={address.id} disabled={busy} onClick={()=>check(address)}><MapPin size={17}/><span><b>{address.label||address.city}</b><br/>{address.line}, {address.pin}</span></button>)}
    <button type="button" className="secondary" disabled={busy} onClick={locate}><Compass size={18}/> Use my current location</button>
    {shop.config.placesEnabled&&<div className="form"><label>Search for a delivery address<input value={query} onChange={event=>{setQuery(event.target.value);setPlaces([])}}/></label>
      {places.length>0&&<small className="muted">Address suggestions by Google Maps</small>}
      {places.map(place=><button className="secondary" type="button" key={place.id} onClick={async()=>{
        try{const selected=await api('/places/'+encodeURIComponent(place.id));setCity(selected.city||'');setPin(selected.pin||'');setQuery('');setPlaces([])}
        catch(error){setMessage(error.message)}
      }}>{place.label}</button>)}
    </div>}
    <form className="form" onSubmit={event=>{event.preventDefault();check({city:city.trim(),pin})}}>
      <label>City<input value={city} onChange={event=>setCity(event.target.value)} maxLength={65}/></label>
      <label>Delivery PIN code<input value={pin} onChange={event=>setPin(event.target.value)} inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required/></label>
      <button className="button" disabled={busy}>{busy?'Checking…':'Check delivery'}</button>
    </form>
    {message&&<p className="muted" role="status">{message}</p>}
  </div>
}

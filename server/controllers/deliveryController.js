import {fail} from '../utils/httpError.js'
import {geocodingKey, placesKey} from '../config/environment.js'
import {pin} from '../validators/shopping.js'
import {serviceability} from '../services/deliveryService.js'
import {z} from 'zod'

export function createDeliveryController({store}) {
  const checkAvailability = async(req,res)=>res.json(serviceability(await store.read(),pin.parse(req.params.pin)))

  const searchPlaces = async(req,res)=>{
    if(!placesKey)fail(503,'Address search is unavailable.')
    const input=z.string().trim().min(3).max(120).parse(req.query.q)
    const response=await fetch('https://places.googleapis.com/v1/places:autocomplete',{
      method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':placesKey,'X-Goog-FieldMask':'suggestions.placePrediction.placeId,suggestions.placePrediction.text.text'},
      body:JSON.stringify({input,includedRegionCodes:['in']}),signal:AbortSignal.timeout(7000)
    })
    if(!response.ok)fail(502,'Address search could not be completed.')
    const result=await response.json()
    res.json((result.suggestions||[]).flatMap(({placePrediction:p})=>p?[{id:p.placeId,label:p.text.text}]:[]))
  }

  const getPlace = async(req,res)=>{
    if(!placesKey)fail(503,'Address search is unavailable.')
    const id=z.string().regex(/^[\w-]{10,200}$/).parse(req.params.id)
    const response=await fetch('https://places.googleapis.com/v1/places/'+encodeURIComponent(id),{
      headers:{'X-Goog-Api-Key':placesKey,'X-Goog-FieldMask':'formattedAddress,addressComponents'},signal:AbortSignal.timeout(7000)
    })
    if(!response.ok)fail(502,'Address details are unavailable.')
    const result=await response.json()
    const part=type=>result.addressComponents?.find(item=>item.types.includes(type))?.longText||''
    res.json({line:result.formattedAddress,city:part('locality')||part('administrative_area_level_3'),pin:part('postal_code')})
  }

  const reverseGeocode = async(req,res)=>{
    if(!geocodingKey)fail(503,'Address detection is unavailable.')
    const {lat,lng}=z.object({
      lat:z.coerce.number().min(-90).max(90),lng:z.coerce.number().min(-180).max(180)
    }).parse(req.query)
    const query=new URLSearchParams({latlng:lat+','+lng,key:geocodingKey,result_type:'street_address|premise|postal_code'})
    const response=await fetch('https://maps.googleapis.com/maps/api/geocode/json?'+query,{signal:AbortSignal.timeout(7000)})
    if(!response.ok)fail(502,'Detected address was unavailable.')
    const result=await response.json()
    const address=result.results?.find(candidate=>candidate.address_components?.some(part=>part.types.includes('postal_code')))
    if(!address)fail(404,'No delivery PIN was found for this location.')
    const part=type=>address.address_components.find(item=>item.types.includes(type))?.long_name||''
    res.json({city:part('locality')||part('administrative_area_level_3'),pin:part('postal_code')})
  }

  return { checkAvailability, searchPlaces, getPlace, reverseGeocode }
}

export function deliveryZones(state) {
  return state.deliveryZones??Object.fromEntries((process.env.DELIVERY_PINS||'').split(',').map(value=>value.trim()).filter(value=>/^\d{6}$/.test(value)).map(value=>[value,null]))
}
export function serviceability(state,pin) {
  const zones=deliveryZones(state)
  if(!Object.keys(zones).length)return {status:'unverified',etaMinutes:null}
  return Object.hasOwn(zones,pin)?{status:'available',etaMinutes:zones[pin]}:{status:'unavailable',etaMinutes:null}
}

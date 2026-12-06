import {addressFields} from '@/constants/addresses.js'

export function AddressFields({value={}}) {
  return <div className="field-grid">{addressFields.map(([name,label,type])=><label className={name==='line'?'wide':''} key={name}>{label}<input name={name} type={type} autoComplete={{name:'name',phone:'tel',line:'street-address',city:'address-level2',pin:'postal-code'}[name]} required defaultValue={value[name]||''} minLength={name==='line'?8:2} maxLength={name==='pin'?6:undefined} pattern={name==='pin'?'[0-9]{6}':undefined} inputMode={name==='pin'?'numeric':undefined}/></label>)}</div>
}

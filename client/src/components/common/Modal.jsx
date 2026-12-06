import {X} from 'lucide-react'
import {useEffect, useRef} from 'react'

export function Modal({title,close,children,drawer=false}) {
  const ref=useRef(null)
  useEffect(()=>{
    const previous=document.activeElement
    const overflow=document.body.style.overflow
    document.body.style.overflow='hidden'
    ref.current?.querySelector('button')?.focus()
    function key(event) {
      if(event.key==='Escape')close()
      if(event.key!=='Tab')return
      const controls=ref.current?.querySelectorAll('a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)')
      if(!controls?.length)return
      const first=controls[0],last=controls[controls.length-1]
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
      if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
    }
    window.addEventListener('keydown',key)
    return ()=>{
      document.body.style.overflow=overflow
      window.removeEventListener('keydown',key)
      previous?.focus()
    }
  },[close])
  return <div className="overlay" onClick={close}><section ref={ref} className={drawer?'drawer':'modal'} role="dialog" aria-modal="true" aria-label={title} onClick={event=>event.stopPropagation()}>
    <header><h2>{title}</h2><button className="icon" aria-label="Close" onClick={close}><X/></button></header>{children}
  </section></div>
}

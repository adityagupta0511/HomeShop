import {Link} from 'react-router-dom'

export function Logo({tone='light',compact=false}) {
  return <Link to="/" className={'brand-logo brand-logo--'+tone} aria-label="HomeShop home">
    <img src="/favicon.svg" alt="" width="40" height="40"/>
    {!compact&&<span className="brand-wordmark">Home<span>Shop</span></span>}
  </Link>
}

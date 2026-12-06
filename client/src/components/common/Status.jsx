import {ArrowRight} from 'lucide-react'
import {Link} from 'react-router-dom'

export function Status({message,error}) {
  return message?<p className={error?'error':'success'} role={error?'alert':'status'}>{message}</p>:null
}

export function LoadingPage({message}) {
  return <main className="wrap page narrow"><h1>{message}</h1><div className="skeleton page-skeleton" role="status" aria-label={message}/></main>
}

export function SignInRequired({next}) {
  return <main className="wrap page narrow"><h1>Sign in to continue</h1><p className="muted">Use your HomeShop account to access this page.</p><Link className="button" to="/login" state={{next}}>Sign in <ArrowRight size={18}/></Link></main>
}

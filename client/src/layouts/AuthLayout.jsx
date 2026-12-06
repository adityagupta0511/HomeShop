import {Logo} from '@/components/common/Brand.jsx'

export function AuthLayout({title,description,children}) {
  return <main className="wrap page">
    <div className="auth-layout">
      <div className="auth-art" aria-hidden="true"/>
      <div className="auth-box">
        <div className="auth-brand"><Logo/></div>
        <h1>{title}</h1>
        <p className="muted">{description}</p>
        {children}
      </div>
    </div>
  </main>
}

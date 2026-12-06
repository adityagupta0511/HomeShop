import {Link} from 'react-router-dom'

export function NotFound() {
  return <main className="wrap page"><h1>Page not found</h1><Link className="button" to="/">Back to HomeShop</Link></main>
}

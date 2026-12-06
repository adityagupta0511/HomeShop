import {CartContent} from '@/components/Cart/CartContent.jsx'

export function Cart({shop}) {
  return <main className="wrap page narrow"><h1>Your cart</h1><CartContent shop={shop}/></main>
}

import {ProductGrid} from '@/components/Products/ProductGrid.jsx'

export function Wishlist({shop}) {
  return <main className="wrap page"><h1>Your favorites</h1><ProductGrid products={shop.products.filter(product=>shop.favorites.includes(product.id))} shop={shop} empty="You haven't saved any favorites yet."/></main>
}

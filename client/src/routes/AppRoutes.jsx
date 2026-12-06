import {AboutPage} from '@/pages/About.jsx'
import {Cart} from '@/pages/Cart.jsx'
import {CategoriesPage} from '@/pages/Categories.jsx'
import {Comparison} from '@/pages/Comparison.jsx'
import {Details} from '@/pages/ProductDetails.jsx'
import {GroceryLists} from '@/pages/GroceryLists.jsx'
import {HelpArticle, HelpCenter} from '@/pages/Help.jsx'
import {Home} from '@/pages/Home.jsx'
import {Logo} from '@/components/common/Brand.jsx'
import {NotFound} from '@/pages/NotFound.jsx'
import {ProductGrid} from '@/components/Products/ProductGrid.jsx'
import {Products} from '@/pages/Products.jsx'
import {Route, Routes} from 'react-router-dom'
import {Suspense, lazy} from 'react'
import {Wishlist} from '@/pages/Wishlist.jsx'
import {aliases} from '@/constants/catalog.js'

const Account=lazy(()=>import('@/pages/Profile.jsx').then(module=>({default:module.Account})))
const Auth=lazy(()=>import('@/pages/Auth.jsx').then(module=>({default:module.Auth})))
const Checkout=lazy(()=>import('@/pages/Checkout.jsx').then(module=>({default:module.Checkout})))
const Contact=lazy(()=>import('@/pages/Contact.jsx').then(module=>({default:module.Contact})))
const Dashboard=lazy(()=>import('@/pages/Dashboard.jsx').then(module=>({default:module.Dashboard})))
const EmailAction=lazy(()=>import('@/pages/Auth.jsx').then(module=>({default:module.EmailAction})))
const OrderDetails=lazy(()=>import('@/pages/OrderDetails.jsx').then(module=>({default:module.OrderDetails})))
const Orders=lazy(()=>import('@/pages/MyOrders.jsx').then(module=>({default:module.Orders})))

export function AppRoutes({shop,signIn}) {
  const categoryPage=<CategoriesPage shop={shop}><ProductGrid shop={shop} products={shop.products.filter(product=>product.featured).slice(0,5)} empty="No featured products are available right now."/></CategoriesPage>
  return (
      <Suspense fallback={<main className="wrap page" aria-busy="true"><Logo compact/><div className="skeleton page-skeleton" role="status" aria-label="Loading page"/></main>}><Routes>
        <Route path="/" element={<Home shop={shop}/>}/>
        <Route path="/products" element={<Products shop={shop}/>}/>
        <Route path="/all-products" element={<Products shop={shop}/>}/>
        <Route path="/categories" element={categoryPage}/>
        <Route path="/all-category" element={categoryPage}/>
        {Object.entries(aliases).map(([path,category])=><Route key={path} path={path} element={<Products forced={category} shop={shop}/>}/>)}
        <Route path="/product/:id" element={<Details shop={shop}/>}/>
        <Route path="/favorites" element={<Wishlist shop={shop}/>}/>
        <Route path="/cart" element={<Cart shop={shop}/>}/>
        <Route path="/shop-now" element={<Checkout shop={shop}/>}/>
        <Route path="/checkout" element={<Checkout shop={shop}/>}/>
        <Route path="/login" element={<Auth key="login" onSignIn={signIn} config={shop.config}/>}/>
        <Route path="/register" element={<Auth key="register" register onSignIn={signIn} config={shop.config}/>}/>
        <Route path="/forgot-password" element={<EmailAction mode="forgot" config={shop.config}/>}/>
        <Route path="/reset-password" element={<EmailAction key="reset" mode="reset" config={shop.config}/>}/>
        <Route path="/verify-email" element={<EmailAction key="verify" mode="verify" config={shop.config}/>}/>
        <Route path="/account" element={<Account shop={shop}/>}/>
        <Route path="/orders/:orderId" element={<OrderDetails shop={shop}/>}/>
        <Route path="/orders" element={<Orders shop={shop}/>}/>
        <Route path="/order-success" element={<Orders shop={shop}/>}/>
        <Route path="/dashboard" element={<Dashboard shop={shop}/>}/>
        <Route path="/contact" element={<Contact shop={shop}/>}/>
        <Route path="/lists" element={<GroceryLists shop={shop}/>}/>
        <Route path="/compare" element={<Comparison shop={shop}/>}/>
        <Route path="/help" element={<HelpCenter/>}/>
        <Route path="/help/:slug" element={<HelpArticle kind="support"/>}/>
        <Route path="/legal/:slug" element={<HelpArticle kind="legal"/>}/>
        <Route path="/about" element={<AboutPage/>}/>
        <Route path="*" element={<NotFound/>}/>
      </Routes></Suspense>
  )
}

import {ArrowRight} from 'lucide-react'
import {Link} from 'react-router-dom'
import {categories} from '@/constants/categories.js'

export const basket='/editorial/grocery-basket.webp'

export const findCategory=name=>categories.find(category=>category.name===name)

export function BrowseLink({to,children,secondary=false}) {
  return <Link className={secondary?'secondary':'button'} to={to}>{children}<ArrowRight size={17}/></Link>
}

export function EditorialCTA({about=false}) {
  return <section className="editorial-cta">
    <div><h2>{about?'Ready to make grocery shopping easier?':'Your everyday essentials, just a click away.'}</h2>
      <p>{about?'Discover fresh favorites and everyday essentials at HomeShop.':'Fill your basket with fresh produce, pantry staples and snacks.'}</p>
      <div className="editorial-actions items-start"><BrowseLink to="/products">{about?'Start shopping':'Shop all products'}</BrowseLink>{about&&<BrowseLink secondary to="/categories">Explore categories</BrowseLink>}</div>
    </div>
    <img src={basket} alt="" loading="lazy"/>
  </section>
}

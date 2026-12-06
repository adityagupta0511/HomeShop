import {ArrowUpRight} from 'lucide-react'
import {Link} from 'react-router-dom'
import {categories, categoryLink} from '@/constants/categories.js'

function CategoryCard({category,count}) {
  return <Link className="editorial-category focus-visible:outline-offset-4" data-category={category.name} to={categoryLink(category.name)} style={{'--category-color':category.color}}>
    <div className="editorial-category-copy">
      <h3>{category.name}</h3><p>{category.description}</p>
      {count!==undefined&&<small>{count ? count+' products':'Explore category'}</small>}
    </div>
    <img src={category.art} alt="" loading="lazy"/>
    <ArrowUpRight className="category-arrow" size={19} aria-hidden="true"/>
  </Link>
}

export function CategoryGrid({products}) {
  return <div className="editorial-grid">{categories.map(category=><CategoryCard key={category.name} category={category} count={products?.filter(product=>product.category===category.name).length}/>)}</div>
}

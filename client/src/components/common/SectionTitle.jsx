import {ArrowRight} from 'lucide-react'
import {Link} from 'react-router-dom'

export function SectionTitle({title,subtitle,to,label}) {
  return <div className="section-title"><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div>{to&&<Link to={to} className="text-link">{label || 'View all'} <ArrowRight size={17}/></Link>}</div>
}

import {ArrowRight, ChevronRight, Search, X} from 'lucide-react'
import {Link, useLocation, useNavigate} from 'react-router-dom'
import {api} from '@/services/api.js'
import {matchesProduct} from '@/utils/productSearch.js'
import {useEffect, useState} from 'react'
import {useSaved} from '@/hooks/useSaved.js'

function Highlight({text,query}) {
  const term=query.trim().toLowerCase()
  const index=text.toLowerCase().indexOf(term)
  if(!term||index<0)return text
  return <>{text.slice(0,index)}<mark>{text.slice(index,index+term.length)}</mark>{text.slice(index+term.length)}</>
}

export function SmartSearch({products,trending=[]}) {
  const {pathname,search}=useLocation()
  const nav=useNavigate()
  const [query,setQuery]=useState('')
  const [term,setTerm]=useState('')
  const [focus,setFocus]=useState(false)
  const [active,setActive]=useState(-1)
  const [history,setHistory]=useSaved('homeshop-searches',[])
  useEffect(()=>{const value=new URLSearchParams(search).get('q')||'';setQuery(value);setTerm(value);setFocus(false)},[pathname,search])
  useEffect(()=>{const timer=setTimeout(()=>{setTerm(query);setActive(-1)},140);return()=>clearTimeout(timer)},[query])
  const suggestions=term.trim()?products.filter(product=>matchesProduct(product,term)).slice(0,5):[]
  const entries=query!==term?[]:term.trim()?suggestions.map(product=>({name:product.name,description:[product.brand,product.category].filter(Boolean).join(' · '),to:'/product/'+product.id})):
    [...history.map(name=>({name})),...trending.filter(name=>!history.includes(name)).map(name=>({name,description:'Trending search'}))]
  function select(value,destination) {
    const clean=value.trim().slice(0,80)
    if(clean){
      setHistory(old=>[clean,...old.filter(item=>item!==clean)].slice(0,6))
      if(products.some(product=>product.name.toLowerCase()===clean.toLowerCase()))api('/discovery/search','POST',{name:clean}).catch(()=>{})
    }
    setFocus(false)
    setActive(-1)
    nav(destination||('/products'+(clean?'?q='+encodeURIComponent(clean):'')))
  }
  return <form className="search" role="search" onSubmit={event=>{event.preventDefault();const item=focus&&entries[active];select(item?.name||query,item?.to)}} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setFocus(false)}}>
    <button type="submit" aria-label="Search"><Search size={19}/></button>
    <input type="search" aria-label="Search products" aria-autocomplete="list" aria-controls={focus?'shopping-search-results':undefined} aria-activedescendant={focus&&active>=0&&entries[active]?'search-choice-'+active:undefined} value={query} maxLength={80} placeholder='Search products, brands or categories' onFocus={()=>setFocus(true)} onChange={event=>{setQuery(event.target.value);setActive(-1);setFocus(true)}} onKeyDown={event=>{
      if(event.key==='Escape'){setFocus(false);setActive(-1)}
      if(['ArrowDown','ArrowUp'].includes(event.key)&&entries.length){
        event.preventDefault();setFocus(true)
        setActive(index=>(index<0&&event.key==='ArrowUp'?entries.length-1:(index+(event.key==='ArrowDown'?1:-1)+entries.length)%entries.length))
      }
    }}/>
    {query&&<button type="button" aria-label="Clear search" onClick={()=>{setQuery('');setTerm('');setActive(-1)}}><X size={16}/></button>}
    {focus&&<div className="suggestions" id="shopping-search-results">
      {!term.trim()&&history.length>0&&<div className="search-recent"><small>Recent searches</small><button type="button" onClick={()=>setHistory([])}>Clear history</button></div>}
      {entries.map((item,index)=><button type="button" id={'search-choice-'+index} className={active===index?'search-active':''} key={item.name} onClick={()=>select(item.name,item.to)}><span><Highlight text={item.name} query={term}/>{item.description&&<small>{item.description}</small>}</span><ChevronRight size={15}/></button>)}
      {query.trim()?<button type="button" onClick={()=>select(query)}>See all results for “{query}” <ArrowRight size={15}/></button>:!entries.length&&<Link to="/categories">Browse grocery categories <ArrowRight size={15}/></Link>}
      {query===term&&term.trim()&&!entries.length&&<small>Try a category or a shorter product name.</small>}
    </div>}
  </form>
}

import {useLocation} from 'react-router-dom'
import {MainLayout} from './layouts/MainLayout.jsx'
import {useShop} from './store/useShop.js'

export default function App() {
  const location=useLocation()
  const state=useShop()
  return <MainLayout {...state} location={location}/>
}

import {useEffect, useState} from 'react'

export function useSaved(key,initial) {
  const [value,setValue] = useState(()=>{
    try {return JSON.parse(localStorage.getItem(key)) ?? initial}
    catch {return initial}
  })
  useEffect(()=>{localStorage.setItem(key,JSON.stringify(value))},[key,value])
  return [value,setValue]
}

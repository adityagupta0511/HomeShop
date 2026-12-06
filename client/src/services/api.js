export async function api(path,method='GET',body) {
  const response = await fetch('/api'+path,{method,headers:body===undefined?undefined:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)})
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Something went wrong.')
  return result
}

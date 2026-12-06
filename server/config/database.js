export function storageConfig(env=process.env) {
  const uri=env.MONGODB_URI?.trim()
  const database=env.MONGODB_DATABASE?.trim()
  if(!uri||!database)throw new Error('Set MONGODB_URI and MONGODB_DATABASE in backend/.env.')
  const match=uri.match(/^mongodb\+srv:\/\/(?:[^/?#]*@)?([^/?#]+)(?:[/?#]|$)/i)
  if(!match?.[1].toLowerCase().endsWith('.mongodb.net')){
    throw new Error('MONGODB_URI must be the mongodb+srv:// connection string from MongoDB Atlas.')
  }
  if(!/^[a-zA-Z0-9_-]{1,63}$/.test(database)){
    throw new Error('MONGODB_DATABASE must contain 1–63 letters, digits, underscores or hyphens.')
  }
  return {uri,database}
}

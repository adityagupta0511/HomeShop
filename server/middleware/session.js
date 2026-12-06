import {hash} from '../utils/hash.js'
import {fail} from '../utils/httpError.js'

export function sessionId(req) {
  const value = req.headers.cookie?.match(/(?:^|;\s*)homeshop=([a-f0-9]{64})(?:;|$)/)?.[1]
  return value && hash(value)
}
export function getUser(state,req) {
  const session = state.sessions[sessionId(req)]
  return session?.expires > Date.now() ? state.users[session.userId] : null
}
export function requireUser(state,req,roles) {
  const user = getUser(state,req)
  if (!user) fail(401,'Sign in to continue.')
  if (roles && !roles.includes(user.role)) fail(403,'Access denied.')
  return user
}

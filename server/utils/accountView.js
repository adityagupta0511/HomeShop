export const userView = ({id,name,email,phone,role,favorites,addresses,verified}) => ({id,name,email,phone,role,favorites,addresses,verified:Boolean(verified)})

export const currency = value => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(value)

export const formValues = event => Object.fromEntries(new FormData(event.currentTarget))

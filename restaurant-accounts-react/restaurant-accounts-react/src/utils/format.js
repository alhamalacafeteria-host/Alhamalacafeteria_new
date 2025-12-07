export const fmtCurrency = (n, currency='BHD') => {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency, minimumFractionDigits: 2 }).format(Number(n)||0)
  } catch {
    return (Number(n)||0).toFixed(2) + ' ' + currency
  }
}
export const toNumber = (x) => { const n = Number(x); return isNaN(n) ? 0 : n }

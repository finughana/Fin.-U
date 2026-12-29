// All amounts are pesewas. rateBps is the MONTHLY rate. The fee is due with instalment 1.
export function buildSchedule({ principal, rateBps, feeBps, months, method }) {
  const rate = rateBps / 10000;
  const payment =
    method === 'reducing' && rate > 0 ? (principal * rate) / (1 - (1 + rate) ** -months) : null;
  let balance = principal;
  return Array.from({ length: months }, (_, i) => {
    const interest = Math.round((method === 'flat' ? principal : balance) * rate);
    const regular = payment ? Math.round(payment) - interest : Math.floor(principal / months);
    const part = i === months - 1 ? balance : Math.min(regular, balance);
    balance -= part;
    const charges = i === 0 ? Math.round((principal * feeBps) / 10000) : 0;
    return { instalment: i + 1, principal: part, interest, charges };
  });
}

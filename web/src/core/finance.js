export function mortgage({price, down, rate, years}) {
  const principal = price * (1 - down / 100);
  const deposit = price - principal;
  const months = years * 12;
  const monthlyRate = rate / 1200;
  const payment = monthlyRate === 0
    ? principal / months
    : principal * monthlyRate / -Math.expm1(-months * Math.log1p(monthlyRate));
  let balance = principal;
  let interestPaid = 0;
  const schedule = [{month: 0, balance, interestPaid}];
  for (let month = 1; month <= months; month++) {
    interestPaid += balance * monthlyRate;
    balance = Math.max(0, balance * (1 + monthlyRate) - payment);
    if (month % 12 === 0 || month === months) {
      schedule.push({month, balance: month === months ? 0 : balance, interestPaid});
    }
  }
  return {principal, deposit, months, payment, total: deposit + payment * months,
    interest: Math.max(0, payment * months - principal), schedule};
}

// `premium` {share, cap}: a yearly bonus on that year's contributions (Otbasy Bank state premium).
export function savings({monthly, years, rate, initial}, premium = null) {
  // Rate is nominal annual interest, capitalised monthly. Contributions arrive at month-end.
  const monthlyRate = rate / 1200;
  let balance = initial, bonus = 0;
  const rows = [{year: 0, balance, contributed: initial}];
  for (let month = 1; month <= years * 12; month++) {
    balance = balance * (1 + monthlyRate) + monthly;
    if (premium && month % 12 === 0) {
      const added = Math.min(premium.cap, (monthly * 12 + (month === 12 ? initial : 0)) * premium.share);
      balance += added; bonus += added;
    }
    if (month % 12 === 0) rows.push({year: month / 12, balance, contributed: initial + monthly * month});
  }
  const contributed = initial + monthly * years * 12;
  return {balance, contributed, interest: balance - contributed, premium: bonus, rows};
}

export function purchasingPower({deposit, monthly, years, rate}) {
  const months = years * 12;
  const monthlyRate = rate / 1200;
  const principal = monthlyRate === 0
    ? monthly * months
    : monthly * -Math.expm1(-months * Math.log1p(monthlyRate)) / monthlyRate;
  return {principal, price: deposit + principal, payment: monthly};
}

// Budget and mortgage are one calculation read from two ends: with the deposit, rate and term
// fixed, the payment gives the price and the price gives the payment. `known` names the end typed in.
export function linkLoan({deposit, rate, years, monthly, price}, known) {
  if (known === 'price') {
    const loan = price - deposit;
    monthly = loan >= 0 ? mortgage({price: loan, down: 0, rate, years}).payment : NaN;
  } else price = purchasingPower({deposit, monthly, years, rate}).price;
  return {monthly, price, down: price > 0 ? Math.min(100, deposit / price * 100) : NaN};
}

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

export function rentComparison(loan, {monthly, years, growth}) {
  const mortgageResult = mortgage(loan);
  const rows = [{year: 0, rent: 0, mortgage: mortgageResult.deposit}];
  let totalRent = 0;
  for (let year = 1; year <= years; year++) {
    totalRent += monthly * 12 * (1 + growth / 100) ** (year - 1);
    rows.push({year, rent: totalRent, mortgage: mortgageResult.deposit +
      mortgageResult.payment * Math.min(year * 12, mortgageResult.months)});
  }
  return {rent: totalRent, mortgage: rows.at(-1).mortgage, deposit: mortgageResult.deposit,
    payments: mortgageResult.payment * Math.min(years * 12, mortgageResult.months), rows};
}

export function savings({monthly, years, rate, initial}) {
  // Rate is nominal annual interest, capitalised monthly. Contributions arrive at month-end.
  const monthlyRate = rate / 1200;
  let balance = initial;
  const rows = [{year: 0, balance, contributed: initial}];
  for (let month = 1; month <= years * 12; month++) {
    balance = balance * (1 + monthlyRate) + monthly;
    if (month % 12 === 0) rows.push({year: month / 12, balance, contributed: initial + monthly * month});
  }
  const contributed = initial + monthly * years * 12;
  return {balance, contributed, interest: balance - contributed, rows};
}

export function purchasingPower({deposit, monthly, years, rate}) {
  const months = years * 12;
  const monthlyRate = rate / 1200;
  const principal = monthlyRate === 0
    ? monthly * months
    : monthly * -Math.expm1(-months * Math.log1p(monthlyRate)) / monthlyRate;
  return {principal, price: deposit + principal, payment: monthly};
}

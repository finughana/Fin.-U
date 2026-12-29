import { findProduct } from '../store/applications.js';

const personal = ['date_of_birth', 'address', 'id_type', 'id_number'];
const types = {
  STU: [
    'student_profiles',
    ['institution', 'programme', 'level', 'student_number', 'graduation_date'],
  ],
  BIZ: [
    'business_profiles',
    ['business_name', 'business_type', 'location', 'industry', 'established_on'],
  ],
};
const money = ['monthly_income', 'monthly_expenses', 'existing_debts'];

export async function parseApplication(req, res, next) {
  const body = req.body ?? {};
  const fail = (error) => res.status(400).json({ error });
  if (!Object.hasOwn(types, body.product)) return fail('Choose a loan type');
  const [table, detailFields] = types[body.product];

  const text = {};
  for (const name of [...personal, ...detailFields, 'purpose', 'repayment_source']) {
    const value = typeof body[name] === 'string' ? body[name].trim() : '';
    if (!value || value.length > 500) return fail(`Check the field: ${name.replaceAll('_', ' ')}`);
    if (/date|_on$/.test(name)) {
      const date = new Date(`${value}T00:00:00Z`);
      if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        return fail(`Enter a valid ${name.replaceAll('_', ' ')}`);
      }
    }
    text[name] = value;
  }
  const age = (Date.now() - Date.parse(text.date_of_birth)) / (365.25 * 24 * 3600 * 1000);
  if (age < 18 || age > 100) return fail('Applicants must be at least 18');

  const cedis = {};
  for (const name of ['amount', ...money]) {
    const value = String(body[name] ?? '');
    if (!/^\d{1,9}(\.\d{1,2})?$/.test(value))
      return fail(`Enter ${name.replaceAll('_', ' ')} in cedis`);
    cedis[name] = Math.round(Number(value) * 100);
  }

  const product = await findProduct(body.product);
  const tooLow = cedis.amount <= 0 || cedis.amount < Number(product.min_amount ?? 0);
  const tooHigh = product.max_amount && cedis.amount > Number(product.max_amount);
  if (tooLow || tooHigh) return fail('That amount is outside the loan limits');

  const pick = (names) => Object.fromEntries(names.map((n) => [n, text[n]]));
  req.application = {
    table,
    productId: product.id,
    amount: cedis.amount,
    purpose: text.purpose,
    personal: pick(personal),
    details: pick(detailFields),
    financials: {
      ...Object.fromEntries(money.map((n) => [n, cedis[n]])),
      repayment_source: text.repayment_source,
    },
  };
  next();
}

// [name, label, input type]
export const about = [
  ['date_of_birth', 'Date of birth', 'date'],
  ['address', 'Residential address'],
  ['id_type', 'Type of ID', 'select'],
  ['id_number', 'ID number'],
];
export const profile = {
  STU: [
    ['institution', 'Institution'],
    ['programme', 'Programme of study'],
    ['level', 'Current level'],
    ['student_number', 'Student ID number'],
    ['graduation_date', 'Expected graduation date', 'date'],
  ],
  BIZ: [
    ['business_name', 'Business name'],
    ['business_type', 'Business type'],
    ['location', 'Business location'],
    ['industry', 'Industry'],
    ['established_on', 'Date established', 'date'],
  ],
};
export const finances = (product) => [
  ['amount', 'Amount you need (GH₵)', 'number'],
  ['purpose', 'What the loan is for'],
  [
    'monthly_income',
    `Monthly ${product === 'BIZ' ? 'revenue' : 'income or support'} (GH₵)`,
    'number',
  ],
  ['monthly_expenses', 'Monthly expenses (GH₵)', 'number'],
  ['existing_debts', 'Money you already owe (GH₵)', 'number'],
  ['repayment_source', 'How you will repay'],
];
export const idTypes = ['Ghana Card', 'Passport', 'Voter ID', 'Driver’s licence'];

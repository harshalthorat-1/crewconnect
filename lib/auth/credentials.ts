export interface SeededAccountCredential {
  label: string;
  role: 'admin' | 'manager';
  accountType?: 'admin' | 'manager' | 'hr';
  email: string;
  legacyEmail: string;
  password: string;
  fullName: string;
  companyCode?: string;
  subtitle: string;
}

export const SEEDED_ACCOUNTS: SeededAccountCredential[] = [
  {
    label: 'Admin',
    role: 'admin',
    accountType: 'admin',
    email: 'admin.cc@gmail.com',
    legacyEmail: 'admin@crewconnect.app',
    password: 'Admin@1234',
    fullName: 'Platform Admin',
    subtitle: 'Full platform governance, companies & designations',
  },
  {
    label: 'Corporate HR',
    role: 'manager',
    accountType: 'hr',
    email: 'hr.cc@gmail.com',
    legacyEmail: 'hr@crewconnect.app',
    password: 'Hr@1234',
    fullName: 'Corporate HR',
    subtitle: 'Read-only across all units · Fills Close on open requirements',
  },
  {
    label: 'Company A Manager',
    role: 'manager',
    email: 'manager.a@gmail.com',
    legacyEmail: 'manager.a@crewconnect.app',
    password: 'Manager@1234',
    fullName: 'Manager — Company A',
    companyCode: 'company_a',
    subtitle: 'Pune · Needs 2 Electricians',
  },
  {
    label: 'Company B Manager',
    role: 'manager',
    email: 'manager.b@gmail.com',
    legacyEmail: 'manager.b@crewconnect.app',
    password: 'Manager@1234',
    fullName: 'Manager — Company B',
    companyCode: 'company_b',
    subtitle: 'Pune · 5 Electricians, 8 Helpers, 3 Technicians',
  },
  {
    label: 'Company C Manager',
    role: 'manager',
    email: 'manager.c@gmail.com',
    legacyEmail: 'manager.c@crewconnect.app',
    password: 'Manager@1234',
    fullName: 'Manager — Company C',
    companyCode: 'company_c',
    subtitle: 'Chakan · 3 Helpers available',
  },
  {
    label: 'Company D Manager',
    role: 'manager',
    email: 'manager.d@gmail.com',
    legacyEmail: 'manager.d@crewconnect.app',
    password: 'Manager@1234',
    fullName: 'Manager — Company D',
    companyCode: 'company_d',
    subtitle: 'Chakan · Needs 4 Helpers',
  },
];

export type UserRole = 'admin' | 'manager';

export type AccountType = 'admin' | 'manager' | 'hr';

export type RequirementStatus = 'Open' | 'Partially Fulfilled' | 'Fulfilled';

export type OfferStatus = 'Pending' | 'Accepted' | 'Rejected';

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  accountType?: AccountType;
  companyId: string | null;
}

export interface Company {
  id: string;
  code: string;
  name: string;
  location: string;
  isActive: boolean;
}

export interface Designation {
  id: string;
  name: string;
}

export interface Requirement {
  id: string;
  requesterCompanyId: string;
  designationId: string;
  designationName: string;
  requiredQty: number;
  fulfilledQty: number;
  location: string;
  requiredDate?: string;
  status: RequirementStatus;
  createdAt: string;
}

export interface AvailabilityEntry {
  id: string;
  companyId: string;
  designationId: string;
  designationName: string;
  availableQty: number;
  location: string;
  updatedAt: string;
}

export interface Offer {
  id: string;
  requirementId: string;
  supplierCompanyId: string;
  offeredQty: number;
  status: OfferStatus;
  createdAt: string;
  respondedAt?: string;
}

export interface FulfillmentRecord {
  id: string;
  requirementId: string;
  offerId: string;
  requesterCompanyId: string;
  supplierCompanyId: string;
  designationName: string;
  quantity: number;
  location: string;
  date: string;
  status: 'Fulfilled';
}

export interface NotificationItem {
  id: string;
  companyId?: string | null;
  forAdmin?: boolean;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  actor: string;
  summary: string;
  createdAt: string;
}

export interface CrewConnectState {
  companies: Company[];
  designations: Designation[];
  requirements: Requirement[];
  availability: AvailabilityEntry[];
  offers: Offer[];
  fulfillments: FulfillmentRecord[];
  notifications: NotificationItem[];
  activities: ActivityItem[];
}

export type CompanyTab = 'dashboard' | 'availability' | 'offers' | 'history';

export type HRTab = 'hiring' | 'history';

export type AdminTab = 'overview' | 'companies' | 'designations' | 'requirements' | 'activity';

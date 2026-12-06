export interface AuthenticatedProfilePrefill {
  userId: string;
  email: string;
  fullName: string;
  companyName: string;
  designation: string;
  phone: string | null;
  country: string | null;
  industry: string | null;
}

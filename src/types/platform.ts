export type UserRole =
  | "strucureo_admin"
  | "strucureo_member"
  | "sovo_admin"
  | "sovo_member"
  | "client";

export type UserOrg = "strucureo" | "sovo" | "client";

export type ApprovalStatus = "pending" | "approved" | "rejected";

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string | null;
  role: UserRole;
  org: UserOrg;
  approvalStatus: ApprovalStatus;
  clientId?: string | null;
  createdAt: string;
  lastLoginAt: string;
}

export interface TeamInvite {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  org: UserOrg;
  invitedByEmail: string;
  createdAt: string;
}

export interface ClientRecord {
  id: string;
  name: string;
  company: string;
  email: string;
  phone?: string;
  logoUrl?: string;
  quickNote: string;
  leadOrg: "sovo" | "strucureo";
  createdByEmail: string;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  clientId?: string;
  name: string;
  clientName: string;
  clientEmail: string;
  logoUrl?: string;
  leadOrg: "sovo" | "strucureo";
  status: "active" | "review" | "completed" | "maintenance";
  progress: number;
  stagingUrl?: string;
  figmaUrl?: string;
  amcPlan: "None" | "Essential" | "Concierge" | "Enterprise";
  amcRenewalDate?: string;
  uptimeStatus: "operational" | "degraded" | "maintenance";
  sslDaysLeft: number;
  createdAt: string;
}

export interface TaskItem {
  id: string;
  projectId: string;
  projectName: string;
  title: string;
  status: "backlog" | "in_progress" | "review" | "done";
  assigneeOrg: "sovo" | "strucureo";
  priority: "low" | "medium" | "high";
  dueDate: string;
  clientSignOff: boolean;
  createdAt: string;
}

export interface Ticket {
  id: string;
  projectId: string;
  projectName: string;
  clientEmail?: string;
  subject: string;
  status: "open" | "in_progress" | "waiting_client" | "resolved";
  priority: "low" | "medium" | "high" | "urgent";
  slaHours: number;
  createdByEmail: string;
  createdByName: string;
  createdByRole: UserRole;
  createdAt: string;
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  senderName: string;
  senderEmail: string;
  senderRole: UserRole;
  visibility: "public" | "internal";
  body: string;
  createdAt: string;
}

export interface BankTransferDetails {
  accountName: string;
  accountNumber: string;
  ifsc: string;
  bankName: string;
  upiId: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  projectId: string;
  projectName: string;
  clientName: string;
  clientEmail: string;
  title: string;
  amount: number;
  paidAmount: number;
  currency: "INR";
  status: "issued" | "partial" | "paid";
  dueDate: string;
  paidAt?: string;
  updatedByEmail?: string;
  internalNote?: string;
  bankDetails: BankTransferDetails;
  sovoSplitPercent: number;
  strucureoSplitPercent: number;
  partnerSettlementStatus: "pending" | "settled";
  createdAt: string;
}

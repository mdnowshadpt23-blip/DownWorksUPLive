export type SupportCategoryId = 'visitor' | 'member_kyc' | 'billing_escrow';

export type SupportTokenStatus = 'waiting' | 'serving' | 'completed' | 'skipped' | 'cancelled';

export type SupportPriority = 'low' | 'normal' | 'high' | 'urgent';

export type SupportTicketStatus = 'open' | 'in_progress' | 'resolved';

export type SupportModalMode = 'live_chat' | 'ai_bot' | 'contact_form';

export type DayOfWeekKey =
  | 'sunday'
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday';

export interface DayScheduleSlot {
  day: DayOfWeekKey;
  labelBn: string;
  labelEn: string;
  enabled: boolean;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
}

export interface MonitorAdConfig {
  enabled: boolean;
  mediaUrl: string;
  headlineBn: string;
  headlineEn: string;
  subtextBn: string;
  subtextEn: string;
  targetRoute: string;
  updatedAt: string;
}

export interface SupportConfig {
  weeklySchedule: DayScheduleSlot[];
  customNoticeBn: string;
  customNoticeEn: string;
  monitorAd: MonitorAdConfig;
  supportAudioCallEnabled: boolean;
  supportVideoCallEnabled: boolean;
  alertSoundEnabled: boolean;
  updatedAt: string;
}

export interface SupportCounterItem {
  id: string;
  counterNumber: string;
  label: string;
  active: boolean;
  agentName?: string;
  createdAt: string;
}

export interface SupportChatAttachment {
  name: string;
  size: number;
  mimeType: string;
  dataUrl?: string;
}

export interface SupportTokenMessage {
  id: string;
  sender: 'user' | 'support' | 'system';
  senderName: string;
  text: string;
  attachment?: SupportChatAttachment;
  createdAt: string;
}

export interface SupportTokenItem {
  id: string;
  tokenNumber: string;
  counterNumber: string;
  category: SupportCategoryId;
  topic: string;
  requesterName: string;
  requesterContact: string;
  userId?: string;
  visitorClientId?: string;
  status: SupportTokenStatus;
  priority: SupportPriority;
  videoCallStatus?: 'none' | 'requested' | 'approved' | 'rejected';
  coBrowseStatus?: 'none' | 'requested' | 'accepted' | 'declined';
  csatRating?: number;
  csatComment?: string;
  internalNote?: string;
  messages: SupportTokenMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface SupportTicketReply {
  id: string;
  sender: 'admin' | 'user';
  senderName: string;
  text: string;
  createdAt: string;
}

export interface SupportContactTicket {
  id: string;
  ticketCode: string;
  category: SupportCategoryId;
  topic: string;
  name: string;
  contact: string;
  message: string;
  userId?: string;
  status: SupportTicketStatus;
  replies: SupportTicketReply[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminAuditLogEntry {
  id: string;
  action: string;
  detailBn: string;
  detailEn: string;
  actorEmail: string;
  createdAt: string;
}

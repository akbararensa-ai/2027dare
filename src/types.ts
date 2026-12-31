export type Language = 'en' | 'id';

export type StarColorHex =
  | '#F7F3E8'
  | '#F4C97A'
  | '#A7D8FF'
  | '#F2B5C7'
  | '#CBB5F7'
  | '#9CE5D0';

export type WishStatus = 'approved' | 'pending' | 'hidden' | 'rejected';

export type ReportReason = 'spam' | 'harassment' | 'inappropriate' | 'other';

export type ReportStatus = 'open' | 'resolved' | 'dismissed';

export interface Wish {
  id: string;
  displayName: string;
  isAnonymous: boolean;
  country: string;
  message: string;
  youtubeUrl: string;
  youtubeVideoId: string;
  youtubeTitle: string;
  starColor: StarColorHex;
  x: number;
  y: number;
  brightness: number;
  reactionCount: number;
  reportCount: number;
  lastReactionId: string;
  status: WishStatus;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface ModerationReport {
  id: string;
  wishId: string;
  reason: ReportReason;
  details: string;
  reporterVisitorId: string;
  status: ReportStatus;
  createdAt: Date | null;
}

export interface EventSettings {
  targetIso: string;
  timezone: string;
  submissionsEnabled: boolean;
  autoApprove: boolean;
  celebrationActive: boolean;
  updatedAt: Date | null;
}

export interface StarColorOption {
  hex: StarColorHex;
  labelEn: string;
  labelId: string;
  glow: string;
}

export const STAR_COLORS: StarColorOption[] = [
  { hex: '#F7F3E8', labelEn: 'Starlight Ivory', labelId: 'Gading Bintang', glow: 'rgba(247, 243, 232, 0.7)' },
  { hex: '#F4C97A', labelEn: 'Champagne Gold', labelId: 'Emas Hangat', glow: 'rgba(244, 201, 122, 0.75)' },
  { hex: '#A7D8FF', labelEn: 'Celestial Ice', labelId: 'Biru Langit', glow: 'rgba(167, 216, 255, 0.75)' },
  { hex: '#F2B5C7', labelEn: 'Aurora Rose', labelId: 'Mawar Aurora', glow: 'rgba(242, 181, 199, 0.7)' },
  { hex: '#CBB5F7', labelEn: 'Lavender Mist', labelId: 'Kabut Lavender', glow: 'rgba(203, 181, 247, 0.72)' },
  { hex: '#9CE5D0', labelEn: 'Seafoam Comet', labelId: 'Komet Zamrud', glow: 'rgba(156, 229, 208, 0.7)' },
];

export interface ActiveSong {
  videoId: string;
  title: string;
  senderLabel: string;
  wishId: string;
}

export interface CountdownState {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  reached: boolean;
}

export interface SkyStats {
  totalWishes: number;
  totalReactions: number;
  countries: { country: string; count: number }[];
}

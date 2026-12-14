import type { OrderStatus } from '@/lib/api/types';

export interface OrderStatusVisual {
  /** 512x512 die-cut status emblem sticker */
  stickerSrc: string;
  /** Compact 3D clay icon for badges & notification lists */
  claySrc: string;
  tone: string;
  glow: string;
  badgeBg: string;
}

export const ORDER_STATUS_VISUALS: Record<OrderStatus, OrderStatusVisual> = {
  pending_payment: {
    stickerSrc: '/stickers/order-pending.webp',
    claySrc: '/clay/hourglass-not-done.webp',
    tone: '#fbbf24',
    glow: 'rgba(245, 158, 11, 0.35)',
    badgeBg: 'rgba(245, 158, 11, 0.16)',
  },
  paid: {
    stickerSrc: '/stickers/order-confirmed.webp',
    claySrc: '/clay/check-mark-button.webp',
    tone: '#34d399',
    glow: 'rgba(16, 185, 129, 0.42)',
    badgeBg: 'rgba(16, 185, 129, 0.18)',
  },
  processing: {
    stickerSrc: '/stickers/order-processing.webp',
    claySrc: '/clay/rocket.webp',
    tone: '#c084fc',
    glow: 'rgba(168, 85, 247, 0.4)',
    badgeBg: 'rgba(168, 85, 247, 0.18)',
  },
  completed: {
    stickerSrc: '/stickers/order-completed.webp',
    claySrc: '/clay/party-popper.webp',
    tone: '#34d399',
    glow: 'rgba(52, 211, 153, 0.45)',
    badgeBg: 'rgba(16, 185, 129, 0.2)',
  },
  cancelled: {
    stickerSrc: '/stickers/order-cancelled.webp',
    claySrc: '/clay/cross-mark.webp',
    tone: '#f87171',
    glow: 'rgba(239, 68, 68, 0.35)',
    badgeBg: 'rgba(239, 68, 68, 0.16)',
  },
  failed: {
    stickerSrc: '/stickers/order-cancelled.webp',
    claySrc: '/clay/cross-mark.webp',
    tone: '#f87171',
    glow: 'rgba(239, 68, 68, 0.35)',
    badgeBg: 'rgba(239, 68, 68, 0.16)',
  },
  refunded: {
    stickerSrc: '/stickers/order-refunded.webp',
    claySrc: '/clay/money-bag.webp',
    tone: '#4cc3ff',
    glow: 'rgba(76, 195, 255, 0.38)',
    badgeBg: 'rgba(76, 195, 255, 0.16)',
  },
};

export function notificationOrderClayIcon(orderStatus?: string | number | null): string | null {
  const key = String(orderStatus ?? '').trim().toLowerCase();
  if (key === 'confirmed' || key === 'paid') return '/clay/check-mark-button.webp';
  if (key === 'processing') return '/clay/rocket.webp';
  if (key === 'completed') return '/clay/party-popper.webp';
  if (key === 'cancelled' || key === 'failed') return '/clay/cross-mark.webp';
  if (key === 'refunded') return '/clay/money-bag.webp';
  if (key === 'pending' || key === 'pending_payment') return '/clay/hourglass-not-done.webp';
  return null;
}

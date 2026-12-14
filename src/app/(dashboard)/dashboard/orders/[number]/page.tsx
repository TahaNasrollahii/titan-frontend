'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import React from 'react';

import { Icon } from '@/components/Icons';
import { OrderStatusTracker } from '@/components/orders/OrderStatusTracker';
import { Loading } from '@/components/ui/State';
import { ordersApi } from '@/lib/api/endpoints';
import { faNumber, jalaliDateTime, ORDER_STATUS_LABELS, toman } from '@/lib/format';
import { getCategoryConfig } from '@/lib/gameAccounts';
import { useApi } from '@/lib/hooks/useApi';
import { ORDER_STATUS_VISUALS } from '@/lib/orderStickers';

import styles from '../../page.module.css';
import { orderBadgeClass } from '../../_tabs/shared';

export default function OrderDetailsPage() {
  const params = useParams();
  const number = params?.number as string;
  const router = useRouter();
  const orderApi = useApi(number ? () => ordersApi.get(number) : null, [number]);

  if (orderApi.loading) {
    return (
      <div className={styles.dashboardWrapper}>
        <div className={styles.contentArea}>
          <div className={styles.panel}>
            <Loading />
          </div>
        </div>
      </div>
    );
  }

  const order = orderApi.data;

  if (!order) {
    return (
      <div className={styles.dashboardWrapper}>
        <div className={styles.contentArea}>
          <div className={styles.panel}>
            <div className={styles.emptyState}>
              <Icon name="info" />
              <p>سفارش یافت نشد.</p>
              <button onClick={() => router.back()} className={styles.btnSecondary}>
                بازگشت
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.dashboardWrapper}>
      <div className={styles.contentArea}>
        <div className={styles.panel}>
          <div className={styles.panelHeader} style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button 
                onClick={() => router.back()} 
                style={{ background: 'transparent', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: '20px', display: 'flex' }}
              >
                &rarr;
              </button>
              <h3 style={{ margin: 0, fontSize: '18px' }}>جزئیات سفارش #{order.number}</h3>
            </div>
            <span
              className={`${styles.badge} ${orderBadgeClass(order.status)}`}
              style={{ fontSize: '12px', padding: '6px 12px', gap: '6px' }}
            >
              <img
                src={(ORDER_STATUS_VISUALS[order.status] ?? ORDER_STATUS_VISUALS.pending_payment).claySrc}
                alt=""
                style={{ width: '16px', height: '16px', objectFit: 'contain' }}
              />
              <span>{ORDER_STATUS_LABELS[order.status]}</span>
            </span>
          </div>

          <OrderStatusTracker order={order} />

          <div style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', marginBottom: '16px' }}>
            <div className={styles.statCard} style={{ cursor: 'auto', transform: 'none' }}>
              <span className={styles.statLabel}>تاریخ ثبت سفارش</span>
              <span className={styles.statValue} style={{ fontSize: '15px' }}>
                {jalaliDateTime(order.createdAt)}
              </span>
            </div>
            {order.gameAccountUsername && (
              <div className={styles.statCard} style={{ cursor: 'auto', transform: 'none' }}>
                <span className={styles.statLabel}>
                  اکانت بازی متصل
                  {order.gameAccountCategory ? ` (${getCategoryConfig(order.gameAccountCategory).shortLabel})` : ''}
                </span>
                <span className={styles.statValue} style={{ fontSize: '15px' }}>
                  {order.gameAccountTitle} <span style={{ color: 'var(--muted)' }}>({order.gameAccountUsername})</span>
                </span>
              </div>
            )}
          </div>

          <div className={styles.sectionTitle} style={{ marginTop: '24px', fontSize: '16px', fontWeight: 800, color: '#fff', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '12px', marginBottom: '16px' }}>
            محصولات سفارش
          </div>
          
          <div className={styles.orderItemsList}>
            {order.items.map(item => {
              const ItemWrapper: React.ElementType = item.product ? Link : 'div';
              const wrapperProps = item.product ? { href: `/product/${item.product}`, className: styles.orderItemRow } : { className: styles.orderItemRow };

              return (
                <ItemWrapper key={item.id} {...wrapperProps} style={{ background: 'rgba(0,0,0,0.2)' }}>
                  <div className={styles.orderItemInfo}>
                    <div className={styles.orderItemImage}>
                      {item.image ? <Image src={item.image} alt={item.title} width={96} height={96} sizes="96px" /> : <Icon name="cart" />}
                    </div>
                    <div className={styles.orderItemMeta}>
                      <h4>{item.title}</h4>
                      {item.variantLabel && <p className={styles.itemVariant}>{item.variantLabel}</p>}
                      {item.deliveredCode && (
                        <div className={styles.deliveryCode}>
                          <span className={styles.codeLabel}>کد تحویل:</span>
                          <span className={styles.codeBox}>{item.deliveredCode}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className={styles.orderItemPricing}>
                    <span className={styles.itemQty}>{faNumber(item.quantity)} عدد</span>
                    <span className={styles.itemTotal}>{toman(item.lineTotal)}</span>
                  </div>
                </ItemWrapper>
              );
            })}
          </div>

          <div className={styles.orderSummary} style={{ marginTop: '24px', padding: '24px', background: 'linear-gradient(160deg, rgba(63, 17, 25, 0.4) 0%, rgba(30, 7, 12, 0.6) 100%)', borderRadius: '24px', border: '1px solid rgba(226, 69, 63, 0.1)' }}>
            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>جمع مبلغ محصولات:</span>
              <span className={styles.summaryValue}>{toman(order.subtotal)}</span>
            </div>
            
            {order.discount > 0 && (
              <div className={styles.summaryRow} style={{ marginTop: '12px' }}>
                <span className={styles.summaryLabel}>تخفیف:</span>
                <span className={styles.summaryValueDiscount}>{toman(order.discount)}</span>
              </div>
            )}
            
            <div className={`${styles.summaryRow} ${styles.summaryTotal}`}>
              <span className={styles.summaryLabel}>مبلغ نهایی پرداخت شده:</span>
              <span className={styles.summaryValueTotal}>{toman(order.total)}</span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

'use client';

import Link from 'next/link';
import React, { useState } from 'react';

import { Icon } from '@/components/Icons';
import { Loading } from '@/components/ui/State';
import { useAppContext } from '@/context/AppContext';
import { errorMessage } from '@/lib/api/client';
import { gameAccountsApi } from '@/lib/api/endpoints';
import type { GameAccount, GameAccountCategory } from '@/lib/api/types';
import {
  ACCOUNT_CATEGORIES,
  getCategoryConfig,
  resolveAccountCategory,
} from '@/lib/gameAccounts';
import { useApi } from '@/lib/hooks/useApi';

import styles from '../page.module.css';

interface AccountFormState {
  category: GameAccountCategory;
  title: string;
  username: string;
  password: string;
  backupCode: string;
  twoFactorDisabled: boolean;
}

const EMPTY: AccountFormState = {
  category: 'epic_games',
  title: '',
  username: '',
  password: '',
  backupCode: '',
  twoFactorDisabled: false,
};

export function AccountsTab() {
  const { addToast } = useAppContext();
  const accounts = useApi(gameAccountsApi.list);
  /** ``null`` = closed, ``'new'`` = adding, a number = editing that account. */
  const [editing, setEditing] = useState<'new' | number | null>(null);
  const [editingAccount, setEditingAccount] = useState<GameAccount | null>(null);
  const [form, setForm] = useState<AccountFormState>(EMPTY);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  const categoryConfig = getCategoryConfig(form.category);

  const open = (account?: GameAccount) => {
    setShowPassword(false);
    if (account) {
      const cat = resolveAccountCategory(account);
      setEditing(account.id);
      setEditingAccount(account);
      setForm({
        category: cat,
        title: account.title,
        username: account.username,
        password: '',
        backupCode: '',
        twoFactorDisabled: Boolean(account.twoFactorDisabled),
      });
    } else {
      setEditing('new');
      setEditingAccount(null);
      setForm(EMPTY);
    }
  };

  const selectCategory = (cat: GameAccountCategory) => {
    setForm(prev => {
      const prevDefault = getCategoryConfig(prev.category).defaultTitle;
      const shouldResetTitle = !prev.title.trim() || prev.title.trim() === prevDefault;
      return {
        ...prev,
        category: cat,
        title: shouldResetTitle ? '' : prev.title,
        twoFactorDisabled:
          editingAccount && resolveAccountCategory(editingAccount) === cat
            ? Boolean(editingAccount.twoFactorDisabled)
            : false,
      };
    });
  };

  const save = async () => {
    const username = form.username.trim();
    const finalTitle = form.title.trim() || categoryConfig.defaultTitle;
    const needsNewPassword =
      categoryConfig.needsPassword && (editing === 'new' || !editingAccount?.hasPassword);

    if (!username) {
      addToast({
        title: 'خطا',
        text: `لطفاً «${categoryConfig.usernameLabel}» را وارد کنید`,
        icon: 'accounts',
        tone: 'warning',
      });
      return;
    }
    if (needsNewPassword && !form.password) {
      addToast({
        title: 'رمز عبور الزامی است',
        text: 'لطفاً رمز عبور اکانت خود را وارد کنید',
        icon: 'accounts',
        tone: 'warning',
      });
      return;
    }
    if (categoryConfig.requiresTwoFactorOff && !form.twoFactorDisabled) {
      addToast({
        title: 'تایید خاموش بودن دو مرحله‌ای (2FA)',
        text: `لطفاً تیک خاموش بودن تایید دومرحله‌ای ${categoryConfig.shortLabel} را فعال کنید`,
        icon: 'accounts',
        tone: 'warning',
      });
      return;
    }

    setBusy(true);
    try {
      const payload = {
        category: form.category,
        title: finalTitle,
        username,
        password: categoryConfig.needsPassword ? form.password || undefined : '',
        backupCode: categoryConfig.supportsBackupCode ? form.backupCode.trim() || undefined : undefined,
        twoFactorDisabled: categoryConfig.requiresTwoFactorOff ? form.twoFactorDisabled : false,
        credentialType: categoryConfig.credentialType,
        ...(editing === 'new' && categoryConfig.defaultGame ? { game: categoryConfig.defaultGame } : {}),
      };

      if (editing === 'new') {
        const created = await gameAccountsApi.create(payload);
        accounts.setData(current => [...(current ?? []), created]);
      } else if (typeof editing === 'number') {
        const updated = await gameAccountsApi.update(editing, payload);
        accounts.setData(current => (current ?? []).map(a => (a.id === updated.id ? updated : a)));
      }
      setEditing(null);
      setEditingAccount(null);
      addToast({ title: 'اکانت با موفقیت ذخیره شد', icon: 'accounts', tone: 'success' });
    } catch (error) {
      addToast({ title: 'خطا', text: errorMessage(error), icon: 'accounts', tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (account: GameAccount) => {
    if (!window.confirm(`اکانت «${account.title}» حذف شود؟`)) return;
    try {
      await gameAccountsApi.remove(account.id);
      accounts.setData(current => (current ?? []).filter(a => a.id !== account.id));
    } catch (error) {
      addToast({ title: 'خطا', text: errorMessage(error), icon: 'accounts', tone: 'error' });
    }
  };

  return (
    <div className={styles.panel}>
      <div className={styles.panelHeader}>
        <h3>اکانت‌های بازی من</h3>
        {editing === null && (
          <button className={styles.btnPrimary} style={{ padding: '8px 16px' }} onClick={() => open()}>
            <Icon name="plus" /> افزودن اکانت
          </button>
        )}
      </div>

      {editing !== null && (
        <div className={styles.inlineForm}>
          <h4 style={{ marginBottom: '12px', fontSize: '15px', fontWeight: 800 }}>
            {editing === 'new' ? '۱. انتخاب دسته‌بندی و پلتفرم اکانت' : 'ویرایش اطلاعات و دسته‌بندی اکانت'}
          </h4>

          <div className={styles.categoryGrid} role="radiogroup" aria-label="دسته‌بندی اکانت بازی">
            {ACCOUNT_CATEGORIES.map(cat => {
              const active = form.category === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => selectCategory(cat.key)}
                  className={`${styles.categoryOption} ${active ? styles.categoryOptionActive : ''}`}
                  style={{ '--cat-accent': cat.accent } as React.CSSProperties}
                >
                  <span className={styles.categoryOptionIcon}>
                    <img src={cat.icon} alt="" />
                  </span>
                  <span className={styles.categoryOptionText}>
                    <strong>{cat.shortLabel}</strong>
                    <small>{cat.gameTag}</small>
                  </span>
                </button>
              );
            })}
          </div>

          <div className={styles.categoryHintBox}>
            <span>{categoryConfig.hint}</span>
            {categoryConfig.twoFactorGuideHref && (
              <Link href={categoryConfig.twoFactorGuideHref} target="_blank" className={styles.guideLinkInline}>
                {categoryConfig.twoFactorGuideLabel} &larr;
              </Link>
            )}
          </div>

          <div className={styles.grid2}>
            <div className={styles.formGroup}>
              <label>نام دلخواه اکانت (اختیاری)</label>
              <input
                type="text"
                className={styles.input}
                placeholder={`مثلاً: ${categoryConfig.defaultTitle}`}
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className={styles.formGroup}>
              <label>{categoryConfig.usernameLabel}</label>
              <input
                type={categoryConfig.inputMode === 'email' ? 'email' : 'text'}
                className={styles.input}
                dir="ltr"
                placeholder={categoryConfig.usernamePlaceholder}
                value={form.username}
                onChange={e => setForm({ ...form, username: e.target.value })}
              />
            </div>

            {categoryConfig.needsPassword && (
              <div className={styles.formGroup}>
                <label>
                  {editing === 'new' || !editingAccount?.hasPassword
                    ? 'رمز عبور اکانت'
                    : 'رمز عبور جدید (خالی = حفظ رمز قبلی)'}
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className={styles.input}
                    style={{ paddingLeft: '48px' }}
                    dir="ltr"
                    placeholder={editing !== 'new' && editingAccount?.hasPassword ? '••••••••' : 'رمز عبور'}
                    value={form.password}
                    onChange={e => setForm({ ...form, password: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    aria-label={showPassword ? 'پنهان کردن رمز' : 'نمایش رمز'}
                    style={{
                      position: 'absolute',
                      left: '14px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--muted)',
                      cursor: 'pointer',
                      fontSize: '18px',
                      display: 'flex',
                    }}
                  >
                    <Icon name="eye" />
                  </button>
                </div>
              </div>
            )}

            {categoryConfig.supportsBackupCode && (
              <div className={styles.formGroup}>
                <label>
                  {categoryConfig.backupCodeLabel}{' '}
                  <span style={{ color: '#fbbf24', fontWeight: 500, fontSize: '11.5px' }}>
                    (اختیاری در پروفایل • الزامی هنگام سفارش)
                  </span>
                </label>
                <input
                  type="text"
                  className={styles.input}
                  dir="ltr"
                  placeholder={
                    editingAccount?.hasBackupCode
                      ? 'کد بکاپ ذخیره شده (برای جایگزینی کد جدید وارد کنید)'
                      : categoryConfig.backupCodePlaceholder
                  }
                  value={form.backupCode}
                  onChange={e => setForm({ ...form, backupCode: e.target.value })}
                />
                <small style={{ color: 'var(--muted)', fontSize: '11.5px', lineHeight: 1.6 }}>
                  {categoryConfig.backupCodeHelp}
                </small>
              </div>
            )}
          </div>

          {categoryConfig.requiresTwoFactorOff && (
            <label className={styles.checkCard}>
              <input
                type="checkbox"
                checked={form.twoFactorDisabled}
                onChange={e => setForm({ ...form, twoFactorDisabled: e.target.checked })}
              />
              <span className={styles.checkCardBody}>
                <span>{categoryConfig.twoFactorCheckLabel}</span>
                {categoryConfig.twoFactorGuideHref && (
                  <Link
                    href={categoryConfig.twoFactorGuideHref}
                    target="_blank"
                    onClick={e => e.stopPropagation()}
                    className={styles.guideLinkInline}
                  >
                    مشاهده راهنمای تصویری خاموش کردن 2FA
                  </Link>
                )}
              </span>
            </label>
          )}

          <div className={styles.formActions} style={{ marginTop: '20px' }}>
            <button className={styles.btnPrimary} onClick={save} disabled={busy}>
              {busy ? 'در حال ذخیره...' : 'ذخیره اکانت'}
            </button>
            <button
              className={styles.btnSecondary}
              onClick={() => {
                setEditing(null);
                setEditingAccount(null);
              }}
            >
              انصراف
            </button>
          </div>
        </div>
      )}

      {accounts.loading && <Loading />}
      {accounts.data?.map(account => {
        const catKey = resolveAccountCategory(account);
        const cat = getCategoryConfig(catKey);
        return (
          <div key={account.id} className={styles.listItem}>
            <div className={styles.listItemInfo}>
              <div className={styles.itemIcon} style={{ background: 'rgba(0, 0, 0, 0.35)', padding: '10px' }}>
                <img src={cat.icon} alt="" style={{ width: '30px', height: '30px', objectFit: 'contain' }} />
              </div>
              <div className={styles.itemDetails}>
                <h4>{account.title}</h4>
                <p dir="ltr" style={{ textAlign: 'right' }}>
                  {account.username}
                </p>
                <div className={styles.accountMetaTags}>
                  <span className={styles.miniTag}>{cat.shortLabel}</span>
                  {!cat.needsPassword || !account.hasPassword ? (
                    <span className={`${styles.miniTag} ${styles.miniTagInfo}`}>تحویل با آیدی (بدون رمز)</span>
                  ) : (
                    <span className={styles.miniTag}>رمز رمزنگاری‌شده</span>
                  )}
                  {catKey === 'psn' &&
                    (account.hasBackupCode ? (
                      <span className={`${styles.miniTag} ${styles.miniTagSuccess}`}>کد بکاپ ذخیره شده</span>
                    ) : (
                      <span className={`${styles.miniTag} ${styles.miniTagWarning}`}>
                        کد بکاپ هنگام سفارش دریافت می‌شود
                      </span>
                    ))}
                  {cat.requiresTwoFactorOff && account.twoFactorDisabled && (
                    <span className={`${styles.miniTag} ${styles.miniTagInfo}`}>2FA خاموش تایید شده</span>
                  )}
                </div>
              </div>
            </div>
            <div className={styles.itemActions}>
              <button className={styles.btnSecondary} style={{ padding: '6px 12px' }} onClick={() => open(account)}>
                ویرایش
              </button>
              <button
                className={`${styles.btnSecondary} ${styles.dangerBtn}`}
                style={{ padding: '6px 12px' }}
                onClick={() => remove(account)}
              >
                حذف
              </button>
            </div>
          </div>
        );
      })}

      {accounts.data?.length === 0 && editing === null && (
        <div className={styles.emptyState}>
          <img
            src="/clay/video-game.webp"
            alt=""
            style={{ width: '64px', height: '64px', objectFit: 'contain', marginBottom: '8px' }}
          />
          <p>شما هنوز هیچ اکانت بازی‌ای اضافه نکرده‌اید.</p>
        </div>
      )}
    </div>
  );
}

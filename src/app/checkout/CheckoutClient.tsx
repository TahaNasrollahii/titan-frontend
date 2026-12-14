'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useMemo, useState } from 'react';

import { Icon } from '@/components/Icons';
import { RequireAuth } from '@/components/RequireAuth';
import { Loading } from '@/components/ui/State';
import { useAppContext } from '@/context/AppContext';
import { API_URL, errorMessage } from '@/lib/api/client';
import { gameAccountsApi, ordersApi, walletApi } from '@/lib/api/endpoints';
import type { GameAccountCategory, PaymentMethod } from '@/lib/api/types';
import { faNumber, toman } from '@/lib/format';
import {
  ACCOUNT_CATEGORIES,
  getCategoryConfig,
  isAccountCompatibleWithCheckout,
  resolveAccountCategory,
  resolveCheckoutAccountContext,
} from '@/lib/gameAccounts';
import { redirectToGateway } from '@/lib/gateway';
import { useApi } from '@/lib/hooks/useApi';

import './checkout.css';

interface NewAccountState {
  title: string;
  username: string;
  password: string;
  backupCode: string;
  twoFactorDisabled: boolean;
  supercellId: string;
}

const EMPTY_NEW_ACCOUNT: NewAccountState = {
  title: '',
  username: '',
  password: '',
  backupCode: '',
  twoFactorDisabled: false,
  supercellId: '',
};

function Checkout() {
  const router = useRouter();
  const { cart, cartLoading, refreshCart, addToast } = useAppContext();
  const accounts = useApi(gameAccountsApi.list);
  const wallet = useApi(walletApi.get);

  const checkoutCtx = useMemo(() => resolveCheckoutAccountContext(cart.lines), [cart.lines]);
  const hasSupercellInCart = useMemo(
    () =>
      (cart.credentialTypes ?? []).includes('supercell_id') ||
      cart.lines.some(l => l.requiresGameAccount && l.productSlug.startsWith('clash-of-clans')),
    [cart.credentialTypes, cart.lines],
  );

  const [chosenAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [addingRequested, setIsAddingNew] = useState(false);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [chosenCategory, setChosenCategory] = useState<GameAccountCategory | null>(null);
  const [newAccount, setNewAccount] = useState<NewAccountState>(EMPTY_NEW_ACCOUNT);

  // PSN checkout backup-code state when selecting an existing saved PSN account
  const [psnBackupCode, setPsnBackupCode] = useState('');
  const [confirmSavedPsnBackup, setConfirmSavedPsnBackup] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('gateway');
  const [submitting, setSubmitting] = useState(false);

  const matchingAccounts = useMemo(
    () =>
      (accounts.data ?? []).filter(acc =>
        isAccountCompatibleWithCheckout(acc, checkoutCtx.recommended, checkoutCtx.isIdOnly),
      ),
    [accounts.data, checkoutCtx.recommended, checkoutCtx.isIdOnly],
  );

  const selectedAccountId =
    chosenAccountId && matchingAccounts.some(a => a.id === chosenAccountId)
      ? chosenAccountId
      : (matchingAccounts[0]?.id ?? null);

  const selectedAccount = useMemo(
    () => matchingAccounts.find(a => a.id === selectedAccountId) ?? null,
    [matchingAccounts, selectedAccountId],
  );
  const selectedAccountCategory = selectedAccount ? resolveAccountCategory(selectedAccount) : null;

  const isAddingNew = addingRequested || matchingAccounts.length === 0;

  const visibleCategories = useMemo(() => {
    if (showAllCategories) return ACCOUNT_CATEGORIES;
    const filtered = ACCOUNT_CATEGORIES.filter(c => checkoutCtx.recommended.includes(c.key));
    return filtered.length > 0 ? filtered : ACCOUNT_CATEGORIES;
  }, [showAllCategories, checkoutCtx.recommended]);

  const activeNewCategory: GameAccountCategory =
    chosenCategory && visibleCategories.some(c => c.key === chosenCategory)
      ? chosenCategory
      : (visibleCategories[0]?.key ?? checkoutCtx.defaultCategory);
  const newCatConfig = getCategoryConfig(activeNewCategory);

  const balance = wallet.data?.balance ?? 0;
  const walletCovers = balance >= cart.total;

  const createAccountFromForm = async (): Promise<{ id: number; backupCode?: string } | null> => {
    const username = newAccount.username.trim();
    const password = newAccount.password;
    const backupCode = newAccount.backupCode.trim();
    const extraSupercell = newAccount.supercellId.trim();

    if (!username) {
      addToast({
        title: 'خطا',
        text: `لطفاً «${newCatConfig.usernameLabel}» را وارد کنید`,
        icon: 'accounts',
        tone: 'warning',
      });
      return null;
    }

    if (newCatConfig.needsPassword && !password) {
      addToast({
        title: 'رمز عبور الزامی است',
        text: 'لطفاً رمز عبور اکانت خود را وارد کنید',
        icon: 'accounts',
        tone: 'warning',
      });
      return null;
    }

    if (newCatConfig.requiresTwoFactorOff && !newAccount.twoFactorDisabled) {
      addToast({
        title: 'تایید خاموش بودن دو مرحله‌ای (2FA)',
        text: `لطفاً تیک خاموش بودن تایید دومرحله‌ای ${newCatConfig.shortLabel} را فعال کنید`,
        icon: 'accounts',
        tone: 'warning',
      });
      return null;
    }

    // At checkout, PSN backup code is strictly required!
    if (activeNewCategory === 'psn' && !backupCode) {
      addToast({
        title: 'کد بکاپ پلی‌استیشن الزامی است',
        text: 'برای ثبت سفارش با اکانت پلی‌استیشن (PSN)، وارد کردن کد بکاپ دو مرحله‌ای الزامی است',
        icon: 'accounts',
        tone: 'warning',
      });
      return null;
    }

    const needsExtraSupercell = hasSupercellInCart && activeNewCategory !== 'supercell';
    if (needsExtraSupercell && !extraSupercell) {
      addToast({
        title: 'خطا',
        text: 'لطفاً آی‌دی سوپرسل را نیز برای محصول کلش آف کلنز موجود در سبد وارد کنید',
        icon: 'accounts',
        tone: 'warning',
      });
      return null;
    }

    const finalUsername = needsExtraSupercell ? `${username} | Supercell ID: ${extraSupercell}` : username;
    const finalTitle =
      newAccount.title.trim() ||
      (needsExtraSupercell ? `${newCatConfig.defaultTitle} + سوپرسل` : newCatConfig.defaultTitle);

    const created = await gameAccountsApi.create({
      category: activeNewCategory,
      title: finalTitle,
      username: finalUsername,
      password: newCatConfig.needsPassword ? password : '',
      backupCode: activeNewCategory === 'psn' ? backupCode : undefined,
      twoFactorDisabled: newCatConfig.requiresTwoFactorOff ? newAccount.twoFactorDisabled : false,
      credentialType: newCatConfig.credentialType,
      ...(newCatConfig.defaultGame ? { game: newCatConfig.defaultGame } : {}),
    });

    accounts.setData(current => [...(current ?? []), created]);
    setSelectedAccountId(created.id);
    setIsAddingNew(false);
    setNewAccount(EMPTY_NEW_ACCOUNT);
    if (activeNewCategory === 'psn' && backupCode) {
      setPsnBackupCode(backupCode);
      setConfirmSavedPsnBackup(true);
    }
    return { id: created.id, backupCode: activeNewCategory === 'psn' ? backupCode : undefined };
  };

  const saveAccount = async () => {
    try {
      const created = await createAccountFromForm();
      if (created) {
        addToast({ title: 'موفق', text: 'اکانت با موفقیت ثبت و انتخاب شد', icon: 'accounts', tone: 'success' });
      }
    } catch (error) {
      addToast({ title: 'خطا', text: errorMessage(error), icon: 'accounts', tone: 'error' });
    }
  };

  const pay = async () => {
    let targetAccountId = selectedAccountId;
    let orderBackupCode = psnBackupCode.trim();

    if (cart.requiresGameAccount && (isAddingNew || !targetAccountId)) {
      try {
        const created = await createAccountFromForm();
        if (!created) return;
        targetAccountId = created.id;
        if (created.backupCode) orderBackupCode = created.backupCode;
      } catch (error) {
        addToast({ title: 'خطا', text: errorMessage(error), icon: 'accounts', tone: 'error' });
        return;
      }
    } else if (cart.requiresGameAccount && selectedAccount && selectedAccountCategory === 'psn') {
      // Enforce PSN backup code entry or explicit confirmation of saved backup code at checkout
      if (!selectedAccount.hasBackupCode && !orderBackupCode) {
        addToast({
          title: 'کد بکاپ پلی‌استیشن الزامی است',
          text: 'لطفاً کد بکاپ دو مرحله‌ای اکانت پلی‌استیشن خود را در کادر آبی وارد کنید',
          icon: 'accounts',
          tone: 'warning',
        });
        return;
      }
      if (selectedAccount.hasBackupCode && !orderBackupCode && !confirmSavedPsnBackup) {
        addToast({
          title: 'تایید کد بکاپ پلی‌استیشن',
          text: 'لطفاً معتبر بودن کد بکاپ ذخیره‌شده را تایید کنید یا یک کد بکاپ جدید وارد نمایید',
          icon: 'accounts',
          tone: 'warning',
        });
        return;
      }
    }

    if (cart.requiresGameAccount && !targetAccountId) {
      addToast({
        title: 'خطا',
        text: 'لطفاً اکانت بازی را برای دریافت سفارش انتخاب یا اضافه کنید',
        icon: 'accounts',
        tone: 'warning',
      });
      return;
    }

    setSubmitting(true);
    try {
      const { order, paymentUrl } = await ordersApi.checkout(
        paymentMethod,
        cart.requiresGameAccount ? targetAccountId : null,
        cart.requiresGameAccount ? orderBackupCode || undefined : undefined,
      );
      if (paymentUrl) {
        if (paymentUrl.includes('Authority=FAKE-') || paymentUrl.includes('status=paid')) {
          try {
            const parsed = new URL(paymentUrl);
            const authority = parsed.searchParams.get('Authority');
            if (authority) {
              await fetch(`${API_URL}/payments/callback/?Authority=${encodeURIComponent(authority)}&Status=OK`, {
                method: 'GET',
              }).catch(() => {});
            }
          } catch {
            // ignore
          }
          await refreshCart();
          router.push(`/payment/result?status=paid&purpose=order&reference=${order.number}`);
          return;
        }
        await redirectToGateway(paymentUrl, addToast);
        return;
      }
      await refreshCart();
      router.push(`/payment/result?status=${order.status}&purpose=order&reference=${order.number}`);
    } catch (error) {
      addToast({ title: 'پرداخت انجام نشد', text: errorMessage(error), icon: 'cart', tone: 'error' });
      setSubmitting(false);
    }
  };

  if (cartLoading) return <Loading />;

  if (cart.lines.length === 0) {
    return (
      <div className="checkout-page reveal" style={{ '--d': 1 } as React.CSSProperties}>
        <div className="checkout-empty">
          <Icon name="cart" />
          <h2>سبد خرید شما خالی است</h2>
          <Link href="/store" className="chk-btn primary">
            بازگشت به فروشگاه
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page reveal" style={{ '--d': 1 } as React.CSSProperties}>
      <div className="checkout-header">
        <h1>تکمیل سفارش</h1>
      </div>

      <div className="checkout-content">
        <div className="checkout-main">
          {cart.requiresGameAccount && (
            <div className="chk-section reveal" style={{ '--d': 2 } as React.CSSProperties}>
              <div className="chk-sec-header">
                <div className="chk-sec-icon">
                  <Icon name="user" />
                </div>
                <h2>{checkoutCtx.isIdOnly ? 'شناسه اکانت بازی برای تحویل' : 'انتخاب اکانت بازی برای تحویل سفارش'}</h2>
              </div>
              <p className="chk-sec-desc">
                {checkoutCtx.isIdOnly
                  ? 'برای فعال‌سازی این سفارش نیازی به رمز عبور نیست و وارد کردن شناسه اکانت کافی است.'
                  : 'محصولات خریداری‌شده مستقیماً روی اکانت انتخابی شما فعال می‌شوند. تمام رمزها و کدهای بکاپ به‌صورت رمزنگاری‌شده نگهداری می‌شوند.'}
              </p>

              {accounts.loading ? (
                <Loading compact />
              ) : !isAddingNew ? (
                <div className="accounts-list">
                  {matchingAccounts.map(account => {
                    const catKey = resolveAccountCategory(account);
                    const cat = getCategoryConfig(catKey);
                    const isSelected = selectedAccountId === account.id;
                    return (
                      <div
                        key={account.id}
                        className={`account-card ${isSelected ? 'selected' : ''}`}
                        onClick={() => {
                          setSelectedAccountId(account.id);
                          setPsnBackupCode('');
                          setConfirmSavedPsnBackup(false);
                        }}
                      >
                        <div className="acc-radio">
                          <div className="acc-radio-inner"></div>
                        </div>
                        <div className="acc-avatar-icon">
                          <img src={cat.icon} alt="" />
                        </div>
                        <div className="acc-info">
                          <h4>{account.title}</h4>
                          <span dir="ltr" style={{ textAlign: 'right' }}>
                            {account.username}
                          </span>
                          <div className="acc-badges">
                            <span className="acc-pill">{cat.shortLabel}</span>
                            {catKey === 'psn' &&
                              (account.hasBackupCode ? (
                                <span className="acc-pill ok">دارای کد بکاپ ذخیره‌شده</span>
                              ) : (
                                <span className="acc-pill warn">نیازمند کد بکاپ برای سفارش</span>
                              ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* PSN Backup Code Mandatory Prompt when a saved PSN account is selected */}
                  {selectedAccount && selectedAccountCategory === 'psn' && (
                    <div className="psn-backup-box">
                      <div className="psn-backup-head">
                        <img src="/ps.webp" alt="" />
                        <h4>
                          {selectedAccount.hasBackupCode
                            ? 'تایید کد بکاپ پلی‌استیشن (PSN)'
                            : 'کد بکاپ پلی‌استیشن (الزامی برای ثبت سفارش PSN)'}
                        </h4>
                      </div>
                      {selectedAccount.hasBackupCode ? (
                        <>
                          <p>
                            روی این اکانت قبلاً یک کد بکاپ ذخیره شده است. از آنجا که هر کد بکاپ PSN یک‌بارمصرف است،
                            معتبر بودن آن را تایید کنید یا یک کد بکاپ جدید وارد نمایید:
                          </p>
                          <label className="chk-check-card">
                            <input
                              type="checkbox"
                              checked={confirmSavedPsnBackup}
                              onChange={e => setConfirmSavedPsnBackup(e.target.checked)}
                            />
                            <span className="chk-check-body">
                              <span>تایید می‌کنم کد بکاپ ذخیره‌شده معتبر و استفاده‌نشده است</span>
                            </span>
                          </label>
                          <div className="form-group">
                            <label>یا وارد کردن کد بکاپ جدید (اختیاری در صورت تایید بالا):</label>
                            <input
                              type="text"
                              dir="ltr"
                              placeholder="مثال: 4K9P2M (جایگزین کد قبلی می‌شود)"
                              value={psnBackupCode}
                              onChange={e => setPsnBackupCode(e.target.value)}
                            />
                          </div>
                        </>
                      ) : (
                        <>
                          <p>
                            برای ورود تیم تحویل تایتان به اکانت پلی‌استیشن شما بدون معطلی، وارد کردن یک کد بکاپ دو
                            مرحله‌ای (2SV Backup Code) الزامی است:
                          </p>
                          <div className="form-group">
                            <label>کد بکاپ دو مرحله‌ای PSN *</label>
                            <input
                              type="text"
                              dir="ltr"
                              placeholder="مثال: 4K9P2M"
                              value={psnBackupCode}
                              onChange={e => setPsnBackupCode(e.target.value)}
                            />
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* Quick 2FA reminder when selecting a saved Epic Games or Xbox account */}
                  {selectedAccount &&
                    (selectedAccountCategory === 'epic_games' || selectedAccountCategory === 'xbox') && (
                      <div className="chk-reminder-strip">
                        <span>
                          یادآوری: برای تحویل سریع سفارش، مطمئن شوید تایید دومرحله‌ای (2FA) اکانت{' '}
                          {selectedAccountCategory === 'epic_games' ? 'اپیک گیمز' : 'ایکس‌باکس'} شما خاموش است.
                        </span>
                        {selectedAccountCategory === 'epic_games' && (
                          <Link href="/guides/epic-games-2fa" target="_blank" className="chk-guide-link">
                            آموزش خاموش کردن 2FA
                          </Link>
                        )}
                      </div>
                    )}

                  <button className="add-acc-btn" onClick={() => setIsAddingNew(true)}>
                    <Icon name="plus" /> افزودن اکانت جدید
                  </button>
                </div>
              ) : (
                <div className="new-account-form">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <label style={{ fontSize: '13.5px', fontWeight: 700, color: '#fff' }}>
                      پلتفرم / دسته‌بندی اکانت:
                    </label>
                    {visibleCategories.length < ACCOUNT_CATEGORIES.length && (
                      <button
                        type="button"
                        onClick={() => setShowAllCategories(true)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#38bdf8',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        نمایش همه دسته‌بندی‌ها
                      </button>
                    )}
                  </div>

                  <div className="chk-cat-grid" role="radiogroup" aria-label="دسته‌بندی اکانت">
                    {visibleCategories.map(cat => {
                      const active = activeNewCategory === cat.key;
                      return (
                        <button
                          key={cat.key}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            setChosenCategory(cat.key);
                            setNewAccount(prev => ({ ...prev, twoFactorDisabled: false }));
                          }}
                          className={`chk-cat-chip ${active ? 'active' : ''}`}
                          style={{ '--cat-accent': cat.accent } as React.CSSProperties}
                        >
                          <span className="chk-cat-icon">
                            <img src={cat.icon} alt="" />
                          </span>
                          <span className="chk-cat-meta">
                            <strong>{cat.shortLabel}</strong>
                            <small>{cat.gameTag}</small>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="chk-reminder-strip" style={{ color: '#e2e8f0', background: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.08)' }}>
                    <span>{newCatConfig.hint}</span>
                    {newCatConfig.twoFactorGuideHref && (
                      <Link href={newCatConfig.twoFactorGuideHref} target="_blank" className="chk-guide-link">
                        {newCatConfig.twoFactorGuideLabel}
                      </Link>
                    )}
                  </div>

                  <div className={newCatConfig.needsPassword ? 'form-row' : undefined}>
                    <div className="form-group">
                      <label>{newCatConfig.usernameLabel}</label>
                      <input
                        type={newCatConfig.inputMode === 'email' ? 'email' : 'text'}
                        value={newAccount.username}
                        onChange={e => setNewAccount({ ...newAccount, username: e.target.value })}
                        placeholder={newCatConfig.usernamePlaceholder}
                        dir="ltr"
                      />
                    </div>

                    {newCatConfig.needsPassword && (
                      <div className="form-group">
                        <label>رمز عبور (Password)</label>
                        <input
                          type="password"
                          value={newAccount.password}
                          onChange={e => setNewAccount({ ...newAccount, password: e.target.value })}
                          placeholder="••••••••"
                          dir="ltr"
                        />
                      </div>
                    )}
                  </div>

                  {activeNewCategory === 'psn' && (
                    <div className="psn-backup-box" style={{ marginTop: 0 }}>
                      <div className="psn-backup-head">
                        <img src="/ps.webp" alt="" />
                        <h4>کد بکاپ دو مرحله‌ای پلی‌استیشن (الزامی برای سفارش)</h4>
                      </div>
                      <p>{newCatConfig.backupCodeHelp}</p>
                      <div className="form-group">
                        <label>کد بکاپ PSN *</label>
                        <input
                          type="text"
                          value={newAccount.backupCode}
                          onChange={e => setNewAccount({ ...newAccount, backupCode: e.target.value })}
                          placeholder={newCatConfig.backupCodePlaceholder}
                          dir="ltr"
                        />
                      </div>
                    </div>
                  )}

                  {newCatConfig.requiresTwoFactorOff && (
                    <label className="chk-check-card">
                      <input
                        type="checkbox"
                        checked={newAccount.twoFactorDisabled}
                        onChange={e => setNewAccount({ ...newAccount, twoFactorDisabled: e.target.checked })}
                      />
                      <span className="chk-check-body">
                        <span>{newCatConfig.twoFactorCheckLabel}</span>
                        {newCatConfig.twoFactorGuideHref && (
                          <Link
                            href={newCatConfig.twoFactorGuideHref}
                            target="_blank"
                            onClick={e => e.stopPropagation()}
                            className="chk-guide-link"
                          >
                            مشاهده آموزش خاموش کردن 2FA
                          </Link>
                        )}
                      </span>
                    </label>
                  )}

                  {hasSupercellInCart && activeNewCategory !== 'supercell' && (
                    <div className="form-group">
                      <label>آی‌دی سوپرسل (برای محصول کلش آف کلنز موجود در سبد خرید)</label>
                      <input
                        type="text"
                        value={newAccount.supercellId}
                        onChange={e => setNewAccount({ ...newAccount, supercellId: e.target.value })}
                        placeholder="مثال: #2PP99 یا ایمیل Supercell ID"
                        dir="ltr"
                      />
                    </div>
                  )}

                  <div className="form-actions">
                    <button className="chk-btn primary" onClick={saveAccount}>
                      ذخیره و انتخاب اکانت
                    </button>
                    {matchingAccounts.length > 0 && (
                      <button className="chk-btn secondary" onClick={() => setIsAddingNew(false)}>
                        انصراف
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="chk-section reveal" style={{ '--d': 3 } as React.CSSProperties}>
            <div className="chk-sec-header">
              <div className="chk-sec-icon">
                <Icon name="card" />
              </div>
              <h2>روش پرداخت</h2>
            </div>

            <div className="payment-methods">
              <div
                className={`pay-method ${paymentMethod === 'gateway' ? 'selected' : ''}`}
                onClick={() => setPaymentMethod('gateway')}
              >
                <div className="acc-radio">
                  <div className="acc-radio-inner"></div>
                </div>
                <div className="pay-info">
                  <h4>درگاه پرداخت اینترنتی زرین‌پال</h4>
                  <span>پرداخت با تمامی کارت‌های عضو شتاب</span>
                </div>
                <div className="pay-logo">
                  <span>ZarrinPal</span>
                </div>
              </div>
              <div
                className={`pay-method ${paymentMethod === 'wallet' ? 'selected' : ''} ${walletCovers ? '' : 'disabled'}`}
                onClick={() => walletCovers && setPaymentMethod('wallet')}
              >
                <div className="acc-radio">
                  <div className="acc-radio-inner"></div>
                </div>
                <div className="pay-info">
                  <h4>پرداخت از کیف پول</h4>
                  <span>
                    {walletCovers ? 'موجودی' : 'موجودی ناکافی'} (موجودی: {toman(balance)})
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="checkout-sidebar reveal" style={{ '--d': 4 } as React.CSSProperties}>
          <div className="chk-summary">
            <h3>فاکتور نهایی</h3>

            <div className="chk-items">
              {cart.lines.map(line => (
                <div key={line.key} className="chk-item">
                  {line.image && <img src={line.image} alt={line.title} className="chk-item-img" />}
                  <div className="chk-item-details">
                    <span className="chk-item-title">
                      {line.title}
                      {line.variantLabel && ` — ${line.variantLabel}`}
                    </span>
                    <span className="chk-item-qty">{faNumber(line.quantity)}x</span>
                  </div>
                  <span className="chk-item-price">{faNumber(line.lineTotal)}</span>
                </div>
              ))}
            </div>

            <div className="summary-divider"></div>

            <div className="summary-row">
              <span>مبلغ کل کالاها:</span>
              <span>{toman(cart.subtotal)}</span>
            </div>
            {cart.discount > 0 && (
              <div className="summary-row">
                <span>تخفیف:</span>
                <span>{toman(cart.discount)}</span>
              </div>
            )}

            <div className="summary-row total">
              <span>قابل پرداخت:</span>
              <span className="total-val">
                {faNumber(cart.total)} <small>تومان</small>
              </span>
            </div>

            <button className="chk-btn submit-btn block" onClick={pay} disabled={submitting}>
              {submitting ? 'در حال پردازش...' : 'پرداخت و ثبت سفارش'}{' '}
              <Icon name="arrow" style={{ transform: 'rotate(180deg)' }} />
            </button>
            <p className="secure-text">
              <Icon name="lock" /> پرداخت امن و رمزنگاری شده
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <RequireAuth>
      <Checkout />
    </RequireAuth>
  );
}

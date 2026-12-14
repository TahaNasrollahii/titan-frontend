import type { CredentialType, GameAccount, GameAccountCategory } from '@/lib/api/types';

export interface AccountCategoryConfig {
  key: GameAccountCategory;
  label: string;
  shortLabel: string;
  gameTag: string;
  icon: string;
  accent: string;
  defaultTitle: string;
  defaultGame: string | null;
  credentialType: CredentialType;
  usernameLabel: string;
  usernamePlaceholder: string;
  inputMode: 'email' | 'text';
  needsPassword: boolean;
  requiresTwoFactorOff: boolean;
  twoFactorCheckLabel?: string;
  twoFactorGuideHref?: string;
  twoFactorGuideLabel?: string;
  supportsBackupCode: boolean;
  backupCodeLabel?: string;
  backupCodePlaceholder?: string;
  backupCodeHelp?: string;
  hint: string;
}

export const ACCOUNT_CATEGORIES: AccountCategoryConfig[] = [
  {
    key: 'epic_games',
    label: 'اپیک گیمز (Epic Games)',
    shortLabel: 'Epic Games',
    gameTag: 'فورتنایت و اپیک',
    icon: '/images/categories/fortnite.webp',
    accent: '#00d4ff',
    defaultTitle: 'اکانت اپیک گیمز',
    defaultGame: 'fortnite',
    credentialType: 'email_password',
    usernameLabel: 'ایمیل اکانت اپیک گیمز',
    usernamePlaceholder: 'name@example.com',
    inputMode: 'email',
    needsPassword: true,
    requiresTwoFactorOff: true,
    twoFactorCheckLabel: 'مطمئن هستم تایید دومرحله‌ای (2FA) اکانت اپیک گیمز خاموش است',
    twoFactorGuideHref: '/guides/epic-games-2fa',
    twoFactorGuideLabel: 'آموزش خاموش کردن 2FA اپیک گیمز',
    supportsBackupCode: false,
    hint: 'برای شارژ سریع وی‌باکس، کروپک و باندل‌های فورتنایت بدون معطلی کد امنیتی، تایید دومرحله‌ای (2FA) اکانت اپیک باید موقتاً خاموش باشد.',
  },
  {
    key: 'psn',
    label: 'پلی‌استیشن (PlayStation / PSN)',
    shortLabel: 'PlayStation (PSN)',
    gameTag: 'کنسول PS4 / PS5',
    icon: '/ps.webp',
    accent: '#3b82f6',
    defaultTitle: 'اکانت پلی‌استیشن (PSN)',
    defaultGame: null,
    credentialType: 'email_password',
    usernameLabel: 'ایمیل اکانت پلی‌استیشن (Sign-In ID)',
    usernamePlaceholder: 'psn-email@example.com',
    inputMode: 'email',
    needsPassword: true,
    requiresTwoFactorOff: false,
    supportsBackupCode: true,
    backupCodeLabel: 'کد بکاپ دو مرحله‌ای پلی‌استیشن (Backup Code)',
    backupCodePlaceholder: 'مثال: 4K9P2M',
    backupCodeHelp:
      'کد بکاپ از بخش Security > 2-Step Verification > Backup Codes در اکانت سونی قابل دریافت است. در پروفایل اختیاری است اما هنگام ثبت سفارش PSN الزامی است.',
    hint: 'برای ورود به اکانت پلی‌استیشن بدون نیاز به حضور لحظه‌ای شما، ثبت حداقل یک کد بکاپ معتبر هنگام ثبت سفارش الزامی است.',
  },
  {
    key: 'xbox',
    label: 'ایکس‌باکس (Xbox / Microsoft)',
    shortLabel: 'Xbox',
    gameTag: 'اکانت مایکروسافت',
    icon: '/xbox.webp',
    accent: '#22c55e',
    defaultTitle: 'اکانت ایکس‌باکس',
    defaultGame: null,
    credentialType: 'email_password',
    usernameLabel: 'ایمیل اکانت مایکروسافت (Xbox)',
    usernamePlaceholder: 'xbox@outlook.com',
    inputMode: 'email',
    needsPassword: true,
    requiresTwoFactorOff: true,
    twoFactorCheckLabel: 'مطمئن هستم تایید دومرحله‌ای (2FA) اکانت مایکروسافت / ایکس‌باکس خاموش است',
    supportsBackupCode: false,
    hint: 'ایمیل و رمز عبور اکانت مایکروسافت متصل به پروفایل Xbox خود را وارد کنید و از خاموش بودن تایید دومرحله‌ای مطمئن شوید.',
  },
  {
    key: 'activision',
    label: 'اکتیویژن (Activision)',
    shortLabel: 'Activision',
    gameTag: 'کالاف دیوتی موبایل',
    icon: '/images/categories/callof.webp',
    accent: '#ef4444',
    defaultTitle: 'اکانت اکتیویژن (CODM)',
    defaultGame: 'call-of-duty',
    credentialType: 'email_password',
    usernameLabel: 'ایمیل اکانت اکتیویژن (Activision)',
    usernamePlaceholder: 'codm@example.com',
    inputMode: 'email',
    needsPassword: true,
    requiresTwoFactorOff: false,
    supportsBackupCode: false,
    hint: 'ایمیل و رمز عبور اکانت Activision متصل به بازی Call of Duty: Mobile را وارد کنید.',
  },
  {
    key: 'riot_games',
    label: 'رایوت گیمز (Riot Games)',
    shortLabel: 'Riot Games',
    gameTag: 'ولورنت (Valorant)',
    icon: '/images/categories/valorant.webp',
    accent: '#ff4655',
    defaultTitle: 'اکانت رایوت گیمز',
    defaultGame: 'valorant',
    credentialType: 'email_password',
    usernameLabel: 'نام کاربری ورود به Riot (یا ایمیل)',
    usernamePlaceholder: 'riot_username',
    inputMode: 'text',
    needsPassword: true,
    requiresTwoFactorOff: false,
    supportsBackupCode: false,
    hint: 'نام کاربری ورود به کلاینت Riot Games (نه صرفاً Riot ID داخل بازی) به همراه رمز عبور را وارد کنید.',
  },
  {
    key: 'supercell',
    label: 'سوپرسل آیدی (Supercell ID)',
    shortLabel: 'Supercell ID',
    gameTag: 'کلش آف کلنز (بدون رمز)',
    icon: '/images/categories/clash.webp',
    accent: '#f59e0b',
    defaultTitle: 'آی‌دی سوپرسل',
    defaultGame: 'clash-of-clans',
    credentialType: 'supercell_id',
    usernameLabel: 'تگ بازیکن یا ایمیل Supercell ID',
    usernamePlaceholder: 'مثال: #2PP99 یا ایمیل سوپرسل',
    inputMode: 'text',
    needsPassword: false,
    requiresTwoFactorOff: false,
    supportsBackupCode: false,
    hint: 'برای فعال‌سازی جم و گلد پس کلش آف کلنز نیازی به رمز عبور جیمیل نیست؛ وارد کردن تگ بازیکن یا Supercell ID کافی است.',
  },
  {
    key: 'player_id',
    label: 'آیدی بازیکن (Player ID / UID)',
    shortLabel: 'Player ID',
    gameTag: 'پابجی و بازی‌های UID (بدون رمز)',
    icon: '/clay/joystick.webp',
    accent: '#a78bfa',
    defaultTitle: 'آیدی بازیکن (UID)',
    defaultGame: 'pubg',
    credentialType: 'player_id',
    usernameLabel: 'آیدی عددی بازیکن (Player ID / UID)',
    usernamePlaceholder: 'مثال: 5123456789',
    inputMode: 'text',
    needsPassword: false,
    requiresTwoFactorOff: false,
    supportsBackupCode: false,
    hint: 'شارژ مستقیم و آنی از طریق شناسه بازیکن (UID) بدون نیاز به ایمیل و رمز عبور.',
  },
  {
    key: 'other',
    label: 'سایر اکانت‌ها (EA، Steam و...)',
    shortLabel: 'سایر اکانت‌ها',
    gameTag: 'EA FC، استیم و سرویس‌ها',
    icon: '/clay/video-game.webp',
    accent: '#94a3b8',
    defaultTitle: 'اکانت بازی',
    defaultGame: null,
    credentialType: 'email_password',
    usernameLabel: 'ایمیل یا نام کاربری اکانت',
    usernamePlaceholder: 'username@example.com',
    inputMode: 'email',
    needsPassword: true,
    requiresTwoFactorOff: false,
    supportsBackupCode: false,
    hint: 'رمز عبور به‌صورت کاملاً رمزنگاری‌شده نگهداری می‌شود و فقط برای تحویل سفارش شما استفاده خواهد شد.',
  },
];

export const ACCOUNT_CATEGORY_MAP: Record<GameAccountCategory, AccountCategoryConfig> = Object.fromEntries(
  ACCOUNT_CATEGORIES.map(c => [c.key, c]),
) as Record<GameAccountCategory, AccountCategoryConfig>;

/** Resolve a saved account's effective category, including legacy rows created before categories existed. */
export function resolveAccountCategory(
  account?: Pick<GameAccount, 'category' | 'title' | 'hasPassword' | 'game'> | null,
): GameAccountCategory {
  if (!account) return 'other';
  if (account.category && ACCOUNT_CATEGORY_MAP[account.category]) {
    return account.category;
  }
  const title = account.title || '';
  const lower = title.toLowerCase();
  if (account.game === 'clash-of-clans' || title.includes('سوپرسل') || lower.includes('supercell')) {
    return 'supercell';
  }
  if (account.game === 'pubg' || !account.hasPassword) {
    return 'player_id';
  }
  if (lower.includes('psn') || lower.includes('playstation') || title.includes('پلی‌استیشن') || title.includes('پلی استیشن')) {
    return 'psn';
  }
  if (lower.includes('xbox') || title.includes('ایکس‌باکس') || title.includes('ایکس باکس')) {
    return 'xbox';
  }
  if (account.game === 'fortnite' || lower.includes('epic') || title.includes('اپیک')) {
    return 'epic_games';
  }
  if (account.game === 'call-of-duty' || lower.includes('activision') || title.includes('اکتیویژن') || title.includes('کالاف')) {
    return 'activision';
  }
  if (account.game === 'valorant' || lower.includes('riot') || title.includes('رایوت') || title.includes('ولورنت')) {
    return 'riot_games';
  }
  return 'other';
}

export function getCategoryConfig(category?: GameAccountCategory | string | null): AccountCategoryConfig {
  if (category && category in ACCOUNT_CATEGORY_MAP) {
    return ACCOUNT_CATEGORY_MAP[category as GameAccountCategory];
  }
  return ACCOUNT_CATEGORY_MAP.other;
}

export interface CartAccountItemHint {
  productSlug: string;
  requiresGameAccount: boolean;
  credentialType?: CredentialType;
  game?: string | null;
  platforms?: string[];
}

function categoriesForProduct(item: CartAccountItemHint): GameAccountCategory[] {
  const slug = item.productSlug.toLowerCase();
  const game = (item.game || '').toLowerCase();

  if (item.credentialType === 'supercell_id' || game === 'clash-of-clans' || slug.startsWith('clash-of-clans')) {
    return ['supercell'];
  }
  if (item.credentialType === 'player_id' || game === 'pubg' || slug.startsWith('pubg')) {
    return ['player_id'];
  }
  if (game === 'fortnite' || slug.startsWith('fortnite')) {
    return ['epic_games', 'psn', 'xbox'];
  }
  if (game === 'call-of-duty' || slug.startsWith('cod')) {
    return ['activision'];
  }
  if (game === 'valorant' || slug.startsWith('valorant')) {
    return ['riot_games', 'psn', 'xbox'];
  }
  if (game === 'ea-fc' || slug.startsWith('ea-fc')) {
    return ['psn', 'xbox', 'other'];
  }
  return ['epic_games', 'psn', 'xbox', 'activision', 'riot_games', 'other'];
}

/**
 * Determine which account categories fit the items currently in the cart:
 * - ``recommended``: categories directly matching the cart's game(s)
 * - ``defaultCategory``: best initial selection when adding a new account
 * - ``isIdOnly``: true when the cart only contains ID-based items (Supercell / Player ID)
 */
export function resolveCheckoutAccountContext(items: CartAccountItemHint[]) {
  const active = items.filter(i => i.requiresGameAccount);
  if (active.length === 0) {
    return {
      recommended: ACCOUNT_CATEGORIES.map(c => c.key),
      defaultCategory: 'epic_games' as GameAccountCategory,
      isIdOnly: false,
    };
  }

  const union: GameAccountCategory[] = [];
  for (const item of active) {
    for (const cat of categoriesForProduct(item)) {
      if (!union.includes(cat)) union.push(cat);
    }
  }

  const defaultCategory = union[0] ?? 'other';
  const isIdOnly = union.length > 0 && union.every(c => c === 'supercell' || c === 'player_id');
  return {
    recommended: union,
    defaultCategory,
    isIdOnly,
  };
}

export function isAccountCompatibleWithCheckout(
  account: GameAccount,
  recommended: GameAccountCategory[],
  isIdOnly: boolean,
): boolean {
  const cat = resolveAccountCategory(account);
  if (recommended.includes(cat)) return true;
  // Legacy generic email+password accounts remain selectable for non-ID-only orders
  if (!isIdOnly && cat === 'other' && account.hasPassword) return true;
  return false;
}

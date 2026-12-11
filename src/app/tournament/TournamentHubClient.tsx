'use client';

import Image from 'next/image';
import Link from 'next/link';
import React, { useEffect, useRef, useState } from 'react';

import { Icon } from '@/components/Icons';
import { gameIconSrc, isLocalAsset } from '@/lib/gameIcons';
import { RankAvatar } from '@/components/RankAvatar';
import { ScoreWidget } from '@/components/ScoreWidget';
import { TournamentCard } from '@/components/TournamentCard';
import { Empty, Loading } from '@/components/ui/State';
import { useAuth } from '@/context/AuthContext';
import { catalogApi, contentApi, meApi, tournamentsApi } from '@/lib/api/endpoints';
import type { Game, Paginated, Promo, RankTier, TournamentSummary } from '@/lib/api/types';
import { faNumber, initials, toman } from '@/lib/format';
import { useApi } from '@/lib/hooks/useApi';
import { useSpotlight } from '@/lib/hooks/useSpotlight';
import { CREST_PALETTES, RANKS, getOrnamentSVGWrapper, getRingSVG, rankFromApi } from '@/utils/ranks';

import './tournament.css';

// Built-in showcase dates hang off the start of the (UTC) day, not Date.now(): the server
// and the browser evaluate this module at different moments, and differing times broke hydration.
const DAY_MS = 86_400_000;
const MOCK_ANCHOR = Math.floor(Date.now() / DAY_MS) * DAY_MS;

export const FIFA_SUMMARY_MOCK: TournamentSummary = {
  id: 9999,
  slug: 'fifa',
  title: 'مسابقات فیفا',
  game: { slug: 'fifa', title: 'فیفا ۲۴', titleEn: 'FIFA 24', iconImage: null, accentColor: '#10b981' },
  coverImage: null,
  status: 'live',
  participantType: 'team',
  teamSize: 1,
  formatLabel: 'تیمی حذفی — ۱۶ تیم',
  region: 'me',
  maxParticipants: 16,
  participantsCount: 16,
  entryFee: 0,
  entryFeeOriginal: null,
  entryDiscountPercent: 0,
  isFree: true,
  isFull: true,
  prizePool: 150000000,
  prizeCurrency: 'IRT',
  registrationClosesAt: new Date(MOCK_ANCHOR - 86400000).toISOString(),
  startsAt: new Date(MOCK_ANCHOR - 12 * 3600000).toISOString(),
  endsAt: new Date(MOCK_ANCHOR + 3 * 86400000).toISOString(),
  isFeatured: true,
  viewerCount: 12408,
  isRegistered: false,
  featuredMatch: {
    id: 1,
    round: 3,
    position: 0,
    status: 'scheduled',
    scheduledAt: new Date(MOCK_ANCHOR + 86400000).toISOString(),
    bestOf: 1,
    scoreA: null,
    scoreB: null,
    winnerId: null,
    isMine: false,
    lobbyCode: null,
    participantA: {
      id: 1,
      kind: 'team',
      name: 'Shadow Wolves',
      logo: null,
      avatarSeed: 1,
      teamId: null,
      username: null,
      points: 9240,
      rank: 'قهرمان',
      seed: 1,
      finalPlacement: 1,
    },
    participantB: {
      id: 2,
      kind: 'team',
      name: 'Red Titans',
      logo: null,
      avatarSeed: 2,
      teamId: null,
      username: null,
      points: 8980,
      rank: 'نایب‌قهرمان',
      seed: 2,
      finalPlacement: 2,
    },
  },
};

function Leaderboards({ initialGames }: { initialGames?: Game[] | null }) {
  const games = useApi(() => catalogApi.games({ is_featured: true }), [], initialGames ?? undefined);
  const playable = (games.data ?? []).filter(game => game.kind === 'game');
  const [activeGame, setActiveGame] = useState<string | null>(null);
  const [mode, setMode] = useState<'teams' | 'players'>('teams');
  const game = activeGame ?? playable[0]?.slug ?? null;

  const teams = useApi(game && mode === 'teams' ? () => tournamentsApi.teamLeaderboard(game) : null, [game, mode]);
  const players = useApi(game && mode === 'players' ? () => tournamentsApi.playerLeaderboard(game) : null, [
    game,
    mode,
  ]);

  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const modePillRef = useRef<HTMLSpanElement>(null);
  const teamsBtnRef = useRef<HTMLButtonElement>(null);
  const playersBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const updatePills = () => {
      const el = game ? tabRefs.current[game] : null;
      const indicator = indicatorRef.current;
      if (el && indicator) {
        indicator.style.left = `${el.offsetLeft}px`;
        indicator.style.width = `${el.offsetWidth}px`;
      }
      const activeBtn = mode === 'teams' ? teamsBtnRef.current : playersBtnRef.current;
      const pill = modePillRef.current;
      if (activeBtn && pill) {
        pill.style.left = `${activeBtn.offsetLeft}px`;
        pill.style.width = `${activeBtn.offsetWidth}px`;
      }
    };
    updatePills();
    window.addEventListener('resize', updatePills);
    return () => {
      window.removeEventListener('resize', updatePills);
    };
  }, [game, mode, games.data]);

  const loading = mode === 'teams' ? teams.loading : players.loading;
  const rows =
    mode === 'teams'
      ? (teams.data?.results ?? []).map((row, idx) => {
          const pal = CREST_PALETTES[idx % CREST_PALETTES.length];
          return {
            key: `t${row.team.id}`,
            rank: row.rank,
            name: row.team.name,
            badge: (
              <RankAvatar
                score={row.points}
                size={42}
                uid={`th-t-${row.team.id}-${row.rank}`}
                crestText={initials(row.team.name)}
                crestBackground={`linear-gradient(140deg, ${pal[0]}, ${pal[1]})`}
              />
            ),
            wins: row.wins,
            losses: row.losses,
            points: row.points,
          };
        })
      : (players.data?.results ?? []).map((row, idx) => ({
          key: `p${row.player.id}`,
          rank: row.rank,
          name: row.player.displayName,
          badge: (
            <RankAvatar
              score={row.points || row.player.points}
              size={42}
              uid={`th-p-${row.player.id}-${idx}`}
              avatar={row.player.avatar}
              avatarSeed={row.player.avatarSeed}
            />
          ),
          wins: row.wins,
          losses: row.losses,
          points: row.points,
        }));

  return (
    <>
      <div id="leaderboard" className="lb-header reveal" style={{ '--d': 9 } as React.CSSProperties}>
        <div className="lb-head-left">
          <div className="lb-accent-bar" />
          <div>
            <div className="lb-title-wrap">
              <h2>جدول رتبه‌بندی فصل</h2>
              <span className="lb-badge-season">★ فصل اول</span>
            </div>
            <p className="lb-head-sub">برترین تیم‌ها و بازیکنان لیگ تایتان · ثبت زنده امتیازات و جدول مسابقات</p>
          </div>
        </div>
        <div className="lb-head-right">
          <div className="lb-games-tabs">
            <span className="lb-game-tab-ind" ref={indicatorRef}></span>
            {playable.map(item => {
              const icon = gameIconSrc(item.slug, item.iconImage);
              return (
              <button
                key={item.slug}
                ref={el => {
                  tabRefs.current[item.slug] = el;
                }}
                className={`lb-game-tab ${game === item.slug ? 'active' : ''}`}
                onClick={() => setActiveGame(item.slug)}
              >
                {icon && (
                  <Image src={icon} alt="" aria-hidden="true" width={22} height={22} sizes="22px" unoptimized={isLocalAsset(icon)} />
                )}
                <span>{item.title}</span>
              </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="tour-table-controls reveal" style={{ '--d': 10 } as React.CSSProperties}>
        <div className="lb-tabs-new">
          <span className="lb-mode-pill" ref={modePillRef}></span>
          <button
            ref={teamsBtnRef}
            className={`lb-tab-btn ${mode === 'teams' ? 'active' : ''}`}
            onClick={() => setMode('teams')}
          >
            <Icon name="users" /> برترین تیم‌ها
          </button>
          <button
            ref={playersBtnRef}
            className={`lb-tab-btn ${mode === 'players' ? 'active' : ''}`}
            onClick={() => setMode('players')}
          >
            <Icon name="user" /> برترین بازیکنان
          </button>
        </div>
        <div className="lb-meta-badge">
          <span className="lb-dot-live"></span>
          <span>لیگ رسمی تایتان</span>
        </div>
      </div>

      <div className="tour-table-wrapper spot spot-track reveal" style={{ '--d': 11 } as React.CSSProperties}>
        {loading ? (
          <Loading compact />
        ) : rows.length === 0 ? (
          <Empty icon="trophy">هنوز رکوردی برای این بازی ثبت نشده است.</Empty>
        ) : (
          <table className={`tour-table ${mode === 'players' ? 'table-players' : ''}`}>
            <thead>
              <tr>
                <th className="lb-col-rank">رتبه</th>
                <th className="lb-col-name">{mode === 'teams' ? 'تیم' : 'بازیکن'}</th>
                <th className="lb-col-wins">تعداد برد</th>
                <th className="lb-col-losses">تعداد باخت</th>
                <th className="lb-col-pts">امتیاز کلی</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.key} className={row.rank <= 3 ? `top-rank-${row.rank}` : ''}>
                  <td className="lb-col-rank">
                    <div className="lb-rank-badge">
                      {row.rank <= 3 ? <Icon name="trophy" /> : <span>{faNumber(row.rank)}</span>}
                    </div>
                  </td>
                  <td className="lb-col-name">
                    <div className={mode === 'teams' ? 'lb-team-cell' : 'lb-player-cell'}>
                      {row.badge}
                      <div className="lb-name-meta">
                        <strong className="lb-name-txt" title={row.name}>
                          {row.name}
                        </strong>
                        <div className="lb-mobile-stats">
                          <span className="lb-stat stat-wins">برد: {faNumber(row.wins)}</span>
                          <span className="lb-stat-sep">·</span>
                          <span className="lb-stat stat-losses">باخت: {faNumber(row.losses)}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="lb-col-wins">
                    <span className="lb-stat stat-wins">{faNumber(row.wins)}</span>
                  </td>
                  <td className="lb-col-losses">
                    <span className="lb-stat stat-losses">{faNumber(row.losses)}</span>
                  </td>
                  <td className="lb-col-pts">
                    <div className="lb-pts-box">
                      <strong className="lb-pts-stat">{faNumber(row.points)}</strong>
                      <span className="lb-pts-label">امتیاز</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

export interface TournamentHubInitialData {
  promos?: Promo[] | null;
  ranks?: RankTier[] | null;
  upcoming?: Paginated<TournamentSummary> | null;
  games?: Game[] | null;
}

export default function TournamentPage({ initialData }: { initialData?: TournamentHubInitialData }) {
  const { isAuthenticated } = useAuth();
  const hero = useApi(() => contentApi.promos('tournament_hero'), [], initialData?.promos ?? undefined);
  const ranks = useApi(tournamentsApi.ranks, [], initialData?.ranks ?? undefined);
  const upcoming = useApi(
    () => tournamentsApi.list({ status: ['registration_open', 'upcoming', 'live'], ordering: 'starts_at', page_size: 3 }),
    [],
    initialData?.upcoming ?? undefined,
  );
  const stats = useApi(isAuthenticated ? meApi.stats : null, [isAuthenticated]);

  useSpotlight('.spot-track', [upcoming.data, ranks.data, hero.data]);

  const promo = hero.data?.[0];
  const promoHref = promo?.tournament ? `/tournaments/${promo.tournament}` : promo?.link || '/tournaments';

  return (
    <div className="tour-wrapper liquid-theme">
      <div className="liquid-bg" aria-hidden="true">
        <div className="l-blob blob-1"></div>
        <div className="l-blob blob-2"></div>
        <div className="l-blob blob-3"></div>
      </div>

      <div className="tour-top">
        <section className="tour-top-main">
          <article className="tour-hero spot spot-track reveal" style={{ '--d': 2 } as React.CSSProperties}>
            <div className="th-bg"></div>
            <div className="th-content">
              {promo?.badge && (
                <div className="th-badges">
                  <span className="th-badge red">
                    <Icon name="flame" /> <span className="pulse-text">{promo.badge}</span>
                  </span>
                </div>
              )}
              <h1>تورنومنت‌ها و جدول رتبه‌بندی مسابقات تایتان</h1>
              <p>در تورنومنت‌های هفتگی بازی‌ها رقابت کنید، امتیاز لیدربرد بگیرید و برنده جوایز نقدی شوید.</p>
              <div className="th-foot">
                <Link href={promoHref} className="th-btn-primary" style={{ textDecoration: 'none' }}>
                  <Icon name="game" />
                  {promo?.price ? `ثبت‌نام - ${toman(promo.price)}` : 'مشاهده مسابقات'}
                </Link>
                {promo?.originalPrice && (
                  <span
                    className="th-strike"
                    style={{
                      textDecoration: 'line-through',
                      color: 'rgba(255, 255, 255, 0.5)',
                      fontSize: '13px',
                      fontWeight: 600,
                    }}
                  >
                    {toman(promo.originalPrice)}
                  </span>
                )}
              </div>
            </div>
            <div className="th-art-wrap">
              <Image
                src={promo?.image ?? '/images/banner-hero.webp'}
                alt={promo?.title ?? 'بنر تورنومنت تایتان'}
                className="th-art"
                width={500}
                height={500}
                priority
                sizes="(max-width: 768px) 100vw, 500px"
              />
            </div>
          </article>
        </section>

        <section className="tour-top-side">
          <ScoreWidget stats={stats.data ?? null} />
        </section>
      </div>

      <style>{`
        @media (min-width: 901px) {
          .score-widget-article {
            padding: 12px 16px !important;
            gap: 8px !important;
            justify-content: center !important;
          }
          .score-widget-blob {
            width: min(195px, 80%) !important;
            margin: 0 auto !important;
          }
          .score-widget-core {
            transform: scale(1) !important;
          }
          .score-widget-gh-row {
            transform: scale(0.78) !important;
            transform-origin: top center !important;
            margin-top: 2px !important;
            margin-bottom: -18px !important;
          }
        }
      `}</style>

      <div className="tour-sec-h reveal" style={{ '--d': 3 } as React.CSSProperties}>
        <h2>مسیر پیشرفت و رنک‌ها</h2>
        <Link href="/guides/ranks" className="tour-sec-guide-link" aria-label="آموزش کامل سیستم رنک‌بندی و امتیازات">
          <span>راهنمای کامل رنک‌ها</span>
          <Icon name="arrow" />
        </Link>
      </div>
      <div className="tour-timeline-wrap reveal" style={{ '--d': 4 } as React.CSSProperties}>
        <div className="tour-ranks-track" aria-hidden="true" />
        <div className="tour-ranks-row">
          {(ranks.data && ranks.data.length > 0 ? ranks.data.map(rankFromApi) : RANKS).map((rank, i) => {
            const uid = `-tour-card-${rank.id}`;
            return (
              <Link
                key={rank.id}
                href="/guides/ranks"
                className="tour-rank-card spot spot-track"
                data-tier={rank.id}
                style={
                  {
                    '--d': 4 + i,
                    '--rank-from': rank.from,
                    '--rank-to': rank.to,
                    '--rank-glow': rank.glow,
                  } as React.CSSProperties
                }
              >
                <span className="tour-rank-tier-tag">سطح {faNumber(i + 1)}</span>
                <div className="tour-rank-stage">
                  <span className="tour-rank-pedestal" aria-hidden="true" />
                  <div
                    className="rank-frame-wrap tour-rank-frame"
                    data-tier={rank.id}
                    style={{ '--tier-glow': rank.glow, '--rank-from': rank.from } as React.CSSProperties}
                  >
                    <span className="rank-frame-glow" aria-hidden="true" />
                    <span className="rank-frame-ring">{getRingSVG(rank, uid)}</span>
                    <span className="rank-frame-ornament">{getOrnamentSVGWrapper(rank, uid)}</span>
                    <div className="rank-inner-circle">{faNumber(i + 1)}</div>
                  </div>
                </div>
                <div className="rank-name-wrap">
                  <div className="tour-rank-titles">
                    <strong className="tour-rank-fa" style={{ color: rank.from }}>
                      {rank.faName}
                    </strong>
                    <span className="rank-name">{rank.name}</span>
                  </div>
                  <div className="rank-points">{rank.pts}</div>
                  <p className="rank-desc">{rank.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="tour-sec-h reveal" style={{ '--d': 4 } as React.CSSProperties}>
        <h2>مسابقات پیش‌رو</h2>
        <Link href="#all-tournaments" className="arrow" aria-label="مشاهده تمام تورنومنت‌ها">
          <Icon name="arrow" />
        </Link>
      </div>
      {upcoming.loading ? (
        <Loading compact />
      ) : (
        <div className="tour-matches">
          {(() => {
            const list = [...(upcoming.data?.results ?? [])];
            if (!list.some(t => t.slug === 'fifa')) {
              list.unshift(FIFA_SUMMARY_MOCK);
            }
            return list.map((tournament, i) => (
              <TournamentCard key={tournament.id} tournament={tournament} index={i} />
            ));
          })()}
        </div>
      )}

      <div className="tour-guide-cta reveal spot spot-track" style={{ '--d': 7 } as React.CSSProperties}>
        <div className="tour-guide-cta-glow" aria-hidden="true" />
        <div className="tour-guide-cta-main">
          <div className="tour-guide-cta-icon" aria-hidden="true">
            <Icon name="trophy" />
          </div>
          <div className="tour-guide-cta-copy">
            <span className="tour-guide-cta-badge">راهنمای گام‌به‌گام تورنومنت</span>
            <h2>چطور در مسابقات شرکت کنم؟</h2>
            <p>
              صفر تا صد ثبت‌نام انفرادی و تیمی، ساخت تیم و انتخاب ترکیب (Roster)، قوانین حضور در براکت و دریافت جوایز را در آموزش جامع شرکت در مسابقات بخوانید.
            </p>
          </div>
        </div>
        <div className="tour-guide-cta-actions">
          <Link href="/guides/tournament-registration" className="tour-guide-btn-primary">
            <span>آموزش شرکت در مسابقات</span>
            <Icon name="arrow" />
          </Link>
          <Link href="/guides#tournament" className="tour-guide-btn-secondary">
            <span>همه آموزش‌های تورنومنت</span>
          </Link>
        </div>
      </div>

      <Leaderboards initialGames={initialData?.games} />
    </div>
  );
}

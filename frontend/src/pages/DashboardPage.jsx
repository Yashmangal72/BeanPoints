import { useEffect, useState } from 'react';

import { fetchDashboard, fetchDashboardInsights, fetchPointsActivity } from '../api/dashboardApi.js';
import ExpiringSoon from '../components/dashboard/ExpiringSoon.jsx';
import PointsChart from '../components/dashboard/PointsChart.jsx';
import RangeSelect from '../components/dashboard/RangeSelect.jsx';
import RecentActivity from '../components/dashboard/RecentActivity.jsx';
import StatCard from '../components/dashboard/StatCard.jsx';
import TierDonut from '../components/dashboard/TierDonut.jsx';
import TopMembers from '../components/dashboard/TopMembers.jsx';
import TopRewards from '../components/dashboard/TopRewards.jsx';
import { CashIcon, GiftIcon, PeopleIcon, StarIcon } from '../components/StatIcons.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../utils/errors.js';
import { formatCurrency, formatNumber } from '../utils/format.js';
import '../styles/dashboard.css';
import '../styles/insights.css';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function ErrorBox({ message, onRetry }) {
  return (
    <div className="error-box" role="alert">
      <span>{message}</span>
      <button type="button" className="btn btn-primary btn-sm" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <>
      <div className="stat-grid">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="skeleton skeleton-stat" />
        ))}
      </div>
      <div className="dash-row">
        <div className="skeleton skeleton-panel" />
        <div className="skeleton skeleton-panel" />
      </div>
    </>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const firstName = user.fullName.split(' ')[0];

  const [days, setDays] = useState(30); // top filter: cards, top rewards
  const [chartDays, setChartDays] = useState(7); // chart has its own filter
  const [reloadKey, setReloadKey] = useState(0); // bump to re-fetch everything

  const [dashboard, setDashboard] = useState(null);
  const [dashboardError, setDashboardError] = useState('');
  const [activity, setActivity] = useState(null); // { days, rows }
  const [activityError, setActivityError] = useState('');
  const [insights, setInsights] = useState(null); // expiring points + top members
  const [insightsError, setInsightsError] = useState('');

  // Cards, tiers, recent activity, top rewards
  useEffect(() => {
    let cancelled = false;
    setDashboardError('');

    fetchDashboard(days)
      .then((data) => {
        if (!cancelled) setDashboard(data);
      })
      .catch((error) => {
        if (!cancelled) setDashboardError(getErrorMessage(error, 'Could not load the dashboard.'));
      });

    // If the user changes the filter again quickly, ignore the older answer
    return () => {
      cancelled = true;
    };
  }, [days, reloadKey]);

  // Points chart
  useEffect(() => {
    let cancelled = false;
    setActivityError('');

    fetchPointsActivity(chartDays)
      .then((rows) => {
        if (!cancelled) setActivity({ days: chartDays, rows });
      })
      .catch((error) => {
        if (!cancelled) setActivityError(getErrorMessage(error, 'Could not load the chart.'));
      });

    return () => {
      cancelled = true;
    };
  }, [chartDays, reloadKey]);

  // Expiring points + top members. Kept separate so a problem here never hides the rest.
  useEffect(() => {
    let cancelled = false;
    setInsightsError('');

    fetchDashboardInsights(days)
      .then((data) => {
        if (!cancelled) setInsights(data);
      })
      .catch((error) => {
        if (!cancelled) setInsightsError(getErrorMessage(error, 'Could not load these panels.'));
      });

    return () => {
      cancelled = true;
    };
  }, [days, reloadKey]);

  const retry = () => setReloadKey((key) => key + 1);
  const dashboardStale = dashboard !== null && dashboard.periodDays !== days;
  const insightsStale = insights !== null && insights.periodDays !== days;
  const chartStale = activity !== null && activity.days !== chartDays;

  const period = dashboard?.period;
  const periodLabel = `in last ${days} days`;

  return (
    <>
      <div className="page-head page-head-row">
        <div>
          <h1>
            {greeting()}, {firstName}!
          </h1>
          <p>Here&apos;s what&apos;s happening at your café today.</p>
        </div>
        <RangeSelect value={days} onChange={setDays} label="Dashboard time range" />
      </div>

      {dashboardError && <ErrorBox message={dashboardError} onRetry={retry} />}
      {!dashboard && !dashboardError && <DashboardSkeleton />}

      {dashboard && (
        <div className={dashboardStale ? 'is-refreshing' : undefined}>
          <div className="stat-grid">
            <StatCard
              icon={<PeopleIcon />}
              tone="amber"
              value={formatNumber(dashboard.totals.members)}
              label="Total Members"
              sub={`+${formatNumber(period.newMembers)} ${periodLabel}`}
            />
            <StatCard
              icon={<StarIcon />}
              tone="gold"
              value={formatNumber(period.pointsIssued)}
              label="Points Issued"
              sub={periodLabel}
            />
            {/* STAFF accounts get no revenue from the server, so no card */}
            {period.revenue !== null && (
              <StatCard
                icon={<CashIcon />}
                tone="green"
                value={formatCurrency(period.revenue)}
                label="Revenue"
                sub={periodLabel}
              />
            )}
            <StatCard
              icon={<GiftIcon />}
              tone="red"
              value={formatNumber(period.redemptions)}
              label="Redemptions"
              sub={periodLabel}
            />
          </div>
        </div>
      )}

      <div className="dash-row">
        <section className="card panel">
          <div className="panel-head">
            <h3>Points Activity</h3>
            <RangeSelect value={chartDays} onChange={setChartDays} label="Chart time range" />
          </div>

          {activityError ? (
            <ErrorBox message={activityError} onRetry={retry} />
          ) : !activity ? (
            <div className="skeleton skeleton-chart" />
          ) : (
            <div className={chartStale ? 'is-refreshing' : undefined}>
              <PointsChart data={activity.rows} />
            </div>
          )}
        </section>

        <section className="card panel">
          <div className="panel-head">
            <h3>Member Tier Distribution</h3>
          </div>
          {dashboard ? (
            <TierDonut distribution={dashboard.tierDistribution} />
          ) : (
            <div className="skeleton skeleton-chart" />
          )}
        </section>
      </div>

      {dashboard && (
        <div className="dash-row dash-row-bottom">
          <RecentActivity items={dashboard.recentActivity} />
          <TopRewards items={dashboard.topRewards} days={dashboard.periodDays} />
        </div>
      )}

      {insightsError && <ErrorBox message={insightsError} onRetry={retry} />}
      {!insights && !insightsError && (
        <div className="insights-row">
          <div className="skeleton skeleton-panel" />
          <div className="skeleton skeleton-panel" />
        </div>
      )}
      {insights && (
        <div className={insightsStale ? 'insights-row is-refreshing' : 'insights-row'}>
          <ExpiringSoon data={insights.expiringSoon} />
          <TopMembers items={insights.topMembers} days={insights.periodDays} />
        </div>
      )}
    </>
  );
}
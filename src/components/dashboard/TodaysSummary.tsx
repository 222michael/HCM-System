import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { attendanceService, DailySummary } from '../../services/attendanceService';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Clock, Zap, Moon, AlertTriangle, CheckCircle, RefreshCw } from 'lucide-react';
import { Button } from '../ui/button';

export const TodaysSummary: React.FC = () => {
  const { currentUser, userProfile } = useAuth();
  const [summary, setSummary] = useState<DailySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string>('');

  const loadTodaysSummary = async () => {
    if (!currentUser) return;
    
    try {
      setError('');
      const todaySummary = await attendanceService.getTodaysSummary(currentUser.uid);
      setSummary(todaySummary);
    } catch (err: any) {
      console.error('Failed to load today\'s summary:', err);
      setError('Failed to load summary data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    if (!currentUser || !userProfile) return;
    
    setRefreshing(true);
    try {
      // Recalculate daily summary
      const newSummary = await attendanceService.calculateDailySummary(currentUser.uid, userProfile.schedule);
      setSummary(newSummary);
    } catch (err: any) {
      console.error('Failed to refresh summary:', err);
      setError('Failed to refresh summary');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadTodaysSummary();
  }, [currentUser]); // eslint-disable-line react-hooks/exhaustive-deps

  const formatHours = (hours: number) => {
    return hours.toFixed(2);
  };

  const formatTime = (date: Date | null) => {
    if (!date) return '--:--';
    return date.toLocaleTimeString('en-US', {
      hour12: true,
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatus = () => {
    if (!summary) return 'not_started';
    if (summary.firstPunchIn && summary.lastPunchOut) return 'completed';
    if (summary.firstPunchIn && !summary.lastPunchOut) return 'in_progress';
    return 'not_started';
  };

  const getStatusColor = () => {
    const status = getStatus();
    switch (status) {
      case 'completed': return 'text-green-600';
      case 'in_progress': return 'text-blue-600';
      default: return 'text-gray-500';
    }
  };

  const getStatusIcon = () => {
    const status = getStatus();
    switch (status) {
      case 'completed': return <CheckCircle className="h-4 w-4" />;
      case 'in_progress': return <Clock className="h-4 w-4" />;
      default: return <AlertTriangle className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span className="ml-2 text-muted-foreground">Loading summary...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Today's Summary</span>
          <div className="flex items-center space-x-2">
            <div className={`flex items-center text-sm ${getStatusColor()}`}>
              {getStatusIcon()}
              <span className="ml-1 capitalize">
                {getStatus().replace('_', ' ')}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="bg-destructive/15 text-destructive text-sm p-3 rounded-md mb-4">
            {error}
          </div>
        )}

        {summary ? (
          <>
            {/* Time Summary Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <Clock className="h-5 w-5 mx-auto mb-2 text-blue-600" />
                <p className="text-xs text-muted-foreground">Total Hours</p>
                <p className="text-lg font-bold text-blue-600">
                  {formatHours(summary.totalHours)}
                </p>
              </div>

              <div className="text-center p-3 bg-green-50 dark:bg-green-950 rounded-lg">
                <Clock className="h-5 w-5 mx-auto mb-2 text-green-600" />
                <p className="text-xs text-muted-foreground">Regular</p>
                <p className="text-lg font-bold text-green-600">
                  {formatHours(summary.regularHours)}
                </p>
              </div>

              <div className="text-center p-3 bg-orange-50 dark:bg-orange-950 rounded-lg">
                <Zap className="h-5 w-5 mx-auto mb-2 text-orange-600" />
                <p className="text-xs text-muted-foreground">Overtime</p>
                <p className="text-lg font-bold text-orange-600">
                  {formatHours(summary.overtime)}
                </p>
              </div>

              <div className="text-center p-3 bg-purple-50 dark:bg-purple-950 rounded-lg">
                <Moon className="h-5 w-5 mx-auto mb-2 text-purple-600" />
                <p className="text-xs text-muted-foreground">Night Diff</p>
                <p className="text-lg font-bold text-purple-600">
                  {formatHours(summary.nightDifferential)}
                </p>
              </div>
            </div>

            {/* Punch Times */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="text-center">
                <p className="text-sm text-muted-foreground">First Punch In</p>
                <p className="text-lg font-semibold">
                  {formatTime(summary.firstPunchIn)}
                </p>
              </div>
              <div className="text-center">
                <p className="text-sm text-muted-foreground">Last Punch Out</p>
                <p className="text-lg font-semibold">
                  {formatTime(summary.lastPunchOut)}
                </p>
              </div>
            </div>

            {/* Alerts */}
            {(summary.lateMinutes > 0 || summary.undertimeMinutes > 0) && (
              <div className="border-t pt-4 space-y-2">
                {summary.lateMinutes > 0 && (
                  <div className="flex items-center text-sm text-orange-600">
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    Late arrival: {summary.lateMinutes} minutes
                  </div>
                )}
                {summary.undertimeMinutes > 0 && (
                  <div className="flex items-center text-sm text-red-600">
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    Undertime: {summary.undertimeMinutes} minutes
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          /* No Data Message */
          <div className="text-center py-8 text-muted-foreground">
            <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No punches recorded today</p>
            <p className="text-sm">Use the punch clock to start tracking your time</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
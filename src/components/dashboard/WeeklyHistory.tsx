import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { attendanceService, DailySummary } from '../../services/attendanceService';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Calendar, TrendingUp, RefreshCw } from 'lucide-react';

export const WeeklyHistory: React.FC = () => {
  const { currentUser } = useAuth();
  const [weeklyData, setWeeklyData] = useState<DailySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string>('');

  const loadWeeklyHistory = async () => {
    if (!currentUser) return;
    
    try {
      setError('');
      // Get last 7 days
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - 6);
      
      const startDateString = startDate.toISOString().split('T')[0];
      const endDateString = endDate.toISOString().split('T')[0];
      
      const weeklySummaries = await attendanceService.getWeeklySummary(
        currentUser.uid,
        startDateString,
        endDateString
      );
      
      setWeeklyData(weeklySummaries);
    } catch (err: any) {
      console.error('Failed to load weekly history:', err);
      setError('Failed to load weekly data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadWeeklyHistory();
  };

  useEffect(() => {
    loadWeeklyHistory();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);

  const formatHours = (hours: number) => {
    return hours.toFixed(2);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  };







  const totalWeeklyHours = weeklyData.reduce((sum, day) => sum + day.totalHours, 0);

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-2 text-gray-600">Loading weekly history...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <Calendar className="h-5 w-5 mr-2" />
            Weekly History
          </div>
          <div className="flex items-center space-x-2">
            <div className="flex items-center text-sm text-gray-500">
              <TrendingUp className="h-4 w-4 mr-1" />
              {formatHours(totalWeeklyHours)} hrs total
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
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-md mb-4">
            {error}
          </div>
        )}

        {/* Sample data for reference design */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="text-left py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Date</th>
                <th className="text-center py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Regular</th>
                <th className="text-center py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Overtime</th>
                <th className="text-center py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Night Off</th>
                <th className="text-center py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Late</th>
                <th className="text-center py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Undertime</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              <tr className="hover:bg-gray-50 dark:hover:bg-gray-800">
                <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">Mon, Oct 28</td>
                <td className="py-3 px-4 text-center text-gray-700 dark:text-gray-300">8h</td>
                <td className="py-3 px-4 text-center text-gray-700 dark:text-gray-300">0h</td>
                <td className="py-3 px-4 text-center text-blue-600 font-medium">0h</td>
                <td className="py-3 px-4 text-center text-gray-700 dark:text-gray-300">0m</td>
                <td className="py-3 px-4 text-center text-gray-700 dark:text-gray-300">0m</td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-gray-800 bg-purple-50 dark:bg-purple-900/20">
                <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">Tue, Oct 29</td>
                <td className="py-3 px-4 text-center text-gray-700 dark:text-gray-300">7.5h</td>
                <td className="py-3 px-4 text-center text-purple-600 font-medium">1.5h</td>
                <td className="py-3 px-4 text-center text-blue-600 font-medium">2h</td>
                <td className="py-3 px-4 text-center text-orange-600 font-medium">15m</td>
                <td className="py-3 px-4 text-center text-gray-700 dark:text-gray-300">0m</td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-gray-800">
                <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">Wed, Oct 30</td>
                <td className="py-3 px-4 text-center text-gray-700 dark:text-gray-300">8h</td>
                <td className="py-3 px-4 text-center text-purple-600 font-medium">0.5h</td>
                <td className="py-3 px-4 text-center text-blue-600 font-medium">0h</td>
                <td className="py-3 px-4 text-center text-gray-700 dark:text-gray-300">0m</td>
                <td className="py-3 px-4 text-center text-gray-700 dark:text-gray-300">0m</td>
              </tr>
            </tbody>
          </table>
        </div>
        
        {weeklyData.length > 0 && (
          <div className="mt-4">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    <th className="text-left py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Date</th>
                    <th className="text-center py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Regular</th>
                    <th className="text-center py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Overtime</th>
                    <th className="text-center py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Night Off</th>
                    <th className="text-center py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Late</th>
                    <th className="text-center py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Undertime</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {weeklyData.map((day, index) => (
                    <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                      <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">
                        {formatDate(day.date)}
                      </td>
                      <td className="py-3 px-4 text-center text-gray-700 dark:text-gray-300">
                        {formatHours(day.regularHours)}h
                      </td>
                      <td className="py-3 px-4 text-center">
                        {day.overtime > 0 ? (
                          <span className="text-purple-600 font-medium">
                            {formatHours(day.overtime)}h
                          </span>
                        ) : (
                          <span className="text-gray-700 dark:text-gray-300">0h</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-gray-700 dark:text-gray-300">0h</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {day.lateMinutes > 0 ? (
                          <span className="text-orange-600 font-medium">
                            {day.lateMinutes}m
                          </span>
                        ) : (
                          <span className="text-gray-700 dark:text-gray-300">0m</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {day.undertimeMinutes > 0 ? (
                          <span className="text-red-600 font-medium">
                            {day.undertimeMinutes}m
                          </span>
                        ) : (
                          <span className="text-gray-700 dark:text-gray-300">0m</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </CardContent>
    </Card>
  );
};
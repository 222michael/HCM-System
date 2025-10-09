import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { WeeklyHistory } from './WeeklyHistory';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Clock, Calendar, LogIn, LogOut } from 'lucide-react';
import { PerformanceSummary } from './PerformanceSummary';
import { WeeklyChart } from './WeeklyChart';
import { MonthlyTrendChart } from './MonthlyTrendChart';

export const EmployeeDashboard: React.FC = () => {
  const { userProfile } = useAuth();
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour12: true,
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Modern Header Section */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center">
                Welcome back, {userProfile?.fullName?.split(' ')[0]}! 
                <span className="ml-2 text-2xl">👋</span>
              </h1>
              <div className="flex items-center mt-2 text-gray-600 dark:text-gray-400">
                <Calendar className="h-4 w-4 mr-2" />
                <span className="mr-6">{formatDate(currentTime)}</span>
                <Clock className="h-4 w-4 mr-2" />
                <span className="font-mono text-lg font-semibold">{formatTime(currentTime)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Punch In/Out Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Punch In Card */}
          <Card className="bg-gradient-to-br from-green-400 to-green-600 border-0 text-white cursor-pointer hover:shadow-lg transition-shadow">
            <CardContent className="p-8 flex flex-col items-center justify-center text-center">
              <LogIn className="h-16 w-16 mb-4" />
              <h2 className="text-2xl font-bold mb-2">Punch In</h2>
              <p className="text-green-100">Start your shift</p>
            </CardContent>
          </Card>

          {/* Punch Out Card */}
          <Card className="bg-gradient-to-br from-red-400 to-red-600 border-0 text-white cursor-pointer hover:shadow-lg transition-shadow">
            <CardContent className="p-8 flex flex-col items-center justify-center text-center">
              <LogOut className="h-16 w-16 mb-4" />
              <h2 className="text-2xl font-bold mb-2">Punch Out</h2>
              <p className="text-red-100">End your shift</p>
            </CardContent>
          </Card>
        </div>

        {/* Punch Status Indicator */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-red-500 rounded-full mr-3"></div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Not Punched In</span>
              </div>
              <div className="text-right">
                <div className="text-sm text-gray-500">Shift: 09:00 AM - 06:00 PM</div>
              </div>
            </div>
            <div className="text-right mt-2">
              <span className="text-sm text-gray-500">No punches recorded yet</span>
            </div>
          </CardContent>
        </Card>

        {/* Today's Punches */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg">Today's Punches</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center text-gray-500 py-4">
              No punches recorded yet
            </div>
          </CardContent>
        </Card>

        {/* Performance Summary */}
        <PerformanceSummary />

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <WeeklyChart />
          <MonthlyTrendChart />
        </div>

        {/* Weekly History */}
        <WeeklyHistory />
      </div>
    </div>
  );
};
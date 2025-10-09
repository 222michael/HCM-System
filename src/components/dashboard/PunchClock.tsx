import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Clock, LogIn, LogOut, AlertCircle } from 'lucide-react';

export const PunchClock: React.FC = () => {
  const { userProfile } = useAuth();
  const { isPunchedIn, currentSessionStart, todaysPunches, punchIn, punchOut, loading, error } = useData();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handlePunchIn = async () => {
    if (isProcessing || loading || isPunchedIn) return;
    
    try {
      setIsProcessing(true);
      await punchIn();
      console.log('Punch in successful');
    } catch (err) {
      console.error('Punch in error:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePunchOut = async () => {
    if (isProcessing || loading || !isPunchedIn) return;
    
    try {
      setIsProcessing(true);
      await punchOut();
      console.log('Punch out successful');
    } catch (err) {
      console.error('Punch out error:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour12: true,
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getWorkDuration = () => {
    if (!isPunchedIn || !currentSessionStart) return '0:00';
    
    const diff = currentTime.getTime() - currentSessionStart.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}:${minutes.toString().padStart(2, '0')}`;
  };

  const lastPunchTime = todaysPunches.length > 0 
    ? todaysPunches[todaysPunches.length - 1].timestamp 
    : null;

  const isButtonDisabled = isProcessing || loading;

  return (
    <Card className="h-fit">
      <CardHeader className="text-center">
        <div className="flex justify-center mb-4">
          <div className="p-4 bg-primary/10 rounded-full">
            <Clock className="h-8 w-8 text-primary" />
          </div>
        </div>
        <CardTitle className="text-xl">Time Clock</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Error Message */}
        {error && (
          <div className="bg-destructive/15 text-destructive text-sm p-3 rounded-md">
            {error}
          </div>
        )}
        
        {/* Current Status */}
        <div className="text-center">
          <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
            isPunchedIn 
              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
              : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
          }`}>
            {isPunchedIn ? 'Punched In' : 'Not Punched In'}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {isPunchedIn 
              ? 'Your shift is active' 
              : 'Ready to start'
            }
          </p>
        </div>

        {/* Work Duration */}
        {isPunchedIn && (
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <p className="text-sm text-muted-foreground">Time Worked Today</p>
            <p className="text-2xl font-bold text-primary">{getWorkDuration()}</p>
          </div>
        )}

        {/* Punch Buttons - Both displayed */}
        <div className="grid grid-cols-2 gap-4">
          <Button
            onClick={handlePunchIn}
            disabled={isButtonDisabled || isPunchedIn}
            className="h-32 flex flex-col items-center justify-center gap-2 text-white transition-all duration-200"
            style={{
              backgroundColor: !isPunchedIn ? '#22c55e' : '#9ca3af',
              opacity: isPunchedIn || isButtonDisabled ? 0.5 : 1,
              cursor: isPunchedIn || isButtonDisabled ? 'not-allowed' : 'pointer'
            }}
          >
            {isProcessing && !isPunchedIn ? (
              <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <LogIn className="h-8 w-8" />
            )}
            <div className="text-center">
              <div className="text-lg font-bold">Punch In</div>
              <div className="text-xs opacity-90">Start your shift</div>
            </div>
          </Button>

          <Button
            onClick={handlePunchOut}
            disabled={isButtonDisabled || !isPunchedIn}
            className="h-32 flex flex-col items-center justify-center gap-2 text-white transition-all duration-200"
            style={{
              backgroundColor: isPunchedIn ? '#ef4444' : '#9ca3af',
              opacity: !isPunchedIn || isButtonDisabled ? 0.5 : 1,
              cursor: !isPunchedIn || isButtonDisabled ? 'not-allowed' : 'pointer'
            }}
          >
            {isProcessing && isPunchedIn ? (
              <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <LogOut className="h-8 w-8" />
            )}
            <div className="text-center">
              <div className="text-lg font-bold">Punch Out</div>
              <div className="text-xs opacity-90">End your shift</div>
            </div>
          </Button>
        </div>

        {/* Last Punch Time */}
        {lastPunchTime && (
          <div className="text-center text-sm text-muted-foreground">
            Last {isPunchedIn ? 'punch in' : 'punch out'}: {formatTime(lastPunchTime)}
          </div>
        )}

        {/* Schedule Info */}
        <div className="text-center text-sm text-muted-foreground border-t pt-4">
          <div className="flex items-center justify-center">
            <AlertCircle className="h-4 w-4 mr-1" />
            Schedule: {userProfile?.schedule?.startTime} - {userProfile?.schedule?.endTime}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
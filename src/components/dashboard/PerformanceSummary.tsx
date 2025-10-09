import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Clock, Zap, Moon, AlertTriangle, Timer } from 'lucide-react';

export const PerformanceSummary: React.FC = () => {
  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center">
          <Clock className="h-5 w-5 mr-2" />
          Today's Performance Summary
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {/* Total Hours */}
          <div className="text-center p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
            <Clock className="h-8 w-8 mx-auto mb-2 text-blue-600" />
            <p className="text-2xl font-bold text-blue-600">7.5h</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Total Hours</p>
          </div>

          {/* Overtime */}
          <div className="text-center p-4 bg-purple-50 dark:bg-purple-950 rounded-lg">
            <Zap className="h-8 w-8 mx-auto mb-2 text-purple-600" />
            <p className="text-2xl font-bold text-purple-600">1.5h</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Overtime</p>
          </div>

          {/* Night Shift */}
          <div className="text-center p-4 bg-indigo-50 dark:bg-indigo-950 rounded-lg">
            <Moon className="h-8 w-8 mx-auto mb-2 text-indigo-600" />
            <p className="text-2xl font-bold text-indigo-600">2h</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Night Shift</p>
          </div>

          {/* Late */}
          <div className="text-center p-4 bg-orange-50 dark:bg-orange-950 rounded-lg">
            <AlertTriangle className="h-8 w-8 mx-auto mb-2 text-orange-600" />
            <p className="text-2xl font-bold text-orange-600">15m</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Late</p>
          </div>

          {/* Undertime */}
          <div className="text-center p-4 bg-red-50 dark:bg-red-950 rounded-lg">
            <Timer className="h-8 w-8 mx-auto mb-2 text-red-600" />
            <p className="text-2xl font-bold text-red-600">0m</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Undertime</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
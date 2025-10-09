import React, { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { useToast } from '../ui/toast';
import { 
  X, 
  Clock, 
  User,
  Calendar,
  Timer,
  Moon,
  AlertTriangle,
  TrendingDown
} from 'lucide-react';
import type { AttendanceRecord } from '../../contexts/DataContext';
import { 
  getPunchRecordsForAttendance
} from '../../utils/firestoreHelpers';
import type { FirestorePunch } from '../../utils/firestoreHelpers';

interface ViewPunchModalProps {
  isOpen: boolean;
  onClose: () => void;
  attendanceRecord: AttendanceRecord | null;
  employeeName: string;
}

export const ViewPunchModal: React.FC<ViewPunchModalProps> = ({
  isOpen,
  onClose,
  attendanceRecord,
  employeeName
}) => {
  const [loading, setLoading] = useState(false);
  const [punchRecords, setPunchRecords] = useState<FirestorePunch[]>([]);
  
  const { showToast } = useToast();

  useEffect(() => {
    if (isOpen && attendanceRecord && attendanceRecord.id) {
      loadPunchRecords(attendanceRecord.id);
    }
  }, [isOpen, attendanceRecord]);

  const loadPunchRecords = async (attendanceId: string) => {
    setLoading(true);
    try {
      const punches = await getPunchRecordsForAttendance(attendanceId);
      setPunchRecords(punches);
    } catch (error) {
      console.error('Error loading punch records:', error);
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to load punch history'
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !attendanceRecord) return null;

  const formatTime = (timestamp: any) => {
    const date = timestamp instanceof Date ? timestamp : timestamp?.toDate();
    return date ? date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '-';
  };

  const formatDateTime = (timestamp: any) => {
    const date = timestamp instanceof Date ? timestamp : timestamp?.toDate();
    return date ? date.toLocaleString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric',
      hour: '2-digit', 
      minute: '2-digit' 
    }) : '-';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-3xl mx-4 max-h-[90vh] overflow-y-auto animate-scale-in">
        <Card variant="glass" className="backdrop-blur-xl border-white/20 dark:border-white/10 shadow-premium">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle size="lg" className="text-gradient-primary">
                View Punch Record
              </CardTitle>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {employeeName} - {new Date(attendanceRecord.date).toLocaleDateString()}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <X className="w-4 h-4" />
            </Button>
          </CardHeader>
          
          <CardContent className="p-6 space-y-6">
            {/* Summary Section */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <div className="flex items-center text-blue-600 dark:text-blue-400 mb-2">
                  <Timer className="w-4 h-4 mr-2" />
                  <span className="text-xs font-medium">Total Hours</span>
                </div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {attendanceRecord.totalHours?.toFixed(1) || '0.0'}h
                </p>
              </div>

              <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <div className="flex items-center text-green-600 dark:text-green-400 mb-2">
                  <Clock className="w-4 h-4 mr-2" />
                  <span className="text-xs font-medium">Regular</span>
                </div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {attendanceRecord.regularHours?.toFixed(1) || '0.0'}h
                </p>
              </div>

              <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                <div className="flex items-center text-purple-600 dark:text-purple-400 mb-2">
                  <TrendingDown className="w-4 h-4 mr-2" />
                  <span className="text-xs font-medium">Overtime</span>
                </div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {attendanceRecord.overtime?.toFixed(1) || '0.0'}h
                </p>
              </div>

              <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg">
                <div className="flex items-center text-indigo-600 dark:text-indigo-400 mb-2">
                  <Moon className="w-4 h-4 mr-2" />
                  <span className="text-xs font-medium">Night Diff</span>
                </div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {attendanceRecord.nightDiffHours?.toFixed(1) || '0.0'}h
                </p>
              </div>
            </div>

            {/* Deductions */}
            {(attendanceRecord.lateMinutes > 0 || attendanceRecord.undertimeMinutes > 0) && (
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                  <div className="flex items-center text-yellow-600 dark:text-yellow-400 mb-2">
                    <AlertTriangle className="w-4 h-4 mr-2" />
                    <span className="text-xs font-medium">Late</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {attendanceRecord.lateMinutes || 0} min
                  </p>
                </div>

                <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                  <div className="flex items-center text-orange-600 dark:text-orange-400 mb-2">
                    <TrendingDown className="w-4 h-4 mr-2" />
                    <span className="text-xs font-medium">Undertime</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {attendanceRecord.undertimeMinutes || 0} min
                  </p>
                </div>
              </div>
            )}

            {/* Time Records */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
                <Clock className="w-5 h-5 mr-2" />
                Time Records
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Punch In</p>
                  <p className="text-xl font-semibold text-gray-900 dark:text-white">
                    {attendanceRecord.punchIn ? formatTime(attendanceRecord.punchIn) : '-'}
                  </p>
                </div>
                
                <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Punch Out</p>
                  <p className="text-xl font-semibold text-gray-900 dark:text-white">
                    {attendanceRecord.punchOut ? formatTime(attendanceRecord.punchOut) : '-'}
                  </p>
                </div>
              </div>
            </div>

            {/* Individual Punch Records */}
            <div className="space-y-4 border-t border-gray-200 dark:border-gray-700 pt-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
                <User className="w-5 h-5 mr-2" />
                Individual Punch Records
              </h3>
              
              {loading ? (
                <div className="text-center py-8">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Loading punch records...</p>
                </div>
              ) : punchRecords.length > 0 ? (
                <div className="space-y-3">
                  {punchRecords.map((punch, index) => (
                    <div 
                      key={punch.punchId || index} 
                      className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                    >
                      <div className="flex items-center space-x-4">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          punch.type === 'in' 
                            ? 'bg-green-100 dark:bg-green-900/20' 
                            : 'bg-red-100 dark:bg-red-900/20'
                        }`}>
                          {punch.type === 'in' ? (
                            <Clock className="w-5 h-5 text-green-600 dark:text-green-400" />
                          ) : (
                            <Clock className="w-5 h-5 text-red-600 dark:text-red-400" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">
                            {punch.type === 'in' ? 'Punch In' : 'Punch Out'}
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {formatDateTime(punch.timestamp)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                        <Calendar className="w-4 h-4 mr-1" />
                        {punch.date}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No punch records found</p>
                  <p className="text-sm">This employee has not punched in/out yet</p>
                </div>
              )}
            </div>

            {/* Notes */}
            {attendanceRecord.notes && (
              <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Notes</h3>
                <p className="text-gray-600 dark:text-gray-400">{attendanceRecord.notes}</p>
              </div>
            )}

            {/* Close Button */}
            <div className="flex justify-end pt-6 border-t border-gray-200 dark:border-gray-700">
              <Button
                variant="outline"
                onClick={onClose}
              >
                Close
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ViewPunchModal;
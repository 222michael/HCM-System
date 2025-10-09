import React, { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Input, FormField } from '../ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { useToast } from '../ui/toast';
import { 
  X, 
  Save, 
  Trash2, 
  Clock, 

  User,
  AlertCircle,
  Eye,
  EyeOff,
  Plus
} from 'lucide-react';
// import { cn } from '../../lib/utils';
import type { AttendanceRecord } from '../../contexts/DataContext';
import { 
  updateAttendanceRecord, 
  deleteAttendanceRecord, 
  getPunchRecordsForAttendance,
  updatePunchRecord,
  deletePunchRecord,
  createPunchRecord,
  calculateHours,
  calculateNightDiffHours,
  calculateLateMinutes,
  calculateUndertimeMinutes
} from '../../utils/firestoreHelpers';
import type { FirestorePunch } from '../../utils/firestoreHelpers';

interface EditPunchModalProps {
  isOpen: boolean;
  onClose: () => void;
  attendanceRecord: AttendanceRecord | null;
  employeeName: string;
  employeeShift: { start: string; end: string };
  onUpdate: () => void;
}

interface PunchEdit {
  id?: string;
  type: 'in' | 'out';
  timestamp: string;
  date: string;
}

export const EditPunchModal: React.FC<EditPunchModalProps> = ({
  isOpen,
  onClose,
  attendanceRecord,
  employeeName,
  employeeShift,
  onUpdate
}) => {
  const [loading, setLoading] = useState(false);
  const [showPunchHistory, setShowPunchHistory] = useState(false);
  const [punchRecords, setPunchRecords] = useState<FirestorePunch[]>([]);
  const [attendanceEdit, setAttendanceEdit] = useState({
    punchIn: '',
    punchOut: '',
    notes: ''
  });
  const [punchEdits, setPunchEdits] = useState<PunchEdit[]>([]);
  const [errors, setErrors] = useState<{
    punchIn?: string;
    punchOut?: string;
    punches?: string;
  }>({});
  
  const { showToast } = useToast();

  useEffect(() => {
    if (isOpen && attendanceRecord) {
      // Initialize attendance edit form
      setAttendanceEdit({
        punchIn: attendanceRecord.punchIn 
          ? new Date(attendanceRecord.punchIn.getTime() - attendanceRecord.punchIn.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
          : '',
        punchOut: attendanceRecord.punchOut 
          ? new Date(attendanceRecord.punchOut.getTime() - attendanceRecord.punchOut.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
          : '',
        notes: ''
      });

      // Load punch records if we have an attendance ID
      if (attendanceRecord.id) {
        loadPunchRecords(attendanceRecord.id);
      }
      
      setErrors({});
    }
  }, [isOpen, attendanceRecord]);

  const loadPunchRecords = async (attendanceId: string) => {
    try {
      const punches = await getPunchRecordsForAttendance(attendanceId);
      setPunchRecords(punches);
      
      // Initialize punch edits
      const punchEdits: PunchEdit[] = punches.map(punch => {
        // Convert timestamp to Date if it's a Timestamp
        const date = punch.timestamp instanceof Date ? punch.timestamp : punch.timestamp.toDate();
        return {
          id: punch.punchId,
          type: punch.type,
          timestamp: new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16),
          date: punch.date
        };
      });
      setPunchEdits(punchEdits);
    } catch (error) {
      console.error('Error loading punch records:', error);
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to load punch history'
      });
    }
  };

  const validateForm = (): boolean => {
    const newErrors: typeof errors = {};

    if (attendanceEdit.punchIn && attendanceEdit.punchOut) {
      const punchInTime = new Date(attendanceEdit.punchIn);
      const punchOutTime = new Date(attendanceEdit.punchOut);
      
      if (punchOutTime <= punchInTime) {
        newErrors.punchOut = 'Punch out time must be after punch in time';
      }
    }

    // Validate punch edits
    for (let i = 0; i < punchEdits.length; i++) {
      const punch = punchEdits[i];
      if (!punch.timestamp) {
        newErrors.punches = `Timestamp is required for punch ${i + 1}`;
        break;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!attendanceRecord) return;
    
    if (!validateForm()) return;

    setLoading(true);
    try {
      // Update attendance record
      const updates: any = {};
      
      if (attendanceEdit.punchIn) {
        updates.punchIn = new Date(attendanceEdit.punchIn);
      }
      if (attendanceEdit.punchOut) {
        updates.punchOut = new Date(attendanceEdit.punchOut);
      }
      if (attendanceEdit.notes) {
        updates.notes = attendanceEdit.notes;
      }

      // Recalculate hours if both punch in and out are provided
      if (updates.punchIn && updates.punchOut) {
        const totalHours = calculateHours(updates.punchIn, updates.punchOut);
        updates.totalHours = totalHours;
        updates.regularHours = Math.min(totalHours, 8);
        updates.overtimeHours = Math.max(0, totalHours - 8);
        updates.nightDiffHours = calculateNightDiffHours(updates.punchIn, updates.punchOut);
        updates.lateMinutes = calculateLateMinutes(updates.punchIn, employeeShift.start);
        updates.undertimeMinutes = calculateUndertimeMinutes(updates.punchOut, employeeShift.end);
        updates.status = 'punched-out';
      } else if (updates.punchIn && !updates.punchOut) {
        updates.status = 'punched-in';
      }

      await updateAttendanceRecord(attendanceRecord.id, updates);

      // Update punch records
      for (const punchEdit of punchEdits) {
        if (punchEdit.id) {
          // Update existing punch
          await updatePunchRecord(punchEdit.id, {
            timestamp: new Date(punchEdit.timestamp),
            type: punchEdit.type
          });
        } else {
          // Create new punch
          await createPunchRecord(
            attendanceRecord.employeeId,
            employeeName,
            punchEdit.type,
            attendanceRecord.id
          );
        }
      }

      showToast({
        type: 'success',
        title: 'Success',
        message: 'Punch record updated successfully'
      });
      
      onUpdate();
      onClose();
    } catch (error) {
      console.error('Error updating punch record:', error);
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to update punch record'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!attendanceRecord) return;
    
    if (!window.confirm('Are you sure you want to delete this attendance record? This action cannot be undone.')) {
      return;
    }

    setLoading(true);
    try {
      // Delete all associated punch records first
      for (const punch of punchRecords) {
        if (punch.punchId) {
          await deletePunchRecord(punch.punchId);
        }
      }

      // Delete attendance record
      await deleteAttendanceRecord(attendanceRecord.id);

      showToast({
        type: 'success',
        title: 'Success',
        message: 'Attendance record deleted successfully'
      });
      
      onUpdate();
      onClose();
    } catch (error) {
      console.error('Error deleting punch record:', error);
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to delete punch record'
      });
    } finally {
      setLoading(false);
    }
  };

  const addPunchEdit = () => {
    setPunchEdits([...punchEdits, {
      type: 'in',
      timestamp: '',
      date: attendanceRecord?.date || new Date().toISOString().split('T')[0]
    }]);
  };

  const removePunchEdit = async (index: number) => {
    const punchEdit = punchEdits[index];
    
    // If it's an existing punch, delete it from Firestore
    if (punchEdit.id) {
      try {
        await deletePunchRecord(punchEdit.id);
        showToast({
          type: 'success',
          title: 'Success',
          message: 'Punch record deleted'
        });
      } catch (error) {
        console.error('Error deleting punch:', error);
        showToast({
          type: 'error',
          title: 'Error',
          message: 'Failed to delete punch record'
        });
        return;
      }
    }
    
    const newPunchEdits = punchEdits.filter((_, i) => i !== index);
    setPunchEdits(newPunchEdits);
  };

  const updatePunchEdit = (index: number, field: keyof PunchEdit, value: string) => {
    const newPunchEdits = [...punchEdits];
    newPunchEdits[index] = { ...newPunchEdits[index], [field]: value };
    setPunchEdits(newPunchEdits);
  };

  if (!isOpen || !attendanceRecord) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto animate-scale-in">
        <Card variant="glass" className="backdrop-blur-xl border-white/20 dark:border-white/10 shadow-premium">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle size="lg" className="text-gradient-primary">
                Edit Punch Record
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
            {/* Attendance Times */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
                <Clock className="w-5 h-5 mr-2" />
                Attendance Times
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField label="Punch In" error={errors.punchIn}>
                  <Input
                    type="datetime-local"
                    value={attendanceEdit.punchIn}
                    onChange={(e) => setAttendanceEdit({...attendanceEdit, punchIn: e.target.value})}
                    error={errors.punchIn}
                  />
                </FormField>
                
                <FormField label="Punch Out" error={errors.punchOut}>
                  <Input
                    type="datetime-local"
                    value={attendanceEdit.punchOut}
                    onChange={(e) => setAttendanceEdit({...attendanceEdit, punchOut: e.target.value})}
                    error={errors.punchOut}
                  />
                </FormField>
              </div>

              <FormField label="Notes (Optional)">
                <textarea
                  value={attendanceEdit.notes}
                  onChange={(e) => setAttendanceEdit({...attendanceEdit, notes: e.target.value})}
                  placeholder="Add any notes about this attendance record..."
                  className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 resize-none"
                  rows={3}
                />
              </FormField>
            </div>

            {/* Punch History Toggle */}
            <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
              <Button
                variant="ghost"
                onClick={() => setShowPunchHistory(!showPunchHistory)}
                className="mb-4"
              >
                {showPunchHistory ? <EyeOff className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
                {showPunchHistory ? 'Hide' : 'Show'} Punch History ({punchRecords.length} records)
              </Button>
              
              {showPunchHistory && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
                      <User className="w-5 h-5 mr-2" />
                      Individual Punch Records
                    </h3>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={addPunchEdit}
                      className="flex items-center"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Punch
                    </Button>
                  </div>
                  
                  {errors.punches && (
                    <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-center">
                      <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 mr-2" />
                      <span className="text-sm text-red-600 dark:text-red-400">{errors.punches}</span>
                    </div>
                  )}
                  
                  {punchEdits.map((punch, index) => (
                    <div key={index} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Punch #{index + 1} {punch.id ? '(Existing)' : '(New)'}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removePunchEdit(index)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <FormField label="Type">
                          <select
                            value={punch.type}
                            onChange={(e) => updatePunchEdit(index, 'type', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                          >
                            <option value="in">Punch In</option>
                            <option value="out">Punch Out</option>
                          </select>
                        </FormField>
                        
                        <FormField label="Date">
                          <Input
                            type="date"
                            value={punch.date}
                            onChange={(e) => updatePunchEdit(index, 'date', e.target.value)}
                          />
                        </FormField>
                        
                        <FormField label="Timestamp">
                          <Input
                            type="datetime-local"
                            value={punch.timestamp}
                            onChange={(e) => updatePunchEdit(index, 'timestamp', e.target.value)}
                          />
                        </FormField>
                      </div>
                    </div>
                  ))}
                  
                  {punchEdits.length === 0 && (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                      <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>No punch records found</p>
                      <p className="text-sm">Click "Add Punch" to create a new record</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-3 pt-6 border-t border-gray-200 dark:border-gray-700">
              <Button
                variant="danger"
                onClick={handleDelete}
                disabled={loading}
                className="flex items-center justify-center"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Record
              </Button>
              
              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={onClose}
                  disabled={loading}
                  className="flex-1 sm:flex-none"
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={handleSave}
                  loading={loading}
                  className="flex-1 sm:flex-none"
                  icon={<Save className="w-4 h-4" />}
                >
                  Save Changes
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default EditPunchModal;
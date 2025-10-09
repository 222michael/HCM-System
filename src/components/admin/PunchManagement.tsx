import React, { useState, useEffect } from 'react';
import { attendanceService, AttendanceRecord } from '../../services/attendanceService';
import { adminService } from '../../services/adminService';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { 
  Edit, 
  Trash2, 
  Plus, 
  Save, 
  X, 
  Clock, 
  RefreshCw,
  Search
} from 'lucide-react';

interface PunchManagementProps {
  selectedUserId?: string;
  selectedDate?: string;
}

export const PunchManagement: React.FC<PunchManagementProps> = ({
  selectedUserId,
  selectedDate = new Date().toISOString().split('T')[0]
}) => {
  const [punches, setPunches] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingPunch, setEditingPunch] = useState<string | null>(null);
  const [editingTime, setEditingTime] = useState('');
  const [addingPunch, setAddingPunch] = useState(false);
  const [newPunchTime, setNewPunchTime] = useState('');
  const [newPunchType, setNewPunchType] = useState<'in' | 'out'>('in');
  const [searchUserId, setSearchUserId] = useState(selectedUserId || '');
  const [searchDate, setSearchDate] = useState(selectedDate);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  const loadPunches = async () => {
    if (!searchUserId) return;
    
    setLoading(true);
    try {
      setError('');
      const userPunches = await attendanceService.getPunchesInRange(
        searchUserId,
        searchDate,
        searchDate
      );
      setPunches(userPunches);
    } catch (err: any) {
      console.error('Failed to load punches:', err);
      setError('Failed to load punch records');
    } finally {
      setLoading(false);
    }
  };

  const handleEditPunch = (punchId: string, currentTime: Date) => {
    setEditingPunch(punchId);
    setEditingTime(currentTime.toTimeString().slice(0, 5)); // HH:MM format
  };

  const handleSaveEdit = async (punchId: string) => {
    try {
      setError('');
      const [hours, minutes] = editingTime.split(':').map(Number);
      const newDateTime = new Date(searchDate);
      newDateTime.setHours(hours, minutes, 0, 0);

      await adminService.editPunchRecord(punchId, newDateTime);
      
      setSuccess('Punch record updated successfully');
      setEditingPunch(null);
      await loadPunches();
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      console.error('Failed to edit punch:', err);
      setError('Failed to update punch record');
    }
  };

  const handleDeletePunch = async (punchId: string) => {
    if (!window.confirm('Are you sure you want to delete this punch record?')) {
      return;
    }

    try {
      setError('');
      await adminService.deletePunchRecord(punchId);
      
      setSuccess('Punch record deleted successfully');
      await loadPunches();
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      console.error('Failed to delete punch:', err);
      setError('Failed to delete punch record');
    }
  };

  const handleAddPunch = async () => {
    try {
      setError('');
      const [hours, minutes] = newPunchTime.split(':').map(Number);
      const newDateTime = new Date(searchDate);
      newDateTime.setHours(hours, minutes, 0, 0);

      await adminService.addPunchRecord(searchUserId, newDateTime, newPunchType);
      
      setSuccess('Punch record added successfully');
      setAddingPunch(false);
      setNewPunchTime('');
      await loadPunches();
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      console.error('Failed to add punch:', err);
      setError('Failed to add punch record');
    }
  };

  const handleRecalculateSummary = async () => {
    if (!searchUserId) return;

    try {
      setError('');
      await adminService.recalculateDailySummary(searchUserId, searchDate);
      setSuccess('Daily summary recalculated successfully');
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      console.error('Failed to recalculate summary:', err);
      setError('Failed to recalculate daily summary');
    }
  };

  useEffect(() => {
    if (searchUserId) {
      loadPunches();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchUserId, searchDate]);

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
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <Edit className="h-5 w-5 mr-2" />
            Punch Management
          </div>
          <Button
            onClick={loadPunches}
            disabled={loading || !searchUserId}
            variant="outline"
            size="sm"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Search Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
          <div>
            <label className="block text-sm font-medium mb-2">Employee ID</label>
            <Input
              type="text"
              placeholder="Enter user ID"
              value={searchUserId}
              onChange={(e) => setSearchUserId(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Date</label>
            <Input
              type="date"
              value={searchDate}
              onChange={(e) => setSearchDate(e.target.value)}
            />
          </div>
          <div className="flex items-end">
            <Button 
              onClick={loadPunches}
              disabled={!searchUserId || loading}
              className="w-full"
            >
              <Search className="h-4 w-4 mr-2" />
              Load Punches
            </Button>
          </div>
        </div>

        {/* Messages */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-md mb-4">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 text-sm p-3 rounded-md mb-4">
            {success}
          </div>
        )}

        {/* Punch Records */}
        {searchUserId && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">
                Punch Records for {formatDate(new Date(searchDate))}
              </h3>
              <div className="space-x-2">
                <Button
                  onClick={() => setAddingPunch(true)}
                  size="sm"
                  variant="outline"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Punch
                </Button>
                <Button
                  onClick={handleRecalculateSummary}
                  size="sm"
                  variant="outline"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Recalculate
                </Button>
              </div>
            </div>

            {/* Add New Punch Form */}
            {addingPunch && (
              <div className="border border-blue-200 bg-blue-50 p-4 rounded-lg">
                <h4 className="font-medium mb-3">Add New Punch</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Time</label>
                    <Input
                      type="time"
                      value={newPunchTime}
                      onChange={(e) => setNewPunchTime(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Type</label>
                    <select
                      value={newPunchType}
                      onChange={(e) => setNewPunchType(e.target.value as 'in' | 'out')}
                      className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="in">Punch In</option>
                      <option value="out">Punch Out</option>
                    </select>
                  </div>
                  <div className="flex items-end space-x-2">
                    <Button
                      onClick={handleAddPunch}
                      disabled={!newPunchTime}
                      size="sm"
                    >
                      <Save className="h-4 w-4 mr-2" />
                      Save
                    </Button>
                    <Button
                      onClick={() => {
                        setAddingPunch(false);
                        setNewPunchTime('');
                      }}
                      variant="outline"
                      size="sm"
                    >
                      <X className="h-4 w-4 mr-2" />
                      Cancel
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Punch Records Table */}
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-2 text-gray-600">Loading punches...</span>
              </div>
            ) : punches.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm border rounded-lg">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left py-3 px-4 border-b">Time</th>
                      <th className="text-center py-3 px-4 border-b">Type</th>
                      <th className="text-center py-3 px-4 border-b">Created</th>
                      <th className="text-center py-3 px-4 border-b">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {punches.map((punch) => (
                      <tr key={punch.id} className="hover:bg-gray-50">
                        <td className="py-3 px-4 border-b">
                          {editingPunch === punch.id ? (
                            <Input
                              type="time"
                              value={editingTime}
                              onChange={(e) => setEditingTime(e.target.value)}
                              className="w-32"
                            />
                          ) : (
                            <div className="flex items-center">
                              <Clock className="h-4 w-4 mr-2 text-gray-500" />
                              {formatTime(punch.timestamp)}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 border-b text-center">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            punch.punchType === 'in' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {punch.punchType.toUpperCase()}
                          </span>
                        </td>
                        <td className="py-3 px-4 border-b text-center text-gray-500">
                          {formatTime(punch.createdAt)}
                        </td>
                        <td className="py-3 px-4 border-b text-center">
                          {editingPunch === punch.id ? (
                            <div className="space-x-2">
                              <Button
                                onClick={() => handleSaveEdit(punch.id!)}
                                size="sm"
                                variant="outline"
                              >
                                <Save className="h-3 w-3" />
                              </Button>
                              <Button
                                onClick={() => setEditingPunch(null)}
                                size="sm"
                                variant="outline"
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                          ) : (
                            <div className="space-x-2">
                              <Button
                                onClick={() => handleEditPunch(punch.id!, punch.timestamp)}
                                size="sm"
                                variant="outline"
                              >
                                <Edit className="h-3 w-3" />
                              </Button>
                              <Button
                                onClick={() => handleDeletePunch(punch.id!)}
                                size="sm"
                                variant="outline"
                                className="text-red-600 hover:text-red-800"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No punch records found</p>
                <p className="text-sm">No punches recorded for this date</p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
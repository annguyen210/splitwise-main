import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { medicationsAPI } from '../services/api';
import { Pill, Plus, Clock, Calendar, CheckCircle, XCircle, ArrowLeft, Camera, Trash2 } from 'lucide-react';

const Medications = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    dosage: '',
    frequency: 'once_daily',
    reminderTimes: ['08:00'],
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    notes: ''
  });

  const { data: medications, isLoading } = useQuery('medications', () => medicationsAPI.getAll({ active: true }));

  const createMutation = useMutation(medicationsAPI.create, {
    onSuccess: () => {
      queryClient.invalidateQueries('medications');
      setShowForm(false);
      setFormData({
        name: '',
        dosage: '',
        frequency: 'once_daily',
        reminderTimes: ['08:00'],
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        notes: ''
      });
    }
  });

  const deleteMutation = useMutation(medicationsAPI.delete, {
    onSuccess: () => {
      queryClient.invalidateQueries('medications');
    }
  });

  const takenMutation = useMutation(medicationsAPI.markTaken, {
    onSuccess: () => {
      queryClient.invalidateQueries('medications');
    }
  });

  const missedMutation = useMutation(medicationsAPI.markMissed, {
    onSuccess: () => {
      queryClient.invalidateQueries('medications');
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    createMutation.mutate({
      ...formData,
      platform: 'web'
    });
  };

  const handleAddReminderTime = () => {
    setFormData({
      ...formData,
      reminderTimes: [...formData.reminderTimes, '12:00']
    });
  };

  const handleRemoveReminderTime = (index) => {
    setFormData({
      ...formData,
      reminderTimes: formData.reminderTimes.filter((_, i) => i !== index)
    });
  };

  const handleReminderTimeChange = (index, value) => {
    const newTimes = [...formData.reminderTimes];
    newTimes[index] = value;
    setFormData({ ...formData, reminderTimes: newTimes });
  };

  const handleDayToggle = (day) => {
    const newDays = formData.daysOfWeek.includes(day)
      ? formData.daysOfWeek.filter(d => d !== day)
      : [...formData.daysOfWeek, day];
    setFormData({ ...formData, daysOfWeek: newDays });
  };

  const getFrequencyLabel = (frequency) => {
    const labels = {
      once_daily: '1 lần/ngày',
      twice_daily: '2 lần/ngày',
      three_times_daily: '3 lần/ngày',
      four_times_daily: '4 lần/ngày',
      as_needed: 'Khi cần',
      weekly: 'Hàng tuần'
    };
    return labels[frequency] || frequency;
  };

  const getDayLabel = (day) => {
    const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    return days[day];
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div className="text-center">
            <div className="mx-auto h-12 w-12 flex items-center justify-center rounded-full bg-green-600">
              <Pill className="h-6 w-6 text-white" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-gray-900">
              Nhắc Nhở Thuốc
            </h1>
            <p className="text-sm text-gray-600">
              Quản lý lịch uống thuốc
            </p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="btn-primary px-4 py-2"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        {showForm && (
          <div className="card mb-6">
            <div className="card-content">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Thêm Thuốc Mới
              </h3>
              <form onSubmit={handleSubmit}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tên thuốc
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="input"
                      required
                      placeholder="Nhập tên thuốc..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Liều dùng
                    </label>
                    <input
                      type="text"
                      value={formData.dosage}
                      onChange={(e) => setFormData({ ...formData, dosage: e.target.value })}
                      className="input"
                      required
                      placeholder="Ví dụ: 1 viên, 500mg..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tần suất
                    </label>
                    <select
                      value={formData.frequency}
                      onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                      className="input"
                    >
                      <option value="once_daily">1 lần/ngày</option>
                      <option value="twice_daily">2 lần/ngày</option>
                      <option value="three_times_daily">3 lần/ngày</option>
                      <option value="four_times_daily">4 lần/ngày</option>
                      <option value="as_needed">Khi cần</option>
                      <option value="weekly">Hàng tuần</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Giờ nhắc nhở
                    </label>
                    {formData.reminderTimes.map((time, index) => (
                      <div key={index} className="flex gap-2 mb-2">
                        <input
                          type="time"
                          value={time}
                          onChange={(e) => handleReminderTimeChange(index, e.target.value)}
                          className="input"
                        />
                        {formData.reminderTimes.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveReminderTime(index)}
                            className="text-red-600"
                          >
                            <Trash2 className="h-5 w-5" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={handleAddReminderTime}
                      className="text-blue-600 text-sm hover:underline"
                    >
                      + Thêm giờ nhắc
                    </button>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Ngày trong tuần
                    </label>
                    <div className="flex gap-2">
                      {[0, 1, 2, 3, 4, 5, 6].map((day) => (
                        <button
                          key={day}
                          type="button"
                          onClick={() => handleDayToggle(day)}
                          className={`w-10 h-10 rounded-full text-sm font-medium ${
                            formData.daysOfWeek.includes(day)
                              ? 'bg-green-600 text-white'
                              : 'bg-gray-200 text-gray-700'
                          }`}
                        >
                          {getDayLabel(day)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Ghi chú
                    </label>
                    <textarea
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      className="input"
                      rows={2}
                      placeholder="Ghi chú thêm..."
                    />
                  </div>

                  <div className="flex gap-4">
                    <button
                      type="submit"
                      disabled={createMutation.isLoading}
                      className="flex-1 btn-primary"
                    >
                      {createMutation.isLoading ? 'Đang lưu...' : 'Lưu'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowForm(false)}
                      className="flex-1 btn-secondary"
                    >
                      Hủy
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Medication List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="text-center py-8">Loading...</div>
          ) : medications?.data?.reminders?.length > 0 ? (
            medications.data.reminders.map((med) => (
              <div key={med._id} className="card">
                <div className="card-content">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Pill className="h-5 w-5 text-green-600" />
                        <h3 className="text-lg font-semibold text-gray-900">{med.name}</h3>
                        {med.isActive && (
                          <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                            Đang hoạt động
                          </span>
                        )}
                      </div>

                      <p className="text-gray-600 mb-2">
                        <strong>Liều:</strong> {med.dosage}
                      </p>

                      <div className="flex items-center gap-2 mb-2">
                        <Clock className="h-4 w-4 text-gray-400" />
                        <p className="text-sm text-gray-600">
                          {getFrequencyLabel(med.frequency)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 mb-2">
                        <Calendar className="h-4 w-4 text-gray-400" />
                        <div className="flex gap-1">
                          {med.reminderTimes.map((time, index) => (
                            <span key={index} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                              {time}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-4 mt-3">
                        <div className="flex items-center gap-1">
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          <span className="text-sm text-gray-600">{med.takenCount} lần uống</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <XCircle className="h-4 w-4 text-red-600" />
                          <span className="text-sm text-gray-600">{med.missedCount} lần bỏ</span>
                        </div>
                      </div>

                      {med.notes && (
                        <p className="text-sm text-gray-600 mt-2">
                          <strong>Ghi chú:</strong> {med.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      <button
                        onClick={() => takenMutation.mutate(med._id)}
                        className="text-green-600 hover:bg-green-50 p-2 rounded-lg"
                        title="Đã uống"
                      >
                        <CheckCircle className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => deleteMutation.mutate(med._id)}
                        className="text-red-600 hover:bg-red-50 p-2 rounded-lg"
                        title="Xóa"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <Pill className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Chưa có nhắc nhở thuốc
              </h3>
              <p className="text-gray-600 mb-4">
                Thêm nhắc nhở để không quên uống thuốc
              </p>
              <button
                onClick={() => setShowForm(true)}
                className="btn-primary"
              >
                <Plus className="h-5 w-5 mr-2" />
                Thêm Thuốc Đầu Tiên
              </button>
            </div>
          )}
        </div>

        {/* OCR Feature Coming Soon */}
        <div className="mt-6 card bg-blue-50 border-blue-200">
          <div className="card-content">
            <div className="flex items-center">
              <Camera className="h-5 w-5 text-blue-600 mr-3" />
              <div>
                <h3 className="text-sm font-medium text-gray-900">
                  Tính năng OCR sắp ra mắt
                </h3>
                <p className="text-sm text-gray-600">
                  Chụp ảnh nhãn thuốc để tự động đọc tên thuốc và liều dùng
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Medications;

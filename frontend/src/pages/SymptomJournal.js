import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { symptomsAPI } from '../services/api';
import { BookOpen, Plus, Calendar, AlertTriangle, ArrowLeft, Trash2, Edit } from 'lucide-react';

const SymptomJournal = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    symptoms: [{ type: 'chest_pain', severity: 'moderate' }],
    notes: '',
    possibleTriggers: []
  });

  const { data: journals, isLoading } = useQuery('symptoms', () => symptomsAPI.getAll({ limit: 50 }));
  const { data: stats } = useQuery('symptomStats', () => symptomsAPI.getStats({ days: 30 }));

  const createMutation = useMutation(symptomsAPI.create, {
    onSuccess: () => {
      queryClient.invalidateQueries('symptoms');
      queryClient.invalidateQueries('symptomStats');
      setShowForm(false);
      setFormData({
        symptoms: [{ type: 'chest_pain', severity: 'moderate' }],
        notes: '',
        possibleTriggers: []
      });
    }
  });

  const deleteMutation = useMutation(symptomsAPI.delete, {
    onSuccess: () => {
      queryClient.invalidateQueries('symptoms');
      queryClient.invalidateQueries('symptomStats');
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    createMutation.mutate({
      ...formData,
      platform: 'web',
      possibleTriggers: formData.possibleTriggers.filter(t => t)
    });
  };

  const handleAddSymptom = () => {
    setFormData({
      ...formData,
      symptoms: [...formData.symptoms, { type: 'chest_pain', severity: 'moderate' }]
    });
  };

  const handleRemoveSymptom = (index) => {
    setFormData({
      ...formData,
      symptoms: formData.symptoms.filter((_, i) => i !== index)
    });
  };

  const handleSymptomChange = (index, field, value) => {
    const newSymptoms = [...formData.symptoms];
    newSymptoms[index][field] = value;
    setFormData({ ...formData, symptoms: newSymptoms });
  };

  const handleAddTrigger = () => {
    setFormData({
      ...formData,
      possibleTriggers: [...formData.possibleTriggers, '']
    });
  };

  const handleTriggerChange = (index, value) => {
    const newTriggers = [...formData.possibleTriggers];
    newTriggers[index] = value;
    setFormData({ ...formData, possibleTriggers: newTriggers });
  };

  const handleRemoveTrigger = (index) => {
    setFormData({
      ...formData,
      possibleTriggers: formData.possibleTriggers.filter((_, i) => i !== index)
    });
  };

  const getSymptomLabel = (type) => {
    const labels = {
      chest_pain: 'Đau ngực',
      shortness_of_breath: 'Khó thở',
      dizziness: 'Chóng mặt',
      palpitations: 'Tim đập nhanh',
      fatigue: 'Mệt mỏi',
      headache: 'Đau đầu',
      nausea: 'Buồn nôn',
      other: 'Khác'
    };
    return labels[type] || type;
  };

  const getSeverityColor = (severity) => {
    const colors = {
      mild: 'bg-green-100 text-green-800',
      moderate: 'bg-yellow-100 text-yellow-800',
      severe: 'bg-red-100 text-red-800'
    };
    return colors[severity] || 'bg-gray-100 text-gray-800';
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
            <div className="mx-auto h-12 w-12 flex items-center justify-center rounded-full bg-blue-600">
              <BookOpen className="h-6 w-6 text-white" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-gray-900">
              Nhật Ký Triệu Chứng
            </h1>
            <p className="text-sm text-gray-600">
              Theo dõi sức khỏe hàng ngày
            </p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="btn-primary px-4 py-2"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>

        {/* Stats */}
        {stats?.data && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="card">
              <div className="card-content text-center">
                <p className="text-2xl font-bold text-gray-900">{stats.data.totalEntries}</p>
                <p className="text-sm text-gray-600">Tổng entries</p>
              </div>
            </div>
            <div className="card">
              <div className="card-content text-center">
                <p className="text-2xl font-bold text-red-600">{stats.data.severityCounts?.severe || 0}</p>
                <p className="text-sm text-gray-600">Nghiêm trọng</p>
              </div>
            </div>
            <div className="card">
              <div className="card-content text-center">
                <p className="text-2xl font-bold text-yellow-600">{stats.data.severityCounts?.moderate || 0}</p>
                <p className="text-sm text-gray-600">Trung bình</p>
              </div>
            </div>
            <div className="card">
              <div className="card-content text-center">
                <p className="text-2xl font-bold text-green-600">{stats.data.severityCounts?.mild || 0}</p>
                <p className="text-sm text-gray-600">Nhẹ</p>
              </div>
            </div>
          </div>
        )}

        {/* Form */}
        {showForm && (
          <div className="card mb-6">
            <div className="card-content">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Thêm Triệu Chứng Mới
              </h3>
              <form onSubmit={handleSubmit}>
                <div className="space-y-4">
                  {formData.symptoms.map((symptom, index) => (
                    <div key={index} className="p-4 border rounded-lg">
                      <div className="grid grid-cols-2 gap-4 mb-2">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Loại triệu chứng
                          </label>
                          <select
                            value={symptom.type}
                            onChange={(e) => handleSymptomChange(index, 'type', e.target.value)}
                            className="input"
                          >
                            <option value="chest_pain">Đau ngực</option>
                            <option value="shortness_of_breath">Khó thở</option>
                            <option value="dizziness">Chóng mặt</option>
                            <option value="palpitations">Tim đập nhanh</option>
                            <option value="fatigue">Mệt mỏi</option>
                            <option value="headache">Đau đầu</option>
                            <option value="nausea">Buồn nôn</option>
                            <option value="other">Khác</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Mức độ
                          </label>
                          <select
                            value={symptom.severity}
                            onChange={(e) => handleSymptomChange(index, 'severity', e.target.value)}
                            className="input"
                          >
                            <option value="mild">Nhẹ</option>
                            <option value="moderate">Trung bình</option>
                            <option value="severe">Nghiêm trọng</option>
                          </select>
                        </div>
                      </div>
                      {formData.symptoms.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSymptom(index)}
                          className="text-red-600 text-sm hover:underline"
                        >
                          Xóa triệu chứng
                        </button>
                      )}
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={handleAddSymptom}
                    className="text-blue-600 text-sm hover:underline"
                  >
                    + Thêm triệu chứng khác
                  </button>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Ghi chú
                    </label>
                    <textarea
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      className="input"
                      rows={3}
                      placeholder="Mô tả chi tiết triệu chứng..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nguyên nhân có thể (Tác nhân)
                    </label>
                    {formData.possibleTriggers.map((trigger, index) => (
                      <div key={index} className="flex gap-2 mb-2">
                        <input
                          type="text"
                          value={trigger}
                          onChange={(e) => handleTriggerChange(index, e.target.value)}
                          className="input"
                          placeholder="Ví dụ: Cà phê, Căng thẳng, Tập thể dục..."
                        />
                        {formData.possibleTriggers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveTrigger(index)}
                            className="text-red-600"
                          >
                            <Trash2 className="h-5 w-5" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={handleAddTrigger}
                      className="text-blue-600 text-sm hover:underline"
                    >
                      + Thêm tác nhân
                    </button>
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

        {/* Journal List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="text-center py-8">Loading...</div>
          ) : journals?.data?.journals?.length > 0 ? (
            journals.data.journals.map((journal) => (
              <div key={journal._id} className="card">
                <div className="card-content">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Calendar className="h-4 w-4 text-gray-400" />
                        <p className="text-sm text-gray-600">
                          {new Date(journal.createdAt).toLocaleString('vi-VN')}
                        </p>
                      </div>
                      
                      <div className="flex flex-wrap gap-2 mb-3">
                        {journal.symptoms.map((symptom, index) => (
                          <span
                            key={index}
                            className={`px-3 py-1 rounded-full text-xs font-medium ${getSeverityColor(symptom.severity)}`}
                          >
                            {getSymptomLabel(symptom.type)} - {symptom.severity}
                          </span>
                        ))}
                      </div>

                      {journal.notes && (
                        <p className="text-sm text-gray-700 mb-2">
                          <strong>Ghi chú:</strong> {journal.notes}
                        </p>
                      )}

                      {journal.possibleTriggers && journal.possibleTriggers.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {journal.possibleTriggers.map((trigger, index) => (
                            <span key={index} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                              {trigger}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => deleteMutation.mutate(journal._id)}
                      className="text-red-600 hover:bg-red-50 p-2 rounded-lg"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <BookOpen className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Chưa có nhật ký triệu chứng
              </h3>
              <p className="text-gray-600 mb-4">
                Bắt đầu theo dõi sức khỏe của bạn ngay hôm nay
              </p>
              <button
                onClick={() => setShowForm(true)}
                className="btn-primary"
              >
                <Plus className="h-5 w-5 mr-2" />
                Thêm Triệu Chứng Đầu Tiên
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SymptomJournal;

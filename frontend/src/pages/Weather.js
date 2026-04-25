import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { weatherAPI } from '../services/api';
import { Cloud, Thermometer, Droplets, Wind, ArrowLeft, AlertTriangle, MapPin } from 'lucide-react';

const Weather = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showLocationForm, setShowLocationForm] = useState(false);
  const [locationData, setLocationData] = useState({
    latitude: '',
    longitude: '',
    city: '',
    country: ''
  });

  const { data: currentWeather, isLoading: currentLoading } = useQuery('currentWeather', weatherAPI.getCurrent);
  const { data: forecast, isLoading: forecastLoading } = useQuery('weatherForecast', () => weatherAPI.getForecast({ days: 5 }));

  const updateLocationMutation = useMutation(weatherAPI.updateLocation, {
    onSuccess: () => {
      queryClient.invalidateQueries('currentWeather');
      queryClient.invalidateQueries('weatherForecast');
      setShowLocationForm(false);
    }
  });

  const handleLocationSubmit = (e) => {
    e.preventDefault();
    updateLocationMutation.mutate(locationData);
  };

  const getWeatherIcon = (condition) => {
    const icons = {
      Clear: '☀️',
      Clouds: '☁️',
      Rain: '🌧️',
      Snow: '❄️',
      Thunderstorm: '⛈️',
      Drizzle: '🌦️',
      Mist: '🌫️',
      Fog: '🌫️'
    };
    return icons[condition] || '🌤️';
  };

  const getConditionText = (condition) => {
    const text = {
      Clear: 'Trời quang',
      Clouds: 'Nhiều mây',
      Rain: 'Mưa',
      Snow: 'Tuyết',
      Thunderstorm: 'Dông',
      Drizzle: 'Mưa phùn',
      Mist: 'Sương mù',
      Fog: 'Sương mù dày'
    };
    return text[condition] || condition;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 py-8 px-4 sm:px-6 lg:px-8">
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
            <div className="mx-auto h-12 w-12 flex items-center justify-center rounded-full bg-yellow-500">
              <Cloud className="h-6 w-6 text-white" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-gray-900">
              Cảnh Báo Thời Tiết
            </h1>
            <p className="text-sm text-gray-600">
              Theo dõi nhiệt độ để bảo vệ sức khỏe tim mạch
            </p>
          </div>
          <button
            onClick={() => setShowLocationForm(!showLocationForm)}
            className="btn-secondary px-4 py-2"
          >
            <MapPin className="h-5 w-5" />
          </button>
        </div>

        {/* Location Form */}
        {showLocationForm && (
          <div className="card mb-6">
            <div className="card-content">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Cập Nhật Vị Trí
              </h3>
              <form onSubmit={handleLocationSubmit}>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Vĩ độ
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={locationData.latitude}
                        onChange={(e) => setLocationData({ ...locationData, latitude: e.target.value })}
                        className="input"
                        required
                        placeholder="Ví dụ: 21.0285"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Kinh độ
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={locationData.longitude}
                        onChange={(e) => setLocationData({ ...locationData, longitude: e.target.value })}
                        className="input"
                        required
                        placeholder="Ví dụ: 105.8542"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Thành phố
                      </label>
                      <input
                        type="text"
                        value={locationData.city}
                        onChange={(e) => setLocationData({ ...locationData, city: e.target.value })}
                        className="input"
                        placeholder="Ví dụ: Hà Nội"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Quốc gia
                      </label>
                      <input
                        type="text"
                        value={locationData.country}
                        onChange={(e) => setLocationData({ ...locationData, country: e.target.value })}
                        className="input"
                        placeholder="Ví dụ: Vietnam"
                      />
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <button
                      type="submit"
                      disabled={updateLocationMutation.isLoading}
                      className="flex-1 btn-primary"
                    >
                      {updateLocationMutation.isLoading ? 'Đang lưu...' : 'Lưu'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowLocationForm(false)}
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

        {/* Current Weather */}
        <div className="card mb-6 bg-gradient-to-r from-blue-500 to-cyan-500 text-white">
          <div className="card-content">
            {currentLoading ? (
              <div className="text-center py-8">Loading...</div>
            ) : currentWeather?.data?.weather ? (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-3xl font-bold">{currentWeather.data.weather.location}</h2>
                    <p className="text-blue-100">{currentWeather.data.weather.country}</p>
                  </div>
                  <div className="text-6xl">
                    {getWeatherIcon(currentWeather.data.weather.condition)}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="text-center">
                    <div className="flex items-center justify-center mb-1">
                      <Thermometer className="h-5 w-5 mr-1" />
                    </div>
                    <p className="text-3xl font-bold">{Math.round(currentWeather.data.weather.temperature)}°C</p>
                    <p className="text-sm text-blue-100">Nhiệt độ</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center mb-1">
                      <Droplets className="h-5 w-5 mr-1" />
                    </div>
                    <p className="text-3xl font-bold">{currentWeather.data.weather.humidity}%</p>
                    <p className="text-sm text-blue-100">Độ ẩm</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center mb-1">
                      <Wind className="h-5 w-5 mr-1" />
                    </div>
                    <p className="text-2xl font-bold">{getConditionText(currentWeather.data.weather.condition)}</p>
                    <p className="text-sm text-blue-100">Thời tiết</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <MapPin className="h-12 w-12 text-blue-200 mx-auto mb-4" />
                <p className="text-lg font-medium">Chưa có vị trí</p>
                <p className="text-blue-100">Vui lòng cập nhật vị trí để xem thời tiết</p>
              </div>
            )}
          </div>
        </div>

        {/* Weather Alert */}
        <div className="card mb-6 bg-orange-50 border-orange-200">
          <div className="card-content">
            <div className="flex items-start">
              <AlertTriangle className="h-5 w-5 text-orange-600 mt-0.5 mr-3" />
              <div>
                <h3 className="text-sm font-medium text-gray-900">
                  Cảnh Báo Nhiệt Độ
                </h3>
                <p className="mt-1 text-sm text-gray-600">
                  Giảm nhiệt độ đột ngột (&gt;5°C) có thể gây hại cho sức khỏe tim mạch. 
                  Hãy giữ ấm và tránh ra ngoài khi thời tiết thay đổi đột ngột.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Forecast */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Dự Báo 5 Ngày</h3>
            <p className="card-description">Dự báo thời tiết sắp tới</p>
          </div>
          <div className="card-content">
            {forecastLoading ? (
              <div className="text-center py-8">Loading...</div>
            ) : forecast?.data?.forecast ? (
              <div className="grid grid-cols-5 gap-2">
                {forecast.data.forecast.map((day, index) => (
                  <div key={index} className="text-center p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-600 mb-2">
                      {new Date(day.date).toLocaleDateString('vi-VN', { weekday: 'short' })}
                    </p>
                    <div className="text-3xl mb-2">{getWeatherIcon(day.condition)}</div>
                    <p className="text-lg font-bold text-gray-900">{day.avgTemp}°C</p>
                    <p className="text-xs text-gray-600">
                      {day.minTemp}° - {day.maxTemp}°
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-600">
                Không có dữ liệu dự báo
              </div>
            )}
          </div>
        </div>

        {/* Health Tips */}
        <div className="mt-6 card bg-blue-50 border-blue-200">
          <div className="card-content">
            <h3 className="text-sm font-medium text-gray-900 mb-2">
              Lời Khuyên Sức Khỏe
            </h3>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Giữ ấm khi trời lạnh, đặc biệt là vùng cổ và chân</li>
              <li>• Tránh ra ngoài vào sáng sớm khi nhiệt độ thấp</li>
              <li>• Uống đủ nước để duy trì huyết áp ổn định</li>
              <li>• Theo dõi nhịp tim thường xuyên khi thời tiết thay đổi</li>
              <li>• Luôn mang theo thuốc theo đơn khi ra ngoài</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Weather;

const axios = require('axios');

class WeatherService {
  constructor() {
    this.apiKey = process.env.WEATHER_API_KEY;
    this.baseUrl = process.env.WEATHER_API_URL || 'https://api.openweathermap.org/data/2.5';
  }

  async getWeatherByLocation(latitude, longitude) {
    try {
      if (!this.apiKey) {
        console.log('Weather API not configured');
        return null;
      }

      const response = await axios.get(`${this.baseUrl}/weather`, {
        params: {
          lat: latitude,
          lon: longitude,
          appid: this.apiKey,
          units: 'metric'
        }
      });

      return {
        temperature: response.data.main.temp,
        humidity: response.data.main.humidity,
        condition: response.data.weather[0].main,
        description: response.data.weather[0].description,
        location: response.data.name,
        country: response.data.sys.country
      };
    } catch (error) {
      console.error('Weather API error:', error);
      return null;
    }
  }

  async checkTemperatureDrop(latitude, longitude, previousTemp) {
    try {
      const currentWeather = await this.getWeatherByLocation(latitude, longitude);
      
      if (!currentWeather || !previousTemp) {
        return {
          significantDrop: false,
          currentTemp: currentWeather?.temperature || 0,
          previousTemp: previousTemp || 0
        };
      }

      const tempDrop = previousTemp - currentWeather.temperature;
      const significantDrop = tempDrop > 5; // More than 5°C drop

      return {
        significantDrop,
        currentTemp: currentWeather.temperature,
        previousTemp,
        tempDrop: tempDrop.toFixed(1)
      };
    } catch (error) {
      console.error('Temperature drop check error:', error);
      return {
        significantDrop: false,
        currentTemp: 0,
        previousTemp: 0
      };
    }
  }

  async getForecast(latitude, longitude, days = 5) {
    try {
      if (!this.apiKey) {
        console.log('Weather API not configured');
        return null;
      }

      const response = await axios.get(`${this.baseUrl}/forecast`, {
        params: {
          lat: latitude,
          lon: longitude,
          appid: this.apiKey,
          units: 'metric',
          cnt: days * 8 // 8 forecasts per day (every 3 hours)
        }
      });

      // Process forecast data
      const dailyForecasts = {};
      
      response.data.list.forEach(forecast => {
        const date = new Date(forecast.dt * 1000).toDateString();
        
        if (!dailyForecasts[date]) {
          dailyForecasts[date] = {
            date,
            temps: [],
            conditions: []
          };
        }
        
        dailyForecasts[date].temps.push(forecast.main.temp);
        dailyForecasts[date].conditions.push(forecast.weather[0].main);
      });

      // Calculate daily averages
      const forecast = Object.values(dailyForecasts).map(day => ({
        date: day.date,
        avgTemp: (day.temps.reduce((a, b) => a + b, 0) / day.temps.length).toFixed(1),
        minTemp: Math.min(...day.temps).toFixed(1),
        maxTemp: Math.max(...day.temps).toFixed(1),
        condition: day.conditions[0]
      }));

      return forecast;
    } catch (error) {
      console.error('Weather forecast error:', error);
      return null;
    }
  }
}

module.exports = new WeatherService();

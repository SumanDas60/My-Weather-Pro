import React, { useState, useEffect } from 'react';
import { Search, MapPin, Thermometer, Eye, Wind, Droplets, Gauge, Sun, Cloud, CloudRain, CloudSnow, Zap, Navigation, Clock, Calendar, TrendingUp, RefreshCw, Star, Trash2, History } from 'lucide-react';

const WeatherApp = () => {
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [city, setCity] = useState('');
  const [currentLocation, setCurrentLocation] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [searchHistory, setSearchHistory] = useState([]);
  const [unit, setUnit] = useState('metric'); // metric, imperial
  const [activeTab, setActiveTab] = useState('current'); // current, forecast
  const [lastUpdated, setLastUpdated] = useState(null);

  // OpenWeatherMap API key
  const API_KEY = 'e02d73938edcf9f660ad3c088cbd775f';
  const BASE_URL = 'https://api.openweathermap.org/data/2.5';

  // Load saved data on component mount
  useEffect(() => {
    const savedFavorites = JSON.parse(localStorage.getItem('weatherFavorites') || '[]');
    const savedHistory = JSON.parse(localStorage.getItem('weatherHistory') || '[]');
    const savedUnit = localStorage.getItem('weatherUnit') || 'metric';
    
    setFavorites(savedFavorites);
    setSearchHistory(savedHistory);
    setUnit(savedUnit);

    // Get user's current location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCurrentLocation({
            lat: position.coords.latitude,
            lon: position.coords.longitude
          });
          fetchWeatherByCoords(position.coords.latitude, position.coords.longitude);
        },
        () => {
          fetchWeatherByCity('London');
        }
      );
    } else {
      fetchWeatherByCity('London');
    }
  }, []);

  // Save to localStorage whenever data changes
  useEffect(() => {
    localStorage.setItem('weatherFavorites', JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem('weatherHistory', JSON.stringify(searchHistory));
  }, [searchHistory]);

  useEffect(() => {
    localStorage.setItem('weatherUnit', unit);
  }, [unit]);

  const fetchWeatherByCity = async (cityName) => {
    if (!cityName.trim()) return;
    
    setLoading(true);
    setError('');
    
    try {
      // Fetch current weather
      const weatherResponse = await fetch(
        `${BASE_URL}/weather?q=${cityName}&appid=${API_KEY}&units=${unit}`
      );
      
      if (!weatherResponse.ok) {
        throw new Error('City not found');
      }
      
      const weatherData = await weatherResponse.json();
      
      // Fetch 5-day forecast
      const forecastResponse = await fetch(
        `${BASE_URL}/forecast?q=${cityName}&appid=${API_KEY}&units=${unit}`
      );
      
      const forecastData = forecastResponse.ok ? await forecastResponse.json() : null;
      
      setWeather(weatherData);
      setForecast(forecastData);
      setLastUpdated(new Date());
      
      // Add to search history
      const historyItem = {
        city: weatherData.name,
        country: weatherData.sys.country,
        timestamp: new Date().toISOString()
      };
      
      setSearchHistory(prev => {
        const filtered = prev.filter(item => 
          !(item.city === historyItem.city && item.country === historyItem.country)
        );
        return [historyItem, ...filtered].slice(0, 5); // Keep only last 5 searches
      });
      
    } catch (err) {
      setError(err.message);
      setWeather(null);
      setForecast(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchWeatherByCoords = async (lat, lon) => {
    setLoading(true);
    setError('');
    
    try {
      const weatherResponse = await fetch(
        `${BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${unit}`
      );
      
      if (!weatherResponse.ok) {
        throw new Error('Weather data not available');
      }
      
      const weatherData = await weatherResponse.json();
      
      const forecastResponse = await fetch(
        `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${unit}`
      );
      
      const forecastData = forecastResponse.ok ? await forecastResponse.json() : null;
      
      setWeather(weatherData);
      setForecast(forecastData);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message);
      setWeather(null);
      setForecast(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    if (e) e.preventDefault();
    fetchWeatherByCity(city);
  };

  const handleRefresh = () => {
    if (weather) {
      if (currentLocation) {
        fetchWeatherByCoords(currentLocation.lat, currentLocation.lon);
      } else {
        fetchWeatherByCity(weather.name);
      }
    }
  };

  const toggleFavorite = () => {
    if (!weather) return;
    
    const cityKey = `${weather.name}, ${weather.sys.country}`;
    const isFavorite = favorites.some(fav => fav.key === cityKey);
    
    if (isFavorite) {
      setFavorites(prev => prev.filter(fav => fav.key !== cityKey));
    } else {
      const favorite = {
        key: cityKey,
        name: weather.name,
        country: weather.sys.country,
        lat: weather.coord.lat,
        lon: weather.coord.lon
      };
      setFavorites(prev => [...prev, favorite]);
    }
  };

  const loadFavorite = (favorite) => {
    fetchWeatherByCoords(favorite.lat, favorite.lon);
  };

  const loadFromHistory = (historyItem) => {
    setCity(historyItem.city);
    fetchWeatherByCity(historyItem.city);
  };

  const clearHistory = () => {
    setSearchHistory([]);
  };

  const removeFavorite = (favoriteKey) => {
    setFavorites(prev => prev.filter(fav => fav.key !== favoriteKey));
  };

  const toggleUnit = () => {
    const newUnit = unit === 'metric' ? 'imperial' : 'metric';
    setUnit(newUnit);
    
    if (weather) {
      if (currentLocation) {
        fetchWeatherByCoords(currentLocation.lat, currentLocation.lon);
      } else {
        fetchWeatherByCity(weather.name);
      }
    }
  };

  const getTemperatureUnit = () => unit === 'metric' ? '°C' : '°F';
  const getWindUnit = () => unit === 'metric' ? 'km/h' : 'mph';
  const convertWindSpeed = (speed) => unit === 'metric' ? Math.round(speed * 3.6) : Math.round(speed);

  const getWeatherIcon = (weatherCode, size = 'w-16 h-16') => {
    const iconClass = `${size} text-white`;
    
    if (weatherCode >= 200 && weatherCode < 300) {
      return <Zap className={iconClass} />;
    } else if (weatherCode >= 300 && weatherCode < 600) {
      return <CloudRain className={iconClass} />;
    } else if (weatherCode >= 600 && weatherCode < 700) {
      return <CloudSnow className={iconClass} />;
    } else if (weatherCode >= 701 && weatherCode < 800) {
      return <Cloud className={iconClass} />;
    } else if (weatherCode === 800) {
      return <Sun className={iconClass} />;
    } else {
      return <Cloud className={iconClass} />;
    }
  };

  const getBackgroundGradient = (weatherCode) => {
    const hour = new Date().getHours();
    const isNight = hour < 6 || hour > 18;
    
    if (isNight) {
      return 'from-indigo-900 via-purple-900 to-blue-900';
    }
    
    if (weatherCode >= 200 && weatherCode < 300) {
      return 'from-gray-800 via-purple-800 to-indigo-900';
    } else if (weatherCode >= 300 && weatherCode < 600) {
      return 'from-gray-600 via-blue-700 to-blue-800';
    } else if (weatherCode >= 600 && weatherCode < 700) {
      return 'from-blue-200 via-blue-300 to-blue-400';
    } else if (weatherCode >= 701 && weatherCode < 800) {
      return 'from-gray-400 via-gray-500 to-gray-600';
    } else if (weatherCode === 800) {
      return 'from-blue-400 via-blue-500 to-blue-600';
    } else {
      return 'from-gray-500 via-gray-600 to-gray-700';
    }
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp * 1000).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp * 1000).toLocaleDateString([], {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  };

  const getDailyForecast = () => {
    if (!forecast) return [];
    
    const dailyData = {};
    forecast.list.forEach(item => {
      const date = new Date(item.dt * 1000).toDateString();
      if (!dailyData[date]) {
        dailyData[date] = {
          date: item.dt,
          temps: [],
          weather: item.weather[0],
          humidity: item.main.humidity,
          wind: item.wind.speed
        };
      }
      dailyData[date].temps.push(item.main.temp);
    });

    return Object.values(dailyData).slice(0, 5).map(day => ({
      ...day,
      minTemp: Math.min(...day.temps),
      maxTemp: Math.max(...day.temps)
    }));
  };

  const getHourlyForecast = () => {
    if (!forecast) return [];
    return forecast.list.slice(0, 8);
  };

  const isFavorite = weather && favorites.some(fav => fav.key === `${weather.name}, ${weather.sys.country}`);

  return (
    <div className={`min-h-screen bg-gradient-to-br ${weather ? getBackgroundGradient(weather.weather[0].id) : 'from-blue-400 via-blue-500 to-blue-600'} transition-all duration-1000`}>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2"> My Weather Pro</h1>
          <p className="text-white/80">Advanced weather information provide by openweathermap.org</p>
          
          {lastUpdated && (
            <div className="flex items-center justify-center mt-2 text-white/60 text-sm">
              <Clock className="w-4 h-4 mr-1" />
              Last updated: {lastUpdated.toLocaleTimeString()}
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-center gap-4 mb-8">
          {/* Search Bar */}
          <div className="relative min-w-80">
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch(e)}
              placeholder="Enter city name..."
              className="w-full px-4 py-3 pl-12 rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-white/50 focus:border-transparent"
            />
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/70" />
            <button
              onClick={handleSearch}
              disabled={loading}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-white/20 hover:bg-white/30 px-4 py-2 rounded-xl transition-colors disabled:opacity-50"
            >
              <Search className="w-4 h-4 text-white" />
            </button>
          </div>

          {/* Unit Toggle */}
          <button
            onClick={toggleUnit}
            className="bg-white/20 hover:bg-white/30 backdrop-blur-sm px-4 py-3 rounded-2xl border border-white/30 text-white font-medium transition-colors"
          >
            {unit === 'metric' ? '°C' : '°F'}
          </button>

          {/* Refresh */}
          <button
            onClick={handleRefresh}
            disabled={loading || !weather}
            className="bg-white/20 hover:bg-white/30 backdrop-blur-sm p-3 rounded-2xl border border-white/30 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-5 h-5 text-white ${loading ? 'animate-spin' : ''}`} />
          </button>

          {/* Favorite Toggle */}
          {weather && (
            <button
              onClick={toggleFavorite}
              className={`p-3 rounded-2xl border border-white/30 backdrop-blur-sm transition-colors ${
                isFavorite 
                  ? 'bg-yellow-500/30 hover:bg-yellow-500/40' 
                  : 'bg-white/20 hover:bg-white/30'
              }`}
            >
              <Star className={`w-5 h-5 ${isFavorite ? 'text-yellow-300 fill-current' : 'text-white'}`} />
            </button>
          )}
        </div>

        {/* Favorites & History */}
        {(favorites.length > 0 || searchHistory.length > 0) && (
          <div className="max-w-4xl mx-auto mb-8">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6">
              {favorites.length > 0 && (
                <div className="mb-4">
                  <h3 className="text-white font-semibold mb-3 flex items-center">
                    <Star className="w-4 h-4 mr-2" />
                    Favorites
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {favorites.map((fav) => (
                      <div key={fav.key} className="flex items-center bg-white/20 rounded-lg px-3 py-1">
                        <button
                          onClick={() => loadFavorite(fav)}
                          className="text-white text-sm hover:text-white/80 transition-colors"
                        >
                          {fav.key}
                        </button>
                        <button
                          onClick={() => removeFavorite(fav.key)}
                          className="ml-2 text-white/60 hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {searchHistory.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-white font-semibold flex items-center">
                      <History className="w-4 h-4 mr-2" />
                      Recent Searches
                    </h3>
                    <button
                      onClick={clearHistory}
                      className="text-white/60 hover:text-red-400 text-sm transition-colors"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {searchHistory.map((item, index) => (
                      <button
                        key={index}
                        onClick={() => loadFromHistory(item)}
                        className="bg-white/20 hover:bg-white/30 rounded-lg px-3 py-1 text-white text-sm transition-colors"
                      >
                        {item.city}, {item.country}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
            <p className="text-white mt-2">Loading weather data...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="max-w-md mx-auto bg-red-500/20 backdrop-blur-sm border border-red-500/30 rounded-2xl p-4 mb-8">
            <p className="text-white text-center">{error}</p>
          </div>
        )}

        {/* Weather Data */}
        {weather && !loading && (
          <div className="max-w-6xl mx-auto">
            {/* Tabs */}
            <div className="flex justify-center mb-6">
              <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-1">
                <button
                  onClick={() => setActiveTab('current')}
                  className={`px-6 py-2 rounded-xl transition-all ${
                    activeTab === 'current'
                      ? 'bg-white/30 text-white'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  Current Weather
                </button>
                <button
                  onClick={() => setActiveTab('forecast')}
                  className={`px-6 py-2 rounded-xl transition-all ${
                    activeTab === 'forecast'
                      ? 'bg-white/30 text-white'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  Forecast
                </button>
              </div>
            </div>

            {activeTab === 'current' && (
              <>
                {/* Main Weather Card */}
                <div className="bg-white/20 backdrop-blur-md rounded-3xl p-8 mb-6 text-center">
                  <div className="flex items-center justify-center mb-4">
                    <MapPin className="w-5 h-5 text-white mr-2" />
                    <h2 className="text-2xl font-semibold text-white">
                      {weather.name}, {weather.sys.country}
                    </h2>
                  </div>
                  
                  <div className="flex items-center justify-center mb-6">
                    {getWeatherIcon(weather.weather[0].id, 'w-24 h-24')}
                    <div className="ml-6">
                      <div className="text-6xl font-bold text-white">
                        {Math.round(weather.main.temp)}{getTemperatureUnit()}
                      </div>
                      <div className="text-xl text-white/80 capitalize">
                        {weather.weather[0].description}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-center space-x-8 text-white/80">
                    <div>
                      <span className="text-sm">Feels like</span>
                      <div className="text-lg font-semibold">
                        {Math.round(weather.main.feels_like)}{getTemperatureUnit()}
                      </div>
                    </div>
                    <div>
                      <span className="text-sm">Min / Max</span>
                      <div className="text-lg font-semibold">
                        {Math.round(weather.main.temp_min)}° / {Math.round(weather.main.temp_max)}°
                      </div>
                    </div>
                  </div>
                </div>

                {/* Weather Details Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className="bg-white/20 backdrop-blur-md rounded-2xl p-6">
                    <div className="flex items-center mb-3">
                      <Eye className="w-5 h-5 text-white mr-2" />
                      <span className="text-white/80 text-sm">Visibility</span>
                    </div>
                    <div className="text-2xl font-bold text-white">
                      {(weather.visibility / 1000).toFixed(1)} km
                    </div>
                  </div>

                  <div className="bg-white/20 backdrop-blur-md rounded-2xl p-6">
                    <div className="flex items-center mb-3">
                      <Droplets className="w-5 h-5 text-white mr-2" />
                      <span className="text-white/80 text-sm">Humidity</span>
                    </div>
                    <div className="text-2xl font-bold text-white">
                      {weather.main.humidity}%
                    </div>
                  </div>

                  <div className="bg-white/20 backdrop-blur-md rounded-2xl p-6">
                    <div className="flex items-center mb-3">
                      <Wind className="w-5 h-5 text-white mr-2" />
                      <span className="text-white/80 text-sm">Wind Speed</span>
                    </div>
                    <div className="text-2xl font-bold text-white">
                      {convertWindSpeed(weather.wind.speed)} {getWindUnit()}
                    </div>
                  </div>

                  <div className="bg-white/20 backdrop-blur-md rounded-2xl p-6">
                    <div className="flex items-center mb-3">
                      <Gauge className="w-5 h-5 text-white mr-2" />
                      <span className="text-white/80 text-sm">Pressure</span>
                    </div>
                    <div className="text-2xl font-bold text-white">
                      {weather.main.pressure} hPa
                    </div>
                  </div>
                </div>

                {/* Sun Times */}
                <div className="bg-white/20 backdrop-blur-md rounded-2xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4 text-center">Sun Times</h3>
                  <div className="flex justify-around">
                    <div className="text-center">
                      <Sun className="w-8 h-8 text-yellow-300 mx-auto mb-2" />
                      <div className="text-white/80 text-sm">Sunrise</div>
                      <div className="text-white font-semibold">
                        {formatTime(weather.sys.sunrise)}
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="w-8 h-8 rounded-full bg-orange-400 mx-auto mb-2"></div>
                      <div className="text-white/80 text-sm">Sunset</div>
                      <div className="text-white font-semibold">
                        {formatTime(weather.sys.sunset)}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'forecast' && forecast && (
              <>
                {/* Hourly Forecast */}
                <div className="bg-white/20 backdrop-blur-md rounded-3xl p-6 mb-6">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                    <Clock className="w-5 h-5 mr-2" />
                    Hourly Forecast
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
                    {getHourlyForecast().map((hour, index) => (
                      <div key={index} className="text-center">
                        <div className="text-white/80 text-sm mb-2">
                          {new Date(hour.dt * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div className="flex justify-center mb-2">
                          {getWeatherIcon(hour.weather[0].id, 'w-8 h-8')}
                        </div>
                        <div className="text-white font-semibold">
                          {Math.round(hour.main.temp)}{getTemperatureUnit()}
                        </div>
                        <div className="text-white/60 text-xs">
                          {hour.weather[0].main}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 5-Day Forecast */}
                <div className="bg-white/20 backdrop-blur-md rounded-3xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                    <Calendar className="w-5 h-5 mr-2" />
                    5-Day Forecast
                  </h3>
                  <div className="space-y-4">
                    {getDailyForecast().map((day, index) => (
                      <div key={index} className="flex items-center justify-between p-4 bg-white/10 rounded-xl">
                        <div className="flex items-center">
                          <div className="text-white font-medium w-20">
                            {index === 0 ? 'Today' : formatDate(day.date)}
                          </div>
                          <div className="ml-4">
                            {getWeatherIcon(day.weather.id, 'w-8 h-8')}
                          </div>
                          <div className="ml-4 text-white/80 capitalize">
                            {day.weather.description}
                          </div>
                        </div>
                        <div className="flex items-center space-x-6 text-white">
                          <div className="flex items-center">
                            <Droplets className="w-4 h-4 mr-1" />
                            <span className="text-sm">{day.humidity}%</span>
                          </div>
                          <div className="flex items-center">
                            <Wind className="w-4 h-4 mr-1" />
                            <span className="text-sm">{convertWindSpeed(day.wind)} {getWindUnit()}</span>
                          </div>
                          <div className="text-right">
                            <div className="font-semibold">
                              {Math.round(day.maxTemp)}{getTemperatureUnit()}
                            </div>
                            <div className="text-white/60 text-sm">
                              {Math.round(day.minTemp)}{getTemperatureUnit()}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default WeatherApp;
// Weather Dashboard JavaScript
class WeatherDashboard {
    constructor() {
        this.apiKey = 'b732ae5c64fb3d2fd916691959eb9195';
        this.baseUrl = 'https://api.openweathermap.org/data/2.5';
        this.geoUrl = 'https://api.openweathermap.org/geo/1.0';
        this.currentLocation = null;
        this.currentWeatherData = null;
        this.forecastData = null;
        
        this.initializeApp();
        this.bindEvents();
        this.loadUserLocation();
    }

    initializeApp() {
        // Initialize theme
        const savedTheme = localStorage.getItem('weather-theme') || 'light';
        this.setTheme(savedTheme);
        
        // Update date and time
        this.updateDateTime();
        setInterval(() => this.updateDateTime(), 60000); // Update every minute
        
        // Initialize UI state
        this.showLoading();
    }

    bindEvents() {
        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => {
            this.toggleTheme();
        });

        // Location button
        document.getElementById('locationBtn').addEventListener('click', () => {
            this.loadUserLocation();
        });

        // Search functionality
        const searchInput = document.getElementById('citySearch');
        const searchBtn = document.getElementById('searchBtn');
        
        searchInput.addEventListener('input', (e) => {
            this.handleSearchInput(e.target.value);
        });
        
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.searchCity(e.target.value);
            }
        });
        
        searchBtn.addEventListener('click', () => {
            this.searchCity(searchInput.value);
        });

        // Forecast tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchForecastTab(e.target.dataset.tab);
            });
        });

        // Retry button
        document.getElementById('retryBtn').addEventListener('click', () => {
            this.loadUserLocation();
        });

        // Close search suggestions when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.search-container')) {
                this.hideSearchSuggestions();
            }
        });
    }

    // Theme Management
    toggleTheme() {
        const currentTheme = document.body.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        this.setTheme(newTheme);
    }

    setTheme(theme) {
        document.body.setAttribute('data-theme', theme);
        localStorage.setItem('weather-theme', theme);
        
        const themeIcon = document.querySelector('#themeToggle i');
        themeIcon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }

    // Date and Time
    updateDateTime() {
        const now = new Date();
        const options = {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        };
        
        document.getElementById('dateTime').textContent = now.toLocaleDateString('en-US', options);
    }

    // Location Services
    async loadUserLocation() {
        this.showLoading();
        
        if (!navigator.geolocation) {
            this.showError('Geolocation is not supported by this browser.');
            return;
        }

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                this.currentLocation = { lat: latitude, lon: longitude };
                await this.loadWeatherData(latitude, longitude);
            },
            (error) => {
                console.error('Geolocation error:', error);
                // Fallback to a default location (London)
                this.loadWeatherData(51.5074, -0.1278);
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 300000 // 5 minutes
            }
        );
    }

    // Search Functionality
    async handleSearchInput(query) {
        if (query.length < 2) {
            this.hideSearchSuggestions();
            return;
        }

        try {
            const response = await fetch(
                `${this.geoUrl}/direct?q=${encodeURIComponent(query)}&limit=5&appid=${this.apiKey}`
            );
            
            if (!response.ok) throw new Error('Search failed');
            
            const cities = await response.json();
            this.showSearchSuggestions(cities);
        } catch (error) {
            console.error('Search error:', error);
            this.hideSearchSuggestions();
        }
    }

    showSearchSuggestions(cities) {
        const suggestionsContainer = document.getElementById('searchSuggestions');
        
        if (cities.length === 0) {
            this.hideSearchSuggestions();
            return;
        }

        suggestionsContainer.innerHTML = cities.map(city => {
            const displayName = `${city.name}${city.state ? ', ' + city.state : ''}, ${city.country}`;
            return `
                <div class="suggestion-item" data-lat="${city.lat}" data-lon="${city.lon}" data-name="${displayName}">
                    ${displayName}
                </div>
            `;
        }).join('');

        // Add click events to suggestions
        suggestionsContainer.querySelectorAll('.suggestion-item').forEach(item => {
            item.addEventListener('click', () => {
                const lat = parseFloat(item.dataset.lat);
                const lon = parseFloat(item.dataset.lon);
                const name = item.dataset.name;
                
                document.getElementById('citySearch').value = name;
                this.hideSearchSuggestions();
                this.loadWeatherData(lat, lon);
            });
        });

        suggestionsContainer.style.display = 'block';
    }

    hideSearchSuggestions() {
        document.getElementById('searchSuggestions').style.display = 'none';
    }

    async searchCity(cityName) {
        if (!cityName.trim()) return;

        this.showLoading();
        this.hideSearchSuggestions();

        try {
            const response = await fetch(
                `${this.geoUrl}/direct?q=${encodeURIComponent(cityName)}&limit=1&appid=${this.apiKey}`
            );
            
            if (!response.ok) throw new Error('City not found');
            
            const cities = await response.json();
            
            if (cities.length === 0) {
                this.showError('City not found. Please try a different search term.');
                return;
            }

            const city = cities[0];
            await this.loadWeatherData(city.lat, city.lon);
        } catch (error) {
            console.error('Search error:', error);
            this.showError('Failed to search for city. Please try again.');
        }
    }

    // Weather Data Loading
    async loadWeatherData(lat, lon) {
        try {
            this.showLoading();
            
            // Load current weather and forecast data in parallel
            const [currentResponse, forecastResponse] = await Promise.all([
                fetch(`${this.baseUrl}/weather?lat=${lat}&lon=${lon}&appid=${this.apiKey}&units=metric`),
                fetch(`${this.baseUrl}/forecast?lat=${lat}&lon=${lon}&appid=${this.apiKey}&units=metric`)
            ]);

            if (!currentResponse.ok || !forecastResponse.ok) {
                throw new Error('Failed to fetch weather data');
            }

            this.currentWeatherData = await currentResponse.json();
            this.forecastData = await forecastResponse.json();

            this.displayCurrentWeather();
            this.displayHourlyForecast();
            this.displayWeeklyForecast();
            this.hideLoading();
            
        } catch (error) {
            console.error('Weather data error:', error);
            this.showError('Failed to load weather data. Please try again.');
        }
    }

    // Display Current Weather
    displayCurrentWeather() {
        const data = this.currentWeatherData;
        
        document.getElementById('cityName').textContent = `${data.name}, ${data.sys.country}`;
        document.getElementById('currentTemp').textContent = Math.round(data.main.temp);
        document.getElementById('weatherDescription').textContent = data.weather[0].description;
        document.getElementById('feelsLike').textContent = Math.round(data.main.feels_like);
        
        // Weather icon
        const iconCode = data.weather[0].icon;
        const iconUrl = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
        document.getElementById('weatherIcon').src = iconUrl;
        document.getElementById('weatherIcon').alt = data.weather[0].description;
        
        // Weather stats
        document.getElementById('visibility').textContent = `${(data.visibility / 1000).toFixed(1)} km`;
        document.getElementById('humidity').textContent = `${data.main.humidity}%`;
        document.getElementById('windSpeed').textContent = `${(data.wind.speed * 3.6).toFixed(1)} km/h`;
        document.getElementById('pressure').textContent = `${data.main.pressure} hPa`;
        document.getElementById('cloudiness').textContent = `${data.clouds.all}%`;
        
        // UV Index (not available in current weather API, so we'll show a placeholder)
        document.getElementById('uvIndex').textContent = '--';
    }

    // Display Hourly Forecast
    displayHourlyForecast() {
        const container = document.getElementById('hourlyContainer');
        const hourlyData = this.forecastData.list.slice(0, 8); // Next 24 hours (8 x 3-hour intervals)
        
        container.innerHTML = hourlyData.map(item => {
            const time = new Date(item.dt * 1000);
            const timeString = time.toLocaleTimeString('en-US', { 
                hour: 'numeric', 
                hour12: true 
            });
            
            const iconUrl = `https://openweathermap.org/img/wn/${item.weather[0].icon}.png`;
            
            return `
                <div class="hourly-item">
                    <div class="hourly-time">${timeString}</div>
                    <div class="hourly-icon">
                        <img src="${iconUrl}" alt="${item.weather[0].description}">
                    </div>
                    <div class="hourly-temp">${Math.round(item.main.temp)}°</div>
                    <div class="hourly-desc">${item.weather[0].main}</div>
                </div>
            `;
        }).join('');
    }

    // Display Weekly Forecast
    displayWeeklyForecast() {
        const container = document.getElementById('weeklyContainer');
        
        // Group forecast data by day
        const dailyData = this.groupForecastByDay(this.forecastData.list);
        
        container.innerHTML = dailyData.map((day, index) => {
            const date = new Date(day.dt * 1000);
            const dayName = date.toLocaleDateString('en-US', { weekday: 'long' });
            const dateString = date.toISOString().split('T')[0]; // YYYY-MM-DD format
            const iconUrl = `https://openweathermap.org/img/wn/${day.weather[0].icon}.png`;
            
            return `
                <div class="weekly-item" data-day-index="${index}" data-date="${dateString}">
                    <div class="weekly-day">${dayName}</div>
                    <div class="weekly-icon">
                        <img src="${iconUrl}" alt="${day.weather[0].description}">
                    </div>
                    <div class="weekly-desc">${day.weather[0].description}</div>
                    <div class="weekly-temps">
                        <span class="temp-high">${Math.round(day.main.temp_max)}°</span>
                        <span class="temp-low">${Math.round(day.main.temp_min)}°</span>
                    </div>
                </div>
            `;
        }).join('');

        // Add click event listeners to weekly items
        container.querySelectorAll('.weekly-item').forEach(item => {
            item.addEventListener('click', () => {
                const dayIndex = item.dataset.dayIndex;
                const date = item.dataset.date;
                this.navigateToDayForecast(dayIndex, date);
            });
        });
    }

    // Group forecast data by day (5-day forecast)
    groupForecastByDay(forecastList) {
        const dailyData = {};
        
        forecastList.forEach(item => {
            const date = new Date(item.dt * 1000);
            const dateKey = date.toDateString();
            
            if (!dailyData[dateKey]) {
                dailyData[dateKey] = {
                    dt: item.dt,
                    weather: item.weather,
                    main: {
                        temp_max: item.main.temp_max,
                        temp_min: item.main.temp_min
                    }
                };
            } else {
                // Update min/max temperatures
                dailyData[dateKey].main.temp_max = Math.max(
                    dailyData[dateKey].main.temp_max,
                    item.main.temp_max
                );
                dailyData[dateKey].main.temp_min = Math.min(
                    dailyData[dateKey].main.temp_min,
                    item.main.temp_min
                );
            }
        });
        
        return Object.values(dailyData).slice(0, 5); // Return only 5 days
    }

    // Forecast Tab Management
    switchForecastTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        
        // Update content
        document.querySelectorAll('.forecast-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tabName}Forecast`).classList.add('active');
    }

    // UI State Management
    showLoading() {
        document.getElementById('loadingSpinner').classList.add('show');
        document.getElementById('currentWeather').style.display = 'none';
        document.querySelector('.forecast-section').style.display = 'none';
        document.getElementById('errorMessage').classList.remove('show');
    }

    hideLoading() {
        document.getElementById('loadingSpinner').classList.remove('show');
        document.getElementById('currentWeather').style.display = 'block';
        document.querySelector('.forecast-section').style.display = 'block';
    }

    showError(message) {
        document.getElementById('errorText').textContent = message;
        document.getElementById('errorMessage').classList.add('show');
        document.getElementById('loadingSpinner').classList.remove('show');
        document.getElementById('currentWeather').style.display = 'none';
        document.querySelector('.forecast-section').style.display = 'none';
    }

    // Navigation to Day Forecast
    navigateToDayForecast(dayIndex, date) {
        // Store current weather data and forecast data in localStorage for the day page
        const weatherData = {
            current: this.currentWeatherData,
            forecast: this.forecastData,
            location: this.currentLocation,
            dayIndex: parseInt(dayIndex),
            selectedDate: date
        };
        
        localStorage.setItem('weatherData', JSON.stringify(weatherData));
        
        // Navigate to day forecast page
        window.location.href = `day-forecast.html?date=${date}&day=${dayIndex}`;
    }
}

// Utility Functions
class WeatherUtils {
    static getWeatherBackground(weatherCode, isNight = false) {
        const backgrounds = {
            // Clear sky
            '01d': 'linear-gradient(135deg, #74b9ff 0%, #0984e3 100%)',
            '01n': 'linear-gradient(135deg, #2d3436 0%, #636e72 100%)',
            
            // Few clouds
            '02d': 'linear-gradient(135deg, #a29bfe 0%, #6c5ce7 100%)',
            '02n': 'linear-gradient(135deg, #2d3436 0%, #636e72 100%)',
            
            // Scattered clouds
            '03d': 'linear-gradient(135deg, #fd79a8 0%, #e84393 100%)',
            '03n': 'linear-gradient(135deg, #2d3436 0%, #636e72 100%)',
            
            // Broken clouds
            '04d': 'linear-gradient(135deg, #636e72 0%, #2d3436 100%)',
            '04n': 'linear-gradient(135deg, #2d3436 0%, #636e72 100%)',
            
            // Shower rain
            '09d': 'linear-gradient(135deg, #74b9ff 0%, #0984e3 100%)',
            '09n': 'linear-gradient(135deg, #2d3436 0%, #636e72 100%)',
            
            // Rain
            '10d': 'linear-gradient(135deg, #00b894 0%, #00a085 100%)',
            '10n': 'linear-gradient(135deg, #2d3436 0%, #636e72 100%)',
            
            // Thunderstorm
            '11d': 'linear-gradient(135deg, #2d3436 0%, #636e72 100%)',
            '11n': 'linear-gradient(135deg, #2d3436 0%, #636e72 100%)',
            
            // Snow
            '13d': 'linear-gradient(135deg, #ddd6fe 0%, #c4b5fd 100%)',
            '13n': 'linear-gradient(135deg, #2d3436 0%, #636e72 100%)',
            
            // Mist
            '50d': 'linear-gradient(135deg, #b2bec3 0%, #636e72 100%)',
            '50n': 'linear-gradient(135deg, #2d3436 0%, #636e72 100%)'
        };
        
        return backgrounds[weatherCode] || backgrounds['01d'];
    }

    static formatWindDirection(degrees) {
        const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
        const index = Math.round(degrees / 22.5) % 16;
        return directions[index];
    }

    static getUVIndexLevel(uvIndex) {
        if (uvIndex <= 2) return { level: 'Low', color: '#4CAF50' };
        if (uvIndex <= 5) return { level: 'Moderate', color: '#FF9800' };
        if (uvIndex <= 7) return { level: 'High', color: '#FF5722' };
        if (uvIndex <= 10) return { level: 'Very High', color: '#E91E63' };
        return { level: 'Extreme', color: '#9C27B0' };
    }

    static formatTime(timestamp, timezone = 0) {
        const date = new Date((timestamp + timezone) * 1000);
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    }
}

// Enhanced Weather Features
class WeatherEnhancements {
    static addWeatherAnimations() {
        // Add subtle animations based on weather conditions
        const weatherIcon = document.getElementById('weatherIcon');
        if (weatherIcon && weatherIcon.src) {
            weatherIcon.style.animation = 'float 3s ease-in-out infinite';
        }
    }

    static addParticleEffects(weatherCode) {
        // Add particle effects for rain, snow, etc.
        const existingCanvas = document.getElementById('weatherCanvas');
        if (existingCanvas) {
            existingCanvas.remove();
        }

        if (weatherCode.includes('09') || weatherCode.includes('10')) {
            // Rain effect
            this.createRainEffect();
        } else if (weatherCode.includes('13')) {
            // Snow effect
            this.createSnowEffect();
        }
    }

    static createRainEffect() {
        const canvas = document.createElement('canvas');
        canvas.id = 'weatherCanvas';
        canvas.style.position = 'fixed';
        canvas.style.top = '0';
        canvas.style.left = '0';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.pointerEvents = 'none';
        canvas.style.zIndex = '-1';
        canvas.style.opacity = '0.3';
        
        document.body.appendChild(canvas);
        
        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        
        const raindrops = [];
        
        for (let i = 0; i < 100; i++) {
            raindrops.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                speed: Math.random() * 5 + 5,
                length: Math.random() * 20 + 10
            });
        }
        
        function animateRain() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.strokeStyle = 'rgba(174, 194, 224, 0.6)';
            ctx.lineWidth = 1;
            
            raindrops.forEach(drop => {
                ctx.beginPath();
                ctx.moveTo(drop.x, drop.y);
                ctx.lineTo(drop.x, drop.y + drop.length);
                ctx.stroke();
                
                drop.y += drop.speed;
                if (drop.y > canvas.height) {
                    drop.y = -drop.length;
                    drop.x = Math.random() * canvas.width;
                }
            });
            
            requestAnimationFrame(animateRain);
        }
        
        animateRain();
    }

    static createSnowEffect() {
        const canvas = document.createElement('canvas');
        canvas.id = 'weatherCanvas';
        canvas.style.position = 'fixed';
        canvas.style.top = '0';
        canvas.style.left = '0';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.pointerEvents = 'none';
        canvas.style.zIndex = '-1';
        canvas.style.opacity = '0.7';
        
        document.body.appendChild(canvas);
        
        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        
        const snowflakes = [];
        
        for (let i = 0; i < 50; i++) {
            snowflakes.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                radius: Math.random() * 4 + 1,
                speed: Math.random() * 2 + 1,
                drift: Math.random() * 2 - 1
            });
        }
        
        function animateSnow() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            
            snowflakes.forEach(flake => {
                ctx.beginPath();
                ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
                ctx.fill();
                
                flake.y += flake.speed;
                flake.x += flake.drift;
                
                if (flake.y > canvas.height) {
                    flake.y = -flake.radius;
                    flake.x = Math.random() * canvas.width;
                }
                
                if (flake.x > canvas.width) {
                    flake.x = -flake.radius;
                } else if (flake.x < -flake.radius) {
                    flake.x = canvas.width;
                }
            });
            
            requestAnimationFrame(animateSnow);
        }
        
        animateSnow();
    }
}

// Initialize the weather dashboard when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new WeatherDashboard();
    
    // Add CSS animations
    const style = document.createElement('style');
    style.textContent = `
        @keyframes float {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-10px); }
        }
        
        .weather-icon img {
            animation: float 3s ease-in-out infinite;
        }
        
        .hourly-item:hover .hourly-icon img {
            transform: scale(1.1);
            transition: transform 0.3s ease;
        }
    `;
    document.head.appendChild(style);
});

// Handle window resize for canvas effects
window.addEventListener('resize', () => {
    const canvas = document.getElementById('weatherCanvas');
    if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
});

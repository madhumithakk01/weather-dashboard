// Day Forecast Page JavaScript
class DayForecastPage {
    constructor() {
        this.apiKey = 'b732ae5c64fb3d2fd916691959eb9195';
        this.baseUrl = 'https://api.openweathermap.org/data/2.5';
        this.weatherData = null;
        this.currentDayData = null;
        this.selectedDayIndex = 0;
        
        this.initializePage();
        this.bindEvents();
        this.loadWeatherData();
    }

    initializePage() {
        // Initialize theme
        const savedTheme = localStorage.getItem('weather-theme') || 'light';
        this.setTheme(savedTheme);
        
        // Get URL parameters
        const urlParams = new URLSearchParams(window.location.search);
        this.selectedDate = urlParams.get('date');
        this.selectedDayIndex = parseInt(urlParams.get('day')) || 0;
    }

    bindEvents() {
        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => {
            this.toggleTheme();
        });

        // Back button
        document.getElementById('backBtn').addEventListener('click', () => {
            window.location.href = 'index.html';
        });

        // Retry button
        document.getElementById('retryBtn').addEventListener('click', () => {
            this.loadWeatherData();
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

    // Load Weather Data
    loadWeatherData() {
        try {
            this.showLoading();
            
            // Get weather data from localStorage
            const storedData = localStorage.getItem('weatherData');
            if (!storedData) {
                this.showError('Weather data not found. Please return to the main dashboard.');
                return;
            }

            this.weatherData = JSON.parse(storedData);
            this.processDayData();
            this.displayDayForecast();
            this.setupWeatherScenery();
            this.hideLoading();
            
        } catch (error) {
            console.error('Error loading weather data:', error);
            this.showError('Failed to load weather data. Please try again.');
        }
    }

    // Process Day-Specific Data
    processDayData() {
        const dailyData = this.groupForecastByDay(this.weatherData.forecast.list);
        this.currentDayData = dailyData[this.selectedDayIndex];
        
        // Get hourly data for the selected day
        this.hourlyData = this.getHourlyDataForDay(this.weatherData.forecast.list, this.selectedDate);
    }

    // Group forecast data by day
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
                        temp: item.main.temp,
                        temp_max: item.main.temp_max,
                        temp_min: item.main.temp_min,
                        feels_like: item.main.feels_like,
                        humidity: item.main.humidity,
                        pressure: item.main.pressure
                    },
                    wind: item.wind,
                    clouds: item.clouds,
                    visibility: item.visibility || 10000,
                    pop: item.pop || 0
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
        
        return Object.values(dailyData);
    }

    // Get hourly data for specific day
    getHourlyDataForDay(forecastList, targetDate) {
        const targetDateObj = new Date(targetDate);
        return forecastList.filter(item => {
            const itemDate = new Date(item.dt * 1000);
            return itemDate.toDateString() === targetDateObj.toDateString();
        });
    }

    // Display Day Forecast
    displayDayForecast() {
        this.displayDayHeader();
        this.displayMainWeather();
        this.displayHourlyTimeline();
        this.displayWeatherDetails();
        this.displaySunMoonInfo();
        this.displayWeatherAdvice();
        this.displayDayNavigation();
    }

    // Display Day Header
    displayDayHeader() {
        const date = new Date(this.currentDayData.dt * 1000);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'long' });
        const dateString = date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });

        document.getElementById('dayTitle').querySelector('.day-name').textContent = dayName;
        document.getElementById('dayTitle').querySelector('.day-date').textContent = dateString;
    }

    // Display Main Weather
    displayMainWeather() {
        const data = this.weatherData.current;
        const dayData = this.currentDayData;
        
        document.getElementById('cityName').textContent = `${data.name}`;
        document.getElementById('countryInfo').textContent = `${data.sys.country}`;
        document.getElementById('mainTemp').textContent = Math.round(dayData.main.temp);
        document.getElementById('highTemp').textContent = Math.round(dayData.main.temp_max);
        document.getElementById('lowTemp').textContent = Math.round(dayData.main.temp_min);
        document.getElementById('weatherDescription').textContent = dayData.weather[0].description;
        
        // Weather icon
        const iconCode = dayData.weather[0].icon;
        const iconUrl = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
        document.getElementById('mainWeatherIcon').src = iconUrl;
        document.getElementById('mainWeatherIcon').alt = dayData.weather[0].description;
    }

    // Display Hourly Timeline
    displayHourlyTimeline() {
        const container = document.getElementById('hourlyTimeline');
        
        container.innerHTML = this.hourlyData.map(item => {
            const time = new Date(item.dt * 1000);
            const timeString = time.toLocaleTimeString('en-US', { 
                hour: 'numeric', 
                hour12: true 
            });
            
            const iconUrl = `https://openweathermap.org/img/wn/${item.weather[0].icon}.png`;
            
            return `
                <div class="timeline-item">
                    <div class="timeline-time">${timeString}</div>
                    <div class="timeline-icon">
                        <img src="${iconUrl}" alt="${item.weather[0].description}">
                    </div>
                    <div class="timeline-temp">${Math.round(item.main.temp)}°</div>
                </div>
            `;
        }).join('');
    }

    // Display Weather Details
    displayWeatherDetails() {
        const data = this.currentDayData;
        
        document.getElementById('feelsLike').textContent = `${Math.round(data.main.feels_like)}°C`;
        document.getElementById('humidity').textContent = `${data.main.humidity}%`;
        document.getElementById('windSpeed').textContent = `${(data.wind.speed * 3.6).toFixed(1)} km/h`;
        document.getElementById('windDirection').textContent = this.getWindDirection(data.wind.deg);
        document.getElementById('pressure').textContent = `${data.main.pressure} hPa`;
        document.getElementById('visibility').textContent = `${(data.visibility / 1000).toFixed(1)} km`;
        document.getElementById('cloudCover').textContent = `${data.clouds.all}%`;
        document.getElementById('uvIndex').textContent = '--'; // Not available in 5-day forecast
    }

    // Display Sun & Moon Info
    displaySunMoonInfo() {
        const currentData = this.weatherData.current;
        const sunrise = new Date(currentData.sys.sunrise * 1000);
        const sunset = new Date(currentData.sys.sunset * 1000);
        
        document.getElementById('sunrise').textContent = sunrise.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
        
        document.getElementById('sunset').textContent = sunset.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
        
        // Calculate daylight duration
        const daylightMs = sunset.getTime() - sunrise.getTime();
        const daylightHours = Math.floor(daylightMs / (1000 * 60 * 60));
        const daylightMinutes = Math.floor((daylightMs % (1000 * 60 * 60)) / (1000 * 60));
        
        document.getElementById('daylightDuration').textContent = `${daylightHours}h ${daylightMinutes}m`;
    }

    // Display Weather Advice
    displayWeatherAdvice() {
        const container = document.getElementById('adviceContent');
        const weatherCode = this.currentDayData.weather[0].main.toLowerCase();
        const temp = this.currentDayData.main.temp;
        const humidity = this.currentDayData.main.humidity;
        const windSpeed = this.currentDayData.wind.speed * 3.6;
        
        const advice = this.generateWeatherAdvice(weatherCode, temp, humidity, windSpeed);
        
        container.innerHTML = advice.map(item => `
            <div class="advice-item">
                <i class="${item.icon}"></i>
                <span class="advice-text">${item.text}</span>
            </div>
        `).join('');
    }

    // Generate Weather Advice
    generateWeatherAdvice(weatherCode, temp, humidity, windSpeed) {
        const advice = [];
        
        // Temperature-based advice
        if (temp < 5) {
            advice.push({
                icon: 'fas fa-snowflake',
                text: 'Very cold weather. Dress in layers and protect exposed skin from frostbite.'
            });
        } else if (temp < 15) {
            advice.push({
                icon: 'fas fa-jacket',
                text: 'Cool weather. Consider wearing a jacket or warm clothing.'
            });
        } else if (temp > 30) {
            advice.push({
                icon: 'fas fa-sun',
                text: 'Hot weather. Stay hydrated, wear light clothing, and seek shade during peak hours.'
            });
        }
        
        // Weather condition advice
        if (weatherCode.includes('rain')) {
            advice.push({
                icon: 'fas fa-umbrella',
                text: 'Rain expected. Carry an umbrella and wear waterproof clothing.'
            });
        } else if (weatherCode.includes('snow')) {
            advice.push({
                icon: 'fas fa-snowflake',
                text: 'Snow forecast. Drive carefully and allow extra travel time.'
            });
        } else if (weatherCode.includes('clear')) {
            advice.push({
                icon: 'fas fa-sun',
                text: 'Clear skies ahead! Perfect weather for outdoor activities.'
            });
        }
        
        // Wind advice
        if (windSpeed > 25) {
            advice.push({
                icon: 'fas fa-wind',
                text: 'Strong winds expected. Secure loose objects and be cautious when driving.'
            });
        }
        
        // Humidity advice
        if (humidity > 80) {
            advice.push({
                icon: 'fas fa-tint',
                text: 'High humidity levels. Stay cool and drink plenty of water.'
            });
        } else if (humidity < 30) {
            advice.push({
                icon: 'fas fa-leaf',
                text: 'Low humidity. Use moisturizer and stay hydrated.'
            });
        }
        
        // Default advice if no specific conditions
        if (advice.length === 0) {
            advice.push({
                icon: 'fas fa-check-circle',
                text: 'Pleasant weather conditions. Enjoy your day!'
            });
        }
        
        return advice;
    }

    // Display Day Navigation
    displayDayNavigation() {
        const container = document.getElementById('dayNavContainer');
        const dailyData = this.groupForecastByDay(this.weatherData.forecast.list);
        
        container.innerHTML = dailyData.map((day, index) => {
            const date = new Date(day.dt * 1000);
            const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
            const dateString = date.toISOString().split('T')[0];
            const iconUrl = `https://openweathermap.org/img/wn/${day.weather[0].icon}.png`;
            const isActive = index === this.selectedDayIndex;
            
            return `
                <a href="day-forecast.html?date=${dateString}&day=${index}" 
                   class="day-nav-item ${isActive ? 'active' : ''}">
                    <div class="day-nav-name">${dayName}</div>
                    <div class="day-nav-icon">
                        <img src="${iconUrl}" alt="${day.weather[0].description}">
                    </div>
                    <div class="day-nav-temp">${Math.round(day.main.temp_max)}°/${Math.round(day.main.temp_min)}°</div>
                </a>
            `;
        }).join('');
    }

    // Setup Weather Scenery
    setupWeatherScenery() {
        const scenery = document.getElementById('weatherScenery');
        const weatherCode = this.currentDayData.weather[0].icon;
        const isNight = weatherCode.includes('n');
        const condition = this.currentDayData.weather[0].main.toLowerCase();
        
        // Remove existing classes
        scenery.className = 'weather-scenery';
        
        // Add appropriate scenery class
        if (condition.includes('clear')) {
            scenery.classList.add(isNight ? 'clear-night' : 'clear-day');
        } else if (condition.includes('cloud')) {
            scenery.classList.add(isNight ? 'cloudy-night' : 'cloudy-day');
        } else if (condition.includes('rain') || condition.includes('drizzle')) {
            scenery.classList.add(isNight ? 'rainy-night' : 'rainy-day');
            this.createRainEffect();
        } else if (condition.includes('snow')) {
            scenery.classList.add(isNight ? 'snowy-night' : 'snowy-day');
            this.createSnowEffect();
        } else if (condition.includes('thunderstorm')) {
            scenery.classList.add('thunderstorm');
            this.createThunderstormEffect();
        }
    }

    // Weather Effects
    createRainEffect() {
        const canvas = document.getElementById('weatherCanvas');
        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        
        const raindrops = [];
        for (let i = 0; i < 150; i++) {
            raindrops.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                speed: Math.random() * 5 + 5,
                length: Math.random() * 20 + 10,
                opacity: Math.random() * 0.5 + 0.3
            });
        }
        
        const animateRain = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            raindrops.forEach(drop => {
                ctx.strokeStyle = `rgba(174, 194, 224, ${drop.opacity})`;
                ctx.lineWidth = 2;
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
        };
        
        animateRain();
    }

    createSnowEffect() {
        const canvas = document.getElementById('weatherCanvas');
        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        
        const snowflakes = [];
        for (let i = 0; i < 100; i++) {
            snowflakes.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                radius: Math.random() * 4 + 2,
                speed: Math.random() * 2 + 1,
                drift: Math.random() * 2 - 1,
                opacity: Math.random() * 0.5 + 0.5
            });
        }
        
        const animateSnow = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            snowflakes.forEach(flake => {
                ctx.fillStyle = `rgba(255, 255, 255, ${flake.opacity})`;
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
        };
        
        animateSnow();
    }

    createThunderstormEffect() {
        this.createRainEffect();
        
        // Add lightning flashes
        setInterval(() => {
            if (Math.random() < 0.1) { // 10% chance every interval
                const scenery = document.getElementById('weatherScenery');
                scenery.style.background = '#FFFFFF';
                setTimeout(() => {
                    scenery.classList.add('thunderstorm');
                }, 100);
            }
        }, 3000);
    }

    // Utility Functions
    getWindDirection(degrees) {
        const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
        const index = Math.round(degrees / 22.5) % 16;
        return directions[index];
    }

    // UI State Management
    showLoading() {
        document.getElementById('loadingSpinner').classList.add('show');
        document.querySelector('.day-weather-main').style.display = 'none';
        document.querySelector('.detailed-weather-info').style.display = 'none';
        document.querySelector('.weather-advice').style.display = 'none';
        document.querySelector('.day-navigation').style.display = 'none';
        document.getElementById('errorMessage').classList.remove('show');
    }

    hideLoading() {
        document.getElementById('loadingSpinner').classList.remove('show');
        document.querySelector('.day-weather-main').style.display = 'block';
        document.querySelector('.detailed-weather-info').style.display = 'block';
        document.querySelector('.weather-advice').style.display = 'block';
        document.querySelector('.day-navigation').style.display = 'block';
    }

    showError(message) {
        document.getElementById('errorText').textContent = message;
        document.getElementById('errorMessage').classList.add('show');
        document.getElementById('loadingSpinner').classList.remove('show');
        document.querySelector('.day-weather-main').style.display = 'none';
        document.querySelector('.detailed-weather-info').style.display = 'none';
        document.querySelector('.weather-advice').style.display = 'none';
        document.querySelector('.day-navigation').style.display = 'none';
    }
}

// Initialize the day forecast page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new DayForecastPage();
});

// Handle window resize for canvas effects
window.addEventListener('resize', () => {
    const canvas = document.getElementById('weatherCanvas');
    if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
});

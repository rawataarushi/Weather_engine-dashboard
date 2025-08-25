// Weather Engine - Professional Weather Forecasting with Analytics Dashboard
class WeatherApp {
    constructor() {
        this.currentWeatherData = {};
        this.forecastData = [];
        this.alertsData = [];
        this.currentCity = '';
        this.currentUnits = 'metric';
        this.loadingTimeout = null;
        this.charts = {};

        this.initializeApp();
        this.bindEventListeners();
        this.validateApiKeys();
        this.initializeDashboard();
    }

    initializeApp() {
        // Initialize loading modal with improved management
        this.loadingModal = new bootstrap.Modal(document.getElementById('loadingModal'), {
            backdrop: 'static',
            keyboard: false
        });

        // Set default city
        document.getElementById('cityInput').value = 'New York';

        // Auto-load weather for default city after a delay
        setTimeout(() => {
            this.getCurrentWeather();
        }, 2000);
    }

    bindEventListeners() {
        // Button event listeners
        document.getElementById('getCurrentWeather').addEventListener('click', () => this.getCurrentWeather());
        document.getElementById('getForecast').addEventListener('click', () => this.getForecast());
        document.getElementById('getAlerts').addEventListener('click', () => this.getAlerts());
        document.getElementById('saveData').addEventListener('click', () => this.saveData());
        document.getElementById('searchCities').addEventListener('click', () => this.searchCities());
        document.getElementById('refreshDashboard').addEventListener('click', () => this.refreshDashboard());

        // Enter key support
        document.getElementById('cityInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.getCurrentWeather();
        });

        document.getElementById('searchInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.searchCities();
        });

        // Units change listener
        document.querySelectorAll('input[name="units"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.currentUnits = e.target.value;
                // Update dashboard if data exists
                if (this.forecastData.length > 0) {
                    this.updateDashboard();
                }
            });
        });
    }

    initializeDashboard() {
        // Initialize chart containers
        this.initializeCharts();
    }

    initializeCharts() {
        // Temperature Trend Chart
        const tempCtx = document.getElementById('temperatureChart').getContext('2d');
        this.charts.temperature = new Chart(tempCtx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Max Temperature',
                    data: [],
                    borderColor: 'rgb(220, 53, 69)',
                    backgroundColor: 'rgba(220, 53, 69, 0.1)',
                    tension: 0.4
                }, {
                    label: 'Min Temperature',
                    data: [],
                    borderColor: 'rgb(13, 110, 253)',
                    backgroundColor: 'rgba(13, 110, 253, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                    },
                    title: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false,
                        title: {
                            display: true,
                            text: 'Temperature (°)'
                        }
                    }
                }
            }
        });

        // Weather Conditions Chart
        const conditionsCtx = document.getElementById('conditionsChart').getContext('2d');
        this.charts.conditions = new Chart(conditionsCtx, {
            type: 'doughnut',
            data: {
                labels: [],
                datasets: [{
                    data: [],
                    backgroundColor: [
                        '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0',
                        '#9966FF', '#FF9F40', '#FF6384', '#36A2EB'
                    ]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                    }
                }
            }
        });

        // Humidity & Pressure Chart
        const humidityPressureCtx = document.getElementById('humidityPressureChart').getContext('2d');
        this.charts.humidityPressure = new Chart(humidityPressureCtx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Humidity (%)',
                    data: [],
                    borderColor: 'rgb(23, 162, 184)',
                    backgroundColor: 'rgba(23, 162, 184, 0.1)',
                    yAxisID: 'y',
                    tension: 0.4
                }, {
                    label: 'Pressure (hPa)',
                    data: [],
                    borderColor: 'rgb(255, 193, 7)',
                    backgroundColor: 'rgba(255, 193, 7, 0.1)',
                    yAxisID: 'y1',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false,
                },
                scales: {
                    x: {
                        display: true,
                        title: {
                            display: true,
                            text: 'Days'
                        }
                    },
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        title: {
                            display: true,
                            text: 'Humidity (%)'
                        }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        title: {
                            display: true,
                            text: 'Pressure (hPa)'
                        },
                        grid: {
                            drawOnChartArea: false,
                        },
                    }
                }
            }
        });

        // Wind Speed Chart
        const windCtx = document.getElementById('windChart').getContext('2d');
        this.charts.wind = new Chart(windCtx, {
            type: 'bar',
            data: {
                labels: [],
                datasets: [{
                    label: 'Wind Speed (m/s)',
                    data: [],
                    backgroundColor: 'rgba(40, 167, 69, 0.8)',
                    borderColor: 'rgb(40, 167, 69)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Wind Speed (m/s)'
                        }
                    }
                }
            }
        });
    }

    async validateApiKeys() {
        try {
            const response = await fetch('/api/validate-keys');
            const data = await response.json();

            if (data.success) {
                const validApis = data.valid_apis;
                const apiStatusElement = document.getElementById('apiStatus');

                if (validApis.length > 0) {
                    apiStatusElement.innerHTML = `<i class="fas fa-check-circle me-1"></i>APIs Ready: ${validApis.join(', ')}`;
                    apiStatusElement.className = 'badge bg-success';
                } else {
                    apiStatusElement.innerHTML = `<i class="fas fa-times-circle me-1"></i>API Error`;
                    apiStatusElement.className = 'badge bg-danger';
                }
            }
        } catch (error) {
            console.error('Error validating API keys:', error);
            document.getElementById('apiStatus').innerHTML = `<i class="fas fa-exclamation-triangle me-1"></i>Connection Error`;
            document.getElementById('apiStatus').className = 'badge bg-warning';
        }
    }

    showLoading(message = 'Loading weather data...') {
        console.log('🔄 Showing loading modal:', message);
        document.getElementById('loadingText').textContent = message;

        if (this.loadingTimeout) {
            clearTimeout(this.loadingTimeout);
        }

        try {
            this.loadingModal.show();
        } catch (error) {
            console.error('Error showing loading modal:', error);
        }

        this.loadingTimeout = setTimeout(() => {
            console.log('⚠️ Loading timeout reached, force hiding modal');
            this.hideLoading();
        }, 30000);
    }

    hideLoading() {
        console.log('✅ Hiding loading modal');

        if (this.loadingTimeout) {
            clearTimeout(this.loadingTimeout);
            this.loadingTimeout = null;
        }

        try {
            this.loadingModal.hide();

            setTimeout(() => {
                const modalElement = document.getElementById('loadingModal');
                if (modalElement && modalElement.classList.contains('show')) {
                    modalElement.classList.remove('show');
                    modalElement.style.display = 'none';

                    const backdrop = document.querySelector('.modal-backdrop');
                    if (backdrop) {
                        backdrop.remove();
                    }

                    document.body.classList.remove('modal-open');
                    document.body.style.overflow = '';
                    document.body.style.paddingRight = '';
                }
            }, 500);

        } catch (error) {
            console.error('Error hiding loading modal:', error);

            const modalElement = document.getElementById('loadingModal');
            if (modalElement) {
                modalElement.classList.remove('show');
                modalElement.style.display = 'none';
            }
        }
    }

    updateStatus(message, type = 'info') {
        const statusElement = document.getElementById('statusMessage');
        let icon = 'fas fa-info-circle';
        let className = 'text-muted';

        switch (type) {
            case 'success':
                icon = 'fas fa-check-circle';
                className = 'status-ready';
                break;
            case 'error':
                icon = 'fas fa-exclamation-triangle';
                className = 'status-error';
                break;
            case 'loading':
                icon = 'fas fa-spinner fa-spin';
                className = 'status-loading';
                break;
        }

        statusElement.innerHTML = `<i class="${icon} me-2"></i>${message}`;
        statusElement.className = className;
    }

    async getCurrentWeather() {
        const city = document.getElementById('cityInput').value.trim();
        if (!city) {
            this.showAlert('Please enter a city name', 'warning');
            return;
        }

        this.showLoading(`Getting weather data for ${city}...`);
        this.updateStatus(`Getting weather data for ${city}...`, 'loading');

        try {
            const response = await fetch('/api/current-weather', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    city: city,
                    units: this.currentUnits
                })
            });

            const data = await response.json();

            if (data.success) {
                this.currentWeatherData = data.data;
                this.currentCity = city;

                setTimeout(() => {
                    this.displayCurrentWeather(data.data, data.units);
                    this.updateStatus(`Weather loaded for ${city}`, 'success');
                    this.updateDashboardStats(data.data);

                    const currentTab = new bootstrap.Tab(document.getElementById('current-tab'));
                    currentTab.show();
                }, 100);

            } else {
                this.showAlert(data.error || 'Failed to get weather data', 'danger');
                this.updateStatus('Failed to get weather data', 'error');
            }
        } catch (error) {
            console.error('Error getting current weather:', error);
            this.showAlert('Network error. Please check your connection and try again.', 'danger');
            this.updateStatus('Network error', 'error');
        } finally {
            setTimeout(() => {
                this.hideLoading();
            }, 200);
        }
    }

    async getForecast() {
        const city = document.getElementById('cityInput').value.trim();
        if (!city) {
            this.showAlert('Please enter a city name', 'warning');
            return;
        }

        this.showLoading(`Getting 10-day forecast for ${city}...`);
        this.updateStatus(`Getting 10-day forecast for ${city}...`, 'loading');

        try {
            const response = await fetch('/api/forecast', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    city: city,
                    units: this.currentUnits
                })
            });

            const data = await response.json();

            if (data.success) {
                this.forecastData = data.data;

                setTimeout(() => {
                    this.displayForecast(data.data, data.units, city);
                    this.updateStatus(`10-day forecast loaded for ${city}`, 'success');
                    this.updateDashboard();

                    const forecastTab = new bootstrap.Tab(document.getElementById('forecast-tab'));
                    forecastTab.show();
                }, 100);

            } else {
                this.showAlert(data.error || 'Failed to get forecast data', 'danger');
                this.updateStatus('Failed to get forecast data', 'error');
            }
        } catch (error) {
            console.error('Error getting forecast:', error);
            this.showAlert('Network error. Please check your connection and try again.', 'danger');
            this.updateStatus('Network error', 'error');
        } finally {
            setTimeout(() => {
                this.hideLoading();
            }, 200);
        }
    }

    refreshDashboard() {
        if (this.forecastData.length > 0) {
            this.updateDashboard();
            // Switch to dashboard tab
            const dashboardTab = new bootstrap.Tab(document.getElementById('dashboard-tab'));
            dashboardTab.show();
        } else {
            this.showAlert('Please get forecast data first to view dashboard analytics', 'info');
        }
    }

    updateDashboard() {
        if (this.forecastData.length === 0) return;

        const unitSymbol = this.currentUnits === 'metric' ? '°C' : '°F';

        // Update Temperature Chart
        const labels = this.forecastData.map(f => f.day_name);
        const maxTemps = this.forecastData.map(f => f.max_temp);
        const minTemps = this.forecastData.map(f => f.min_temp);

        this.charts.temperature.data.labels = labels;
        this.charts.temperature.data.datasets[0].data = maxTemps;
        this.charts.temperature.data.datasets[1].data = minTemps;
        this.charts.temperature.update();

        // Update Weather Conditions Chart
        const conditions = this.forecastData.map(f => f.description);
        const conditionCounts = {};
        conditions.forEach(condition => {
            const key = this.normalizeCondition(condition);
            conditionCounts[key] = (conditionCounts[key] || 0) + 1;
        });

        this.charts.conditions.data.labels = Object.keys(conditionCounts);
        this.charts.conditions.data.datasets[0].data = Object.values(conditionCounts);
        this.charts.conditions.update();

        // Update Humidity & Pressure Chart
        const humidity = this.forecastData.map(f => f.humidity);
        const pressure = this.forecastData.map(f => f.pressure);

        this.charts.humidityPressure.data.labels = labels;
        this.charts.humidityPressure.data.datasets[0].data = humidity;
        this.charts.humidityPressure.data.datasets[1].data = pressure;
        this.charts.humidityPressure.update();

        // Update Wind Chart
        const windSpeeds = this.forecastData.map(f => f.wind_speed);

        this.charts.wind.data.labels = labels;
        this.charts.wind.data.datasets[0].data = windSpeeds;
        this.charts.wind.update();

        // Update Weather Insights
        this.updateWeatherInsights();
    }

    updateDashboardStats(currentData) {
        const unitSymbol = this.currentUnits === 'metric' ? '°C' : '°F';
        const windUnit = this.currentUnits === 'metric' ? 'm/s' : 'mph';

        document.getElementById('statCurrentTemp').textContent = `${currentData.temperature}${unitSymbol}`;
        document.getElementById('statHumidity').textContent = `${currentData.humidity}%`;
        document.getElementById('statWindSpeed').textContent = `${currentData.wind_speed} ${windUnit}`;
        document.getElementById('statPressure').textContent = `${currentData.pressure} hPa`;
    }

    updateWeatherInsights() {
        if (this.forecastData.length === 0) return;

        const avgTemp = this.forecastData.reduce((sum, f) => sum + (f.max_temp + f.min_temp) / 2, 0) / this.forecastData.length;
        const avgHumidity = this.forecastData.reduce((sum, f) => sum + f.humidity, 0) / this.forecastData.length;
        const avgWindSpeed = this.forecastData.reduce((sum, f) => sum + f.wind_speed, 0) / this.forecastData.length;
        const maxTemp = Math.max(...this.forecastData.map(f => f.max_temp));
        const minTemp = Math.min(...this.forecastData.map(f => f.min_temp));

        const rainyDays = this.forecastData.filter(f => 
            f.description.toLowerCase().includes('rain') || 
            f.description.toLowerCase().includes('shower')
        ).length;

        const unitSymbol = this.currentUnits === 'metric' ? '°C' : '°F';

        const insights = `
            <div class="row">
                <div class="col-md-6">
                    <h6 class="text-primary"><i class="fas fa-chart-line me-2"></i>Weather Trends</h6>
                    <ul class="list-unstyled">
                        <li><strong>Average Temperature:</strong> ${avgTemp.toFixed(1)}${unitSymbol}</li>
                        <li><strong>Temperature Range:</strong> ${minTemp}${unitSymbol} to ${maxTemp}${unitSymbol}</li>
                        <li><strong>Average Humidity:</strong> ${avgHumidity.toFixed(1)}%</li>
                        <li><strong>Average Wind Speed:</strong> ${avgWindSpeed.toFixed(1)} m/s</li>
                    </ul>
                </div>
                <div class="col-md-6">
                    <h6 class="text-success"><i class="fas fa-lightbulb me-2"></i>Key Insights</h6>
                    <ul class="list-unstyled">
                        <li><strong>Rainy Days:</strong> ${rainyDays} out of ${this.forecastData.length} days</li>
                        <li><strong>Weather Pattern:</strong> ${this.getWeatherPattern()}</li>
                        <li><strong>Best Day:</strong> ${this.getBestWeatherDay()}</li>
                        <li><strong>Recommendations:</strong> ${this.getWeatherRecommendations()}</li>
                    </ul>
                </div>
            </div>
        `;

        document.getElementById('weatherInsights').innerHTML = insights;
    }

    normalizeCondition(condition) {
        const normalized = condition.toLowerCase();
        if (normalized.includes('clear') || normalized.includes('sunny')) return 'Clear/Sunny';
        if (normalized.includes('cloud')) return 'Cloudy';
        if (normalized.includes('rain') || normalized.includes('shower')) return 'Rainy';
        if (normalized.includes('storm')) return 'Stormy';
        if (normalized.includes('snow')) return 'Snowy';
        if (normalized.includes('fog') || normalized.includes('mist')) return 'Foggy';
        return 'Other';
    }

    getWeatherPattern() {
        const conditions = this.forecastData.map(f => this.normalizeCondition(f.description));
        const mostCommon = conditions.reduce((a, b, i, arr) =>
            arr.filter(v => v === a).length >= arr.filter(v => v === b).length ? a : b
        );
        return `Predominantly ${mostCommon}`;
    }

    getBestWeatherDay() {
        let bestDay = this.forecastData[0];
        let bestScore = this.calculateWeatherScore(bestDay);

        this.forecastData.forEach(day => {
            const score = this.calculateWeatherScore(day);
            if (score > bestScore) {
                bestScore = score;
                bestDay = day;
            }
        });

        return bestDay.day_name;
    }

    calculateWeatherScore(day) {
        let score = 0;

        // Prefer moderate temperatures
        const avgTemp = (day.max_temp + day.min_temp) / 2;
        if (avgTemp >= 18 && avgTemp <= 25) score += 30;
        else if (avgTemp >= 15 && avgTemp <= 30) score += 20;
        else score += 10;

        // Prefer lower humidity
        if (day.humidity <= 50) score += 20;
        else if (day.humidity <= 70) score += 10;

        // Prefer good weather conditions
        const condition = day.description.toLowerCase();
        if (condition.includes('clear') || condition.includes('sunny')) score += 30;
        else if (condition.includes('partly')) score += 20;
        else if (condition.includes('cloudy')) score += 10;

        // Prefer lower wind speeds
        if (day.wind_speed <= 5) score += 20;
        else if (day.wind_speed <= 10) score += 10;

        return score;
    }

    getWeatherRecommendations() {
        const avgTemp = this.forecastData.reduce((sum, f) => sum + (f.max_temp + f.min_temp) / 2, 0) / this.forecastData.length;
        const rainyDays = this.forecastData.filter(f => 
            f.description.toLowerCase().includes('rain')
        ).length;

        if (rainyDays >= 5) {
            return "Carry umbrella, plan indoor activities";
        } else if (avgTemp > 30) {
            return "Stay hydrated, avoid midday sun";
        } else if (avgTemp < 10) {
            return "Dress warmly, check heating";
        } else {
            return "Great weather for outdoor activities";
        }
    }

    async getAlerts() {
        const city = document.getElementById('cityInput').value.trim();
        if (!city) {
            this.showAlert('Please enter a city name', 'warning');
            return;
        }

        this.showLoading(`Getting weather alerts for ${city}...`);
        this.updateStatus(`Getting weather alerts for ${city}...`, 'loading');

        try {
            const response = await fetch('/api/alerts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ city: city })
            });

            const data = await response.json();

            if (data.success) {
                this.alertsData = data.data;

                setTimeout(() => {
                    this.displayAlerts(data.data, city);

                    if (data.count > 0) {
                        this.updateStatus(`${data.count} weather alerts found for ${city}`, 'success');
                    } else {
                        this.updateStatus(`No active weather alerts for ${city}`, 'success');
                    }

                    const alertsTab = new bootstrap.Tab(document.getElementById('alerts-tab'));
                    alertsTab.show();
                }, 100);

            } else {
                this.showAlert(data.error || 'Failed to get weather alerts', 'danger');
                this.updateStatus('Failed to get weather alerts', 'error');
            }
        } catch (error) {
            console.error('Error getting weather alerts:', error);
            this.showAlert('Network error. Please check your connection and try again.', 'danger');
            this.updateStatus('Network error', 'error');
        } finally {
            setTimeout(() => {
                this.hideLoading();
            }, 200);
        }
    }

    async searchCities() {
        const query = document.getElementById('searchInput').value.trim();
        if (!query) {
            this.showAlert('Please enter a search term', 'warning');
            return;
        }

        this.showLoading(`Searching for '${query}'...`);
        this.updateStatus(`Searching for '${query}'...`, 'loading');

        try {
            const response = await fetch('/api/search-cities', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ query: query })
            });

            const data = await response.json();

            if (data.success) {
                setTimeout(() => {
                    this.displaySearchResults(data.data);
                    this.updateStatus(`Found ${data.count} cities`, 'success');

                    const searchTab = new bootstrap.Tab(document.getElementById('search-tab'));
                    searchTab.show();
                }, 100);

            } else {
                this.showAlert(data.error || 'Failed to search cities', 'danger');
                this.updateStatus('Failed to search cities', 'error');
            }
        } catch (error) {
            console.error('Error searching cities:', error);
            this.showAlert('Network error. Please check your connection and try again.', 'danger');
            this.updateStatus('Network error', 'error');
        } finally {
            setTimeout(() => {
                this.hideLoading();
            }, 200);
        }
    }

    async saveData() {
        const city = document.getElementById('cityInput').value.trim();
        if (!city || !this.currentWeatherData.city) {
            this.showAlert('Please get weather data first before saving', 'warning');
            return;
        }

        this.showLoading('Saving weather data...');

        try {
            const weatherData = {
                current_weather: this.currentWeatherData,
                forecast_data: this.forecastData,
                alerts_data: this.alertsData
            };

            const response = await fetch('/api/save-weather', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    city: city,
                    weather_data: weatherData,
                    units: this.currentUnits
                })
            });

            const data = await response.json();

            if (data.success) {
                this.showAlert(`Weather data saved successfully! File: ${data.filename}`, 'success');
                this.updateStatus(`Data saved: ${data.filename}`, 'success');
            } else {
                this.showAlert(data.error || 'Failed to save weather data', 'danger');
            }
        } catch (error) {
            console.error('Error saving weather data:', error);
            this.showAlert('Network error. Please check your connection and try again.', 'danger');
        } finally {
            setTimeout(() => {
                this.hideLoading();
            }, 200);
        }
    }

    displayCurrentWeather(data, units) {
        const unitSymbol = units === 'metric' ? '°C' : '°F';
        const windUnit = units === 'metric' ? 'm/s' : 'mph';
        const icon = this.getWeatherIcon(data.description);

        const html = `
            <div class="weather-card fade-in-up">
                <div class="row">
                    <div class="col-md-8">
                        <h3 class="mb-3">
                            <i class="fas fa-map-marker-alt text-primary me-2"></i>
                            ${data.city}, ${data.country}
                        </h3>
                        <div class="row align-items-center mb-4">
                            <div class="col-md-6">
                                <div class="temp-display">${data.temperature}${unitSymbol}</div>
                                <div class="temp-feels">Feels like ${data.feels_like}${unitSymbol}</div>
                            </div>
                            <div class="col-md-6 text-center">
                                <div class="weather-icon mb-2">${icon}</div>
                                <h5 class="text-capitalize">${data.description}</h5>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="row g-2">
                            <div class="col-6">
                                <div class="metric-card">
                                    <i class="fas fa-tint metric-icon"></i>
                                    <div class="metric-label">Humidity</div>
                                    <div class="metric-value">${data.humidity}%</div>
                                </div>
                            </div>
                            <div class="col-6">
                                <div class="metric-card">
                                    <i class="fas fa-eye metric-icon"></i>
                                    <div class="metric-label">Visibility</div>
                                    <div class="metric-value">${data.visibility} km</div>
                                </div>
                            </div>
                            <div class="col-6">
                                <div class="metric-card">
                                    <i class="fas fa-wind metric-icon"></i>
                                    <div class="metric-label">Wind</div>
                                    <div class="metric-value">${data.wind_speed} ${windUnit}</div>
                                </div>
                            </div>
                            <div class="col-6">
                                <div class="metric-card">
                                    <i class="fas fa-compress-arrows-alt metric-icon"></i>
                                    <div class="metric-label">Pressure</div>
                                    <div class="metric-value">${data.pressure} hPa</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <hr>
                <div class="row">
                    <div class="col-md-6">
                        <div class="d-flex align-items-center">
                            <i class="fas fa-sunrise text-warning me-2" style="font-size: 1.5rem;"></i>
                            <div>
                                <div class="fw-semibold">Sunrise</div>
                                <div class="text-muted">${data.sunrise}</div>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="d-flex align-items-center">
                            <i class="fas fa-sunset text-warning me-2" style="font-size: 1.5rem;"></i>
                            <div>
                                <div class="fw-semibold">Sunset</div>
                                <div class="text-muted">${data.sunset}</div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="text-end text-muted mt-3">
                    <small><i class="fas fa-clock me-1"></i>Updated: ${data.timestamp}</small>
                </div>
            </div>
        `;

        document.getElementById('currentWeatherContent').innerHTML = html;
    }

    displayForecast(forecasts, units, city) {
        const unitSymbol = units === 'metric' ? '°C' : '°F';

        let html = `
            <div class="mb-4 fade-in-up">
                <h4 class="text-center mb-4">
                    <i class="fas fa-calendar-week me-2 text-primary"></i>
                    10-Day Forecast for ${city}
                </h4>
                <p class="text-center text-muted">Showing ${forecasts.length} days of weather predictions</p>
            </div>
        `;

        forecasts.forEach((forecast, index) => {
            const icon = this.getWeatherIcon(forecast.description);

            html += `
                <div class="forecast-card slide-in-right" style="animation-delay: ${index * 0.1}s">
                    <div class="row align-items-center">
                        <div class="col-md-3">
                            <div class="forecast-date">${forecast.date}</div>
                            <div class="forecast-day">${forecast.day_name}</div>
                        </div>
                        <div class="col-md-2 text-center">
                            <div class="weather-icon" style="font-size: 2rem;">${icon}</div>
                        </div>
                        <div class="col-md-3">
                            <div class="forecast-temps">
                                <span class="temp-max">${forecast.max_temp}${unitSymbol}</span>
                                <span class="mx-2">/</span>
                                <span class="temp-min">${forecast.min_temp}${unitSymbol}</span>
                            </div>
                            <div class="text-capitalize fw-semibold">${forecast.description}</div>
                        </div>
                        <div class="col-md-4">
                            <div class="row g-2">
                                <div class="col-6">
                                    <small class="text-muted">
                                        <i class="fas fa-tint me-1"></i>${forecast.humidity}%
                                    </small>
                                </div>
                                <div class="col-6">
                                    <small class="text-muted">
                                        <i class="fas fa-wind me-1"></i>${forecast.wind_speed} m/s
                                    </small>
                                </div>
                                <div class="col-6">
                                    <small class="text-muted">
                                        <i class="fas fa-compress-arrows-alt me-1"></i>${forecast.pressure} hPa
                                    </small>
                                </div>
                                ${forecast.pop ? `
                                    <div class="col-6">
                                        <small class="text-muted">
                                            <i class="fas fa-cloud-rain me-1"></i>${forecast.pop}%
                                        </small>
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });

        document.getElementById('forecastContent').innerHTML = html;
    }

    displayAlerts(alerts, city) {
        let html = `
            <div class="mb-4 fade-in-up">
                <h4 class="text-center mb-4">
                    <i class="fas fa-shield-alt me-2 text-primary"></i>
                    Weather Alerts for ${city}
                </h4>
            </div>
        `;

        if (alerts.length === 0) {
            html += `
                <div class="text-center py-5">
                    <i class="fas fa-check-circle text-success" style="font-size: 4rem;"></i>
                    <h4 class="text-success mt-3">All Clear</h4>
                    <p class="text-muted">No active weather alerts for this location</p>
                </div>
            `;
        } else {
            alerts.forEach((alert, index) => {
                const severityClass = alert.severity.toLowerCase().includes('severe') ? 'severe' : 
                                    alert.severity.toLowerCase().includes('moderate') ? 'moderate' : 'minor';

                html += `
                    <div class="alert-card ${severityClass} slide-in-right" style="animation-delay: ${index * 0.1}s">
                        <div class="row">
                            <div class="col-md-1 text-center">
                                <div class="alert-icon">${alert.icon}</div>
                            </div>
                            <div class="col-md-11">
                                <div class="alert-title">${alert.title}</div>
                                <div class="alert-description mb-2">${alert.description}</div>
                                <div class="row">
                                    <div class="col-md-6">
                                        <small class="text-muted">
                                            <i class="fas fa-exclamation-triangle me-1"></i>
                                            Severity: <strong>${alert.severity}</strong>
                                        </small>
                                    </div>
                                    <div class="col-md-6">
                                        <small class="text-muted">
                                            <i class="fas fa-info-circle me-1"></i>
                                            Source: ${alert.source}
                                        </small>
                                    </div>
                                </div>
                                ${alert.start_time ? `
                                    <div class="mt-2">
                                        <small class="text-muted">
                                            <i class="fas fa-calendar me-1"></i>
                                            Active from: ${alert.start_time}
                                            ${alert.end_time ? ` to ${alert.end_time}` : ''}
                                        </small>
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                `;
            });
        }

        document.getElementById('alertsContent').innerHTML = html;
    }

    displaySearchResults(cities) {
        let html = '';

        if (cities.length === 0) {
            html = `
                <div class="text-center text-muted py-4">
                    <i class="fas fa-search" style="font-size: 2rem;"></i>
                    <p class="mt-2">No cities found for your search term</p>
                </div>
            `;
        } else {
            cities.forEach((city, index) => {
                const coordinates = city.lat && city.lon ? `${city.lat.toFixed(4)}, ${city.lon.toFixed(4)}` : 'N/A';

                html += `
                    <div class="search-result-card slide-in-right" style="animation-delay: ${index * 0.05}s" 
                         onclick="weatherApp.selectCity('${city.name}')">
                        <div class="row align-items-center">
                            <div class="col-md-3">
                                <div class="city-name">${city.name}</div>
                            </div>
                            <div class="col-md-2">
                                <div class="city-details">${city.country}</div>
                            </div>
                            <div class="col-md-3">
                                <div class="city-details">${city.state || 'N/A'}</div>
                            </div>
                            <div class="col-md-4">
                                <div class="city-details">
                                    <i class="fas fa-map-marker-alt me-1"></i>${coordinates}
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            });
        }

        document.getElementById('searchResults').innerHTML = html;
    }

    selectCity(cityName) {
        document.getElementById('cityInput').value = cityName;
        this.getCurrentWeather();
    }

    getWeatherIcon(description) {
        const desc = description.toLowerCase();

        if (desc.includes('clear') || desc.includes('sunny')) return '☀️';
        if (desc.includes('partly cloudy') || desc.includes('few clouds')) return '⛅';
        if (desc.includes('cloudy') || desc.includes('overcast')) return '☁️';
        if (desc.includes('rain') || desc.includes('drizzle')) return '🌧️';
        if (desc.includes('thunderstorm') || desc.includes('storm')) return '⛈️';
        if (desc.includes('snow') || desc.includes('sleet')) return '❄️';
        if (desc.includes('mist') || desc.includes('fog')) return '🌫️';
        if (desc.includes('wind')) return '💨';

        return '🌤️';
    }

    showAlert(message, type = 'info') {
        // Create and show Bootstrap alert
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
        alertDiv.style.cssText = 'top: 80px; right: 20px; z-index: 9999; min-width: 300px; box-shadow: 0 10px 30px rgba(0,0,0,0.2);';
        alertDiv.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;

        document.body.appendChild(alertDiv);

        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (alertDiv && alertDiv.parentNode) {
                alertDiv.remove();
            }
        }, 5000);
    }
}

// Initialize the weather app when the page loads
document.addEventListener('DOMContentLoaded', function() {
    console.log('🌤️ Weather Engine - Professional Forecasting with Analytics Dashboard Loaded');
    window.weatherApp = new WeatherApp();
});
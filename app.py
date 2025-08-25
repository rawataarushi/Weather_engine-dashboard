#!/usr/bin/env python3
"""
Weather Engine - Professional Weather Forecasting with Analytics Dashboard
Complete weather application with 10-day forecasting, real-time alerts, and data visualization
Professional-grade weather monitoring and analytics system
"""

from flask import Flask, render_template, request, jsonify
import os
import json
from datetime import datetime
import logging

# Import the weather service
try:
    from working_weather_service import WorkingWeatherService, WeatherDataProcessor
except ImportError:
    print("❌ Error: working_weather_service.py not found!")
    print("Please ensure working_weather_service.py is in the same directory as app.py")
    exit(1)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def create_app():
    """Application factory pattern"""
    app = Flask(__name__)
    app.config['SECRET_KEY'] = 'weather-engine-dashboard-professional-2024'

    # Initialize weather service with working API keys
    try:
        weather_service = WorkingWeatherService()
        data_processor = WeatherDataProcessor()
        logger.info("Weather Engine with Dashboard service initialized successfully")
    except Exception as e:
        logger.error(f"Failed to initialize weather service: {e}")
        raise e

    @app.route('/')
    def index():
        """Main dashboard page"""
        return render_template('index.html')

    @app.route('/api/current-weather', methods=['POST'])
    def get_current_weather():
        """Get current weather data for a city"""
        try:
            data = request.get_json()
            city = data.get('city', '').strip()
            units = data.get('units', 'metric')

            if not city:
                return jsonify({'error': 'City name is required'}), 400

            # Get weather data
            weather_data = weather_service.get_current_weather(city, units)
            if not weather_data:
                return jsonify({'error': f'Could not get weather data for {city}'}), 404

            # Format data for display
            formatted_data = data_processor.format_current_weather(weather_data)
            if not formatted_data:
                return jsonify({'error': 'Error processing weather data'}), 500

            return jsonify({
                'success': True,
                'data': formatted_data,
                'units': units
            })

        except Exception as e:
            logger.error(f"Error getting current weather: {e}")
            return jsonify({'error': str(e)}), 500

    @app.route('/api/forecast', methods=['POST'])
    def get_forecast():
        """Get 10-day weather forecast for a city"""
        try:
            data = request.get_json()
            city = data.get('city', '').strip()
            units = data.get('units', 'metric')

            if not city:
                return jsonify({'error': 'City name is required'}), 400

            # Get forecast data
            forecast_data = weather_service.get_10day_forecast(city, units)
            if not forecast_data:
                return jsonify({'error': f'Could not get forecast data for {city}'}), 404

            # Format forecast data
            formatted_forecasts = data_processor.format_forecast_data(forecast_data, 10)
            if not formatted_forecasts:
                return jsonify({'error': 'Error processing forecast data'}), 500

            return jsonify({
                'success': True,
                'data': formatted_forecasts,
                'city': city,
                'units': units
            })

        except Exception as e:
            logger.error(f"Error getting forecast: {e}")
            return jsonify({'error': str(e)}), 500

    @app.route('/api/alerts', methods=['POST'])
    def get_weather_alerts():
        """Get weather alerts for a city"""
        try:
            data = request.get_json()
            city = data.get('city', '').strip()

            if not city:
                return jsonify({'error': 'City name is required'}), 400

            # Get alerts
            alerts = weather_service.get_weather_alerts(city)
            formatted_alerts = data_processor.format_weather_alerts(alerts)

            return jsonify({
                'success': True,
                'data': formatted_alerts,
                'city': city,
                'count': len(formatted_alerts)
            })

        except Exception as e:
            logger.error(f"Error getting weather alerts: {e}")
            return jsonify({'error': str(e)}), 500

    @app.route('/api/search-cities', methods=['POST'])
    def search_cities():
        """Search for cities"""
        try:
            data = request.get_json()
            query = data.get('query', '').strip()

            if not query:
                return jsonify({'error': 'Search query is required'}), 400

            # Search cities
            cities = weather_service.search_cities(query)

            return jsonify({
                'success': True,
                'data': cities,
                'count': len(cities)
            })

        except Exception as e:
            logger.error(f"Error searching cities: {e}")
            return jsonify({'error': str(e)}), 500

    @app.route('/api/validate-keys', methods=['GET'])
    def validate_api_keys():
        """Validate API keys status"""
        try:
            results = weather_service.validate_api_keys()
            valid_apis = [api for api, valid in results.items() if valid]

            return jsonify({
                'success': True,
                'results': results,
                'valid_apis': valid_apis,
                'status': 'ready' if valid_apis else 'error'
            })

        except Exception as e:
            logger.error(f"Error validating API keys: {e}")
            return jsonify({'error': str(e)}), 500

    @app.route('/api/dashboard-analytics', methods=['POST'])
    def get_dashboard_analytics():
        """Get weather analytics for dashboard visualization"""
        try:
            data = request.get_json()
            city = data.get('city', '').strip()
            units = data.get('units', 'metric')

            if not city:
                return jsonify({'error': 'City name is required'}), 400

            # Get comprehensive weather data for analytics
            current_weather = weather_service.get_current_weather(city, units)
            forecast_data = weather_service.get_10day_forecast(city, units)
            alerts = weather_service.get_weather_alerts(city)

            if not current_weather or not forecast_data:
                return jsonify({'error': 'Could not get complete weather data for analytics'}), 404

            # Format data for dashboard
            formatted_current = data_processor.format_current_weather(current_weather)
            formatted_forecasts = data_processor.format_forecast_data(forecast_data, 10)
            formatted_alerts = data_processor.format_weather_alerts(alerts)

            # Calculate analytics
            analytics = calculate_weather_analytics(formatted_current, formatted_forecasts, formatted_alerts)

            return jsonify({
                'success': True,
                'current_weather': formatted_current,
                'forecast_data': formatted_forecasts,
                'alerts_data': formatted_alerts,
                'analytics': analytics,
                'units': units
            })

        except Exception as e:
            logger.error(f"Error getting dashboard analytics: {e}")
            return jsonify({'error': str(e)}), 500

    @app.route('/api/save-weather', methods=['POST'])
    def save_weather_data():
        """Save weather data to file"""
        try:
            data = request.get_json()
            city = data.get('city', '').strip()
            weather_data = data.get('weather_data', {})

            if not city or not weather_data:
                return jsonify({'error': 'City and weather data are required'}), 400

            # Prepare comprehensive data
            save_data = {
                'city': city,
                'timestamp': datetime.now().isoformat(),
                'app_version': 'Weather Engine with Analytics Dashboard v1.0',
                'weather_data': weather_data,
                'units': data.get('units', 'metric')
            }

            # Create filename
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"weather_data_{city.replace(' ', '_')}_{timestamp}.json"

            # Ensure data directory exists
            os.makedirs('data', exist_ok=True)
            filepath = os.path.join('data', filename)

            # Save data
            with open(filepath, 'w', encoding='utf-8') as f:
                json.dump(save_data, f, indent=2, ensure_ascii=False)

            return jsonify({
                'success': True,
                'message': f'Weather data saved successfully',
                'filename': filename,
                'filepath': filepath
            })

        except Exception as e:
            logger.error(f"Error saving weather data: {e}")
            return jsonify({'error': str(e)}), 500

    @app.errorhandler(404)
    def not_found(error):
        """Handle 404 errors"""
        return render_template('404.html'), 404

    @app.errorhandler(500)
    def internal_error(error):
        """Handle 500 errors"""
        logger.error(f"Internal server error: {error}")
        return render_template('500.html'), 500

    # Store weather service in app context
    app.weather_service = weather_service
    app.data_processor = data_processor

    return app

def calculate_weather_analytics(current_weather, forecasts, alerts):
    """Calculate weather analytics for dashboard visualization"""
    analytics = {}

    try:
        if forecasts and len(forecasts) > 0:
            # Temperature analytics
            max_temps = [f['max_temp'] for f in forecasts]
            min_temps = [f['min_temp'] for f in forecasts]

            analytics['temperature'] = {
                'avg_high': sum(max_temps) / len(max_temps),
                'avg_low': sum(min_temps) / len(min_temps),
                'highest': max(max_temps),
                'lowest': min(min_temps),
                'range': max(max_temps) - min(min_temps)
            }

            # Weather conditions analytics
            conditions = [f['description'] for f in forecasts]
            condition_counts = {}
            for condition in conditions:
                normalized = normalize_condition(condition)
                condition_counts[normalized] = condition_counts.get(normalized, 0) + 1

            analytics['conditions'] = condition_counts

            # Humidity and pressure analytics
            humidity_values = [f['humidity'] for f in forecasts]
            pressure_values = [f['pressure'] for f in forecasts]

            analytics['humidity'] = {
                'average': sum(humidity_values) / len(humidity_values),
                'max': max(humidity_values),
                'min': min(humidity_values)
            }

            analytics['pressure'] = {
                'average': sum(pressure_values) / len(pressure_values),
                'max': max(pressure_values),
                'min': min(pressure_values)
            }

            # Wind analytics
            wind_speeds = [f['wind_speed'] for f in forecasts]
            analytics['wind'] = {
                'average': sum(wind_speeds) / len(wind_speeds),
                'max': max(wind_speeds),
                'min': min(wind_speeds),
                'calm_days': len([w for w in wind_speeds if w < 3]),
                'windy_days': len([w for w in wind_speeds if w > 10])
            }

            # Precipitation analytics
            if 'pop' in forecasts[0]:
                pop_values = [f.get('pop', 0) for f in forecasts]
                analytics['precipitation'] = {
                    'avg_probability': sum(pop_values) / len(pop_values),
                    'rainy_days': len([p for p in pop_values if p > 50]),
                    'dry_days': len([p for p in pop_values if p < 20])
                }

        # Alerts analytics
        if alerts:
            alert_severities = [a.get('severity', 'Unknown') for a in alerts]
            severity_counts = {}
            for severity in alert_severities:
                severity_counts[severity] = severity_counts.get(severity, 0) + 1

            analytics['alerts'] = {
                'total_alerts': len(alerts),
                'severity_breakdown': severity_counts,
                'has_severe': any('severe' in s.lower() for s in alert_severities)
            }
        else:
            analytics['alerts'] = {
                'total_alerts': 0,
                'severity_breakdown': {},
                'has_severe': False
            }

        # Weather insights
        analytics['insights'] = generate_weather_insights(current_weather, forecasts, alerts)

    except Exception as e:
        logger.error(f"Error calculating analytics: {e}")
        analytics = {'error': 'Failed to calculate analytics'}

    return analytics

def normalize_condition(condition):
    """Normalize weather condition for analytics"""
    condition_lower = condition.lower()
    if 'clear' in condition_lower or 'sunny' in condition_lower:
        return 'Clear/Sunny'
    elif 'cloud' in condition_lower:
        return 'Cloudy'
    elif 'rain' in condition_lower or 'shower' in condition_lower:
        return 'Rainy'
    elif 'storm' in condition_lower:
        return 'Stormy'
    elif 'snow' in condition_lower:
        return 'Snowy'
    elif 'fog' in condition_lower or 'mist' in condition_lower:
        return 'Foggy'
    else:
        return 'Other'

def generate_weather_insights(current_weather, forecasts, alerts):
    """Generate weather insights for dashboard"""
    insights = []

    try:
        if forecasts:
            # Temperature trend insight
            max_temps = [f['max_temp'] for f in forecasts[:5]]  # Next 5 days
            if len(max_temps) >= 3:
                if max_temps[0] < max_temps[-1]:
                    insights.append("Temperature trend: Warming up over the next few days")
                elif max_temps[0] > max_temps[-1]:
                    insights.append("Temperature trend: Cooling down over the next few days")
                else:
                    insights.append("Temperature trend: Relatively stable temperatures expected")

            # Rain probability insight
            if 'pop' in forecasts[0]:
                rainy_days = len([f for f in forecasts if f.get('pop', 0) > 60])
                if rainy_days >= 3:
                    insights.append(f"High rain probability: {rainy_days} rainy days expected in the forecast")
                elif rainy_days == 0:
                    insights.append("Dry period ahead: Low precipitation probability for the forecast period")

            # Wind insight
            wind_speeds = [f['wind_speed'] for f in forecasts]
            avg_wind = sum(wind_speeds) / len(wind_speeds)
            if avg_wind > 15:
                insights.append("Windy conditions: Above-average wind speeds expected")
            elif avg_wind < 5:
                insights.append("Calm conditions: Light winds expected for most of the forecast period")

            # Humidity insight
            humidity_values = [f['humidity'] for f in forecasts]
            avg_humidity = sum(humidity_values) / len(humidity_values)
            if avg_humidity > 80:
                insights.append("High humidity: Expect muggy conditions")
            elif avg_humidity < 40:
                insights.append("Low humidity: Dry air conditions expected")

        # Alert insights
        if alerts:
            severe_alerts = [a for a in alerts if 'severe' in a.get('severity', '').lower()]
            if severe_alerts:
                insights.append(f"Weather Alert: {len(severe_alerts)} severe weather warnings in effect")

        # Seasonal recommendations
        if current_weather:
            temp = current_weather.get('temperature', 20)
            if temp > 30:
                insights.append("Hot weather: Stay hydrated and avoid prolonged sun exposure")
            elif temp < 5:
                insights.append("Cold weather: Dress warmly and check heating systems")

    except Exception as e:
        logger.error(f"Error generating insights: {e}")
        insights.append("Unable to generate weather insights at this time")

    return insights

# Create app instance
app = create_app()

if __name__ == '__main__':
    print("🌤️ Starting Weather Engine with Analytics Dashboard...")
    print("✨ Features: 10-Day Forecasts • Weather Alerts • Data Visualization • Analytics")
    print("🔑 API Keys: Pre-configured and ready to use")
    print("🌐 Access at: http://localhost:5000")
    print("📊 Dashboard: Interactive charts and weather analytics")
    print()

    app.run(debug=True, host='0.0.0.0', port=5000)

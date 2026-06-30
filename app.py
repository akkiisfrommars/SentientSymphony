from flask import Flask, render_template, jsonify
import requests
import os
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)

WEATHER_API_KEY = os.getenv("WEATHER_API_KEY")
WEATHER_API_URL = "http://api.openweathermap.org/data/2.5/weather"

def get_weather_data(city="London"):
    params = {
        "q": city,
        "appid": WEATHER_API_KEY,
        "units": "metric"
    }
    try:
        response = requests.get(WEATHER_API_URL, params=params)
        response.raise_for_status()  # Raise an exception for bad status codes
        return response.json()
    except requests.exceptions.RequestException as e:
        print(f"Error fetching weather data: {e}")
        return None

def map_weather_to_music_params(weather_data):
    if not weather_data:
        return {"frequency": 440, "volume": 0.5, "attack": 0.1, "decay": 0.5, "sustain": 0.3, "release": 1.0}

    temp = weather_data.get("main", {}).get("temp", 15)
    humidity = weather_data.get("main", {}).get("humidity", 50)
    wind_speed = weather_data.get("wind", {}).get("speed", 5)
    weather_condition = weather_data.get("weather", [{}])[0].get("id", 800)

    # Map temperature to frequency (e.g., warmer = higher pitch)
    frequency = 220 + (temp * 5)  # Base A3 (220Hz) + adjustment for temp
    frequency = max(100, min(1000, frequency)) # Clamp frequency

    # Map humidity to volume (e.g., higher humidity = softer sound)
    volume = 1.0 - (humidity / 200.0) # Clamp volume between 0 and 1
    volume = max(0.1, min(0.8, volume))

    # Map wind speed to attack/decay (e.g., windier = faster attack/decay)
    attack = 0.05 + (wind_speed / 50.0) # Faster attack for wind
    decay = 0.3 + (wind_speed / 30.0) # Faster decay for wind
    attack = max(0.01, min(0.5, attack))
    decay = max(0.1, min(1.0, decay))

    # Map weather condition to sustain/release (e.g., rain/storm = longer sustain/release)
    sustain = 0.3
    release = 1.0
    if 500 <= weather_condition < 600: # Rain
        sustain = 0.5
        release = 1.5
    elif 200 <= weather_condition < 300: # Thunderstorm
        sustain = 0.7
        release = 2.0
    elif 700 <= weather_condition < 800: # Clouds
        sustain = 0.4
        release = 1.2
    else: # Clear/default
        sustain = 0.3
        release = 1.0

    sustain = max(0.1, min(1.0, sustain))
    release = max(0.5, min(3.0, release))

    return {"frequency": frequency, "volume": volume, "attack": attack, "decay": decay, "sustain": sustain, "release": release}

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/weather")
def weather():
    weather_data = get_weather_data()
    if weather_data:
        music_params = map_weather_to_music_params(weather_data)
        return jsonify({"weather": weather_data, "music": music_params})
    else:
        return jsonify({"error": "Could not fetch weather data"}), 500

if __name__ == "__main__":
    app.run(debug=True)

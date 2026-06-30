document.addEventListener('DOMContentLoaded', () => {
    const weatherInfoDiv = document.getElementById('weather-info');
    const visualizationDiv = document.getElementById('visualization');
    let audioContext;
    let oscillator;
    let gainNode;
    let currentNote = null;

    function initAudio() {
        if (!audioContext) {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    function playSound(params) {
        initAudio();

        if (oscillator) {
            oscillator.stop();
            oscillator.disconnect();
        }
        if (gainNode) {
            gainNode.disconnect();
        }

        oscillator = audioContext.createOscillator();
        gainNode = audioContext.createGain();

        oscillator.type = 'sine'; // Simple sine wave for ambient sound
        oscillator.frequency.setValueAtTime(params.frequency, audioContext.currentTime);
        gainNode.gain.setValueAtTime(0, audioContext.currentTime);

        // Envelope shaping (ADSR)
        const now = audioContext.currentTime;
        gainNode.gain.linearRampToValueAtTime(params.volume, now + params.attack);
        gainNode.gain.setTargetAtTime(params.volume * 0.5, now + params.attack, params.decay);
        gainNode.gain.linearRampToValueAtTime(params.volume * 0.2, now + params.attack + params.decay + params.sustain);
        gainNode.gain.linearRampToValueAtTime(0, now + params.attack + params.decay + params.sustain + params.release);

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.start();
        currentNote = params;
    }

    function updateVisualization(weatherData, musicParams) {
        if (!weatherData || !musicParams) return;

        visualizationDiv.innerHTML = `
            <h3>Current Weather</h3>
            <p>Temperature: ${weatherData.main.temp}°C</p>
            <p>Humidity: ${weatherData.main.humidity}%</p>
            <p>Wind Speed: ${weatherData.wind.speed} m/s</p>
            <p>Condition: ${weatherData.weather[0].description}</p>
            <div class="sound-params">
                <h4>Sound Parameters</h4>
                <p>Frequency: ${musicParams.frequency.toFixed(2)} Hz</p>
                <p>Volume: ${musicParams.volume.toFixed(2)}</p>
                <p>Attack: ${musicParams.attack.toFixed(3)}s</p>
                <p>Decay: ${musicParams.decay.toFixed(3)}s</p>
                <p>Sustain: ${musicParams.sustain.toFixed(3)}s</p>
                <p>Release: ${musicParams.release.toFixed(3)}s</p>
            </div>
        `;

        // Simple visual feedback based on volume
        const intensity = musicParams.volume * 100;
        visualizationDiv.style.backgroundColor = `hsl(200, 50%, ${50 - intensity / 2}%)`;
        visualizationDiv.style.opacity = 0.8;
    }

    async function fetchWeatherData() {
        try {
            const response = await fetch('/weather');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            if (data.error) {
                console.error("Server error:", data.error);
                weatherInfoDiv.innerText = `Error: ${data.error}`;
                return null;
            }
            return data;
        } catch (error) {
            console.error("Could not fetch weather data:", error);
            weatherInfoDiv.innerText = "Failed to load weather data. Please try again later.";
            return null;
        }
    }

    async function update() {
        const data = await fetchWeatherData();
        if (data) {
            weatherInfoDiv.innerText = ""; // Clear previous messages
            updateVisualization(data.weather, data.music);
            playSound(data.music);
        }
    }

    // Initial fetch and then update every 60 seconds
    update();
    setInterval(update, 60000);
});

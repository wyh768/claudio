interface WeatherData {
  temp: number
  feels_like: number
  description: string
  icon: string
  city: string
  humidity: number
  wind_speed: number
}

interface WeatherContext {
  summary: string
  data: WeatherData | null
}

const OPENWEATHER_API_KEY = process.env.OPENWEATHER_API_KEY || ''
const WEATHER_CITY = process.env.WEATHER_CITY || 'Shanghai'
const WEATHER_UNITS = 'metric'

let cachedWeather: WeatherData | null = null
let cacheTimestamp = 0
const CACHE_DURATION = 10 * 60 * 1000 // 10 minutes

export async function getWeather(): Promise<WeatherContext> {
  if (!OPENWEATHER_API_KEY) {
    return {
      summary: '晴，22°C（占位数据，暂未接入天气 API）',
      data: null,
    }
  }

  // Use cache if fresh
  const now = Date.now()
  if (cachedWeather && now - cacheTimestamp < CACHE_DURATION) {
    return { summary: formatSummary(cachedWeather), data: cachedWeather }
  }

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${WEATHER_CITY}&units=${WEATHER_UNITS}&lang=zh_cn&appid=${OPENWEATHER_API_KEY}`
    const res = await fetch(url)
    if (!res.ok) {
      console.error('OpenWeather API error:', res.status)
      return { summary: '天气数据获取失败', data: null }
    }

    const json = await res.json()
    cachedWeather = {
      temp: Math.round(json.main.temp),
      feels_like: Math.round(json.main.feels_like),
      description: json.weather[0].description,
      icon: json.weather[0].icon,
      city: json.name,
      humidity: json.main.humidity,
      wind_speed: Math.round(json.wind.speed),
    }
    cacheTimestamp = now

    return { summary: formatSummary(cachedWeather), data: cachedWeather }
  } catch (err: any) {
    console.error('Weather fetch error:', err.message)
    return { summary: '天气数据获取失败', data: null }
  }
}

function formatSummary(w: WeatherData): string {
  return `${w.description}，${w.temp}°C（体感 ${w.feels_like}°C），湿度 ${w.humidity}%，风速 ${w.wind_speed}m/s，${w.city}`
}

export function mapWeatherToMood(w: WeatherData | null): string {
  if (!w) return 'unknown'
  const desc = w.description.toLowerCase()
  const temp = w.temp

  if (desc.includes('雨')) return temp < 15 ? 'warm_calm' : 'relaxing'
  if (desc.includes('雪')) return 'calm_cozy'
  if (desc.includes('晴') && temp > 30) return 'refreshing'
  if (desc.includes('晴') && temp >= 15) return 'bright_gentle'
  if (desc.includes('晴') && temp < 15) return 'warm_calm'
  if (desc.includes('云') || desc.includes('阴')) return 'calm_focus'
  return 'unknown'
}
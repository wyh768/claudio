import { useState, useEffect } from 'react'
import { getWeather } from '../api/client'

interface WeatherData {
  summary: string
  data: {
    temp: number
    feels_like: number
    description: string
    icon: string
    city: string
    humidity: number
    wind_speed: number
  } | null
}

const iconMap: Record<string, string> = {
  '01d': '☀', '01n': '☾',
  '02d': '⛅', '02n': '⛅',
  '03d': '☁', '03n': '☁',
  '04d': '☁', '04n': '☁',
  '09d': '🌧', '09n': '🌧',
  '10d': '🌦', '10n': '🌧',
  '11d': '⚡', '11n': '⚡',
  '13d': '❄', '13n': '❄',
  '50d': '🌫', '50n': '🌫',
}

export function WeatherCard() {
  const [weather, setWeather] = useState<WeatherData | null>(null)

  useEffect(() => {
    getWeather()
      .then(setWeather)
      .catch(() => setWeather(null))
  }, [])

  if (!weather) return null

  const w = weather.data
  const icon = w ? (iconMap[w.icon] || '☀') : '☀'

  return (
    <div className="dashed-card-sm p-3 bg-zinc-900/30">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="label-tag text-yellow-400/70">weather</span>
          <span className="text-lg">{icon}</span>
        </div>
        {w ? (
          <div className="flex items-center gap-3">
            <span className="font-terminal text-sm text-orange-400 glow-orange">{w.temp}°C</span>
            <span className="font-terminal text-xs text-zinc-400">{w.description}</span>
          </div>
        ) : (
          <span className="font-terminal text-xs text-zinc-500">暂无数据</span>
        )}
      </div>
      {w && (
        <div className="flex items-center gap-4 mt-1.5 font-terminal text-xs text-zinc-500">
          <span>体感 {w.feels_like}°C</span>
          <span>湿度 {w.humidity}%</span>
          <span>{w.city}</span>
        </div>
      )}
    </div>
  )
}
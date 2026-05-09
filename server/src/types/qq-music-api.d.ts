declare module 'qq-music-api' {
  interface QQMusic {
    api: (path: string, query?: Record<string, any>) => Promise<any>
    setCookie: (cookies: string | Record<string, string>) => void
    cookie: Record<string, string>
    uin: string
  }
  const qqMusic: QQMusic
  export default qqMusic
}